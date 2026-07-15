import { NextResponse } from 'next/server';

export const revalidate = 3600;

export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://zuqolab.com';

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${baseUrl}/sitemap/blogs.xml</loc>
  </sitemap>
  <sitemap>
    <loc>${baseUrl}/sitemap/jobs.xml</loc>
  </sitemap>
  <sitemap>
    <loc>${baseUrl}/sitemap/travels.xml</loc>
  </sitemap>
  <sitemap>
    <loc>${baseUrl}/sitemap/interviews.xml</loc>
  </sitemap>
  <sitemap>
    <loc>${baseUrl}/sitemap/other.xml</loc>
  </sitemap>
</sitemapindex>`;

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
    },
  });
}
