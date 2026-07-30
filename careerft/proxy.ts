import { NextRequest, NextResponse } from 'next/server';

const PUBLIC_PATHS = ['/', '/login', '/register', '/register/claim', '/unsubscribe', '/jobs', '/blog', '/travel', '/resume', '/api/auth'];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow public paths and static assets
  if (
    PUBLIC_PATHS.some(p => pathname === p || pathname.startsWith(p + '/')) ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    pathname.startsWith('/robots') ||
    pathname.startsWith('/sitemap')
  ) {
    return NextResponse.next();
  }

  const isAdminPath   = pathname.startsWith('/admin');
  const isCompanyPath = pathname.startsWith('/company');

  if (!isAdminPath && !isCompanyPath) {
    return NextResponse.next();
  }

  // Verify session via our own proxy endpoint (reads HttpOnly cookie server-side)
  const token = req.cookies.get('cf_token')?.value;

  if (!token) {
    return redirectToLogin(req, pathname);
  }

  // Call /api/auth/me (internal — same domain, fast)
  // Note: strip hop-by-hop headers (Connection, Upgrade, etc.) — undici rejects them
  const meUrl = new URL('/api/auth/me', req.url);
  const meRes = await fetch(meUrl.toString(), {
    headers: { cookie: `cf_token=${token}` },
  });

  if (!meRes.ok) {
    return redirectToLogin(req, pathname);
  }

  const user = await meRes.json() as { role: string };

  // Role-based access control
  if (isAdminPath && !['admin', 'superadmin'].includes(user.role)) {
    return NextResponse.redirect(new URL('/login?error=access_denied', req.url));
  }

  if (isCompanyPath && !['company', 'admin', 'superadmin'].includes(user.role)) {
    return NextResponse.redirect(new URL('/login?error=access_denied', req.url));
  }

  return NextResponse.next();
}

function redirectToLogin(req: NextRequest, from: string) {
  const loginUrl = new URL('/login', req.url);
  loginUrl.searchParams.set('from', from);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ['/admin/:path*', '/company/:path*'],
};

export default proxy;
