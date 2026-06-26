import { NextRequest, NextResponse } from 'next/server';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8300/api';

/**
 * Unified Auth Proxy
 * Handles:
 * - POST /api/auth/login
 * - POST /api/auth/register
 * - GET  /api/auth/me
 * - POST /api/auth/logout
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const resolvedParams = await params;
  const path = resolvedParams.path.join('/');
  
  if (path === 'login' || path === 'register' || path === 'verify') {
    return handleAuthAction(req, path as any);
  }

  if (path === 'resend-verification') {
    return handleResendVerification(req);
  }

  if (path === 'forgot-password' || path === 'reset-password') {
    return handlePassThroughAction(req, path);
  }

  if (path === 'logout') {
    const token = req.cookies.get('cf_token')?.value;
    if (token) {
      try {
        await fetch(`${API_BASE}/auth/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json',
          },
        });
      } catch (err) {
        console.error('Failed to notify backend on logout:', err);
      }
    }
    const response = NextResponse.json({ message: 'Logged out' });
    response.cookies.delete('cf_token');
    return response;
  }

  return NextResponse.json({ error: 'Not Found' }, { status: 404 });
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const resolvedParams = await params;
  const path = resolvedParams.path.join('/');

  if (path === 'me') {
    const token = req.cookies.get('cf_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: { 
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json' 
      },
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  }

  if (path.startsWith('social/redirect/')) {
    try {
      const res = await fetch(`${API_BASE}/auth/${path}`, {
        headers: { 'Accept': 'application/json' },
      });
      const data = await res.json();
      return NextResponse.json(data, { status: res.status });
    } catch (err) {
      console.error(`Proxy social redirect exception:`, err);
      return NextResponse.json({ error: 'Auth service unavailable' }, { status: 503 });
    }
  }

  if (path.startsWith('social/callback/')) {
    try {
      const url = new URL(req.url);
      const searchParams = url.searchParams.toString();
      const res = await fetch(`${API_BASE}/auth/${path}?${searchParams}`, {
        headers: { 'Accept': 'application/json' },
      });

      const data = await res.json();
      if (!res.ok) {
        return NextResponse.json(data, { status: res.status });
      }

      const response = NextResponse.json({ user: data.user });
      if (data.token) {
        response.cookies.set('cf_token', data.token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 60 * 60 * 24 * 7,
          path: '/',
        });
      }
      return response;
    } catch (err) {
      console.error(`Proxy social callback exception:`, err);
      return NextResponse.json({ error: 'Auth service unavailable' }, { status: 503 });
    }
  }

  return NextResponse.json({ error: 'Not Found' }, { status: 404 });
}

async function handleAuthAction(req: NextRequest, action: 'login' | 'register' | 'verify') {
  try {
    const body = await req.json();
    const headers: Record<string, string> = { 
      'Content-Type': 'application/json', 
      'Accept': 'application/json' 
    };

    const forwardedFor = req.headers.get('x-forwarded-for');
    if (forwardedFor) headers['X-Forwarded-For'] = forwardedFor;

    const realIp = req.headers.get('x-real-ip');
    if (realIp) headers['X-Real-IP'] = realIp;

    const cfIp = req.headers.get('cf-connecting-ip');
    if (cfIp) headers['CF-Connecting-IP'] = cfIp;

    const laravelRes = await fetch(`${API_BASE}/auth/${action}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    const data = await laravelRes.json();

    if (!laravelRes.ok) {
      return NextResponse.json(data, { status: laravelRes.status });
    }

    const response = NextResponse.json({ 
      user: data.user, 
      message: data.message,
      token: data.token 
    });
    
    if (data.token) {
      response.cookies.set('cf_token', data.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7,
        path: '/',
      });
    }

    return response;
  } catch (err: any) {
    console.error(`Proxy ${action} exception:`, err);
    return NextResponse.json({ error: 'Auth service unavailable' }, { status: 503 });
  }
}

async function handleResendVerification(req: NextRequest) {
  try {
    const body = await req.json();
    const laravelRes = await fetch(`${API_BASE}/auth/resend-verification`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(body),
    });

    const data = await laravelRes.json();
    return NextResponse.json(data, { status: laravelRes.status });
  } catch {
    return NextResponse.json({ error: 'Auth service unavailable' }, { status: 503 });
  }
}

async function handlePassThroughAction(req: NextRequest, path: string) {
  try {
    const body = await req.json();
    const laravelRes = await fetch(`${API_BASE}/auth/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(body),
    });

    const data = await laravelRes.json();
    return NextResponse.json(data, { status: laravelRes.status });
  } catch {
    return NextResponse.json({ error: 'Auth service unavailable' }, { status: 503 });
  }
}

