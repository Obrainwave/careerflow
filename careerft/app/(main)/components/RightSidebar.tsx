'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Sparkles, ArrowRight, Briefcase } from 'lucide-react';
import { AdUnit, LiveAdvertBanner } from './Cards';
import { useRouter } from 'next/navigation';
import { jobBoardApi } from '@/lib/api';

interface TopCompany {
  id: number;
  name: string;
  logo: string | null;
  job_postings_count: number;
}

const getImageUrl = (path: string | null) => {
  if (!path) return '';
  if (path.startsWith('http://')) return path.replace('http://', 'https://');
  if (path.startsWith('https://')) return path;
  const rawHost = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'https://localhost:8300';
  const host = rawHost.replace('http://', 'https://');
  if (path.startsWith('/storage')) return `${host}${path}`;
  return `${host}/storage/${path}`;
};

export default function RightSidebar() {
  const [companies, setCompanies] = useState<TopCompany[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    jobBoardApi.getCompanies(4)
      .then(res => setCompanies(Array.isArray(res) ? res : (res.data || [])))
      .catch(err => console.error('Failed to fetch top companies:', err))
      .finally(() => setLoading(false));
  }, []);

  const handleCompanyClick = (companyId: number) => {
    router.push(`/jobs?company_id=${companyId}`);
  };

  return (
    <div className="space-y-8 sticky top-28">
      {/* Premium AdSpace Card — Live advert if booked, house ad fallback */}
      <LiveAdvertBanner placement="right_sidebar_top" fallbackSlot="right_sidebar_top" />

      {/* Top Hiring Companies Card */}
      <div 
        className="rounded-[1rem] p-8 border shadow-sm"
        style={{ background: 'var(--admin-card-bg)', borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)' }}
      >
        <div className="mb-6 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest block mb-1" style={{ color: 'color-mix(in srgb, var(--primary) 40%, transparent)' }}>Sponsored Listing</span>
            <h3 className="text-sm font-bold" style={{ color: 'var(--primary)' }}>Top Hiring Companies</h3>
          </div>
          {loading && <div className="w-4 h-4 border-2 border-slate-200 border-t-slate-900 rounded-full animate-spin" />}
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          {loading ? (
            // Skeletons
            [1, 2, 3, 4].map(i => (
              <div key={i} className="h-16 rounded-xl bg-slate-50 animate-pulse border border-slate-100" />
            ))
          ) : (
            companies.map((company) => (
              <div 
                key={company.id} 
                onClick={() => handleCompanyClick(company.id)}
                className="flex flex-col gap-2 p-3 rounded-xl border hover:shadow-md transition-all cursor-pointer group bg-white relative" 
                style={{ borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)' }}
              >
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center border border-slate-100 shrink-0 overflow-hidden">
                    {company.logo ? (
                      <img src={getImageUrl(company.logo)} alt={company.name} className="w-full h-full object-cover" />
                    ) : (
                      <Briefcase size={14} className="text-slate-300" />
                    )}
                  </div>
                  <span className="text-[10px] font-bold truncate flex-1" style={{ color: 'var(--primary)' }}>{company.name}</span>
                </div>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">Jobs</span>
                  <span className="px-1.5 py-0.5 rounded-md text-[9px] font-black bg-blue-50 text-blue-600 border border-blue-100">
                    {company.job_postings_count}
                  </span>
                </div>
              </div>
            ))
          )}
          {!loading && companies.length === 0 && (
            <div className="col-span-2 py-4 text-center border border-dashed rounded-xl border-slate-100">
               <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">No companies yet</p>
            </div>
          )}
        </div>
      </div>

      {/* Resume Generator Card */}
      <div 
        className="rounded-[1rem] p-8 border shadow-sm space-y-6"
        style={{ background: 'var(--admin-card-bg)', borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)' }}
      >
        <div className="space-y-2">
          <h3 className="text-xl font-bold leading-tight" style={{ color: 'var(--primary)' }}>Resume Generator</h3>
          <p className="text-sm leading-relaxed" style={{ color: 'color-mix(in srgb, var(--primary) 60%, transparent)' }}>
            Capture your data with more resume organization.
          </p>
        </div>
        
        <Link
          href="/resume-builder"
          className="w-full text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg group"
          style={{
            background: 'var(--primary)',
            boxShadow: '0 4px 14px color-mix(in srgb, var(--primary) 30%, transparent)'
          }}
        >
          Build My Resume
          <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>
    </div>
  );
}
