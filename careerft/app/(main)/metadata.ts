import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: {
    default: 'CareerFlow — Trending Jobs & Remote Opportunities',
    template: '%s | CareerFlow',
  },
  description:
    'Discover top-paying remote jobs, niche career opportunities, and expert insights on CareerFlow — the intelligent job board built for modern professionals.',
  keywords: ['remote jobs', 'tech jobs', 'career opportunities', 'job board', 'CareerFlow'],
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://careerflow.app',
    siteName: 'CareerFlow',
    title: 'CareerFlow — Trending Jobs & Remote Opportunities',
    description:
      'Discover top-paying remote jobs, niche career opportunities, and expert insights on CareerFlow.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'CareerFlow Job Board',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CareerFlow — Trending Jobs & Remote Opportunities',
    description: 'Discover top-paying remote jobs, niche career opportunities, and expert insights.',
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};
