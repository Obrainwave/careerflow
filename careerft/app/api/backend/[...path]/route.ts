import { NextRequest, NextResponse } from 'next/server';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8300/api';

/**
 * Generic Backend Proxy
 * Forwards all requests to the Laravel backend and attaches the HttpOnly cf_token.
 * Binary responses (e.g. PDF downloads) are streamed as-is.
 */
async function handler(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const resolvedParams = await params;
  const path = resolvedParams.path.join('/');
  const searchParams = req.nextUrl.searchParams.toString();
  const url = `${API_BASE}/${path}${searchParams ? `?${searchParams}` : ''}`;
  
  const token = req.cookies.get('cf_token')?.value;

  const headers = new Headers(req.headers);
  headers.set('Accept', 'application/json, application/pdf, */*');
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  
  // Ensure real IP headers are aggressively forwarded from NextJS
  const clientIp = req.headers.get('cf-connecting-ip') ?? req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for');
  if (clientIp) {
    headers.set('X-Forwarded-For', clientIp);
    headers.set('X-Real-IP', clientIp);
    headers.set('CF-Connecting-IP', clientIp);
  }
  // Remove host header to avoid issues with target server
  headers.delete('host');
  // Remove hop-by-hop headers — undici (Node fetch) rejects them (UND_ERR_INVALID_ARG)
  headers.delete('connection');
  headers.delete('upgrade');
  headers.delete('keep-alive');
  headers.delete('transfer-encoding');
  headers.delete('te');
  headers.delete('trailer');

  try {
    const fetchOptions: RequestInit = {
      method: req.method,
      headers: headers,
      cache: 'no-store',
    };

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      fetchOptions.body = req.body;
      // @ts-ignore
      fetchOptions.duplex = 'half';
    }

    const res = await fetch(url, fetchOptions);

    if (res.status === 204) {
      return new NextResponse(null, { status: 204 });
    }

    const contentType = res.headers.get('Content-Type') ?? '';

    // Stream binary responses (PDFs, files) directly without JSON-parsing
    if (!contentType.includes('application/json')) {
      const blob = await res.blob();
      return new NextResponse(blob, {
        status: res.status,
        headers: {
          'Content-Type': contentType,
          'Content-Disposition': res.headers.get('Content-Disposition') ?? '',
          'Content-Length': res.headers.get('Content-Length') ?? '',
        },
      });
    }

    // JSON responses
    let data;
    try {
      data = await res.json();
    } catch (e) {
      data = { message: 'Success' };
    }
    
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error('Proxy Error:', error);
    return NextResponse.json({ error: 'Backend service unavailable' }, { status: 503 });
  }
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
