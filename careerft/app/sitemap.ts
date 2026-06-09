import { MetadataRoute } from 'next';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://zuqolab.com';
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8300/api';

  // Static routes
  const staticRoutes = [
    '',
    '/jobs',
    '/blog',
    '/travel',
    '/companies',
    '/pricing',
    '/contact',
    '/about',
    '/employers'
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: route === '' ? 1 : 0.8,
  }));

  try {
    const res = await fetch(`${apiUrl}/sitemap-urls`, { next: { revalidate: 3600 } });
    
    if (res.ok) {
      const data = await res.json();
      
      const jobs = (data.jobs || []).map((job: any) => ({
        url: `${baseUrl}/jobs/${job.slug}`,
        lastModified: new Date(job.updated_at),
        changeFrequency: 'daily' as const,
        priority: 0.8,
      }));

      const blogs = (data.blogs || []).map((blog: any) => ({
        url: `${baseUrl}/blog/${blog.slug}`,
        lastModified: new Date(blog.updated_at),
        changeFrequency: 'weekly' as const,
        priority: 0.7,
      }));

      const destinations = (data.destinations || []).map((dest: any) => ({
        url: `${baseUrl}/travel/${dest.slug}`,
        lastModified: new Date(dest.updated_at),
        changeFrequency: 'monthly' as const,
        priority: 0.7,
      }));

      const companies = (data.companies || []).map((comp: any) => ({
        url: `${baseUrl}/companies/${comp.slug}`,
        lastModified: new Date(comp.updated_at),
        changeFrequency: 'weekly' as const,
        priority: 0.6,
      }));

      return [...staticRoutes, ...jobs, ...blogs, ...destinations, ...companies];
    } else {
      console.error('Failed to fetch sitemap URLs. Status:', res.status);
    }
  } catch (error) {
    console.error('Error fetching dynamic sitemap URLs:', error);
  }

  return staticRoutes;
}
