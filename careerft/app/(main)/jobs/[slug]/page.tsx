import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import ApplyButton from '@/app/(main)/jobs/components/ApplyButton';
import { JobDetailAdSlot } from './JobDetailAdSlot';

import { cookies } from 'next/headers';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8300/api';

interface Job {
  id: number;
  title: string;
  slug: string;
  description: string;
  application_type?: 'internal' | 'external';
  external_url?: string;
  has_applied?: boolean;
  location: string;
  salary_metadata: {
    min?: number;
    max?: number;
    currency?: string;
    type?: string;
    period?: string;
  } | null;
  company: {
    description: string; name: string; logo?: string; website?: string; slug: string
  } | null;
  category: { name: string } | null;
  country: { name: string } | null;
  state: { name: string } | null;
  city: { name: string } | null;
  created_at: string;
  updated_at: string;
}

async function getJob(slug: string): Promise<Job | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('cf_token')?.value;

  try {
    const res = await fetch(`${API_BASE}/jobs/${slug}`, {
      cache: 'no-store',
      headers: token ? { 'Authorization': `Bearer ${token}` } : {}
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

async function getPinnedJobs(excludeSlug?: string): Promise<Job[]> {
  try {
    const url = new URL(`${API_BASE}/jobs/pinned`);
    if (excludeSlug) url.searchParams.append('exclude_slug', excludeSlug);

    const res = await fetch(url.toString(), { cache: 'no-store' });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

async function getRelatedJobs(slug: string): Promise<Job[]> {
  try {
    const res = await fetch(`${API_BASE}/jobs/${slug}/related`, { cache: 'no-store' });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const job = await getJob(slug);

  if (!job) {
    return { title: 'Job Not Found | CareerFlow' };
  }

  const location = job?.location ?? 'Remote';
  const description = job.description.replace(/<[^>]*>/g, '').substring(0, 160);

  return {
    title: `${job.title} at ${job.company?.name ?? 'Company'} | CareerFlow`,
    description,
    openGraph: {
      title: `${job.title} — ${job.company?.name}`,
      description,
      type: 'article',
    },
  };
}

function buildJsonLd(job: Job): string {
  const baseSalary =
    job.salary_metadata?.min || job.salary_metadata?.max
      ? {
        '@type': 'MonetaryAmount',
        currency: job.salary_metadata?.currency ?? 'USD',
        value: {
          '@type': 'QuantitativeValue',
          minValue: job.salary_metadata?.min,
          maxValue: job.salary_metadata?.max,
          unitText: 'YEAR',
        },
      }
      : undefined;

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.title,
    description: job.description.replace(/<[^>]*>/g, ''),
    datePosted: job.created_at,
    validThrough: new Date(new Date(job.created_at).getTime() + 60 * 24 * 60 * 60 * 1000).toISOString(),
    employmentType: (job.salary_metadata?.type ?? 'FULL_TIME').toUpperCase().replace('-', '_'),
    jobLocation: {
      '@type': 'Place',
      address: job?.location ?? 'Remote',
    },
    hiringOrganization: {
      '@type': 'Organization',
      name: job.company?.name ?? 'Unknown',
      sameAs: job.company?.website,
    },
    ...(baseSalary ? { baseSalary } : {}),
  };

  return JSON.stringify(schema);
}

import { formatSalary, getImageUrl } from '@/lib/util';

import Link from 'next/link';
import ShareButtons from '@/app/components/ShareButtons';
import { LiveAdvertBanner } from '@/app/(main)/components/Cards';
import MobileRelatedJobsDrawer from '@/app/(main)/jobs/components/MobileRelatedJobsDrawer';
import JobAdPlaceholder from '@/app/(main)/jobs/components/JobAdPlaceholder';
import ResumePromoCard from '@/app/(main)/jobs/components/ResumePromoCard';
import AdminContactReveal from '@/app/(main)/jobs/components/AdminContactReveal';
import { Briefcase, MapPin, DollarSign, Calendar, Star, Zap } from 'lucide-react';
import { Children } from 'react';
import GuestTracker from '@/app/(main)/components/GuestTracker';

// Add import for AdSlot
import AdSlot from '../../components/AdSlot';

export default async function JobDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [job, pinnedJobs, relatedJobs, user] = await Promise.all([
    getJob(slug),
    getPinnedJobs(slug),
    getRelatedJobs(slug),
    getCurrentUser()
  ]);

  if (!job) notFound();

  // Exclude current job from related and pinned lists to avoid showing the same job as "related"
  const displayPinned = pinnedJobs.filter(pj => pj.id !== job.id);
  const displayRelated = relatedJobs.filter(rj => rj.id !== job.id);

  const postedDate = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric' }).format(
    new Date(job.created_at)
  );

  return (
    <>
      <GuestTracker jobTitle={job.title} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: buildJsonLd(job) }}
      />

      {/* <div className="w-full">
        <AdSlot page="job_details" position="below_header" className="max-w-[1440px] mx-auto px-4 mt-4" />
      </div> */}

      <div className="max-w-[1440px] mx-auto px-0 lg:px-8 py-0 lg:py-6 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-6 pb-20 lg:pb-8">

        {/* Mobile Discovery Bar (only visible on mobile) */}
        <MobileRelatedJobsDrawer
          pinnedJobs={displayPinned}
          relatedJobs={displayRelated}
        />

        {/* Left Sidebar: Pinned Jobs */}
        <aside className="hidden lg:block lg:col-span-3 space-y-3">
          <div className="sticky top-24 space-y-1">
            <div className="flex items-center gap-2 mb-4">
              <Star className="text-yellow-500 fill-yellow-500" size={20} />
              <h3 className="font-black text-sm uppercase tracking-widest text-primary">Featured Jobs</h3>
            </div>

            {pinnedJobs.length > 0 ? (
              pinnedJobs.map(pj => (
                <Link
                  key={pj.id}
                  href={`/jobs/${pj.slug}`}
                  className="block p-4 rounded-xl border border-secondary/40 bg-white hover:border-secondary hover:shadow-xl transition-all group"
                >
                  <div className="flex items-center gap-3 mb-3">
                    {pj.company?.logo ? (
                      <img src={getImageUrl(pj.company.logo)} className="w-8 h-8 rounded-lg object-cover" />
                    ) : (
                      <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-xs">
                        {(pj.company?.name ?? 'C')[0]}
                      </div>
                    )}
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">{pj.title}</h4>
                      <p className="text-[10px] text-slate-500 font-medium">{pj.company?.name}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-bold">
                    <span className="text-blue-600">{pj?.location || 'Remote'}</span>
                    <span className="text-slate-400">{formatSalary(pj.salary_metadata)}</span>
                  </div>
                </Link>
              ))
            ) : (
              <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                <p className="text-xs text-slate-400 font-medium italic">No pinned jobs available</p>
              </div>
            )}

            {/* Promo Card */}
            <ResumePromoCard />
          </div>
        </aside>

        {/* Middle Column: Job Details */}
        <main className="lg:col-span-6 space-y-4">
          <AdSlot page="job_details" position="in_feed" />
          <article className="space-y-4">
            {/* Header Card */}
            <div
              className="rounded-[1rem] px-5 md:px-8 border shadow-sm"
              style={{ background: 'var(--admin-card-bg)', borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)' }}
            >
              {/* Company + Category pill */}
              <div className="flex items-center flex-col md:flex-row md:justify-between mb-6">
                {job.company ? (
                  <Link href={`/companies/${job.company.slug}`} className="flex items-center gap-3 hover:opacity-80 transition-opacity">
                    {job.company.logo ? (
                      <img src={getImageUrl(job.company.logo)} alt={job.company.name} className="w-14 h-14 rounded-xl object-cover border border-secondary" />
                    ) : (
                      <div
                        className="w-14 h-14 rounded-xl flex items-center justify-center text-white font-bold text-2xl"
                        style={{ background: 'var(--accent)' }}
                      >
                        {job.company.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-bold text-secondary">{job.company.name}</p>
                      <p className="text-xs mt-0.5" style={{ color: 'color-mix(in srgb, var(--primary) 40%, transparent)' }}>
                        {job.category?.name}
                      </p>
                    </div>
                  </Link>
                ) : (
                  <div className="flex items-center gap-3">
                    <div
                      className="w-14 h-14 rounded-xl flex items-center justify-center text-white font-bold text-2xl"
                      style={{ background: 'var(--accent)' }}
                    >
                      C
                    </div>
                    <div>
                      <p className="text-sm font-bold" style={{ color: 'var(--secondary)' }}>Unknown Company</p>
                      <p className="text-xs mt-0.5" style={{ color: 'color-mix(in srgb, var(--primary) 40%, transparent)' }}>
                        {job.category?.name}
                      </p>
                    </div>
                  </div>
                )}
                <span
                  className="mt-3 md:mt-0 px-3 py-1.5 w-full md:w-auto text-center rounded-xl text-[10px] font-bold uppercase tracking-wider"
                  style={{ background: 'color-mix(in srgb, var(--accent) 12%, transparent)', color: 'var(--accent)' }}
                >
                  Hiring
                </span>
              </div>

              <h1 className="text-xl md:text-2xl font-bold tracking-tight mb-4" style={{ color: 'var(--primary)' }}>
                {job.title}
              </h1>

              {/* Meta chips */}
              <div className="flex flex-wrap gap-2 mb-8">
                {[
                  { label: job?.location ?? 'Remote', icon: '📍', id: 'location' },
                  { label: job.salary_metadata?.type ?? 'Full-time', icon: '🕒', id: 'type' },
                  { label: job?.country ? `${job.country.name} ${job?.state?.name ? `, ${job.state.name}` : ''} ${job?.city?.name ? `, ${job.city.name}` : ''}` : '', icon: '🌍', id: 'country' },
                  { label: formatSalary(job.salary_metadata), icon: '💰', id: 'salary' },
                  { label: `Posted ${postedDate}`, icon: '📅', id: 'date' },
                ].map(({ label, icon, id }) =>
                  id === 'country' && label !== '' ? (
                    <div
                      key={label}
                      className={`flex items-center gap-1 px-3 md:px-4 py-1 rounded-xl capitalize text-sm font-semibold bg-blue-50 text-blue-600`}
                    >
                      <span>{icon}</span>
                      {label}
                    </div>
                  ) : (
                    id !== 'country' && (
                      <div
                        key={label}
                        className={`flex items-center gap-1 px-3 md:px-4 py-1 rounded-xl capitalize text-sm font-semibold ${id === 'salary' ? 'bg-green-50 text-green-600' : id === 'date' ? 'bg-slate-50 text-slate-400' : 'bg-blue-50 text-blue-600'}`}
                      >
                        <span>{icon}</span>
                        {label}
                      </div>
                    )
                  ))}
              </div>

              {/* Unified Apply & Bookmark Buttons */}
              <ApplyButton job={job} user={user} />
            </div>

            {/* Description Card */}
            <div
              className="rounded-[1rem] p-5 md:p-8 border shadow-sm"
              style={{ background: 'var(--admin-card-bg)', borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)' }}
            >
              <h2 className="text-lg font-bold mb-6" style={{ color: 'var(--primary)' }}>Job Description</h2>
              <div
                className="prose prose-slate max-w-none !text-md md:!text-lg leading-relaxed"
                style={{ color: 'color-mix(in srgb, var(--primary) 75%, transparent)' }}
                dangerouslySetInnerHTML={{ __html: job.description }}
              />
              {/* Admin Contact Reveal Section */}
              {(job as any).has_admin_contact && (
                <AdminContactReveal job={job} user={user} />
              )}
              {/* Unified Apply & Bookmark Buttons */}
              {/* <ApplyButton job={job} user={user} /> */}
              <ShareButtons title={job.title} type="job" image={job.company?.logo} />
            </div>

            {/* In-Job Details Banner Placement */}
            <LiveAdvertBanner placement="injob-details" fallbackSlot="injob-details" />

            {/* About the Company */}
            {job.company && (
              <div
                className="rounded-[1rem] p-5 md:p-8 border shadow-sm"
                style={{ background: 'var(--admin-card-bg)', borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)' }}
              >
                <h2 className="text-lg font-bold mb-4" style={{ color: 'var(--primary)' }}>
                  About{' '}
                  <Link
                    href={`/companies/${job.company.slug}`}
                    className="hover:underline"
                    style={{ color: 'var(--secondary)' }}
                  >
                    {job.company.name}
                  </Link>
                </h2>
                <div
                  className='font-normal prose prose-slate max-w-none prose-sm'
                  dangerouslySetInnerHTML={{ __html: job.company.description }}
                />
                {job.company.website && (
                  <a
                    href={job.company.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-bold hover:underline"
                    style={{ color: 'var(--secondary)' }}
                  >
                    {job.company.website} →
                  </a>
                )}
              </div>
            )}
          </article>
        </main>

        {/* Right Sidebar: Ads & Related Jobs */}
        <aside className="hidden lg:block lg:col-span-3 space-y-4">
          <div className="sticky top-24 space-y-4">
            {/* Related Jobs */}
            <div className="space-y-1">
              <div className="flex items-center gap-2 mb-4">
                <Briefcase className="text-blue-600" size={20} />
                <h3 className="font-black text-xs md:text-sm uppercase tracking-widest text-primary">Related Jobs</h3>
              </div>

              {displayRelated.length > 0 ? (
                displayRelated.map(rj => (
                  <Link
                    key={rj.id}
                    href={`/jobs/${rj.slug}`}
                    className="flex items-start gap-4 p-4 rounded-2xl border border-slate-200 bg-white hover:border-blue-500 hover:shadow-lg transition-all group"
                  >
                    {rj.company?.logo ? (
                      <img src={getImageUrl(rj.company.logo)} className="w-10 h-10 rounded-xl object-cover" />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 font-bold">
                        {(rj.company?.name ?? 'C')[0]}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors truncate">{rj.title}</h4>
                      <p className="text-xs text-slate-500 font-medium truncate">{rj.company?.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] font-black text-blue-600">{rj?.location || 'Remote'}</span>
                      </div>
                    </div>
                  </Link>
                ))
              ) : (
                <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  <p className="text-xs text-slate-400 font-medium italic">No related jobs found</p>
                </div>
              )}
            </div>

            {/* Ads Placeholder */}
            <AdSlot page="job_details" position="right_sidebar" className="mb-4" />
            <JobAdPlaceholder />
          </div>
        </aside>

      </div>

      <div className="w-full">
        <AdSlot page="job_details" position="above_footer" className="max-w-[1440px] mx-auto px-4 mb-8" />
      </div>
    </>
  );
}
