import type { MetadataRoute } from 'next';

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://careerflow.app';
const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8300/api';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/`,       lastModified: new Date(), changeFrequency: 'daily',   priority: 1 },
    { url: `${BASE_URL}/jobs`,   lastModified: new Date(), changeFrequency: 'hourly',  priority: 0.9 },
    { url: `${BASE_URL}/blog`,   lastModified: new Date(), changeFrequency: 'daily',   priority: 0.8 },
    { url: `${BASE_URL}/travel`, lastModified: new Date(), changeFrequency: 'weekly',  priority: 0.7 },
    { url: `${BASE_URL}/resume`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
  ];

  // Dynamic job routes
  let jobRoutes: MetadataRoute.Sitemap = [];
  let blogRoutes: MetadataRoute.Sitemap = [];

  try {
    const [jobsRes, blogsRes] = await Promise.all([
      fetch(`${API_BASE}/jobs?page=1`).then(r => r.json()),
      fetch(`${API_BASE}/blog?page=1`).then(r => r.json()),
    ]);

    jobRoutes = (jobsRes.data ?? []).map((job: any) => ({
      url: `${BASE_URL}/jobs/${job.slug}`,
      lastModified: new Date(job.updated_at),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }));

    blogRoutes = (blogsRes.data ?? []).map((post: any) => ({
      url: `${BASE_URL}/blog/${post.slug}`,
      lastModified: new Date(post.updated_at),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    }));
  } catch {
    // Backend not available during build — return static routes only
  }

  return [...staticRoutes, ...jobRoutes, ...blogRoutes];
}
