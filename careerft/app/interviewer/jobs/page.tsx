'use client';

import React, { useState, useEffect } from 'react';
import { portalInterviewerApi } from '@/lib/api';
import { Briefcase, MapPin, Loader2, Search, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import Link from 'next/link';

export default function InterviewerJobsPage() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      const res = await portalInterviewerApi.getJobs();
      setJobs(Array.isArray(res) ? res : res.data || []);
    } catch (err: any) {
      toast.error('Failed to load assigned jobs');
    } finally {
      setLoading(false);
    }
  };

  const filteredJobs = jobs.filter(job => 
    job.title?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      <div>
        <h1 className="text-2xl md:text-3xl font-black text-primary tracking-tight">My Jobs</h1>
        <p className="text-slate-500 mt-2 font-medium">Manage all the jobs you are assigned by your company.</p>
      </div>

      <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden p-4 flex items-center bg-slate-50/50">
        <div className="relative flex-1 max-w-md">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search jobs..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full h-11 pl-11 pr-4 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary)]/10 transition-all font-medium text-sm"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center p-20">
          <Loader2 size={32} className="animate-spin text-slate-300" />
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="p-20 text-center bg-white border border-slate-100 rounded-2xl shadow-sm">
          <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-slate-400">
            <Briefcase size={32} />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-1">No Jobs Found</h3>
          <p className="text-slate-500 text-sm max-w-sm mx-auto">
            You don't have any assigned jobs yet, or none match your search.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredJobs.map(job => (
            <Link key={job.id} className="relative group bg-white rounded-2xl border border-slate-100/80 shadow-sm hover:shadow-2xl hover:shadow-[var(--primary)]/10 hover:-translate-y-1 transition-all duration-300 p-6 overflow-hidden cursor-pointer flex flex-col h-full" href={`/interviewer/jobs/${job.id}/applications`}>
              {/* Decorative Gradient Background */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-[var(--primary)]/10 to-transparent rounded-full blur-3xl -mr-10 -mt-10 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

              <div className="flex items-start justify-between mb-4 relative z-10">
                <div className="w-12 h-12 bg-secondary/10 border border-slate-200/50 rounded-xl flex items-center justify-center text-secondary group-hover:scale-110 group-hover:rotate-3 group-hover:shadow-lg group-hover:shadow-[var(--primary)]/20 transition-all duration-300">
                  <Briefcase size={24} strokeWidth={2.5} />
                </div>
                <div className="px-4 py-1.5 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 text-[10px] font-black uppercase tracking-widest shadow-sm">
                  {job.status}
                </div>
              </div>
              
              <div className="relative z-10 flex-1">
                <h3 className="font-black text-xl text-primary mb-2 line-clamp-2 leading-tight group-hover:text-[var(--primary)] transition-colors">
                  {job.title}
                </h3>
                <div className="flex items-center text-slate-500 text-sm font-medium gap-2 mb-3">
                  <MapPin size={16} className="text-slate-400" />
                  <span className="line-clamp-1">{job.location || 'Remote'}</span>
                </div>
              </div>

              {/* Footer Section */}
              <div className="mt-auto pt-5 border-t border-slate-50 relative z-10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1.5 bg-slate-50 text-slate-600 border border-slate-100 rounded-xl text-xs font-bold shadow-sm">
                    {job.job_type || 'Full-time'}
                  </span>
                  <div className="flex items-center gap-1.5 text-yellow-600 bg-yellow-100 px-3 py-1.5 rounded-xl text-xs font-black shadow-sm">
                    <Users size={14} strokeWidth={2.5} />
                    <span>{job.applications_count || 0} {job.applications_count && job.applications_count > 1 ? 'candidates' : 'candidate'}</span>
                  </div>
                </div>
                
                {/* Arrow Icon that appears on hover */}
                <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-[var(--primary)] group-hover:text-white transition-colors duration-300">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
