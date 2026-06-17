import { NextResponse } from 'next/server';

export const revalidate = 3600;

export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://zuqolab.com';
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8300/api';

  try {
    const res = await fetch(`${apiUrl}/sitemap-urls`);
    if (res.ok) {
      const data = await res.json();
      const urls: string[] = (data.destinations || []).map((dest: any) => `  <url>
    <loc>${baseUrl}/travel/${dest.slug}</loc>
    <lastmod>${new Date(dest.updated_at).toISOString()}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>`);

      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;
      return new NextResponse(xml, {
        headers: {
          'Content-Type': 'application/xml',
          'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
        },
      });
    }
  } catch (error) {
    console.error('Error generating travels sitemap:', error);
  }

  return new NextResponse(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>`, {
    headers: { 'Content-Type': 'application/xml' },
  });
}
