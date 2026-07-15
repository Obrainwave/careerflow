/**
 * Server-side API Utility
 * For use in Next.js Server Components only.
 * Calls the Laravel backend directly using NEXT_PUBLIC_API_URL to avoid
 * the relative-URL issue that breaks server-side fetches via /api/backend.
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8300/api';

async function serverFetch<T = any>(path: string, options: RequestInit = {}): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      cache: 'no-store',
      headers: { 'Accept': 'application/json' },
      ...options,
    });
    if (!res.ok) return null;
    return await res.json() as T;
  } catch {
    return null;
  }
}

export const serverInterviewApi = {
  getPack: (slug: string) => serverFetch(`/interview-packs/${slug}`),
  getRelated: (slug: string) => serverFetch<any[]>(`/interview-packs/${slug}/related`).then(r => r ?? []),
};
