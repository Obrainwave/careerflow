import { NextResponse } from 'next/server';

export const revalidate = 3600;

export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://zuqolab.com';
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8300/api';

  let packUrls: string[] = [];
  try {
    const res = await fetch(`${apiUrl}/sitemap-urls`);
    if (res.ok) {
      const data = await res.json();
      packUrls = (data.interviewPacks || []).map((pack: any) => `  <url>
    <loc>${baseUrl}/interviews/${pack.slug}</loc>
    <lastmod>${new Date(pack.updated_at).toISOString()}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`);
    }
  } catch (error) {
    console.error('Error generating interviews sitemap:', error);
  }

  // Include the main listing page
  const indexUrl = `  <url>
    <loc>${baseUrl}/interviews</loc>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>`;

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexUrl}
${packUrls.join('\n')}
</urlset>`;

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
    },
  });
}
