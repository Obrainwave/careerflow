import { cookies } from 'next/headers';
import { AuthUser } from './auth-client';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8300/api';

/**
 * Server-side helper for React Server Components.
 * Returns null if the user is not authenticated or token is invalid.
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('cf_token')?.value;

    if (!token) return null;

    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
      },
      cache: 'no-store',
    });

    if (!res.ok) return null;

    return res.json() as Promise<AuthUser>;
  } catch {
    return null;
  }
}
