import { cookies } from 'next/headers';
import { AuthUser } from './auth-client';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8300/api';

/**
 * Server-side helper for React Server Components.
 * Returns null if the user is not authenticated or token is invalid.
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('cf_token')?.value;

    if (!token) {
      // console.log('[getCurrentUser] No cf_token cookie found');
      return null;
    }

    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
      },
      cache: 'no-store',
    });

    if (!res.ok) {
      const errText = await res.text();
      // console.error('[getCurrentUser] /auth/me failed with status', res.status, errText);
      return null;
    }

    return res.json() as Promise<AuthUser>;
  } catch (err: any) {
    if (err?.digest === 'DYNAMIC_SERVER_USAGE') {
      throw err;
    }
    console.error('[getCurrentUser] fetch exception:', err);
    return null;
  }
}
