'use client';

import React, { useState, useEffect } from 'react';
import { Bookmark, MapPin, ExternalLink, Trash2, Search, Briefcase, DollarSign } from 'lucide-react';
import { candidateApi } from '@/lib/api';
import Link from 'next/link';
import toast from 'react-hot-toast';

export default function SavedJobsPage() {
  const [savedJobs, setSavedJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchSavedJobs();
  }, []);

  const fetchSavedJobs = async () => {
    setLoading(true);
    try {
      const data = await candidateApi.getSavedJobs();
      setSavedJobs(data);
    } catch (err) {
      console.error('Failed to fetch saved jobs:', err);
      toast.error('Failed to load saved jobs');
    } finally {
      setLoading(false);
    }
  };

  const handleUnsave = async (jobPostingId: number, title: string) => {
    try {
      const res = await candidateApi.toggleSaveJob(jobPostingId);
      if (!res.saved) {
        toast.success(`"${title}" removed from saved list`);
        setSavedJobs(prev => prev.filter(job => job.job_posting_id !== jobPostingId));
      }
    } catch (err) {
      toast.error('Failed to unsave job');
    }
  };

  const filteredJobs = savedJobs.filter(job => {
    const term = searchQuery.toLowerCase();
    return (
      job.title.toLowerCase().includes(term) ||
      job.company.name.toLowerCase().includes(term) ||
      (job.location && job.location.toLowerCase().includes(term))
    );
  });

  const getSalaryString = (salaryMetadata: any) => {
    if (!salaryMetadata) return null;
    const min = salaryMetadata.min;
    const max = salaryMetadata.max;
    const currency = salaryMetadata.currency || 'NGN';
    
    let typeSuffix = '';
    const period = salaryMetadata.period || salaryMetadata.type;
    if (period) {
      const t = String(period).toLowerCase();
      if (t === 'hourly' || t === 'per_hour' || t === 'hour') typeSuffix = '/hr';
      else if (t === 'monthly' || t === 'per_month' || t === 'month') typeSuffix = '/mo';
      else if (t === 'yearly' || t === 'per_year' || t === 'year' || t === 'annually') typeSuffix = '/yr';
      else if (t === 'weekly' || t === 'per_week' || t === 'week') typeSuffix = '/wk';
      else typeSuffix = `/${t}`;
    }

    if (min && max) {
      return `${currency} ${Number(min).toLocaleString()} - ${Number(max).toLocaleString()}${typeSuffix}`;
    } else if (min) {
      return `${currency} ${Number(min).toLocaleString()}+${typeSuffix}`;
    }
    return null;
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-[#071275]">Saved Jobs</h1>
          <p className="text-slate-500 font-medium mt-1">Keep track of opportunities you are interested in.</p>
        </div>

        {savedJobs.length > 0 && (
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Search saved jobs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-white border border-slate-100 rounded-2xl text-sm font-medium focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all shadow-sm"
            />
          </div>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="h-16 bg-white rounded-2xl border border-slate-50 animate-pulse" />
          ))}
        </div>
      ) : savedJobs.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-100 p-20 text-center space-y-6 shadow-sm">
          <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <Bookmark size={32} className="text-slate-200" />
          </div>
          <div>
            <h3 className="text-xl font-black text-[#071275]">No saved jobs yet</h3>
            <p className="text-slate-400 mt-2 text-sm font-medium">Bookmark jobs that catch your eye while browsing to see them here.</p>
          </div>
          <Link 
            href="/jobs"
            className="inline-flex items-center gap-2 px-8 py-3 bg-secondary text-white font-bold rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-lg shadow-blue-500/20"
          >
            Browse Active Jobs
          </Link>
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-100 p-16 text-center space-y-4">
          <p className="text-slate-500 font-bold">No saved jobs match "{searchQuery}"</p>
          <button 
            onClick={() => setSearchQuery('')}
            className="text-sm font-black text-blue-600 hover:underline"
          >
            Clear Search Filter
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredJobs.map((job) => {
            const salary = getSalaryString(job.salary_metadata);
            return (
              <div 
                key={job.id}
                className="group bg-white rounded-2xl border border-slate-100 p-4 md:py-3 md:px-5 hover:shadow-md hover:border-slate-200 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden"
              >
                {/* Logo + Title */}
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center overflow-hidden shrink-0">
                    {job.company?.logo ? (
                      <img src={job.company.logo} alt={job.company.name} className="w-full h-full object-contain" />
                    ) : (
                      <Briefcase className="text-slate-300" size={16} />
                    )}
                  </div>
                  
                  <div className="min-w-0">
                    <h3 className="font-bold text-[#071275] group-hover:text-blue-600 transition-colors text-sm md:text-base truncate">
                      {job.title}
                    </h3>
                    <p className="text-xs font-semibold text-slate-400 mt-0.5">
                      {job.company?.name} • <span className="text-slate-300 font-medium">{job.category?.name || 'Uncategorized'}</span>
                    </p>
                  </div>
                </div>

                {/* Badges, location, salary */}
                <div className="flex flex-wrap items-center gap-3 md:gap-5 shrink-0">
                  <span className="px-2.5 py-0.5 bg-blue-50 text-blue-600 rounded-lg text-[9px] font-black uppercase tracking-wider border border-blue-100/50">
                    {job.type || 'Full-Time'}
                  </span>
                  
                  <div className="flex items-center gap-1.5 text-xs text-slate-400 font-bold">
                    <MapPin size={12} className="text-slate-300 shrink-0" />
                    <span className="truncate max-w-[120px]">{job.location || 'Remote'}</span>
                  </div>

                  {salary && (
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 font-bold">
                      <DollarSign size={12} className="text-slate-300 shrink-0" />
                      <span>{salary}</span>
                    </div>
                  )}
                </div>

                {/* Date Bookmarked */}
                <div className="hidden lg:block text-right shrink-0 min-w-[110px]">
                  <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">
                    Saved Date
                  </span>
                  <span className="text-xs text-slate-500 font-bold mt-0.5 block">
                    {new Date(job.saved_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 justify-end shrink-0 border-t border-slate-50 pt-3 md:pt-0 md:border-0">
                  {/* Date for Mobile */}
                  <span className="lg:hidden text-[9px] text-slate-400 font-bold uppercase tracking-wider mr-auto">
                    Saved {new Date(job.saved_at).toLocaleDateString()}
                  </span>

                  <button
                    onClick={() => handleUnsave(job.job_posting_id, job.title)}
                    className="p-2 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-all shrink-0"
                    title="Remove Bookmark"
                  >
                    <Trash2 size={16} />
                  </button>
                  
                  <Link
                    href={`/jobs/${job.slug}`}
                    className="flex items-center gap-1 px-3 py-1.5 bg-[#F1F5F9] hover:bg-[#E2E8F0] text-slate-700 font-black rounded-lg text-[10px] uppercase tracking-widest transition-all shrink-0"
                  >
                    Apply
                    <ExternalLink size={10} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
