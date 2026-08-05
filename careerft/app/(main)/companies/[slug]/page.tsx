import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { Briefcase, Star, Globe, MapPin, Users, ShieldCheck, Phone, User, Mail } from 'lucide-react';
import { getImageUrl } from '@/lib/util';
import { CompanyDetailAdSlotInFeed } from './CompanyDetailAdSlot';
import CompanyReviews from './CompanyReviews';
import FollowButton from './FollowButton';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8300/api';

interface JobPosting {
  id: number;
  title: string;
  slug: string;
  description: string;
  salary?: string;
  salary_metadata?: {
    min?: number;
    max?: number;
    currency?: string;
    location?: string;
    type?: string;
  };
  category?: {
    name: string;
  };
  created_at: string;
}

interface Company {
  id: number;
  name: string;
  slug: string;
  logo?: string;
  website?: string;
  contact_person?: string;
  contact_phone?: string;
  contact_email?: string;
  address?: string;
  description?: string;
  profile_views: number;
  followers_count?: number;
  is_following?: boolean;
  job_postings?: JobPosting[];
  reviews_count?: number;
  reviews_avg_rating?: number;
}

async function getCompanyProfile(slug: string): Promise<Company | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('cf_token')?.value;
    const headers: Record<string, string> = {
      'Accept': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE}/companies/${slug}`, {
      headers,
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export default async function CompanyPublicProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const company = await getCompanyProfile(slug);

  if (!company) {
    notFound();
  }

  const activeJobs = company.job_postings || [];

  return (
    <div className="min-h-screen py-2 px-4 md:px-8 max-w-5xl mx-auto space-y-4">
      <CompanyDetailAdSlotInFeed />
      {/* Back navigation */}
      <Link
        href="/jobs"
        className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-primary transition-colors"
      >
        ← Back to all jobs
      </Link>

      {/* Modern Premium Company Header */}
      <div
        className="relative overflow-hidden rounded-[2rem] p-6 md:p-10 border transition-all"
        style={{
          background: 'var(--admin-card-bg)',
          borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)',
          boxShadow: '0 20px 50px -20px color-mix(in srgb, var(--primary) 6%, transparent)'
        }}
      >
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            {/* Logo container */}
            <div
              className="w-20 h-20 md:w-24 md:h-24 rounded-3xl flex items-center justify-center font-black text-2xl md:text-3xl shrink-0 border border-secondary shadow-md"
              style={{
                background: 'linear-gradient(135deg, var(--secondary) 0%, #3b82f6 100%)',
                color: '#ffffff',
                // borderColor: 'color-mix(in srgb, var(--primary) 10%, transparent)'
              }}
            >
              {company.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={getImageUrl(company.logo)}
                  alt={company.name}
                  className="w-full h-full object-cover rounded-3xl"
                />
              ) : (
                company.name.charAt(0).toUpperCase()
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl md:text-3xl font-black tracking-tight text-primary">
                  {company.name}
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-50 text-blue-600 border border-blue-100">
                  <ShieldCheck size={12} /> Verified Company
                </span>
              </div>

              {company.address && (
                <p className="text-sm font-medium flex items-center gap-1.5" style={{ color: 'color-mix(in srgb, var(--primary) 50%, transparent)' }}>
                  <MapPin size={16} className="text-secondary shrink-0" />
                  {company.address}
                </p>
              )}

              {company.website && (
                <a
                  href={company.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs md:text-sm font-bold text-blue-600 hover:underline block"
                >
                  <Globe size={15} />
                  {company.website.replace(/(^\w+:|^)\/\//, '')}
                </a>
              )}

              <div className="pt-2">
                <FollowButton
                  slug={company.slug}
                  initialFollowersCount={company.followers_count ?? 0}
                  initialIsFollowing={company.is_following ?? false}
                />
              </div>
            </div>
          </div>

          {/* Premium Quick Stats Container */}
          <div className="flex flex-row items-center gap-1 md:gap-3 w-full md:w-auto overflow-x-auto flex-nowrap pb-1 max-w-full custom-scrollbar shrink-0">
            <div
              className="flex-1 md:flex-initial text-center p-3.5 md:p-4 rounded-2xl border min-w-[100px] md:min-w-[110px] shrink-0"
              style={{
                background: 'color-mix(in srgb, var(--primary) 2%, transparent)',
                borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)'
              }}
            >
              <div className="flex justify-center mb-1 text-secondary">
                <Briefcase size={18} />
              </div>
              <h4 className="text-lg md:text-2xl font-black" style={{ color: 'var(--primary)' }}>{activeJobs.length}</h4>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Open Jobs</p>
            </div>

            <div
              className="flex-1 md:flex-initial text-center p-3.5 md:p-4 rounded-2xl border min-w-[100px] md:min-w-[110px] shrink-0"
              style={{
                background: 'color-mix(in srgb, var(--primary) 2%, transparent)',
                borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)'
              }}
            >
              <div className="flex justify-center mb-1 text-pink-500">
                <Users size={18} />
              </div>
              <h4 className="text-lg md:text-2xl font-black" style={{ color: 'var(--primary)' }}>{company.followers_count ?? 0}</h4>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Followers</p>
            </div>

            <div
              className="flex-1 md:flex-initial text-center p-3.5 md:p-4 rounded-2xl border min-w-[100px] md:min-w-[110px] shrink-0"
              style={{
                background: 'color-mix(in srgb, var(--primary) 2%, transparent)',
                borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)'
              }}
            >
              <div className="flex justify-center mb-1 text-amber-500">
                <Star size={18} />
              </div>
              <h4 className="text-lg md:text-2xl font-black" style={{ color: 'var(--primary)' }}>{Number(company.reviews_avg_rating).toFixed(1) || 0}</h4>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Reviews {company.reviews_count ? `(${company.reviews_count})` : '(0)'}</p>
            </div>
          </div>
        </div>

        {/* Ambient top right glow */}
        <div
          className="absolute -top-12 -right-12 w-32 h-32 rounded-full blur-3xl opacity-10 pointer-events-none"
          style={{ background: 'var(--secondary)' }}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Column: About & Description */}
        <div className="lg:col-span-2 space-y-6">
          <div
            className="rounded-[1.5rem] p-6 md:p-8 border space-y-4"
            style={{
              background: 'var(--admin-card-bg)',
              borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)'
            }}
          >
            <h2 className="text-xl md:text-2xl font-black tracking-tight" style={{ color: 'var(--primary)' }}>
              About the Company
            </h2>
            {company.description ? (
              <div
                className="text-sm md:text-base leading-relaxed font-medium prose prose-slate max-w-none"
                style={{ color: 'color-mix(in srgb, var(--primary) 70%, transparent)' }}
                dangerouslySetInnerHTML={{ __html: company.description }}
              />
            ) : (
              <div
                className="text-sm md:text-base leading-relaxed font-medium"
                style={{ color: 'color-mix(in srgb, var(--primary) 70%, transparent)' }}
              >
                No description provided for this company profile yet.
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Contact Details Cards */}
        <div className="space-y-6">
          <div
            className="rounded-[1.5rem] p-6 border space-y-4"
            style={{
              background: 'var(--admin-card-bg)',
              borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)'
            }}
          >
            <h3 className="text-lg font-black tracking-tight" style={{ color: 'var(--primary)' }}>
              Contact Information
            </h3>

            <div className="space-y-3.5">
              {company.contact_person && (
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-500 border border-slate-100 shrink-0">
                    <User size={16} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Representative</p>
                    <p className="text-xs font-bold text-slate-700">{company.contact_person}</p>
                  </div>
                </div>
              )}

              {company.contact_phone && (
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-500 border border-slate-100 shrink-0">
                    <Phone size={16} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Phone</p>
                    <a href={`tel:${company.contact_phone}`} className="text-xs font-bold text-blue-600 hover:underline">
                      {company.contact_phone}
                    </a>
                  </div>
                </div>
              )}

              {company.contact_email && (
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-500 border border-slate-100 shrink-0">
                    <Mail size={16} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Email</p>
                    <a href={`mailto:${company.contact_email}`} className="text-xs font-bold text-blue-600 hover:underline">
                      {company.contact_email}
                    </a>
                  </div>
                </div>
              )}

              {!company.contact_person && !company.contact_phone && !company.contact_email && (
                <p className="text-xs font-medium text-slate-400">No contact details publicly provided.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: Active Openings list */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b pb-2 mt3" style={{ borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)' }}>
          <h2 className="text-xl md:text-2xl font-black tracking-tight flex items-center gap-2" style={{ color: 'var(--primary)' }}>
            Active Openings <span className="text-xs md:text-sm px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold">{activeJobs.length}</span>
          </h2>
        </div>

        {activeJobs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {activeJobs.map((job) => (
              <div
                key={job.id}
                className="group relative overflow-hidden rounded-[1.5rem] p-5 md:p-6 border transition-all duration-300 hover:shadow-xl hover:shadow-slate-100 hover:-translate-y-1"
                style={{
                  background: 'var(--admin-card-bg)',
                  borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)'
                }}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">
                        {job.category?.name ?? 'General'}
                      </span>
                      <h3 className="text-base md:text-lg font-bold group-hover:text-secondary transition-colors mt-0.5" style={{ color: 'var(--primary)' }}>
                        {job.title}
                      </h3>
                    </div>
                  </div>

                  <p
                    className="text-xs line-clamp-2 leading-relaxed"
                    style={{ color: 'color-mix(in srgb, var(--primary) 50%, transparent)' }}
                  >
                    {job.description.replace(/<[^>]*>/g, '')}
                  </p>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100/50">
                    <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                      {job.salary || 'Negotiable'}
                    </span>

                    <Link
                      href={`/jobs/${job.slug}`}
                      className="text-xs font-black uppercase tracking-wider text-secondary flex items-center gap-1 group-hover:underline"
                    >
                      View Details →
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            className="rounded-[1.5rem] p-10 border text-center flex flex-col items-center justify-center space-y-4"
            style={{
              background: 'var(--admin-card-bg)',
              borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)'
            }}
          >
            <div className="w-14 h-14 rounded-2xl bg-slate-50 flex items-center justify-center border text-2xl">
              📂
            </div>
            <h3 className="text-base font-bold text-slate-700">No active job listings</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              This company does not have any active approved recruiting listings posted on the platform at the moment.
            </p>
          </div>
        )}
      </div>

      <CompanyReviews slug={slug} />
    </div>
  );
}
