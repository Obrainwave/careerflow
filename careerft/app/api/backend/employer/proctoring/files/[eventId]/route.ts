import { NextRequest, NextResponse } from 'next/server';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8300/api';

/**
 * Dedicated proxy for serving private proctoring files (snapshots / video chunks).
 *
 * Why a dedicated route instead of the generic /api/backend/[...path] catch-all?
 * The catch-all sets Content-Disposition and Content-Length to empty strings ("")
 * when the backend omits those headers. An empty-string header value is invalid HTTP —
 * local Node.js dev silently ignores it, but production reverse proxies (Nginx,
 * Cloudflare, etc.) can corrupt or drop the binary response. This route only forwards
 * headers that actually carry a value, fixing the production-only image-display bug
 * without touching the catch-all that serves the rest of the app.
 *
 * Next.js static routes take priority over [...path] catch-alls, so requests to
 * /api/backend/employer/proctoring/files/:id land here automatically.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await params;
  const token = req.cookies.get('cf_token')?.value;

  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const res = await fetch(`${API_BASE}/employer/proctoring/files/${eventId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'image/*, video/*, application/octet-stream, */*',
      },
      cache: 'no-store',
    });

    const contentType = res.headers.get('Content-Type') ?? '';

    // If the backend returned a JSON error (auth failure, not found, etc.), forward it
    if (!res.ok || contentType.includes('application/json')) {
      const data = await res.json().catch(() => ({ error: 'Failed to load file' }));
      return NextResponse.json(data, { status: res.status });
    }

    const blob = await res.blob();

    // Only forward headers that have actual values — empty-string headers are
    // invalid HTTP and break production reverse proxies
    const responseHeaders: Record<string, string> = {
      'Content-Type': contentType || 'application/octet-stream',
    };
    const disposition = res.headers.get('Content-Disposition');
    if (disposition) responseHeaders['Content-Disposition'] = disposition;
    const contentLength = res.headers.get('Content-Length');
    if (contentLength) responseHeaders['Content-Length'] = contentLength;

    return new NextResponse(blob, { status: 200, headers: responseHeaders });
  } catch (error) {
    console.error('Proctoring file proxy error:', error);
    return NextResponse.json({ error: 'Failed to load proctoring file' }, { status: 503 });
  }
}
