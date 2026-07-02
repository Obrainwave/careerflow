import { authApi } from './api';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'superadmin' | 'company' | 'user' | 'interviewer';
  avatar: string | null;
  phone: string | null;
  location: string | null;
  country: string | null;
}

/**
 * Client-side logout function — calls proxy route, clears cookie, redirects.
 */
export async function logout(): Promise<void> {
  try {
    await authApi.logout();
  } catch (err) {
    console.error('API logout failed:', err);
  }
  localStorage.removeItem('user');
  localStorage.removeItem('auth_token');
  localStorage.removeItem('resume_builder_draft');
  localStorage.removeItem('resume_builder_id');
  localStorage.removeItem('resume_builder_template_id');
  localStorage.removeItem('guest_comment_name');
  localStorage.removeItem('guest_comment_email');
  localStorage.removeItem('analytics_session_id');
  sessionStorage.clear();
  window.location.href = '/login';
}
