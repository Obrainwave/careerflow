import { NextResponse } from 'next/server';

export const revalidate = 3600;

export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://zuqolab.com';
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8300/api';

  const staticRoutes = [
    { url: `${baseUrl}`, priority: '1.0', changefreq: 'weekly' },
    { url: `${baseUrl}/jobs`, priority: '0.8', changefreq: 'weekly' },
    { url: `${baseUrl}/blog`, priority: '0.8', changefreq: 'weekly' },
    { url: `${baseUrl}/travel`, priority: '0.8', changefreq: 'weekly' },
    { url: `${baseUrl}/companies`, priority: '0.8', changefreq: 'weekly' },
    { url: `${baseUrl}/pricing`, priority: '0.8', changefreq: 'weekly' },
    { url: `${baseUrl}/contact`, priority: '0.8', changefreq: 'weekly' },
    { url: `${baseUrl}/about`, priority: '0.8', changefreq: 'weekly' },
    { url: `${baseUrl}/employers`, priority: '0.8', changefreq: 'weekly' },
  ];

  const staticUrls = staticRoutes.map(r => `  <url>
    <loc>${r.url}</loc>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`);

  let companyUrls: string[] = [];
  try {
    const res = await fetch(`${apiUrl}/sitemap-urls`);
    if (res.ok) {
      const data = await res.json();
      companyUrls = (data.companies || []).map((comp: any) => `  <url>
    <loc>${baseUrl}/companies/${comp.slug}</loc>
    <lastmod>${new Date(comp.updated_at).toISOString()}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.6</priority>
  </url>`);
    }
  } catch (error) {
    console.error('Error generating other sitemap:', error);
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...staticUrls, ...companyUrls].join('\n')}
</urlset>`;

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
    },
  });
}
