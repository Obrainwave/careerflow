/**
 * Unified API Utility
 * Points to the Next.js /api/backend proxy to ensure HttpOnly cookies are attached.
 */

// Use relative path for the proxy to hit Next.js server, which then forwards to Laravel
const API_BASE_URL = '/api/backend';

export async function apiRequest(endpoint: string, options: RequestInit = {}) {
  const url = `${API_BASE_URL}${endpoint}`;

  const headers: any = {
    'Accept': 'application/json',
    ...options.headers,
  };

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || data.message || 'Something went wrong');
  }

  return data;
}

// --- Job Filter Params ---
export interface JobFilters {
  q?: string;
  category_id?: number | string;
  location?: string;
  type?: string;
  salary_min?: number;
  salary_max?: number;
  cost_of_living?: string;
  cost_min?: number;
  cost_max?: number;
  page?: number;
  sort?: 'newest' | 'oldest' | 'salary_high' | 'salary_low';
  company_id?: number | string;
  guest_preferences?: string; // implicit only — never set by user
}

// --- Authentication API ---
// Hits the local /api/auth proxy which handles cookie management
export const authApi = {
  login: (credentials: any) =>
    fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials)
    }).then(res => res.ok ? res.json() : res.json().then(e => { throw e })),

  register: (data: any) =>
    fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).then(res => res.ok ? res.json() : res.json().then(e => { throw e })),

  logout: () => fetch('/api/auth/logout', { method: 'POST' }),

  me: () => fetch('/api/auth/me').then(res => res.ok ? res.json() : null),

  verifyEmail: (data: { email: string, code: string }) =>
    fetch('/api/auth/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).then(res => res.ok ? res.json() : res.json().then(e => { throw e })),

  resendVerification: (data: { email: string }) =>
    fetch('/api/auth/resend-verification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).then(res => res.ok ? res.json() : res.json().then(e => { throw e })),

  forgotPassword: (data: { email: string }) =>
    fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).then(res => res.ok ? res.json() : res.json().then(e => { throw e })),

  resetPassword: (data: { email: string, code: string, password: string, password_confirmation: string }) =>
    fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).then(res => res.ok ? res.json() : res.json().then(e => { throw e })),

  updateProfile: (body: FormData) =>
    apiRequest('/auth/profile', { method: 'POST', body }),

  changePassword: (data: any) =>
    apiRequest('/auth/profile/password', { method: 'POST', body: JSON.stringify(data) }),

  getSettings: () =>
    apiRequest('/auth/profile/settings'),

  updateSettings: (data: any) =>
    apiRequest('/auth/profile/settings', { method: 'POST', body: JSON.stringify(data) }),

  getClaimInfo: (token: string) =>
    fetch(`/api/backend/employer-report/claim/${token}`)
      .then(res => res.ok ? res.json() : res.json().then(e => { throw e })),

  completeClaim: (token: string, data: { email: string; password: string; password_confirmation: string }) =>
    fetch(`/api/backend/employer-report/claim/${token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(res => res.ok ? res.json() : res.json().then(e => { throw e })),

  unsubscribeEmployerReport: (token: string) =>
    fetch(`/api/backend/employer-report/unsubscribe/${token}`)
      .then(res => res.ok ? res.json() : res.json().then(e => { throw e })),
};

// --- Public Job Board API ---
export const jobBoardApi = {
  /**
   * Fast global typeahead search — single request, no AI/embedding calls.
   * Powers the header dropdown. Returns up to 5 results per type.
   */
  globalSearch: (q: string): Promise<{
    jobs: { slug: string; title: string; company: { name: string } | null; location: string | null }[];
    blogs: { slug: string; title: string; category: { name: string } | null }[];
    destinations: { slug: string; name: string; country: string | null }[];
    companies: { slug: string; name: string; logo: string | null; website: string | null }[];
  }> => apiRequest(`/search?q=${encodeURIComponent(q)}`),

  getActiveAdCodes: () =>
    apiRequest('/ad-codes'),

  getJobs: (filters: JobFilters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== '' && val !== null) {
        params.set(key, String(val));
      }
    });
    const qs = params.toString();
    return apiRequest(`/jobs${qs ? `?${qs}` : ''}`);
  },
  getVisitorCurrency: () => apiRequest('/currency/detect'),
  getJobStats: () => apiRequest('/jobs/stats'),

  subscribeNewsletter: (data: { email: string }) => apiRequest('/newsletter/subscribe', { method: 'POST', body: JSON.stringify(data) }),
  trackBlogEngagement: (slug: string, data: any) => apiRequest(`/blog/${slug}/track`, { method: 'POST', body: JSON.stringify(data) }),

  getJob: (slug: string) => apiRequest(`/jobs/${slug}`),

  getCompany: (slug: string) => apiRequest(`/companies/${slug}`),
  getCompanyReviews: (slug: string, page: number = 1) => apiRequest(`/companies/${slug}/reviews?page=${page}`),
  submitCompanyReview: (slug: string, payload: any) => apiRequest(`/companies/${slug}/reviews`, { method: 'POST', body: JSON.stringify(payload) }),
  toggleFollowCompany: (slug: string) => apiRequest(`/companies/${slug}/follow`, { method: 'POST' }),
  getCompanyFollowStatus: (slug: string) => apiRequest(`/companies/${slug}/follow/status`),

  getBlogPosts: (filters: { q?: string; category_id?: number | string; page?: number; sort?: string; blog_preferences?: string } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== '' && val !== null) {
        params.set(key, String(val));
      }
    });
    const qs = params.toString();
    return apiRequest(`/blog${qs ? `?${qs}` : ''}`);
  },

  getBlogPost: (slug: string) => apiRequest(`/blog/${slug}`),
  getRelatedBlogPosts: (slug: string) => apiRequest(`/blog/${slug}/related`),
  getAdjacentBlogPosts: (slug: string) => apiRequest(`/blog/${slug}/adjacent`),
  trackDestinationEngagement: (slug: string, payload: any) => apiRequest(`/destinations/${slug}/track`, { method: 'POST', body: JSON.stringify(payload) }),
  getBlogComments: (slug: string) => apiRequest(`/blog/${slug}/comments`),
  submitBlogComment: (slug: string, payload: any) => apiRequest(`/blog/${slug}/comments`, { method: 'POST', body: JSON.stringify(payload) }),

  submitContactMessage: (payload: any) => apiRequest('/contact', { method: 'POST', body: JSON.stringify(payload) }),

  // Interview Packs
  getInterviewPacks: (filters?: { q?: string; page?: number; guest_preferences?: string }) => {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, val]) => {
        if (val !== undefined && val !== null) {
          params.append(key, String(val));
        }
      });
    }
    const qs = params.toString();
    return apiRequest(`/interview-packs${qs ? `?${qs}` : ''}`);
  },
  getInterviewPack: (slug: string) => apiRequest(`/interview-packs/${slug}`),
  getRelatedInterviewPacks: (slug: string) => apiRequest(`/interview-packs/${slug}/related`),

  // Categories
  getCategories: (filters: { type?: string; per_page?: number | string; search?: string } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== '' && val !== null) {
        params.set(key, String(val));
      }
    });
    const qs = params.toString();
    return apiRequest(`/categories${qs ? `?${qs}` : ''}`);
  },

  getLocations: () => apiRequest('/locations'),
  getCompanies: (limit: number = 4) => apiRequest(`/companies?limit=${limit}`),

  // Destinations & Affiliates (Phase 7)
  getDestinations: (filters: { search?: string; category_id?: number | string; cost_of_living?: string; cost_min?: number; cost_max?: number; page?: number; per_page?: number } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== '' && val !== null) {
        params.set(key, String(val));
      }
    });
    const qs = params.toString();
    return apiRequest(`/destinations${qs ? `?${qs}` : ''}`);
  },

  getDestination: (slug: string) => apiRequest(`/destinations/${slug}`),


  getAffiliates: (filters: { destination_id?: number | string; type?: string; page?: number } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== '' && val !== null) {
        params.set(key, String(val));
      }
    });
    const qs = params.toString();
    return apiRequest(`/affiliates${qs ? `?${qs}` : ''}`);
  },

  getResumeTemplates: () => apiRequest('/resume-templates'),
  getResumeTemplate: (id: number) => apiRequest(`/resume-templates/${id}`),

  submitAdvertRequest: (data: { name: string; company_name?: string; email: string; phone_number?: string; message: string }) => {
    return apiRequest('/advert-requests', { method: 'POST', body: JSON.stringify(data) });
  },

  // Returns up to 6 currently-active homepage-featured jobs
  getFeaturedJobs: () => apiRequest('/jobs/featured'),
  getFeaturedGroupedJobs: () => apiRequest('/jobs/featured-grouped'),
  getLatestGroupedJobs: () => apiRequest('/jobs/latest-grouped'),
  getPinnedJobs: () => apiRequest('/jobs/pinned'),


  // Returns a live advert booking for the given placement (or null → house ad fallback)
  // Location endpoints
  getCountries: () => apiRequest('/countries'),
  getStatesByCountry: (countryId: number) => apiRequest(`/countries/${countryId}/states`),
  getCitiesByState: (stateId: number) => apiRequest(`/states/${stateId}/cities`),

  getActiveAdvert: (placement: string) => apiRequest(`/adverts/active?placement=${encodeURIComponent(placement)}`),

  // Returns all active testimonials
  getTestimonials: () => apiRequest('/testimonials'),

  // Returns all active advert slots with pricing for the /advertise page
  getAdvertSlots: () => apiRequest('/advert-slots'),

  // Returns all advert bookings belonging to the authenticated candidate or employer
  getUserAdvertBookings: () => apiRequest('/advert-bookings/my-bookings'),
};

// --- Analytics Tracking API ---
export const analyticsApi = {
  trackPageview: (data: any) =>
    apiRequest('/analytics/pageview', { method: 'POST', body: JSON.stringify(data) }),
  authBroadcasting: (data: any) =>
    apiRequest('/analytics/broadcasting/auth', { method: 'POST', body: JSON.stringify(data) }),
};

// --- Candidate API (Phase 10) ---
export const candidateApi = {
  getDashboardStats: () => apiRequest('/candidate/dashboard'),
  getApplications: (page: number = 1, stage?: string) => {
    let url = `/candidate/applications?page=${page}`;
    if (stage) url += `&stage=${stage}`;
    return apiRequest(url);
  },
  getApplication: (id: number) => apiRequest(`/candidate/applications/${id}`),
  getApplicationTimeline: (id: number) => apiRequest(`/candidate/applications/${id}/timeline`),
  submitApplication: (data: { job_posting_id: number; resume_id?: number | null; cover_letter?: string }) =>
    apiRequest('/candidate/applications', { method: 'POST', body: JSON.stringify(data) }),
  withdrawApplication: (id: number) => apiRequest(`/candidate/applications/${id}`, { method: 'DELETE' }),

  // Resumes for application picker
  getMyResumes: () => apiRequest(`/resume?t=${Date.now()}`),
  saveResume: (data: object) => apiRequest(`/resume/save`, { method: 'POST', body: JSON.stringify(data) }),
  deleteResume: (id: number) => apiRequest(`/resume/${id}`, { method: 'DELETE' }),
  getResumeStatus: (id: number) => apiRequest(`/resume/${id}/status`),
  parseResume: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest('/resume/parse', {
      method: 'POST',
      body: formData,
    });
  },

  // Saved Jobs (Phase 10 Add-on)
  getSavedJobs: () => apiRequest('/candidate/saved-jobs'),
  toggleSaveJob: (jobPostingId: number) =>
    apiRequest('/candidate/saved-jobs', { method: 'POST', body: JSON.stringify({ job_posting_id: jobPostingId }) }),
  checkJobSaved: (jobPostingId: number) =>
    apiRequest(`/candidate/saved-jobs/${jobPostingId}/check`),

  // Attempts
  startAttempt: (data: { application_id: number, assessment_id: number }) => apiRequest('/candidate/attempts', { method: 'POST', body: JSON.stringify(data) }),
  getAttempt: (id: number) => apiRequest(`/candidate/attempts/${id}?t=${Date.now()}`),
  submitAttempt: (id: number, answers: any) => apiRequest(`/candidate/attempts/${id}/submit`, { method: 'POST', body: JSON.stringify({ answers }) }),
  saveAnswer: (attemptId: number, questionId: number, answer: any) => apiRequest(`/candidate/attempts/${attemptId}/answer`, { method: 'PATCH', body: JSON.stringify({ question_id: questionId, answer }) }),
  runCode: (attemptId: number, data: { question_id: number; code: string; language: string; test_case_id?: number; custom_input?: string }) =>
    apiRequest(`/candidate/attempts/${attemptId}/run-code`, { method: 'POST', body: JSON.stringify(data) }),

  // Proctoring
  uploadSnapshot: (applicationId: number, attemptId: number, data: FormData) =>
    apiRequest(`/candidate/applications/${applicationId}/attempt/${attemptId}/proctor/snapshot`, { method: 'POST', body: data }),
  uploadVideoChunk: (applicationId: number, attemptId: number, data: FormData) =>
    apiRequest(`/candidate/applications/${applicationId}/attempt/${attemptId}/proctor/chunk`, { method: 'POST', body: data }),
  logProctoringEvent: (applicationId: number, attemptId: number, data: { event_type: string, metadata?: any }) =>
    apiRequest(`/candidate/applications/${applicationId}/attempt/${attemptId}/proctor/event`, { method: 'POST', body: JSON.stringify(data) }),

  // Assessment Errors
  submitAssessmentError: (data: { assessment_id: number; question_id?: number | null; message: string }) =>
    apiRequest('/candidate/assessment-errors', { method: 'POST', body: JSON.stringify(data) }),

  // Interview Preparation Hub
  getPrepAssessments: (filters: { page?: number; search?: string; category?: string; per_page?: number } = {}) => {
    const params = new URLSearchParams();
    if (filters.page) params.set('page', String(filters.page));
    if (filters.search) params.set('search', filters.search);
    if (filters.category) params.set('category', filters.category);
    if (filters.per_page) params.set('per_page', String(filters.per_page));
    const qs = params.toString();
    return apiRequest(`/candidate/prep-assessments${qs ? `?${qs}` : ''}`);
  },
  getPrepAssessment: (id: number) => apiRequest(`/candidate/prep-assessments/${id}`),
  startPrepAttempt: (id: number) => apiRequest(`/candidate/prep-assessments/${id}/start`, { method: 'POST' }),
  getPrepAttemptHistory: () => apiRequest('/candidate/prep-attempts/history'),
  getPrepAttempt: (id: number) => apiRequest(`/candidate/prep-attempts/${id}?t=${Date.now()}`),
  savePrepAnswer: (attemptId: number, questionId: number, answer: any) =>
    apiRequest(`/candidate/prep-attempts/${attemptId}/answer`, { method: 'PATCH', body: JSON.stringify({ question_id: questionId, answer }) }),
  submitPrepAttempt: (attemptId: number, answers: any) =>
    apiRequest(`/candidate/prep-attempts/${attemptId}/submit`, { method: 'POST', body: JSON.stringify({ answers }) }),

  // Personal Application Tracker
  getTrackerStats: () => apiRequest('/candidate/tracker/stats'),
  getTrackedApplications: (page: number = 1, status?: string, source?: string, search?: string) => {
    const params = new URLSearchParams();
    params.set('page', String(page));
    if (status && status !== 'all') params.set('status', status);
    if (source && source !== 'all') params.set('source', source);
    if (search) params.set('search', search);
    return apiRequest(`/candidate/tracker?${params.toString()}`);
  },
  createTrackedApplication: (data: any) =>
    apiRequest('/candidate/tracker', { method: 'POST', body: JSON.stringify(data) }),
  updateTrackedApplication: (id: number, data: any) =>
    apiRequest(`/candidate/tracker/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTrackedApplication: (id: number) =>
    apiRequest(`/candidate/tracker/${id}`, { method: 'DELETE' }),
  exportTrackedApplications: async () => {
    const res = await apiRequest('/candidate/tracker?all=true');
    const list = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);

    const columns = [
      'Company',
      'Position',
      'Application Date',
      'Source',
      'Status',
      'Min Salary',
      'Max Salary',
      'Currency',
      'Follow-Up Date',
      'Notes',
      'Created At'
    ];

    const escapeCsvCell = (val: any) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = list.map((app: any) => {
      const appDate = app.application_date ? String(app.application_date).slice(0, 10) : '';
      const followDate = app.follow_up_date ? String(app.follow_up_date).slice(0, 10) : '';
      const createdAt = app.created_at ? String(app.created_at).slice(0, 19).replace('T', ' ') : '';
      const source = app.source ? String(app.source).replace(/_/g, ' ') : '';
      const status = app.status ? String(app.status).replace(/_/g, ' ') : '';

      return [
        escapeCsvCell(app.company),
        escapeCsvCell(app.position),
        escapeCsvCell(appDate),
        escapeCsvCell(source),
        escapeCsvCell(status),
        escapeCsvCell(app.salary_min ?? ''),
        escapeCsvCell(app.salary_max ?? ''),
        escapeCsvCell(app.salary_currency || 'USD'),
        escapeCsvCell(followDate),
        escapeCsvCell(app.notes ?? ''),
        escapeCsvCell(createdAt)
      ].join(',');
    });

    const csvContent = '\uFEFF' + [columns.map(escapeCsvCell).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const blobUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = blobUrl;
    a.download = `tracked_applications_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(blobUrl);
    document.body.removeChild(a);
  },
};


// --- Admin API ---
export const adminApi = {
  // Analytics
  getAnalytics: () => apiRequest('/admin/analytics/overview'),
  // Lightweight stats endpoint used by admin UI cards
  getStats: () => apiRequest('/admin/analytics/stats'),
  // Real-time online user count from Reverb presence channel
  getOnlineUsers: () => apiRequest('/admin/analytics/online-users'),
  getTopPages: () => apiRequest('/admin/analytics/top-pages'),
  getRecentlyViewedPages: () => apiRequest('/admin/analytics/recently-viewed-pages'),
  getTopPagesBySource: () => apiRequest('/admin/analytics/top-pages-by-source'),
  getPagesBySource: (source: string, page: number = 1) => apiRequest(`/admin/analytics/pages-by-source?source=${encodeURIComponent(source)}&page=${page}`),
  getSourceDailyTraffic: (source: string) => apiRequest(`/admin/analytics/source-daily-traffic?source=${encodeURIComponent(source)}`),
  getPageViewsDetail: (url: string, page: number = 1) => apiRequest(`/admin/analytics/page-views-detail?url=${encodeURIComponent(url)}&page=${page}`),
  getAudienceMetrics: () => apiRequest('/admin/analytics/audience'),
  getRecruitmentAnalytics: () => apiRequest('/admin/analytics/recruitment'),
  getUserAnalytics: () => apiRequest('/admin/analytics/users'),
  getRevenueAnalytics: () => apiRequest('/admin/analytics/revenue'),
  getBlogAnalytics: () => apiRequest('/admin/analytics/blog'),
  getResumeAnalytics: () => apiRequest('/admin/analytics/resume'),
  getGeoAnalytics: () => apiRequest('/admin/analytics/geo'),

  // AI Providers
  getAiProviders: () => apiRequest('/admin/ai-providers'),
  createAiProvider: (data: any) => apiRequest('/admin/ai-providers', { method: 'POST', body: JSON.stringify(data) }),
  updateAiProvider: (id: number, data: any) => apiRequest(`/admin/ai-providers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAiProvider: (id: number) => apiRequest(`/admin/ai-providers/${id}`, { method: 'DELETE' }),

  // Scraping Sources
  getScrapingSources: () => apiRequest('/admin/scraping-sources'),
  createScrapingSource: (data: any) => apiRequest('/admin/scraping-sources', { method: 'POST', body: JSON.stringify(data) }),
  updateScrapingSource: (id: number, data: any) => apiRequest(`/admin/scraping-sources/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteScrapingSource: (id: number) => apiRequest(`/admin/scraping-sources/${id}`, { method: 'DELETE' }),

  // Categories
  getCategories: (filters: { search?: string; type?: string; page?: number; per_page?: number | string } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== '' && val !== null) {
        params.set(key, String(val));
      }
    });
    const qs = params.toString();
    return apiRequest(`/admin/categories${qs ? `?${qs}` : ''}`);
  },
  createCategory: (data: any) => apiRequest('/admin/categories', { method: 'POST', body: JSON.stringify(data) }),
  updateCategory: (id: number, data: any) => apiRequest(`/admin/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCategory: (id: number) => apiRequest(`/admin/categories/${id}`, { method: 'DELETE' }),

  // Authors
  getAuthors: (filters: { q?: string; page?: number; per_page?: number } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== '' && val !== null) {
        params.set(key, String(val));
      }
    });
    const qs = params.toString();
    return apiRequest(`/admin/authors${qs ? `?${qs}` : ''}`);
  },
  getAuthor: (id: number) => apiRequest(`/admin/authors/${id}`),
  createAuthor: (data: any) => {
    const formData = new FormData();
    Object.entries(data).forEach(([key, val]) => {
      if (val !== null && val !== undefined) {
        if (key === 'social_media') {
          formData.append(key, JSON.stringify(val));
        } else {
          formData.append(key, val as any);
        }
      }
    });
    return apiRequest('/admin/authors', { method: 'POST', body: formData });
  },
  updateAuthor: (id: number, data: any) => {
    const formData = new FormData();
    Object.entries(data).forEach(([key, val]) => {
      if (val !== null && val !== undefined) {
        if (key === 'social_media') {
          formData.append(key, JSON.stringify(val));
        } else if (key === 'avatar' && typeof val === 'string') {
          // If avatar is a string (URL), don't append it as file, or omit it if unchanged
          // We can just append it, the backend will ignore if it's not a file
        } else {
          formData.append(key, val as any);
        }
      }
    });
    formData.append('_method', 'PUT');
    return apiRequest(`/admin/authors/${id}`, { method: 'POST', body: formData });
  },
  deleteAuthor: (id: number) => apiRequest(`/admin/authors/${id}`, { method: 'DELETE' }),
  getPendingAuthors: () => apiRequest('/admin/authors/pending'),
  approveAuthor: (id: number) => apiRequest(`/admin/authors/${id}/approve`, { method: 'POST' }),
  verifyAuthorEmail: (id: number) => apiRequest(`/admin/authors/${id}/verify-email`, { method: 'POST' }),
  suspendAuthor: (id: number) => apiRequest(`/admin/authors/${id}/suspend`, { method: 'POST' }),
  unsuspendAuthor: (id: number) => apiRequest(`/admin/authors/${id}/unsuspend`, { method: 'POST' }),

  // Admin Author Topics
  getAdminTopics: (filters: any = {}) => {
    const qs = new URLSearchParams(filters).toString();
    return apiRequest(`/admin/author-topics${qs ? `?${qs}` : ''}`);
  },
  getAdminTopic: (id: number) => apiRequest(`/admin/author-topics/${id}`),
  createAdminTopic: (data: any) => apiRequest('/admin/author-topics', { method: 'POST', body: JSON.stringify(data) }),
  updateAdminTopic: (id: number, data: any) => apiRequest(`/admin/author-topics/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAdminTopic: (id: number) => apiRequest(`/admin/author-topics/${id}`, { method: 'DELETE' }),

  // Admin Content Submissions
  getAdminSubmissions: (filters: any = {}) => {
    const qs = new URLSearchParams(filters).toString();
    return apiRequest(`/admin/content-submissions${qs ? `?${qs}` : ''}`);
  },
  getAdminSubmission: (id: number) => apiRequest(`/admin/content-submissions/${id}`),
  approveSubmission: (id: number) => apiRequest(`/admin/content-submissions/${id}/approve`, { method: 'POST' }),
  rejectSubmission: (id: number, data: { rejection_note: string; can_resubmit: boolean }) =>
    apiRequest(`/admin/content-submissions/${id}/reject`, { method: 'POST', body: JSON.stringify(data) }),

  // Admin Author Payments
  getAdminPayments: () => apiRequest('/admin/author-payments'),
  getAdminPaymentDetail: (authorId: number) => apiRequest(`/admin/author-payments/${authorId}`),
  recordAuthorPayment: (authorId: number, data: { amount: number; payment_channel: string; reference_number?: string; admin_note?: string }) =>
    apiRequest(`/admin/author-payments/${authorId}`, { method: 'POST', body: JSON.stringify(data) }),


  // Blogs
  getBlogs: (filters: { search?: string; category_id?: number | string; status?: string; source_type?: string; sort?: string; page?: number } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== '' && val !== null) {
        params.set(key, String(val));
      }
    });
    const qs = params.toString();
    return apiRequest(`/admin/blogs${qs ? `?${qs}` : ''}`);
  },
  getBlog: (id: number) => apiRequest(`/admin/blogs/${id}`),
  createBlog: (data: any) => {
    const formData = new FormData();
    Object.entries(data).forEach(([key, val]) => {
      if (val !== null && val !== undefined) {
        if (key === 'tags' && Array.isArray(val)) {
          val.forEach((tag: string) => {
            formData.append('tags[]', tag);
          });
        } else {
          // Convert booleans to 1/0 for FormData consistency
          const value = typeof val === 'boolean' ? (val ? '1' : '0') : val;
          formData.append(key, value as any);
        }
      }
    });
    return apiRequest('/admin/blogs', { method: 'POST', body: formData });
  },
  updateBlog: (id: number, data: any) => {
    const formData = new FormData();
    Object.entries(data).forEach(([key, val]) => {
      if (val !== null && val !== undefined) {
        if (key === 'tags' && Array.isArray(val)) {
          val.forEach((tag: string) => {
            formData.append('tags[]', tag);
          });
        } else {
          // Convert booleans to 1/0 for FormData consistency
          const value = typeof val === 'boolean' ? (val ? '1' : '0') : val;
          formData.append(key, value as any);
        }
      }
    });
    // Laravel requires _method="PUT" for multipart/form-data updates via POST
    formData.append('_method', 'PUT');
    return apiRequest(`/admin/blogs/${id}`, { method: 'POST', body: formData });
  },
  fetchAdminBlogsFromApi: (data: { query?: string; tag?: string; pages?: number }) => apiRequest('/admin/blogs/fetch', { method: 'POST', body: JSON.stringify(data) }),
  getBlogSessions: () => apiRequest('/admin/blogs/sessions'),
  deleteBlogSession: (id: number) => apiRequest(`/admin/blogs/sessions/${id}`, { method: 'DELETE' }),
  deleteBlog: (id: number) => apiRequest(`/admin/blogs/${id}`, { method: 'DELETE' }),
  aiRewrite: (data: { content: string; prompt?: string; ai_provider_id?: number }) => apiRequest('/admin/blogs/ai-rewrite', { method: 'POST', body: JSON.stringify(data) }),

  // Blog Comments
  getBlogCommentsAdmin: (filters: { post_id?: number | string; status?: string; page?: number } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== '' && val !== null) {
        params.set(key, String(val));
      }
    });
    const qs = params.toString();
    return apiRequest(`/admin/blog-comments${qs ? `?${qs}` : ''}`);
  },
  approveBlogComment: (id: number) => apiRequest(`/admin/blog-comments/${id}/approve`, { method: 'POST' }),
  deleteBlogComment: (id: number) => apiRequest(`/admin/blog-comments/${id}`, { method: 'DELETE' }),

  // Contacts & Newsletter
  getContactMessages: (filters: { status?: string; page?: number } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== '' && val !== null) {
        params.set(key, String(val));
      }
    });
    const qs = params.toString();
    return apiRequest(`/admin/contacts${qs ? `?${qs}` : ''}`);
  },
  deleteContactMessage: (id: number) => apiRequest(`/admin/contacts/${id}`, { method: 'DELETE' }),

  // Testimonials (Dynamic CMS Testimonials)
  getTestimonialsAdmin: () => apiRequest('/admin/testimonials'),
  createTestimonial: (data: FormData) => apiRequest('/admin/testimonials', { method: 'POST', body: data }),
  updateTestimonial: (id: number, data: FormData) => {
    data.append('_method', 'PUT');
    return apiRequest(`/admin/testimonials/${id}`, { method: 'POST', body: data });
  },
  deleteTestimonial: (id: number) => apiRequest(`/admin/testimonials/${id}`, { method: 'DELETE' }),

  getNewsletterSubscribers: (filters: { status?: string; page?: number } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== '' && val !== null) {
        params.set(key, String(val));
      }
    });
    const qs = params.toString();
    return apiRequest(`/admin/newsletter-subscribers${qs ? `?${qs}` : ''}`);
  },
  deleteNewsletterSubscriber: (id: number) => apiRequest(`/admin/newsletter-subscribers/${id}`, { method: 'DELETE' }),

  // Pricing Plans
  getPricingPlans: () => apiRequest('/admin/pricing-plans'),
  createPricingPlan: (data: any) => apiRequest('/admin/pricing-plans', { method: 'POST', body: JSON.stringify(data) }),
  updatePricingPlan: (id: number, data: any) => apiRequest(`/admin/pricing-plans/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deletePricingPlan: (id: number) => apiRequest(`/admin/pricing-plans/${id}`, { method: 'DELETE' }),

  // Payment Gateways
  getPaymentGateways: () => apiRequest('/admin/payment-gateways'),
  createPaymentGateway: (data: any) => apiRequest('/admin/payment-gateways', { method: 'POST', body: JSON.stringify(data) }),
  updatePaymentGateway: (id: number, data: any) => apiRequest(`/admin/payment-gateways/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deletePaymentGateway: (id: number) => apiRequest(`/admin/payment-gateways/${id}`, { method: 'DELETE' }),

  // Destinations (Phase 7)
  getDestinations: (filters: { search?: string; page?: number; per_page?: number } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== '' && val !== null) {
        params.set(key, String(val));
      }
    });
    const qs = params.toString();
    return apiRequest(`/admin/destinations${qs ? `?${qs}` : ''}`);
  },
  createDestination: (data: any) => {
    const formData = new FormData();
    Object.entries(data).forEach(([key, val]) => {
      if (val !== null && val !== undefined) {
        if (key === 'tags' && Array.isArray(val)) {
          val.forEach((tag: string) => {
            formData.append('tags[]', tag);
          });
        } else if (key === 'sources' && Array.isArray(val)) {
          formData.append('sources', JSON.stringify(val));
        } else {
          const value = typeof val === 'boolean' ? (val ? '1' : '0') : val;
          formData.append(key, value as any);
        }
      }
    });
    return apiRequest('/admin/destinations', { method: 'POST', body: formData });
  },
  updateDestination: (id: number, data: any) => {
    const formData = new FormData();
    Object.entries(data).forEach(([key, val]) => {
      if (val !== null && val !== undefined) {
        if (key === 'tags' && Array.isArray(val)) {
          val.forEach((tag: string) => {
            formData.append('tags[]', tag);
          });
        } else if (key === 'sources' && Array.isArray(val)) {
          formData.append('sources', JSON.stringify(val));
        } else {
          const value = typeof val === 'boolean' ? (val ? '1' : '0') : val;
          formData.append(key, value as any);
        }
      }
    });
    formData.append('_method', 'PUT');
    return apiRequest(`/admin/destinations/${id}`, { method: 'POST', body: formData });
  },
  deleteDestination: (id: number) => apiRequest(`/admin/destinations/${id}`, { method: 'DELETE' }),

  // Affiliates (Phase 7)
  getAffiliates: (filters: { destination_id?: number | string; type?: string; page?: number } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== '' && val !== null) {
        params.set(key, String(val));
      }
    });
    const qs = params.toString();
    return apiRequest(`/admin/affiliates${qs ? `?${qs}` : ''}`);
  },

  getResumeTemplates: () => apiRequest('/admin/resume-templates'),
  getResumeTemplate: (id: number) => apiRequest(`/admin/resume-templates/${id}`),
  createResumeTemplate: (data: any) => {
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (key === 'metadata' && typeof value === 'object') {
          formData.append(key, JSON.stringify(value));
        } else {
          formData.append(key, value as any);
        }
      }
    });
    return apiRequest('/admin/resume-templates', {
      method: 'POST',
      body: formData,
    });
  },
  updateResumeTemplate: (id: number, data: any) => {
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (key === 'metadata' && typeof value === 'object') {
          formData.append(key, JSON.stringify(value));
        } else {
          formData.append(key, value as any);
        }
      }
    });
    // Add spoofing for PUT since we're using FormData for file uploads
    formData.append('_method', 'PUT');
    return apiRequest(`/admin/resume-templates/${id}`, {
      method: 'POST',
      body: formData,
    });
  },
  deleteResumeTemplate: (id: number) => apiRequest(`/admin/resume-templates/${id}`, { method: 'DELETE' }),

  createAffiliate: (data: any) => apiRequest('/admin/affiliates', { method: 'POST', body: JSON.stringify(data) }),
  updateAffiliate: (id: number, data: any) => apiRequest(`/admin/affiliates/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAffiliate: (id: number) => apiRequest(`/admin/affiliates/${id}`, { method: 'DELETE' }),

  // Companies
  searchCompanies: (q: string) => apiRequest(`/admin/companies/search?q=${encodeURIComponent(q)}`),
  getAdminCompanies: (filters: { q?: string; page?: number; per_page?: number } = {}) => {
    const params = new URLSearchParams();
    if (filters.q) params.set('q', filters.q);
    if (filters.page) params.set('page', String(filters.page));
    if (filters.per_page) params.set('per_page', String(filters.per_page));
    const qs = params.toString();
    return apiRequest(`/admin/companies${qs ? `?${qs}` : ''}`);
  },
  createCompany: (data: any) => {
    const formData = new FormData();
    Object.entries(data).forEach(([key, val]) => {
      if (val !== null && val !== undefined) {
        formData.append(key, val as any);
      }
    });
    return apiRequest('/admin/companies', { method: 'POST', body: formData });
  },
  updateCompany: (id: number, data: any) => {
    const formData = new FormData();
    Object.entries(data).forEach(([key, val]) => {
      if (val !== null && val !== undefined) {
        formData.append(key, val as any);
      }
    });
    // Laravel requires _method="PUT" for multipart/form-data updates via POST
    formData.append('_method', 'PUT');
    return apiRequest(`/admin/companies/${id}`, { method: 'POST', body: formData });
  },
  deleteCompany: (id: number) => apiRequest(`/admin/companies/${id}`, { method: 'DELETE' }),

  getCompanyReviewsAdmin: (filters: { search?: string; page?: number } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== '' && val !== null) {
        params.set(key, String(val));
      }
    });
    const qs = params.toString();
    return apiRequest(`/admin/company-reviews${qs ? `?${qs}` : ''}`);
  },
  deleteCompanyReviewAdmin: (id: number) => apiRequest(`/admin/company-reviews/${id}`, { method: 'DELETE' }),

  // Jobs
  getAdminJobs: (filters: { page?: number; category_id?: string | number; q?: string; company_id?: string | number; status?: string; date_from?: string; date_to?: string } = {}) => {
    const params = new URLSearchParams();
    if (filters.page) params.set('page', String(filters.page));
    if (filters.category_id) params.set('category_id', String(filters.category_id));
    if (filters.q) params.set('q', String(filters.q));
    if (filters.company_id) params.set('company_id', String(filters.company_id));
    if (filters.status) params.set('status', filters.status);
    if (filters.date_from) params.set('date_from', filters.date_from);
    if (filters.date_to) params.set('date_to', filters.date_to);
    const qs = params.toString();
    return apiRequest(`/admin/jobs${qs ? `?${qs}` : ''}`);
  },
  createAdminJob: (data: any) => apiRequest('/admin/jobs', { method: 'POST', body: JSON.stringify(data) }),
  updateAdminJob: (id: number, data: any) => apiRequest(`/admin/jobs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAdminJob: (id: number) => apiRequest(`/admin/jobs/${id}`, { method: 'DELETE' }),

  // Interview Packs
  getInterviewPacks: (filters: { search?: string; page?: number; per_page?: number | string } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== '' && val !== null) {
        params.set(key, String(val));
      }
    });
    const qs = params.toString();
    return apiRequest(`/admin/interview-packs${qs ? `?${qs}` : ''}`);
  },
  getInterviewPack: (id: number) => apiRequest(`/admin/interview-packs/${id}`),
  createInterviewPack: (data: any) => apiRequest('/admin/interview-packs', { method: 'POST', body: JSON.stringify(data) }),
  updateInterviewPack: (id: number, data: any) => apiRequest(`/admin/interview-packs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteInterviewPack: (id: number) => apiRequest(`/admin/interview-packs/${id}`, { method: 'DELETE' }),

  getInterviewPackQuestions: (packId: number) => apiRequest(`/admin/interview-packs/${packId}/questions`),
  generateInterviewPackQuestionsAi: (packId: number, data: { count: number; custom_prompt?: string }) => 
    apiRequest(`/admin/interview-packs/${packId}/questions/generate-ai`, { method: 'POST', body: JSON.stringify(data) }),
  createInterviewPackQuestion: (packId: number, data: any) => apiRequest(`/admin/interview-packs/${packId}/questions`, { method: 'POST', body: JSON.stringify(data) }),
  updateInterviewPackQuestion: (packId: number, id: number, data: any) => apiRequest(`/admin/interview-packs/${packId}/questions/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteInterviewPackQuestion: (packId: number, id: number) => apiRequest(`/admin/interview-packs/${packId}/questions/${id}`, { method: 'DELETE' }),

  // Admin Locations
  getAdminCountries: (filters: { q?: string; page?: number } = {}) => {
    const params = new URLSearchParams();
    if (filters.q) params.set('q', filters.q);
    if (filters.page) params.set('page', String(filters.page));
    const qs = params.toString();
    return apiRequest(`/admin/countries${qs ? `?${qs}` : ''}`);
  },
  createAdminCountry: (data: any) => apiRequest('/admin/countries', { method: 'POST', body: JSON.stringify(data) }),
  updateAdminCountry: (id: number, data: any) => apiRequest(`/admin/countries/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAdminCountry: (id: number) => apiRequest(`/admin/countries/${id}`, { method: 'DELETE' }),

  getAdminStates: (filters: { q?: string; page?: number; country_id?: number } = {}) => {
    const params = new URLSearchParams();
    if (filters.q) params.set('q', filters.q);
    if (filters.page) params.set('page', String(filters.page));
    if (filters.country_id) params.set('country_id', String(filters.country_id));
    const qs = params.toString();
    return apiRequest(`/admin/states${qs ? `?${qs}` : ''}`);
  },
  createAdminState: (data: any) => apiRequest('/admin/states', { method: 'POST', body: JSON.stringify(data) }),
  updateAdminState: (id: number, data: any) => apiRequest(`/admin/states/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAdminState: (id: number) => apiRequest(`/admin/states/${id}`, { method: 'DELETE' }),

  getAdminCities: (filters: { q?: string; page?: number; state_id?: number; country_id?: number } = {}) => {
    const params = new URLSearchParams();
    if (filters.q) params.set('q', filters.q);
    if (filters.page) params.set('page', String(filters.page));
    if (filters.state_id) params.set('state_id', String(filters.state_id));
    if (filters.country_id) params.set('country_id', String(filters.country_id));
    const qs = params.toString();
    return apiRequest(`/admin/cities${qs ? `?${qs}` : ''}`);
  },
  createAdminCity: (data: any) => apiRequest('/admin/cities', { method: 'POST', body: JSON.stringify(data) }),
  updateAdminCity: (id: number, data: any) => apiRequest(`/admin/cities/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAdminCity: (id: number) => apiRequest(`/admin/cities/${id}`, { method: 'DELETE' }),

  // Scraping
  getScrapingSessions: (type?: string) => apiRequest(`/admin/scraping-sources/sessions${type ? `?type=${type}` : ''}`),
  deleteScrapingSession: (id: number) => apiRequest(`/admin/scraping-sources/sessions/${id}`, { method: 'DELETE' }),

  triggerScrape: (data: {
    ids?: number[];
    custom_url?: string;
    user_agent?: string;
    extra_headers?: any;
    proxy?: string;
    http_version?: string;
  }) => apiRequest('/admin/scraping-sources/trigger', { method: 'POST', body: JSON.stringify(data) }),

  // Admin Management
  getAdmins: (filters: { q?: string; page?: number; per_page?: number } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== '' && val !== null) {
        params.set(key, String(val));
      }
    });
    const qs = params.toString();
    return apiRequest(`/admin/admins${qs ? `?${qs}` : ''}`);
  },
  createAdmin: (data: any) => apiRequest('/admin/admins', { method: 'POST', body: JSON.stringify(data) }),
  updateAdmin: (id: number, data: any) => apiRequest(`/admin/admins/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAdmin: (id: number) => apiRequest(`/admin/admins/${id}`, { method: 'DELETE' }),
  toggleAdminVerification: (id: number) => apiRequest(`/admin/admins/${id}/toggle-verification`, { method: 'POST' }),
  toggleAdminSuspension: (id: number) => apiRequest(`/admin/admins/${id}/toggle-suspension`, { method: 'POST' }),

  // Candidate Management
  getCandidates: (filters: { q?: string; page?: number; per_page?: number } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== '' && val !== null) {
        params.set(key, String(val));
      }
    });
    const qs = params.toString();
    return apiRequest(`/admin/candidates${qs ? `?${qs}` : ''}`);
  },
  createCandidate: (data: any) => apiRequest('/admin/candidates', { method: 'POST', body: JSON.stringify(data) }),
  updateCandidate: (id: number, data: any) => apiRequest(`/admin/candidates/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCandidate: (id: number) => apiRequest(`/admin/candidates/${id}`, { method: 'DELETE' }),
  toggleCandidateVerification: (id: number) => apiRequest(`/admin/candidates/${id}/toggle-verification`, { method: 'POST' }),
  toggleCandidateSuspension: (id: number) => apiRequest(`/admin/candidates/${id}/toggle-suspension`, { method: 'POST' }),

  // Interviewer Management
  getInterviewers: (filters: { q?: string; page?: number; per_page?: number } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== '' && val !== null) {
        params.set(key, String(val));
      }
    });
    const qs = params.toString();
    return apiRequest(`/admin/interviewers${qs ? `?${qs}` : ''}`);
  },
  updateInterviewer: (id: number, data: any) => apiRequest(`/admin/interviewers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteInterviewer: (id: number) => apiRequest(`/admin/interviewers/${id}`, { method: 'DELETE' }),
  toggleInterviewerVerification: (id: number) => apiRequest(`/admin/interviewers/${id}/toggle-verification`, { method: 'POST' }),
  toggleInterviewerSuspension: (id: number) => apiRequest(`/admin/interviewers/${id}/toggle-suspension`, { method: 'POST' }),

  // Employer Management
  searchEmployers: (q: string) => apiRequest(`/admin/employers/search?q=${encodeURIComponent(q)}`),
  getEmployers: (filters: { q?: string; page?: number; per_page?: number } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== '' && val !== null) {
        params.set(key, String(val));
      }
    });
    const qs = params.toString();
    return apiRequest(`/admin/employers${qs ? `?${qs}` : ''}`);
  },
  createEmployer: (data: any) => apiRequest('/admin/employers', { method: 'POST', body: JSON.stringify(data) }),
  updateEmployer: (id: number, data: any) => apiRequest(`/admin/employers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteEmployer: (id: number) => apiRequest(`/admin/employers/${id}`, { method: 'DELETE' }),
  toggleEmployerVerification: (id: number) => apiRequest(`/admin/employers/${id}/toggle-verification`, { method: 'POST' }),
  toggleEmployerSuspension: (id: number) => apiRequest(`/admin/employers/${id}/toggle-suspension`, { method: 'POST' }),

  // Advert Bookings (Approval & Moderation Workflow)
  getAdvertBookings: (page: number = 1, status?: string) => {
    const params = new URLSearchParams();
    params.set('page', String(page));
    if (status) params.set('status', status);
    return apiRequest(`/admin/advert-bookings?${params.toString()}`);
  },
  approveAdvertBooking: (id: number, data?: { admin_notes?: string }) => {
    return apiRequest(`/admin/advert-bookings/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify(data || {})
    });
  },
  rejectAdvertBooking: (id: number, data?: { admin_notes?: string }) => {
    return apiRequest(`/admin/advert-bookings/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify(data || {})
    });
  },
  deactivateAdvertBooking: (id: number, data?: { admin_notes?: string }) => {
    return apiRequest(`/admin/advert-bookings/${id}/deactivate`, {
      method: 'POST',
      body: JSON.stringify(data || {})
    });
  },
  deleteAdvertBooking: (id: number) => apiRequest(`/admin/advert-bookings/${id}`, { method: 'DELETE' }),

  // Advert Slots
  getAdvertSlots: () => apiRequest('/admin/advert-slots'),
  createAdvertSlot: (data: any) => apiRequest('/admin/advert-slots', { method: 'POST', body: JSON.stringify(data) }),
  updateAdvertSlot: (id: number, data: any) => apiRequest(`/admin/advert-slots/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAdvertSlot: (id: number) => apiRequest(`/admin/advert-slots/${id}`, { method: 'DELETE' }),

  // Settings
  getSettings: () => apiRequest('/admin/settings'),
  updateSettings: (settings: { key: string; value: any }[]) => apiRequest('/admin/settings', { method: 'POST', body: JSON.stringify({ settings }) }),

  // Ad Codes
  getAdCodes: () => apiRequest('/admin/ad-codes'),
  createAdCode: (data: any) => apiRequest('/admin/ad-codes', { method: 'POST', body: JSON.stringify(data) }),
  updateAdCode: (id: number, data: any) => apiRequest(`/admin/ad-codes/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAdCode: (id: number) => apiRequest(`/admin/ad-codes/${id}`, { method: 'DELETE' }),
  toggleAdCode: (id: number) => apiRequest(`/admin/ad-codes/${id}/toggle`, { method: 'POST' }),

  // System Logs
  getLogs: (filters: { level?: string; search?: string; page?: number } = {}) => {
    const params = new URLSearchParams();
    if (filters.level) params.set('level', filters.level);
    if (filters.search) params.set('search', filters.search);
    if (filters.page) params.set('page', String(filters.page));
    return apiRequest(`/admin/logs?${params.toString()}`);
  },
  clearLogs: () => apiRequest('/admin/logs/clear', { method: 'POST' }),

  // Email Campaigns
  getEmailCampaigns: (page = 1) => apiRequest(`/admin/email-campaigns?page=${page}`),
  getEmailCampaign: (id: number) => apiRequest(`/admin/email-campaigns/${id}`),
  createEmailCampaign: (data: any) => apiRequest('/admin/email-campaigns', { method: 'POST', body: JSON.stringify(data) }),
  updateEmailCampaign: (id: number, data: any) => apiRequest(`/admin/email-campaigns/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteEmailCampaign: (id: number) => apiRequest(`/admin/email-campaigns/${id}`, { method: 'DELETE' }),
  sendEmailCampaign: (id: number) => apiRequest(`/admin/email-campaigns/${id}/send`, { method: 'POST' }),
  testEmailCampaign: (data: { email: string; subject: string; html_content: string; format?: string }) => apiRequest('/admin/email-campaigns/test-send', { method: 'POST', body: JSON.stringify(data) }),

  // Company Hunting
  huntCompanies: (data: { keyword: string; pages: number }) =>
    apiRequest('/admin/company-hunting/search', { method: 'POST', body: JSON.stringify(data) }),
  getScrapedCompanies: (filters: { keyword?: string; page?: number } = {}) => {
    const qs = new URLSearchParams();
    if (filters.keyword) qs.set('keyword', filters.keyword);
    if (filters.page) qs.set('page', String(filters.page));
    return apiRequest(`/admin/company-hunting?${qs.toString()}`);
  },
  deleteScrapedCompany: (id: number) =>
    apiRequest(`/admin/company-hunting/${id}`, { method: 'DELETE' }),
  bulkDeleteScrapedCompanies: (ids: number[]) =>
    apiRequest('/admin/company-hunting/bulk-delete', { method: 'DELETE', body: JSON.stringify({ ids }) }),
  sendScrappedCompanyEmail: (data: { ids: number[]; subject: string; body: string }) =>
    apiRequest('/admin/company-hunting/send-email', { method: 'POST', body: JSON.stringify(data) }),
  testSendScrappedCompanyEmail: (data: { email: string; subject: string; body: string }) =>
    apiRequest('/admin/company-hunting/test-send-email', { method: 'POST', body: JSON.stringify(data) }),
  exportScrapedCompanies: (keyword?: string) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : '';
    const qs = keyword ? `?keyword=${encodeURIComponent(keyword)}` : '';
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || '';
    window.open(`${apiUrl}/api/admin/company-hunting/export${qs}`, '_blank');
  },

  // Social Media
  getSocialAccounts: () => apiRequest('/admin/social/accounts'),
  syncSocialAccounts: (platform: string) => apiRequest('/admin/social/sync', { method: 'POST', body: JSON.stringify({ platform }) }),
  saveSocialToken: (platform: string, token: string) => apiRequest('/admin/social/token', { method: 'POST', body: JSON.stringify({ platform, token }) }),
  shareToSocial: (body: FormData) => apiRequest('/admin/social/share', { method: 'POST', body }),
  socialAiRewrite: (data: { content: string; prompt?: string }) => apiRequest('/admin/social/ai-rewrite', { method: 'POST', body: JSON.stringify(data) }),
  getLinkedinConfig: () => apiRequest('/admin/social/linkedin/config'),
  handleLinkedinCallback: (code: string, redirect_uri: string) => apiRequest('/admin/social/linkedin/callback', { method: 'POST', body: JSON.stringify({ code, redirect_uri }) }),
  deleteSocialSchedule: (id: number) => apiRequest(`/admin/social/schedule/${id}`, { method: 'DELETE' }),

  // ATS Pipelines
  getPipelines: () => apiRequest('/admin/pipelines'),
  getPipeline: (id: number) => apiRequest(`/admin/pipelines/${id}`),
  createPipeline: (data: any) => apiRequest('/admin/pipelines', { method: 'POST', body: JSON.stringify(data) }),
  updatePipeline: (id: number, data: any) => apiRequest(`/admin/pipelines/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deletePipeline: (id: number) => apiRequest(`/admin/pipelines/${id}`, { method: 'DELETE' }),
  addPipelineStage: (id: number, data: any) => apiRequest(`/admin/pipelines/${id}/stages`, { method: 'POST', body: JSON.stringify(data) }),
  updatePipelineStage: (id: number, stageId: number, data: any) => apiRequest(`/admin/pipelines/${id}/stages/${stageId}`, { method: 'PUT', body: JSON.stringify(data) }),
  deletePipelineStage: (id: number, stageId: number) => apiRequest(`/admin/pipelines/${id}/stages/${stageId}`, { method: 'DELETE' }),
  reorderPipelineStages: (id: number, stages: any[]) => apiRequest(`/admin/pipelines/${id}/stages-reorder`, { method: 'POST', body: JSON.stringify({ stages }) }),

  // Question Bank
  getQuestionGroups: (params: { page?: number, per_page?: number, search?: string } = {}) => {
    const qs = new URLSearchParams(params as any).toString();
    return apiRequest(`/admin/question-groups${qs ? `?${qs}` : ''}`);
  },
  getQuestionGroup: (id: number) => apiRequest(`/admin/question-groups/${id}`),
  createQuestionGroup: (data: any) => apiRequest('/admin/question-groups', { method: 'POST', body: JSON.stringify(data) }),
  updateQuestionGroup: (id: number, data: any) => apiRequest(`/admin/question-groups/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteQuestionGroup: (id: number) => apiRequest(`/admin/question-groups/${id}`, { method: 'DELETE' }),
  getAssessmentQuestions: (groupId: number, filters: { page?: number, per_page?: number, search?: string, type?: string, difficulty?: string } = {}) => {
    const params = new URLSearchParams({ group_id: String(groupId) });
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== '' && val !== null) {
        params.append(key, String(val));
      }
    });
    return apiRequest(`/admin/assessment-questions?${params.toString()}`);
  },
  getAssessmentQuestionStats: (groupId: number) => apiRequest(`/admin/assessment-questions/stats?group_id=${groupId}`),
  createAssessmentQuestion: (data: any) => apiRequest('/admin/assessment-questions', { method: 'POST', body: JSON.stringify(data) }),
  updateAssessmentQuestion: (id: number, data: any) => apiRequest(`/admin/assessment-questions/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAssessmentQuestion: (id: number) => apiRequest(`/admin/assessment-questions/${id}`, { method: 'DELETE' }),
  aiGenerateAssessmentQuestions: (data: any) => apiRequest('/admin/assessment-questions/ai-generate', { method: 'POST', body: JSON.stringify(data) }),
  importAssessmentQuestions: (data: FormData) => apiRequest('/admin/assessment-questions/import', { method: 'POST', body: data, headers: {} }),

  // Assessment Errors
  getAssessmentErrors: (page: number = 1, status?: string) => {
    const params = new URLSearchParams();
    params.set('page', String(page));
    if (status) params.set('status', status);
    return apiRequest(`/admin/assessment-errors?${params.toString()}`);
  },
  updateAssessmentErrorStatus: (id: number, status: string) =>
    apiRequest(`/admin/assessment-errors/${id}`, { method: 'PUT', body: JSON.stringify({ status }) }),

  // Interview Preparation Hub
  getPrepAssessments: (filters: { search?: string } = {}) => {
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    const qs = params.toString();
    return apiRequest(`/admin/prep-assessments${qs ? `?${qs}` : ''}`);
  },
  getPrepAssessment: (id: number) => apiRequest(`/admin/prep-assessments/${id}`),
  getPrepAssessmentAttempts: (id: number, filters: { page?: number; per_page?: number } = {}) => {
    const params = new URLSearchParams();
    if (filters.page) params.set('page', String(filters.page));
    if (filters.per_page) params.set('per_page', String(filters.per_page));
    const qs = params.toString();
    return apiRequest(`/admin/prep-assessments/${id}/attempts${qs ? `?${qs}` : ''}`);
  },
  createPrepAssessment: (data: any) => apiRequest('/admin/prep-assessments', { method: 'POST', body: JSON.stringify(data) }),
  updatePrepAssessment: (id: number, data: any) => apiRequest(`/admin/prep-assessments/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deletePrepAssessment: (id: number) => apiRequest(`/admin/prep-assessments/${id}`, { method: 'DELETE' }),
};

// --- Employer API ---
export const employerApi = {
  // Jobs
  getJobs: (filters: { page?: number; q?: string; category_id?: string | number; status?: string } = {}) => {
    const params = new URLSearchParams();
    if (filters.page) params.set('page', String(filters.page));
    if (filters.q) params.set('q', filters.q);
    if (filters.category_id) params.set('category_id', String(filters.category_id));
    if (filters.status) params.set('status', filters.status);
    const qs = params.toString();
    return apiRequest(`/employer/jobs${qs ? `?${qs}` : ''}`);
  },
  getJobStats: () => apiRequest('/employer/jobs/stats'),
  getJob: (id: number) => apiRequest(`/employer/jobs/${id}`),
  createJob: (data: any) => apiRequest('/employer/jobs', { method: 'POST', body: JSON.stringify(data) }),
  updateJob: (id: number, data: any) => apiRequest(`/employer/jobs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteJob: (id: number) => apiRequest(`/employer/jobs/${id}`, { method: 'DELETE' }),

  // Companies & Categories for Form
  getCompanies: () => apiRequest('/employer/companies'),
  getCompanyProfile: () => apiRequest('/employer/companies/profile'),
  updateCompanyProfile: (body: any) => apiRequest('/employer/companies/profile', { method: 'POST', body }),
  getCategories: () => apiRequest('/categories'),
  getPricingPlans: () => apiRequest('/employer/pricing-plans'),
  getTransactions: (page: number = 1) => apiRequest(`/employer/transactions?page=${page}`),

  // Payments
  initializePayment: (data: { pricing_plan_id: number; company_id: number; job_posting_id?: number; gateway: string }) =>
    apiRequest('/employer/payments/initialize', { method: 'POST', body: JSON.stringify(data) }),

  // Promotions
  getPromotionPackages: () => apiRequest('/employer/promotions/packages'),
  getActivePromotions: () => apiRequest('/employer/promotions/active'),
  initiatePromotion: (data: { job_posting_id: number; job_promotion_package_id: number; days_purchased: number }) =>
    apiRequest('/employer/promotions/initiate', { method: 'POST', body: JSON.stringify(data) }),
  payPendingTransaction: (data: { transaction_id: number; gateway: string }) =>
    apiRequest('/employer/payments/pay-pending', { method: 'POST', body: JSON.stringify(data) }),

  // Subscription info for the billing page
  getSubscription: () => apiRequest('/employer/subscription'),

  // Pipelines
  getPipelines: () => apiRequest('/employer/pipelines'),
  getPipeline: (id: number) => apiRequest(`/employer/pipelines/${id}`),
  createPipeline: (data: any) => apiRequest('/employer/pipelines', { method: 'POST', body: JSON.stringify(data) }),
  updatePipeline: (id: number, data: any) => apiRequest(`/employer/pipelines/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deletePipeline: (id: number) => apiRequest(`/employer/pipelines/${id}`, { method: 'DELETE' }),
  duplicatePipeline: (id: number) => apiRequest(`/employer/pipelines/${id}/duplicate`, { method: 'POST' }),
  addPipelineStage: (id: number, data: any) => apiRequest(`/employer/pipelines/${id}/stages`, { method: 'POST', body: JSON.stringify(data) }),
  updatePipelineStage: (id: number, stageId: number, data: any) => apiRequest(`/employer/pipelines/${id}/stages/${stageId}`, { method: 'PUT', body: JSON.stringify(data) }),
  deletePipelineStage: (id: number, stageId: number) => apiRequest(`/employer/pipelines/${id}/stages/${stageId}`, { method: 'DELETE' }),
  reorderPipelineStages: (id: number, stages: any[]) => apiRequest(`/employer/pipelines/${id}/stages-reorder`, { method: 'POST', body: JSON.stringify({ stages }) }),

  // Question Bank
  getQuestionGroups: (params: { page?: number, per_page?: number, type?: string, search?: string } = {}) => {
    const qs = new URLSearchParams(params as any).toString();
    return apiRequest(`/employer/question-groups${qs ? `?${qs}` : ''}`);
  },
  getQuestionGroup: (id: number) => apiRequest(`/employer/question-groups/${id}`),
  createQuestionGroup: (data: any) => apiRequest('/employer/question-groups', { method: 'POST', body: JSON.stringify(data) }),
  updateQuestionGroup: (id: number, data: any) => apiRequest(`/employer/question-groups/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteQuestionGroup: (id: number) => apiRequest(`/employer/question-groups/${id}`, { method: 'DELETE' }),
  getAssessmentQuestions: (groupId: number, filters: { page?: number, per_page?: number, search?: string, type?: string, difficulty?: string, status?: string } = {}) => {
    const params = new URLSearchParams({ group_id: String(groupId) });
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== '' && val !== null) {
        params.append(key, String(val));
      }
    });
    return apiRequest(`/employer/assessment-questions?${params.toString()}`);
  },
  getAssessmentQuestionStats: (groupId: number) => apiRequest(`/employer/assessment-questions/stats?group_id=${groupId}`),
  createAssessmentQuestion: (data: any) => apiRequest('/employer/assessment-questions', { method: 'POST', body: JSON.stringify(data) }),
  updateAssessmentQuestion: (id: number, data: any) => apiRequest(`/employer/assessment-questions/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAssessmentQuestion: (id: number) => apiRequest(`/employer/assessment-questions/${id}`, { method: 'DELETE' }),

  // Assessments
  getAssessments: (stageId?: number) => apiRequest(`/employer/assessments${stageId ? `?pipeline_stage_id=${stageId}` : ''}`),
  getAssessment: (id: number) => apiRequest(`/employer/assessments/${id}`),
  createAssessment: (data: any) => apiRequest('/employer/assessments', { method: 'POST', body: JSON.stringify(data) }),
  updateAssessment: (id: number, data: any) => apiRequest(`/employer/assessments/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAssessment: (id: number) => apiRequest(`/employer/assessments/${id}`, { method: 'DELETE' }),

  // ATS / Applications
  getJobApplications: (jobId: number) => apiRequest(`/employer/jobs/${jobId}/applications`),
  getJobActivityLogs: (jobId: number, params?: { page?: number; search?: string; event_type?: string }) => {
    const qs = params ? new URLSearchParams(params as any).toString() : '';
    return apiRequest(`/employer/jobs/${jobId}/activity-logs${qs ? `?${qs}` : ''}`);
  },
  getApplication: (id: number) => apiRequest(`/employer/applications/${id}`),
  updateApplication: (id: number, data: { pipeline_stage_id?: number; employer_notes?: string }) =>
    apiRequest(`/employer/applications/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteApplication: (id: number) =>
    apiRequest(`/employer/applications/${id}`, { method: 'DELETE' }),

  // Candidates Management
  getCandidates: (filters: { search?: string } = {}) => {
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    const qs = params.toString();
    return apiRequest(`/employer/candidates${qs ? `?${qs}` : ''}`);
  },
  createCandidate: (data: any) => apiRequest('/employer/candidates', { method: 'POST', body: JSON.stringify(data) }),
  importCandidates: (data: any) => apiRequest('/employer/candidates/import', { method: 'POST', body: JSON.stringify(data) }),
  deleteCandidate: (id: number) => apiRequest(`/employer/candidates/${id}`, { method: 'DELETE' }),
  // Template & Export are typically handled via direct window.open or fetch as blob, but we can define them if needed.

  // Interviewers
  getInterviewers: () => apiRequest('/employer/interviewers'),
  createInterviewer: (data: any) => apiRequest('/employer/interviewers', { method: 'POST', body: JSON.stringify(data) }),
  updateInterviewer: (id: number, data: any) => apiRequest(`/employer/interviewers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteInterviewer: (id: number) => apiRequest(`/employer/interviewers/${id}`, { method: 'DELETE' }),
  resetInterviewerPassword: (id: number, data: any) => apiRequest(`/employer/interviewers/${id}/reset-password`, { method: 'PATCH', body: JSON.stringify(data) }),

  // Interviews
  getInterviews: () => apiRequest('/employer/interviews'),
  getInterview: (id: number) => apiRequest(`/employer/interviews/${id}`),
  getApplicationInterviews: (jobId: number, appId: number) => apiRequest(`/employer/jobs/${jobId}/applications/${appId}/interviews`),
  scheduleInterview: (jobId: number, appId: number, data: any) => apiRequest(`/employer/jobs/${jobId}/applications/${appId}/interviews`, { method: 'POST', body: JSON.stringify(data) }),
  updateInterview: (jobId: number, appId: number, id: number, data: any) => apiRequest(`/employer/jobs/${jobId}/applications/${appId}/interviews/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  cancelInterview: (jobId: number, appId: number, id: number) => apiRequest(`/employer/jobs/${jobId}/applications/${appId}/interviews/${id}`, { method: 'DELETE' }),
  completeInterview: (jobId: number, appId: number, id: number) => apiRequest(`/employer/jobs/${jobId}/applications/${appId}/interviews/${id}/complete`, { method: 'POST' }),
  resendInterviewReminder: (jobId: number, appId: number, id: number) => apiRequest(`/employer/jobs/${jobId}/applications/${appId}/interviews/${id}/remind`, { method: 'POST' }),

  // Attempts Review
  getAttempts: (filters: { page?: number; search?: string; dateFilter?: string; jobId?: number | string; assessmentId?: number | string } = {}) => {
    const params = new URLSearchParams();
    if (filters.page) params.set('page', String(filters.page));
    if (filters.search) params.set('search', filters.search);
    if (filters.dateFilter && filters.dateFilter !== 'all') params.set('date_filter', filters.dateFilter);
    if (filters.jobId && filters.jobId !== 'all') params.set('job_id', String(filters.jobId));
    if (filters.assessmentId) params.set('assessment_id', String(filters.assessmentId));
    const qs = params.toString();
    return apiRequest(`/employer/attempts${qs ? `?${qs}` : ''}`);
  },
  getAttemptReview: (id: number) => apiRequest(`/employer/attempts/${id}`),
  gradeAttemptAnswer: (attemptId: number, answerId: number, data: { is_correct: boolean, score_awarded: number }) =>
    apiRequest(`/employer/attempts/${attemptId}/answers/${answerId}/grade`, { method: 'POST', body: JSON.stringify(data) }),

  // Proctoring (Phase 5)
  getProctoringStats: (jobId: number) => apiRequest(`/employer/jobs/${jobId}/proctoring`),
  getProctoringMonitor: (attemptId: number) => apiRequest(`/employer/attempts/${attemptId}/proctoring/monitor`),
  forceSubmitAttempt: (attemptId: number) => apiRequest(`/employer/attempts/${attemptId}/proctoring/force-submit`, { method: 'POST' }),
  flagAttempt: (attemptId: number) => apiRequest(`/employer/attempts/${attemptId}/proctoring/flag`, { method: 'POST' }),

  // Application Timeline & Analytics (Phase 8)
  getApplicationTimeline: (id: number) => apiRequest(`/employer/applications/${id}/timeline`),
  getAnalytics: () => apiRequest('/employer/analytics'),

  // Company Followers
  getCompanyFollowers: (page: number = 1, search?: string) => {
    let url = `/employer/followers?page=${page}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    return apiRequest(url);
  },
  scoreCandidateFollower: (candidateId: number, data: { job_posting_id?: number; prompt?: string } = {}) =>
    apiRequest(`/employer/followers/${candidateId}/score`, { method: 'POST', body: JSON.stringify(data) }),

  // API Keys
  getApiKeys: () => apiRequest('/employer/api-keys'),
  createApiKey: (data: { name: string }) => apiRequest('/employer/api-keys', { method: 'POST', body: JSON.stringify(data) }),
  revokeApiKey: (id: number) => apiRequest(`/employer/api-keys/${id}`, { method: 'DELETE' }),
};

// --- Realtime Chat API ---
export const chatApi = {
  getConversations: (options?: RequestInit) =>
    apiRequest('/conversations', options),
  getMessages: (jobId: number, userId: number) =>
    apiRequest(`/messages/${jobId}/${userId}`),
  sendMessage: (data: { receiver_id: number; job_posting_id: number; message: string }) =>
    apiRequest('/messages', { method: 'POST', body: JSON.stringify(data) }),
  deleteMessage: (id: number) =>
    apiRequest(`/messages/${id}`, { method: 'DELETE' }),
  getUnreadCount: () =>
    apiRequest('/messages/unread-count'),
};

// --- Interviewer API (Account = 3) ---
export const portalInterviewerApi = {
  getDashboard: () => apiRequest('/interviewer/dashboard'),
  getJobs: () => apiRequest('/interviewer/jobs'),
  getJob: (id: number) => apiRequest(`/interviewer/jobs/${id}`),
  getJobApplications: (jobId: number) => apiRequest(`/interviewer/jobs/${jobId}/applications`),
  getJobActivityLogs: (jobId: number, params?: { page?: number; search?: string; event_type?: string }) => {
    const qs = params ? new URLSearchParams(params as any).toString() : '';
    return apiRequest(`/interviewer/jobs/${jobId}/activity-logs${qs ? `?${qs}` : ''}`);
  },
  getCandidates: () => apiRequest('/interviewer/candidates'),
  getCandidate: (id: number) => apiRequest(`/interviewer/candidates/${id}`),
  updateCandidateStage: (id: number, stageId: number) => apiRequest(`/interviewer/candidates/${id}/stage`, { method: 'PUT', body: JSON.stringify({ pipeline_stage_id: stageId }) }),
  deleteCandidate: (id: number) => apiRequest(`/interviewer/candidates/${id}`, { method: 'DELETE' }),
  getInterview: (id: number) => apiRequest(`/interviewer/interviews/${id}`),
  updateInterview: (id: number, data: any) => apiRequest(`/interviewer/interviews/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  completeInterview: (id: number) => apiRequest(`/interviewer/interviews/${id}/complete`, { method: 'POST' }),
  resendInterviewReminder: (id: number) => apiRequest(`/interviewer/interviews/${id}/remind`, { method: 'POST' }),
};

// --- Notifications API ---
export const notificationsApi = {
  getNotifications: (page: number = 1) => apiRequest(`/auth/notifications?page=${page}`),
  getUnreadCount: () => apiRequest('/auth/notifications/unread-count'),
  markAsRead: (id: string) => apiRequest(`/auth/notifications/${id}/read`, { method: 'POST' }),
  markAllAsRead: () => apiRequest('/auth/notifications/mark-all-read', { method: 'POST' }),
  clearNotification: (id: string) => apiRequest(`/auth/notifications/${id}`, { method: 'DELETE' }),
  clearAllNotifications: () => apiRequest('/auth/notifications/clear-all', { method: 'DELETE' })
};

// --- Public Jobs API ---
export const publicJobsApi = {
  getJob: (companySlug: string, jobSlug: string) =>
    apiRequest(`/public-jobs/${companySlug}/${jobSlug}`),
  applyToJob: (companySlug: string, jobSlug: string, data: any) =>
    apiRequest(`/public-jobs/${companySlug}/${jobSlug}/apply`, { method: 'POST', body: JSON.stringify(data) })
};

// --- Author Portal API (Account = 4) ---
export const authorPortalApi = {
  register: (data: any) => apiRequest('/author/register', { method: 'POST', body: JSON.stringify(data) }),
  getDashboard: () => apiRequest('/author/dashboard'),
  getProfile: () => apiRequest('/author/profile'),
  updateProfile: (formData: FormData) => apiRequest('/author/profile', { method: 'POST', body: formData }),
  getPaymentInfo: () => apiRequest('/author/payment-info'),
  updatePaymentInfo: (data: any) => apiRequest('/author/payment-info', { method: 'POST', body: JSON.stringify(data) }),
  getTopics: () => apiRequest('/author/topics'),
  selectTopic: (topicId: number) => apiRequest(`/author/topics/${topicId}/select`, { method: 'POST' }),
  getTags: (q?: string) => apiRequest(`/author/tags${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  getSubmissions: () => apiRequest('/author/submissions'),
  getSubmission: (id: number) => apiRequest(`/author/submissions/${id}`),
  getDraft: (topicId: number | string) => apiRequest(`/author/submissions/draft?topic_id=${topicId}`),
  submitContent: (formData: FormData) => apiRequest('/author/submissions', { method: 'POST', body: formData }),
  getAnalytics: () => apiRequest('/author/analytics'),
  getWallet: () => apiRequest('/author/wallet'),
  getWalletTransactions: (params?: { page?: number }) => {
    const qs = params ? new URLSearchParams(params as any).toString() : '';
    return apiRequest(`/author/wallet/transactions${qs ? `?${qs}` : ''}`);
  },
  getPayments: (params?: { page?: number }) => {
    const qs = params ? new URLSearchParams(params as any).toString() : '';
    return apiRequest(`/author/payments${qs ? `?${qs}` : ''}`);
  },
  trackViewEvent: (blogPostId: number, data: { read_seconds: number; scroll_depth: number; visitor_fingerprint: string }) =>
    apiRequest(`/author/posts/${blogPostId}/view-event`, { method: 'POST', body: JSON.stringify(data) }),
};

