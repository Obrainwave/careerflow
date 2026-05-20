import { authApi } from './api';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'superadmin' | 'company' | 'user';
  avatar: string | null;
  phone: string | null;
}

/**
 * Client-side logout function — calls proxy route, clears cookie, redirects.
 */
export async function logout(): Promise<void> {
  await authApi.logout();
  localStorage.removeItem('user');
  localStorage.removeItem('auth_token');
  localStorage.removeItem('resume_builder_draft');
  localStorage.removeItem('resume_builder_id');
  localStorage.removeItem('resume_builder_template_id');
  window.location.href = '/login';
}
