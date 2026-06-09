'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { employerApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, ChevronLeft, Search, CheckCircle2, XCircle, Clock, Eye } from 'lucide-react';
import Link from 'next/link';

export default function AttemptsPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const jobId = searchParams.get('jobId');
  const assessmentId = searchParams.get('assessmentId');

  const [loading, setLoading] = useState(true);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedJobId, setSelectedJobId] = useState<string>(jobId || 'all');
  const [dateFilter, setDateFilter] = useState<string>('all');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setCurrentPage(1); // Reset to first page on search
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    fetchJobs();
  }, []);

  useEffect(() => {
    fetchAttempts();
  }, [currentPage, selectedJobId, dateFilter, debouncedSearch, jobId, assessmentId]);

  const fetchJobs = async () => {
    try {
      const res = await employerApi.getJobs();
      setJobs(res.data?.data || res.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchAttempts = async () => {
    setLoading(true);
    try {
      const res = await employerApi.getAttempts({
        page: currentPage,
        search: debouncedSearch,
        jobId: selectedJobId,
        dateFilter: dateFilter,
        assessmentId: assessmentId || undefined,
      });
      if (res && res.data && Array.isArray(res.data)) {
        setAttempts(res.data);
        setTotalPages(res.last_page || 1);
      } else {
        setAttempts(Array.isArray(res) ? res : []); // fallback
        setTotalPages(1);
      }
    } catch (error: any) {
      toast.error('Failed to load assessment results');
    } finally {
      setLoading(false);
    }
  };

  // Reset page when filters change
  const handleJobFilterChange = (val: string) => {
    setSelectedJobId(val);
    setCurrentPage(1);
  };

  const handleDateFilterChange = (val: string) => {
    setDateFilter(val);
    setCurrentPage(1);
  };

  const renderPagination = () => {
    if (totalPages <= 1) return null;

    const pages = [];
    const maxVisible = 5;

    let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages, start + maxVisible - 1);

    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }

    if (start > 1) {
      pages.push(
        <button key={1} onClick={() => setCurrentPage(1)} className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-bold ${currentPage === 1 ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>1</button>
      );
      if (start > 2) {
        pages.push(<span key="ellipsis-start" className="text-slate-400 px-1">...</span>);
      }
    }

    for (let i = start; i <= end; i++) {
      pages.push(
        <button key={i} onClick={() => setCurrentPage(i)} className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-bold ${currentPage === i ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>{i}</button>
      );
    }

    if (end < totalPages) {
      if (end < totalPages - 1) {
        pages.push(<span key="ellipsis-end" className="text-slate-400 px-1">...</span>);
      }
      pages.push(
        <button key={totalPages} onClick={() => setCurrentPage(totalPages)} className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-bold ${currentPage === totalPages ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>{totalPages}</button>
      );
    }

    return (
      <div className="flex items-center justify-center gap-1 p-6 border-t border-gray-50 bg-white">
        <button
          disabled={currentPage === 1}
          onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
          className="px-3 py-1.5 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-50 disabled:hover:bg-transparent mr-2 transition-colors"
        >
          Prev
        </button>
        {pages}
        <button
          disabled={currentPage === totalPages}
          onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
          className="px-3 py-1.5 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-50 disabled:hover:bg-transparent ml-2 transition-colors"
        >
          Next
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex items-center justify-between">
        <div>
          <button onClick={() => router.back()} className="flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-slate-900 mb-2 transition-colors">
            <ChevronLeft size={16} /> Back
          </button>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-primary">Assessment Results</h1>
          <p className="text-sm md:text-base mt-1 text-slate-500 font-medium">Review and grade candidate submissions.</p>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-50 bg-slate-50/30 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative group w-full md:max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors" size={18} />
            <input 
              type="text" 
              placeholder="Search by candidate name or email..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3 rounded-xl border-2 border-slate-100 outline-none focus:border-blue-600 transition-colors text-sm font-medium bg-white"
            />
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <select
              value={selectedJobId}
              onChange={(e) => handleJobFilterChange(e.target.value)}
              className="px-4 py-3 rounded-xl border-2 border-slate-100 outline-none focus:border-blue-600 transition-colors text-sm font-medium bg-white text-slate-700 min-w-[200px]"
            >
              <option value="all">All Jobs</option>
              {jobs.map((job: any) => (
                <option key={job.id} value={job.id}>{job.title}</option>
              ))}
            </select>

            <select
              value={dateFilter}
              onChange={(e) => handleDateFilterChange(e.target.value)}
              className="px-4 py-3 rounded-xl border-2 border-slate-100 outline-none focus:border-blue-600 transition-colors text-sm font-medium bg-white text-slate-700 min-w-[160px]"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="7days">Last 7 Days</option>
              <option value="30days">Last 30 Days</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="animate-spin text-blue-600" size={32} />
            </div>
          ) : (
            <>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-100 bg-slate-50/50">
                    <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Candidate</th>
                    <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Job</th>
                    <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Assessment</th>
                    <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Score</th>
                    <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Status</th>
                    <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Date</th>
                    <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {attempts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-8 py-12 text-center text-slate-500 font-medium">
                        No assessment results found.
                      </td>
                    </tr>
                  ) : (
                    attempts.map((attempt) => {
                      const needsGrading = attempt.grading_metadata?.requires_manual_grading && attempt.status === 'submitted';
                      const passMark = attempt.assessment?.pass_score || 50;
                      const hasPassed = Number(attempt.score || 0) >= passMark;
                      
                      return (
                        <tr key={attempt.id} className="hover:bg-slate-50/50 transition-colors group">
                          <td className="px-8 py-5">
                            <div>
                              <div className="font-bold text-slate-800 text-sm">
                                {attempt.application?.user?.name || 'Unknown Candidate'}
                              </div>
                              <div className="text-xs text-slate-500 mt-0.5">
                                {attempt.application?.user?.email || 'N/A'}
                              </div>
                            </div>
                          </td>
                          <td className="px-8 py-5">
                            <span className="text-sm font-medium text-slate-600">
                              {attempt.application?.job_posting?.title || 'Unknown Job'}
                            </span>
                          </td>
                          <td className="px-8 py-5">
                            <span className="text-sm font-medium text-slate-600">
                              {attempt.assessment?.title || 'Unknown Assessment'}
                            </span>
                          </td>
                          <td className="px-8 py-5 text-center">
                            <div className="font-black text-slate-800 text-lg">
                              {Number(attempt.score || 0).toFixed(1)}%
                            </div>
                          </td>
                          <td className="px-8 py-5 text-center">
                            {needsGrading ? (
                              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-600 border border-amber-100 text-xs font-bold">
                                <Clock size={14} />
                                Needs Grading
                              </div>
                            ) : hasPassed ? (
                              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100 text-xs font-bold">
                                <CheckCircle2 size={14} />
                                Passed
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 border border-rose-100 text-xs font-bold">
                                <XCircle size={14} />
                                Failed
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-5 text-center text-sm text-slate-600">
                            {attempt.submitted_at ? new Date(attempt.submitted_at).toLocaleString(undefined, {
                              dateStyle: 'medium',
                              timeStyle: 'short'
                            }) : 'N/A'}
                          </td>
                          <td className="px-8 py-5 text-center">
                            <Link
                              href={`/company/attempts/${attempt.id}`}
                              className="inline-flex items-center gap-1 px-3 py-2 bg-secondary/10 border border-secondary hover:border-secondary hover:bg-secondary hover:text-white text-secondary rounded-lg font-bold text-xs transition-all"
                            >
                              <Eye size={14} />
                              Details
                            </Link>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
              {renderPagination()}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
