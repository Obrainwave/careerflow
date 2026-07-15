import React from 'react';
import { Metadata, ResolvingMetadata } from 'next';
import Link from 'next/link';
import { ChevronRight, Clock, Eye, List, ArrowRight } from 'lucide-react';
import InterviewPackDetailClient from './InterviewPackDetailClient';
import { notFound } from 'next/navigation';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8300/api';

async function getInterviewPack(slug: string) {
  try {
    const res = await fetch(`${API_BASE}/interview-packs/${slug}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

async function getRelatedInterviewPacks(slug: string) {
  try {
    const res = await fetch(`${API_BASE}/interview-packs/${slug}/related`, { cache: 'no-store' });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
  parent: ResolvingMetadata
): Promise<Metadata> {
  const { slug } = await params;
  const pack = await getInterviewPack(slug);

  if (!pack) {
    return {
      title: 'Interview Pack Not Found',
    };
  }

  return {
    title: pack.meta_title || `${pack.title} | CareerFlow`,
    description: pack.meta_description || pack.description || `Expert-curated interview questions and answers for ${pack.title}.`,
  };
}

export default async function InterviewPackPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const pack = await getInterviewPack(slug);
  const relatedPacks = await getRelatedInterviewPacks(slug);

  if (!pack) {
    notFound();
  }

  // Generate FAQ Schema JSON-LD
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": pack.questions?.map((q: any) => ({
      "@type": "Question",
      "name": q.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": q.expected_response
      }
    })) || []
  };

  return (
    <div className="max-w-[1440px] mx-auto px-2 sm:px-3 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-6 flex-wrap">
        <Link href="/" className="hover:text-secondary transition-colors">Home</Link>
        <ChevronRight size={10} strokeWidth={3} className="text-slate-300" />
        <Link href="/interviews" className="hover:text-secondary transition-colors">Interview Hub</Link>
        <ChevronRight size={10} strokeWidth={3} className="text-slate-300" />
        <span className="text-slate-600">{pack.title}</span>
      </div>

      <div className="flex flex-col lg:flex-row gap-12">
        {/* Main Content */}
        <div className="flex-1 min-w-0 space-y-6">
          {/* Hero */}
          <div>
            <h1 className="text-2xl md:text-4xl font-black tracking-tight text-[#071275] mb-4 leading-[1.1]">
              {pack.title}
            </h1>
            {pack.description && (
              <p className="text-base md:text-lg text-slate-500 font-medium leading-relaxed mb-6">
                {pack.description}
              </p>
            )}

            <div className="flex items-center gap-1 md:gap-3">
              <div className="flex items-center gap-1 md:gap-1.5 text-[9px] md:text-[11px] font-bold md:uppercase tracking-wider text-[#071275] bg-[#071275]/5 px-2 md:px-3 py-1.5 rounded-xl border border-[#071275]/10">
                <List size={14} className="text-[#071275]" />
                {pack.questions?.length || 0} Questions
              </div>
              {pack.estimated_read_time && (
                <div className="flex items-center gap-1 md:gap-1.5 text-[9px] md:text-[11px] font-bold md:uppercase tracking-wider text-slate-500 bg-slate-50 px-2 md:px-3 py-1.5 rounded-xl border border-slate-100">
                  <Clock size={14} className="text-slate-400" />
                  {pack.estimated_read_time} Min Read
                </div>
              )}
              <div className="flex items-center gap-1 md:gap-1.5 text-[9px] md:text-[11px] font-bold md:uppercase tracking-wider text-slate-500 bg-slate-50 px-2 md:px-3 py-1.5 rounded-xl border border-slate-100">
                <Eye size={14} className="text-slate-400" />
                {(pack.views_count + 1).toLocaleString()} Views
              </div>
            </div>
          </div>

          <InterviewPackDetailClient questions={pack.questions || []} />

          {/* Bottom CTA */}
          <div className="bg-gradient-to-br from-[#071275] to-[#0a1899] rounded-3xl p-6 md:p-12 text-center text-white relative overflow-hidden shadow-xl">
            <div className="absolute inset-0 bg-[url('/noise.svg')] opacity-100 mix-blend-overlay"></div>
            <div className="relative z-10 max-w-2xl mx-auto">
              <h2 className="text-xl md:text-3xl font-black mb-4">Ready for real interview practice?</h2>
              <p className="text-blue-100 font-medium mb-8">
                Take our mock interview assessments and get instant AI feedback on your performance.
              </p>
              <Link
                href="/candidate/interview-prep"
                className="inline-flex items-center gap-2 bg-secondary text-white px-8 py-3 rounded-xl font-black text-[10px] md:text-base uppercase tracking-widest text-sm hover:bg-white hover:text-[#071275] transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-white/20"
              >
                Start Practicing <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-full lg:w-80 shrink-0 space-y-4">
          {/* Related Packs */}
          {relatedPacks && relatedPacks.length > 0 && (
            <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm">
              <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-6 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-secondary"></div>
                Related Packs
              </h3>
              <div className="space-y-4">
                {relatedPacks.map((relatedPack: any) => (
                  <Link
                    key={relatedPack.id}
                    href={`/interviews/${relatedPack.slug}`}
                    className="block group"
                  >
                    <div className="p-4 rounded-2xl bg-slate-50 hover:bg-[#071275]/5 border border-transparent hover:border-[#071275]/10 transition-all">
                      <h4 className="font-bold text-primary group-hover:text-secondary transition-colors mb-2 line-clamp-2 leading-snug">
                        {relatedPack.title}
                      </h4>
                      <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        <span className="flex items-center gap-1"><List size={12} />{relatedPack.questions_count} Questions</span>
                        {relatedPack.estimated_read_time && (
                          <span className="flex items-center gap-1"><Clock size={12} />{relatedPack.estimated_read_time} mins</span>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Internal Links Widget */}
          <div className="bg-slate-50 rounded-3xl border border-slate-100 p-6 shadow-sm">
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-6">Explore More</h3>
            <div className="space-y-3">
              <Link href="/resume-builder" className="flex items-center justify-between p-3 bg-white rounded-xl font-bold text-sm text-slate-600 hover:text-[#071275] hover:shadow-md transition-all">
                Resume Builder <ChevronRight size={16} className="text-slate-400" />
              </Link>
              <Link href="/candidate/interview-prep" className="flex items-center justify-between p-3 bg-white rounded-xl font-bold text-sm text-slate-600 hover:text-[#071275] hover:shadow-md transition-all">
                Practice Assessments <ChevronRight size={16} className="text-slate-400" />
              </Link>
              <Link href="/jobs" className="flex items-center justify-between p-3 bg-white rounded-xl font-bold text-sm text-slate-600 hover:text-[#071275] hover:shadow-md transition-all">
                Browse Jobs <ChevronRight size={16} className="text-slate-400" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
