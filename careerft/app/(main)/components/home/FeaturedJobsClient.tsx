'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Bookmark, ChevronRight, ArrowRight } from 'lucide-react';
import { getImageUrl } from '@/lib/util';
import { useAuth } from '@/lib/hooks/useAuth';
import toast from 'react-hot-toast';

interface FeaturedJobsClientProps {
  groupedJobs: {
    tech: any[];
    finance: any[];
    marketing: any[];
    others: any[];
  };
}

export default function FeaturedJobsClient({ groupedJobs }: FeaturedJobsClientProps) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'tech' | 'finance' | 'marketing' | 'others'>('tech');

  const formatSalary = (meta: any) => {
    if (!meta) return 'Salary not listed';
    const currencySymbols: Record<string, string> = {
      USD: '$', EUR: '€', GBP: '£', NGN: '₦', JPY: '¥', CAD: 'C$', AUD: 'A$',
    };
    const symbol = currencySymbols[meta.currency?.trim().toUpperCase()] || meta.currency || '$';
    const formatNum = (num: number) => num >= 1000 ? `${(num / 1000).toFixed(0)}k` : num.toString();
    const min = meta.min ? `${symbol}${formatNum(meta.min)}` : null;
    const max = meta.max ? `${symbol}${formatNum(meta.max)}` : null;
    const t = String(meta.period || meta.type || '').toLowerCase();
    const suffix = t.includes('hour') ? '/hr' : t.includes('month') ? '/mo' : t.includes('year') ? '/yr' : '';
    if (min && max) return `${min}–${max}${suffix}`;
    if (min) return `${min}+${suffix}`;
    if (max) return `Up to ${max}${suffix}`;
    return 'Salary not listed';
  };

  const timeAgo = (dateStr: string) => {
    if (!dateStr) return 'Just now';
    const diff = Date.now() - new Date(dateStr).getTime();
    const h = Math.floor(diff / 3600000);
    if (h < 24) return `${Math.max(1, h)}h ago`;
    const d = Math.floor(h / 24);
    return `${d}d ago`;
  };

  return (
    <>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-slate-100 pb-4">
        <div className="space-y-3 text-left">
          <span className="text-xs font-black uppercase tracking-[0.2em] text-[#1a45d0]">Featured Positions</span>
          <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#071275]">
            Featured Job Offer
          </h2>
        </div>

        <div className="flex items-center gap-1.5 p-1 bg-slate-50 border border-slate-100 rounded-2xl self-start overflow-x-auto max-w-full">
          {(['tech', 'finance', 'marketing', 'others'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap ${
                activeTab === tab
                  ? 'bg-[#1a45d0] text-white shadow-md shadow-blue-100'
                  : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              {tab === 'tech' ? 'Tech' : tab === 'finance' ? 'Finance' : tab === 'marketing' ? 'Marketing' : 'Others'}
            </button>
          ))}
        </div>
      </div>

      {groupedJobs[activeTab].length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="col-span-full py-16 text-center bg-slate-50/50 rounded-[32px] border border-dashed border-slate-200/60 flex flex-col items-center justify-center space-y-3">
            <div className="text-4xl">💼</div>
            <h4 className="text-sm font-black text-[#071275] uppercase tracking-wider">No Featured Jobs</h4>
            <p className="text-xs text-slate-400 font-bold">Check back soon for featured roles in this category.</p>
          </div>
        </div>
      ) : (
        <div className="flex flex-row overflow-x-auto gap-6 pb-3.5 pt-2 scrollbar-hide scroll-smooth snap-x snap-mandatory -mx-6 px-6 md:-mx-12 md:px-12 lg:-mx-16 lg:px-16">
          {groupedJobs[activeTab].map((job) => {
            const logoLetter = job.company?.name?.[0] || 'C';
            const jobLogo = job.company?.logo ? getImageUrl(job.company.logo) : null;
            const jobTags = [job.category?.name, job.type].filter(Boolean);

            return (
              <Link
                key={job.id}
                href={`/jobs/${job.slug}`}
                className="group bg-[#fcfdfe] p-6 rounded-3xl border border-slate-100 shadow-sm transition-all duration-300 hover:shadow-xl hover:-translate-y-1.5 hover:bg-white text-left flex flex-col justify-between h-[340px] w-[280px] sm:w-[310px] shrink-0 snap-start relative overflow-hidden"
              >
                {user && (
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toast.success('Job saved successfully!');
                    }}
                    className="absolute top-5 right-5 text-slate-300 hover:text-[#1a45d0] transition-colors p-1.5 rounded-xl bg-slate-50/50 hover:bg-slate-50 z-10"
                  >
                    <Bookmark size={16} />
                  </button>
                )}

                <div className="space-y-4 relative z-0">
                  <div className="flex items-center gap-3">
                    {jobLogo ? (
                      <div className="relative w-9 h-9 md:w-11 md:h-11 rounded-xl bg-white border border-slate-100 overflow-hidden flex items-center justify-center p-1.5 shadow-sm shrink-0">
                        <Image
                          src={jobLogo}
                          alt={job.company?.name ?? 'Company'}
                          fill
                          sizes="44px"
                          className="object-contain p-1.5"
                        />
                      </div>
                    ) : (
                      <div className="w-9 h-9 md:w-11 md:h-11 rounded-xl bg-blue-500 text-white flex items-center justify-center font-black text-base shadow-sm shrink-0">
                        {logoLetter}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h4 className="text-sm font-black text-[#071275] truncate">{job.company?.name ?? 'Company'}</h4>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{timeAgo(job.created_at)}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-base md:text-xl font-black text-gray-600 leading-snug group-hover:text-[#1a45d0] transition-colors line-clamp-2">
                      {job.title}
                    </h3>

                    <div className="flex flex-wrap gap-1.5">
                      {jobTags.map((tag, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-slate-100/70 border border-slate-200/20 text-[10px] font-bold text-slate-500"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100/50 pt-4 mt-1 space-y-3 relative z-0">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Avg. Salary</div>
                      <div className="text-xs font-black text-emerald-600 truncate max-w-[120px]">{formatSalary(job.salary_metadata)}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Location</div>
                      <div className="text-xs font-bold text-slate-500 truncate max-w-[120px]">{job.location ?? 'Remote'}</div>
                    </div>
                  </div>

                  <button className="w-full py-3 rounded-xl bg-blue-50 text-[#1a45d0] group-hover:bg-[#1a45d0] group-hover:text-white font-bold text-xs uppercase tracking-wider transition-all duration-300 flex items-center justify-center gap-1.5 shadow-sm group-hover:shadow-md group-hover:shadow-blue-100 active:scale-95">
                    <span>Apply Now</span>
                    <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <div className="text-center mt-8">
        <Link
          href="/jobs"
          className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition-all font-bold text-xs uppercase tracking-wider shadow-lg shadow-blue-900/10 active:scale-95 group"
        >
          <span>Explore More Jobs</span>
          <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>
    </>
  );
}
