'use client';

import React, { useState, useEffect } from 'react';
import { portalInterviewerApi } from '@/lib/api';
import { Users, Search, ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import Link from 'next/link';

export default function InterviewerCandidatesPage() {
  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState<any[]>([]);
  const [candidates, setCandidates] = useState<any[]>([]);

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedJobId, setSelectedJobId] = useState<string>('all');

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const jobsRes = await portalInterviewerApi.getJobs();
      setJobs(Array.isArray(jobsRes) ? jobsRes : jobsRes.data || []);

      const candidatesRes = await portalInterviewerApi.getCandidates();
      setCandidates(Array.isArray(candidatesRes) ? candidatesRes : candidatesRes.data || []);

    } catch (err) {
      toast.error('Failed to load candidates data');
    } finally {
      setLoading(false);
    }
  };

  // Filtering Logic
  const filteredCandidates = candidates.filter(app => {
    const name = app.user?.name?.toLowerCase() || '';
    const email = app.user?.email?.toLowerCase() || '';
    const jobTitle = app.job_posting?.title?.toLowerCase() || '';
    const q = searchQuery.toLowerCase();

    const matchesSearch = name.includes(q) || email.includes(q) || jobTitle.includes(q);
    const matchesJob = selectedJobId === 'all' || String(app.job_posting_id) === selectedJobId;

    return matchesSearch && matchesJob;
  });

  if (loading) {
    return (
      <div className="h-96 flex flex-col items-center justify-center gap-4">
        <Loader2 className="animate-spin text-[var(--primary)]" size={40} />
        <p className="text-xs font-black uppercase tracking-widest text-slate-400">Loading candidates...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-primary">Candidates</h1>
          <p className="text-xs md:text-sm mt-1 text-slate-400 font-bold">
            Manage candidates for your assigned jobs.
          </p>
        </div>
        <button
          onClick={fetchInitialData}
          title="Refresh Candidates"
          className="flex justify-center items-center gap-2 h-11 px-5 bg-slate-50 border border-slate-200 text-slate-600 font-bold rounded-xl text-sm hover:bg-slate-100 transition-colors"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-3xl border border-slate-100 shadow-sm overflow-hidden bg-white">
        <div className="p-6 border-b border-slate-50 bg-slate-50/50">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

            {/* Search Input */}
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[var(--primary)] transition-colors" size={18} />
              <input
                type="text"
                placeholder="Search by name, email, or job..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full h-12 pl-12 pr-6 rounded-xl bg-white border border-slate-200 focus:ring-4 focus:ring-[var(--primary)]/10 focus:border-[var(--primary)] outline-none text-xs font-bold text-slate-700 transition-all placeholder:text-slate-400"
              />
            </div>

            {/* Filter by Job posting */}
            <div className="relative group">
              <select
                value={selectedJobId}
                onChange={e => setSelectedJobId(e.target.value)}
                className="w-full h-12 px-4 rounded-xl bg-white border border-slate-200 focus:ring-4 focus:ring-[var(--primary)]/10 focus:border-[var(--primary)] outline-none text-xs font-bold text-slate-700 transition-all appearance-none cursor-pointer"
              >
                <option value="all">All Assigned Jobs</option>
                {jobs.map(j => (
                  <option key={j.id} value={String(j.id)}>{j.title}</option>
                ))}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
              </div>
            </div>

          </div>
        </div>

        {/* Candidates Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/20 border-b border-slate-50">
                <th className="pl-6 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Candidate</th>
                <th className="px-2 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Application</th>
                <th className="px-2 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Scores</th>
                <th className="px-2 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Stage</th>
                <th className="pr-6 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredCandidates.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center">
                    <div className="w-16 h-16 bg-slate-50 rounded-3xl flex items-center justify-center mx-auto mb-4">
                      <Users size={24} className="text-slate-300" />
                    </div>
                    <p className="text-slate-400 font-bold italic">No applications matching the criteria.</p>
                  </td>
                </tr>
              ) : (
                filteredCandidates.map((app) => {
                  const currentStage = app.stage?.name || 'Applied';

                  return (
                    <tr key={app.id} className="group hover:bg-slate-50/50 transition-colors">
                      {/* Candidate Avatar, Name, Email */}
                      <td className="pl-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 font-black text-sm uppercase shrink-0">
                            {app.user?.name?.charAt(0) || 'U'}
                          </div>
                          <div>
                            <h4 className="font-bold text-slate-900 text-sm">{app.user?.name}</h4>
                            <p className="text-[10px] font-medium text-slate-500">{app.user?.email}</p>
                          </div>
                        </div>
                      </td>

                      {/* Applied Job Info */}
                      <td className="px-2 py-5">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-700 text-sm line-clamp-1">{app.job_posting?.title || 'Unknown Job'}</span>
                          </div>
                          <span className="text-xs font-bold text-slate-500">
                            Applied: {new Date(app.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </td>

                      {/* Scores Info */}
                      <td className="px-2 py-5">
                        <div className="flex flex-col gap-1.5">
                          {app.job_posting?.keyword_scoring_enabled && app.keyword_score != null && (
                            <span className="inline-flex w-fit items-center gap-1 px-1.5 py-1 rounded-md bg-purple-50 text-purple-700 border border-purple-100 text-[9px] font-black uppercase tracking-widest">
                              Keyword: {app.keyword_score}%
                            </span>
                          )}
                          {app.job_posting?.ai_scoring_enabled && app.ai_score != null && (
                            <span className="inline-flex w-fit items-center gap-1 px-1.5 py-1 rounded-md bg-orange-50 text-orange-700 border border-orange-100 text-[9px] font-black uppercase tracking-widest">
                              AI Score: {app.ai_score}/100
                            </span>
                          )}
                          {(!app.job_posting?.keyword_scoring_enabled && !app.job_posting?.ai_scoring_enabled) && (
                            <span className="text-[10px] text-slate-300 font-bold uppercase">N/A</span>
                          )}
                        </div>
                      </td>

                      {/* Stage Info */}
                      <td className="px-2 py-5">
                        <span className="px-3 py-1 rounded-lg bg-blue-100 text-blue-700 text-[11px] font-bold uppercase tracking-wider">
                          {currentStage}
                        </span>
                      </td>

                      {/* Action buttons */}
                      <td className="pr-6 py-5 text-right">
                        <Link
                          href={`/interviewer/candidates/${app.id}`}
                          className="inline-flex items-center justify-center px-4 py-2 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold hover:bg-[var(--primary)] hover:text-white transition-colors"
                        >
                          View Details
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
