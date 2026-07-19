import type { Metadata } from 'next';
import FaqClient from './FaqClient';
import { FAQ_DATA } from './faqData';

export const metadata: Metadata = {
  title: 'Frequently Asked Questions (FAQ) | CareerFlow',
  description:
    'Find answers to common questions about job search, employer postings, AI resume optimization, candidate matching, and billing on CareerFlow.',
};

export default function FaqPage() {
  // Construct JSON-LD schema for FAQPage SEO
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_DATA.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <FaqClient />
    </>
  );
}
