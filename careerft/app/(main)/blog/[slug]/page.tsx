import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import BlogClientPage, { BlogPost } from './BlogClientPage';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8300/api';

async function getBlogPost(slug: string): Promise<BlogPost | null> {
  try {
    const res = await fetch(`${API_BASE}/blog/${slug}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPost(slug);

  if (!post) {
    return { title: 'Article Not Found | CareerFlow' };
  }

  const description = post.excerpt || post.content?.replace(/<[^>]*>/g, '').substring(0, 160) || 'Read the latest insights on CareerFlow.';
  const thumbnail = post.image || post.metadata?.thumbnail || `https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?auto=format&fit=crop&q=80&w=1200&sig=${post.id}`;

  return {
    title: `${post.title} | CareerFlow Blog`,
    description,
    openGraph: {
      title: post.title,
      description,
      type: 'article',
      images: [thumbnail],
    },
  };
}

export default async function BlogPostServerPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getBlogPost(slug);

  if (!post) {
    return <BlogClientPage slug={slug} initialPost={null} />;
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt || post.content?.replace(/<[^>]*>/g, '').substring(0, 160),
    image: post.image || post.metadata?.thumbnail,
    datePublished: post.created_at,
    author: {
      '@type': 'Person',
      name: post.author?.name || post.author_name || 'CareerFlow Editorial Team',
      url: post.author?.website || undefined,
      description: post.author?.about || undefined,
    },
    publisher: {
      '@type': 'Organization',
      name: 'CareerFlow',
      logo: {
        '@type': 'ImageObject',
        url: 'https://zuqolab.com/images/hero_woman_transparent.png',
      },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <BlogClientPage slug={slug} initialPost={post} />
    </>
  );
}
