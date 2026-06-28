'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { candidateApi, jobBoardApi } from '@/lib/api';
import { stripMarkdown } from '@/lib/util';
import toast from 'react-hot-toast';
import {
  Loader2, Target, Search, Clock, Award, CheckCircle2, XCircle,
  FileText, ArrowRight, History, Play, Check, Filter, ShieldCheck, RotateCcw
} from 'lucide-react';
import Pagination from '@/app/components/shared/Pagination';
import MarkdownRenderer from '@/app/components/MarkdownRenderer';

export default function CandidateInterviewPrepPage() {
  const [activeTab, setActiveTab] = useState<'browse' | 'history'>('browse');
  const [assessments, setAssessments] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCategories();
  }, []);

  // Debounce search query changes
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Reset page to 1 on filter or search change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, selectedCategory]);

  useEffect(() => {
    if (activeTab === 'browse') {
      fetchAssessments();
    } else {
      fetchHistory();
    }
  }, [activeTab, selectedCategory, debouncedSearch, currentPage]);

  const fetchCategories = async () => {
    try {
      const res = await jobBoardApi.getCategories({ type: 'job' });
      setCategories(Array.isArray(res) ? res : res.data || []);
    } catch (e) {
      // ignore
    }
  };

  const fetchAssessments = async () => {
    try {
      setLoading(true);
      const res = await candidateApi.getPrepAssessments({
        page: currentPage,
        search: debouncedSearch,
        category: selectedCategory,
        per_page: 9,
      });
      setAssessments(res.data || []);
      setTotalPages(res.last_page || 1);
    } catch (error) {
      toast.error('Failed to load preparation assessments');
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const res = await candidateApi.getPrepAttemptHistory();
      setHistory(Array.isArray(res) ? res : res.data || []);
    } catch (error) {
      toast.error('Failed to load preparation history');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === 'browse') fetchAssessments();
  };

  return (
    <div className="max-w-7xl mx-auto px-0 md:px-4 py-2 md:py-3 space-y-4">
      {/* Top Banner Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary via-indigo-800 to-blue-900 p-5 sm:p-6 md:p-8 text-white shadow-xl">
        <div className="absolute -right-10 -bottom-10 opacity-15 pointer-events-none hidden sm:block">
          <Target size={220} />
        </div>
        <div className="relative z-10 max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-[10px] sm:text-xs font-bold tracking-wide uppercase text-indigo-100 border border-white/15">
            <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Candidate Skill Hub
          </div>
          <h1 className="text-xl sm:text-2xl md:text-4xl font-black tracking-tight leading-tight">
            Interview Preparation Hub
          </h1>
          <p className="text-indigo-100 text-xs sm:text-sm md:text-base leading-relaxed">
            Practice for real-world job interviews before applying. Test your domain knowledge, identify weaknesses, and boost your confidence with employer-graded assessments.
          </p>
        </div>
      </div>

      {/* Tabs & Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 sm:gap-4 bg-white p-3 sm:p-4 rounded-2xl border border-slate-100 shadow-xs">
        {/* Navigation Tabs */}
        <div className="flex gap-1.5 sm:gap-2 p-1 bg-slate-100 rounded-xl">
          <button
            onClick={() => setActiveTab('browse')}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2 sm:py-2.5 rounded-lg text-[11px] sm:text-xs font-extrabold transition-all ${activeTab === 'browse' ? 'bg-white text-secondary shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <Target className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Browse Assessments
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2 sm:py-2.5 rounded-lg text-[11px] sm:text-xs font-extrabold transition-all ${activeTab === 'history' ? 'bg-white text-secondary shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <History className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Attempt History
          </button>
        </div>

        {/* Search & Filter controls */}
        {activeTab === 'browse' && (
          <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row items-center gap-2.5 sm:gap-3 w-full md:w-auto">
            {categories.length > 0 && (
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full sm:w-48 px-3 py-2 sm:py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            )}
            <div className="relative w-full sm:w-64">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search assessments..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2 sm:py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-indigo-600"
              />
            </div>
          </form>
        )}
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-6 shadow-sm space-y-4 animate-pulse">
              <div className="flex items-center justify-between">
                <div className="h-5 w-28 bg-slate-200 rounded-full"></div>
                <div className="h-5 w-16 bg-slate-200 rounded-lg"></div>
              </div>
              <div className="space-y-2">
                <div className="h-6 w-3/4 bg-slate-200 rounded-md"></div>
                <div className="h-4 w-full bg-slate-100 rounded-md"></div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <div className="h-8 bg-slate-100 rounded-md"></div>
                <div className="h-8 bg-slate-100 rounded-md"></div>
                <div className="h-8 bg-slate-100 rounded-md"></div>
                <div className="h-8 bg-slate-100 rounded-md"></div>
              </div>
              <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
                <div className="h-4 w-20 bg-slate-100 rounded-md"></div>
                <div className="h-8 w-28 bg-slate-200 rounded-lg"></div>
              </div>
            </div>
          ))}
        </div>
      ) : activeTab === 'browse' ? (
        assessments.length === 0 ? (
          <div className="text-center py-16 sm:py-20 bg-white rounded-3xl border border-dashed border-slate-200 p-6 sm:p-8 space-y-3">
            <Target size={40} className="mx-auto text-slate-300" />
            <h3 className="text-base sm:text-lg font-bold text-slate-800">No Assessments Available</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">There are currently no interview preparation assessments matching your criteria.</p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {assessments.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-6 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between group relative overflow-hidden"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="px-2.5 py-1 bg-indigo-50 text-indigo-600 text-[9px] sm:text-[10px] font-extrabold uppercase rounded-full tracking-wider whitespace-nowrap">
                        Practice Assessment
                      </span>
                      {item.last_score !== null && (
                        <span className={`text-[10px] sm:text-xs font-extrabold px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg whitespace-nowrap ${item.last_passed ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                          Best: {Math.round(item.last_score)}%
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-base sm:text-lg font-black text-primary group-hover:text-secondary transition-colors line-clamp-2 leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2 min-h-[2.5rem] leading-relaxed">
                        {stripMarkdown(item.description) || 'Practice your skills with real interview questions.'}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 sm:gap-2 pt-1">
                      <div className="flex items-center gap-1.5 sm:gap-2 bg-slate-50 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-md text-[11px] sm:text-xs font-semibold text-slate-600 min-w-0">
                        <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-600 shrink-0" />
                        <span className="truncate">{item.time_limit_minutes ? `${item.time_limit_minutes} Mins` : 'Untimed'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 sm:gap-2 bg-slate-50 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-md text-[11px] sm:text-xs font-semibold text-slate-600 min-w-0">
                        <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500 shrink-0" />
                        <span className="truncate">{item.pass_score ? `${item.pass_score}% Pass` : '50% Pass'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 sm:gap-2 bg-slate-50 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-md text-[11px] sm:text-xs font-semibold text-slate-600 min-w-0">
                        <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-600 shrink-0" />
                        <span className="truncate">{item.question_count || 10} Questions</span>
                      </div>
                      <div className="flex items-center gap-1.5 sm:gap-2 bg-slate-50 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-md text-[11px] sm:text-xs font-semibold text-slate-600 min-w-0">
                        <History className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-purple-600 shrink-0" />
                        <span className="truncate">{item.attempts_used} {item.max_attempts > 0 ? `/ ${item.max_attempts}` : 'Attempts'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 sm:mt-6 pt-3.5 sm:pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[11px] sm:text-xs text-slate-400 font-medium whitespace-nowrap">Free Practice</span>
                    <Link
                      href={`/candidate/interview-prep/${item.id}`}
                      className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-2 bg-secondary hover:bg-primary text-white rounded-lg text-xs font-extrabold transition-all group-hover:translate-x-1 shrink-0"
                    >
                      Start Practice <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            {/* Professional Backend Pagination */}
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </div>
        )
      ) : (
        /* History Tab View */
        history.length === 0 ? (
          <div className="text-center py-16 sm:py-20 bg-white rounded-3xl border border-dashed border-slate-200 p-6 sm:p-8 space-y-3">
            <History size={40} className="mx-auto text-slate-300" />
            <h3 className="text-base sm:text-lg font-bold text-slate-800">No Practice History Yet</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">Complete your first practice assessment to track your score improvements over time.</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-100 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[600px]">
                <thead>
                  <tr className="bg-slate-50/80 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                    <th className="py-3.5 px-4 sm:py-4 sm:px-6">Assessment Name</th>
                    <th className="py-3.5 px-4 sm:py-4 sm:px-6">Attempt Date</th>
                    <th className="py-3.5 px-4 sm:py-4 sm:px-6">Attempt #</th>
                    <th className="py-3.5 px-4 sm:py-4 sm:px-6">Score</th>
                    <th className="py-3.5 px-4 sm:py-4 sm:px-6">Status</th>
                    <th className="py-3.5 px-4 sm:py-4 sm:px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
                  {history.map((h) => (
                    <tr key={h.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3.5 px-4 sm:py-4 sm:px-6 font-extrabold text-primary min-w-[140px]">{h.assessment_name}</td>
                      <td className="py-3.5 px-4 sm:py-4 sm:px-6 text-slate-500 whitespace-nowrap">{new Date(h.attempt_date).toLocaleDateString()}</td>
                      <td className="py-3.5 px-4 sm:py-4 sm:px-6">{h.attempt_number}</td>
                      <td className="py-3.5 px-4 sm:py-4 sm:px-6 font-bold text-indigo-600 whitespace-nowrap">{h.score !== null ? `${Math.round(h.score)}%` : 'In Progress'}</td>
                      <td className="py-3.5 px-4 sm:py-4 sm:px-6 whitespace-nowrap">
                        {h.status === 'in_progress' ? (
                          <span className="px-2.5 py-1 bg-amber-50 text-amber-600 rounded-md text-[10px] sm:text-[11px] font-bold">In Progress</span>
                        ) : h.passed ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-600 rounded-md text-[10px] sm:text-[11px] font-bold">
                            <CheckCircle2 size={12} /> Passed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-50 text-rose-600 rounded-md text-[10px] sm:text-[11px] font-bold">
                            <XCircle size={12} /> Failed
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 sm:py-4 sm:px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5 sm:gap-2">
                          <Link
                            href={h.status === 'in_progress' ? `/candidate/interview-prep/attempt/${h.id}` : `/candidate/interview-prep/attempt/${h.id}/results`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:px-3 sm:py-1.5 bg-slate-100 hover:bg-secondary hover:text-white text-slate-700 rounded-lg font-bold text-[11px] sm:text-xs transition-all"
                          >
                            {h.status === 'in_progress' ? 'Resume' : 'View Results'}
                          </Link>
                          {h.status !== 'in_progress' && (h.remaining_attempts > 0 || h.max_attempts === 0) && (
                            <Link
                              href={`/candidate/interview-prep/${h.assessment_id}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:px-3 sm:py-1.5 bg-secondary hover:bg-primary text-white rounded-lg font-bold text-[11px] sm:text-xs transition-all"
                            >
                              <RotateCcw size={12} /> Retake
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}
    </div>
  );
}
