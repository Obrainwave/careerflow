import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/share?url=...&title=...&description=...&image=...
 *
 * A lightweight HTML proxy page that embeds Open Graph meta tags from query
 * params and immediately redirects the human visitor to the real page.
 *
 * Why this exists:
 *   Facebook and LinkedIn populate their share dialogs by scraping OG meta
 *   tags from the URL you pass them — they do NOT read URL parameters.
 *   On localhost those scrapers can't reach the page, so the dialog shows
 *   empty content. By routing shares through this endpoint (which is always
 *   server-accessible) with OG tags baked in, the dialog is always populated.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const url         = searchParams.get('url')         ?? '/';
  const title       = searchParams.get('title')       ?? 'CareerFlow';
  const description = searchParams.get('description') ?? 'Discover remote jobs, travel destinations, and career insights.';
  const image       = searchParams.get('image')       ?? 'https://zuqolab.com/og-image.jpg';
  const siteName    = searchParams.get('siteName')    ?? 'CareerFlow';

  // Escape any HTML entities to prevent XSS in meta tag content
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;')
     .replace(/"/g, '&quot;')
     .replace(/</g, '&lt;')
     .replace(/>/g, '&gt;');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>

  <!-- Open Graph (Facebook, LinkedIn, WhatsApp, etc.) -->
  <meta property="og:type"        content="article" />
  <meta property="og:url"         content="${esc(url)}" />
  <meta property="og:title"       content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:image"       content="${esc(image)}" />
  <meta property="og:image:width"  content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:site_name"   content="${esc(siteName)}" />

  <!-- Twitter Card -->
  <meta name="twitter:card"        content="summary_large_image" />
  <meta name="twitter:title"       content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image"       content="${esc(image)}" />

  <!-- Redirect human visitors immediately to the real page -->
  <meta http-equiv="refresh" content="0; url=${esc(url)}" />
  <link rel="canonical" href="${esc(url)}" />
</head>
<body>
  <p>Redirecting to <a href="${esc(url)}">${esc(title)}</a>…</p>
  <script>window.location.replace(${JSON.stringify(url)});</script>
</body>
</html>`;

  return new NextResponse(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      // Cache for 10 minutes so repeated scrapes are fast, but updates still propagate
      'Cache-Control': 'public, max-age=600, stale-while-revalidate=60',
    },
  });
}
