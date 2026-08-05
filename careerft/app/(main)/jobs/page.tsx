'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { ChevronRight, ChevronDown, Sliders, X } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { JobBoardFeed } from '../components/Feed';
import JobFiltersSidebar from './components/JobFiltersSidebar';
import { useFilters } from '../context/FiltersContext';
import { jobBoardApi, candidateApi } from '@/lib/api';
import GuestTracker from '../components/GuestTracker';
import { useAuth } from '@/lib/hooks/useAuth';
import AdSlot from '../components/AdSlot';

function JobsPageInner() {
  const searchParams = useSearchParams();
  const { filters, setFilters, setFlow } = useFilters();
  const [stats, setStats] = useState<{ total: number; new_today: number } | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [meta, setMeta] = useState<{ total: number; from: number; to: number } | null>(null);
  const [committedSearch, setCommittedSearch] = useState<string | null>(null);
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [showPreference, setShowPreference] = useState(false);

  useEffect(() => {
    setFlow('jobs');

    // Sync filters if searchParams change (navigation)
    const companyId = searchParams.get('company_id');
    if (companyId) {
      setFilters(prev => ({ ...prev, company_id: companyId }));
    }

    jobBoardApi.getJobStats()
      .then(setStats)
      .catch(err => console.error('Failed to fetch job stats:', err));
  }, [searchParams]);

  useEffect(() => {
    if (authLoading) return;

    const guestPrefs = localStorage.getItem('guest_preferences');
    const hasGuestPrefs = !!guestPrefs && guestPrefs.trim().length > 0;

    if (!isAuthenticated) {
      setShowPreference(hasGuestPrefs);
    } else {
      candidateApi.getMyResumes().then(resumes => {
        const hasResume = resumes && resumes.length > 0;
        setShowPreference(hasResume || hasGuestPrefs);
      }).catch(() => {
        setShowPreference(hasGuestPrefs);
      });
    }
  }, [isAuthenticated, authLoading]);

  const focusSearchInput = () => {
    if (window.innerWidth < 1024 && !isSidebarOpen) {
      setIsSidebarOpen(true);
    }

    setTimeout(() => {
      const input = document.getElementById('job-search-input');
      if (input) {
        input.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => input.focus(), 300);
      }
    }, window.innerWidth < 1024 ? 300 : 50);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3">
      {committedSearch && <GuestTracker searchQuery={committedSearch} />}
      {/* Navigation Breadcrumbs */}
      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-4">
        <Link href="/" className="hover:text-primary transition-colors">Home</Link>
        <ChevronRight size={10} strokeWidth={3} className="text-slate-300" />
        <span className="text-slate-600">Job Board</span>
      </div>

      {/* Hero Section */}
      <div className="mb-8 border-b border-slate-100 pb-3">
        <div className="flex flex-col gap-4">
          {/* Top Row: Title + Buttons */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <h1 className="text-3xl md:text-5xl font-black tracking-tight text-[#071275] leading-tight max-w-2xl">
              Find your next <span className="text-secondary">career milestone</span>
            </h1>

            <div className="flex items-center gap-3 shrink-0 w-full md:w-auto">
              <button
                onClick={focusSearchInput}
                className="flex-1 md:flex-none px-3 md:px-6 py-3.5 bg-[#071275] text-white font-black uppercase tracking-widest text-[11px] rounded-xl hover:bg-[#071275]/90 transition-all shadow-lg shadow-[#071275]/20 flex items-center justify-center gap-2"
              >
                Find a Job
              </button>
              <Link
                href="/company/jobs/create"
                className="flex-1 md:flex-none px-3 md:px-6 py-3.5 bg-secondary text-white font-black uppercase tracking-widest text-[11px] rounded-xl hover:opacity-90 transition-all shadow-lg shadow-secondary/20 text-center flex items-center justify-center gap-2"
              >
                Post a Job
              </Link>
            </div>
          </div>

          {/* Bottom Row: Paragraph + Stats */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mt-2">
            <p className="text-sm md:text-lg text-slate-500 font-medium leading-relaxed max-w-2xl">
              Explore thousands of verified job listings from industry-leading companies.
              Our platform connects top talent with the most innovative workplaces.
            </p>

            <div className="flex items-center gap-6 self-start md:self-end">
              <div className="text-right">
                <div className="text-2xl font-black text-[#071275]">
                  {stats ? (stats.total >= 1000 ? `${(stats.total / 1000).toFixed(1)}k+` : stats.total) : '...'}
                </div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Active Postings</div>
              </div>
              <div className="w-px h-10 bg-slate-100" />
              <div className="text-right">
                <div className="text-2xl font-black text-secondary">
                  {stats ? stats.new_today : '...'}
                </div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">New Today</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Filter Trigger */}
      <div className="lg:hidden sticky top-20 z-30 mb-6">
        <button
          onClick={() => setIsSidebarOpen(true)}
          className="flex items-center justify-center gap-3 w-full py-4 bg-[#071275] text-white font-black uppercase tracking-widest text-[11px] rounded-2xl shadow-xl hover:scale-[0.98] transition-all"
        >
          <Sliders size={16} />
          <span>Filters &amp; Search</span>
          {Object.values(filters).filter(v => v !== '' && v !== null && v !== undefined && v !== 0 && v !== 'newest' && v !== 1).length > 0 && (
            <span className="w-2 h-2 bg-secondary rounded-full" />
          )}
        </button>
      </div>

      {/* Main Content Layout */}
      <div className="flex flex-col lg:flex-row gap-12">
        {/* Left Column: Sidebar / Mobile Drawer */}
        <div className={`
          fixed inset-0 z-50 lg:relative lg:inset-auto lg:z-auto lg:w-80 shrink-0
          ${isSidebarOpen ? 'pointer-events-auto' : 'pointer-events-none lg:pointer-events-auto'}
        `}>
          {/* Overlay */}
          <div
            className={`absolute inset-0 bg-slate-900/40 backdrop-blur-sm lg:hidden transition-opacity duration-300 ${isSidebarOpen ? 'opacity-100' : 'opacity-0'}`}
            onClick={() => setIsSidebarOpen(false)}
          />

          {/* Drawer Content */}
          <div className={`
            relative w-[85%] max-w-[320px] h-full bg-white p-6 overflow-y-auto lg:p-0 lg:w-full lg:bg-transparent lg:overflow-visible transition-transform duration-300 lg:transform-none
            ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          `}>
            {/* Mobile Header */}
            <div className="flex items-center justify-between mb-8 lg:hidden">
              <h2 className="text-lg font-black text-[#071275]">Filters</h2>
              <button
                onClick={() => setIsSidebarOpen(false)}
                className="p-2 rounded-xl bg-slate-50 text-slate-400"
              >
                <X size={20} />
              </button>
            </div>

            <div className="lg:sticky lg:top-24 self-start pb-10 lg:pb-0">
              <JobFiltersSidebar
                filters={filters}
                onFiltersChange={(newFilters) => {
                  setFilters(newFilters);
                }}
                onSearchCommit={(q) => {
                  setCommittedSearch(q);
                }}
              />

              {/* Mobile Apply Button */}
              <div className="mt-4 lg:hidden">
                <button
                  onClick={() => setIsSidebarOpen(false)}
                  className="w-full h-14 bg-[#071275] text-white font-black uppercase tracking-widest text-[11px] rounded-2xl shadow-lg"
                >
                  Apply Filters
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Feed */}
        <div className="flex-1 min-w-0">
          {/* List Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div className="text-[10px] md:text-[12px] font-black uppercase tracking-[0.2em] text-slate-400">
              {meta ? (
                <>Showing listings <span className="text-secondary">{meta.from}</span> to <span className="text-secondary">{meta.to}</span> out of <span className="text-secondary">{meta.total}</span></>
              ) : (
                'Loading listings...'
              )}
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Sort:</span>
              <div className="relative">
                <select
                  value={showPreference && !filters.sort ? 'relevance' : (filters.sort ?? 'newest')}
                  onChange={(e) => setFilters({ ...filters, sort: e.target.value as any, page: 1 })}
                  className="pl-4 pr-10 py-2 rounded-xl border border-slate-100 bg-white outline-none appearance-none text-[10px] font-black uppercase tracking-widest text-slate-600 cursor-pointer shadow-sm"
                >
                  {showPreference && <option value="relevance" disabled hidden>Relevance</option>}
                  <option value="newest">Newest</option>
                  <option value="oldest">Oldest</option>
                  <option value="salary_high">Salary: High to Low</option>
                  <option value="salary_low">Salary: Low to High</option>
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>
          </div>

          <AdSlot page="jobs" position="below_header" />
          <AdSlot page="jobs" position="in_feed" /><br />

          <JobBoardFeed
            filters={filters}
            flow="jobs"
            hideBlogs={true}
            onMetaChange={setMeta}
          /><br />
          <AdSlot page="jobs" position="in_feed" />
        </div>
      </div>
    </div>
  );
}

export default function JobsPage() {
  return (
    <Suspense fallback={null}>
      <JobsPageInner />
    </Suspense>
  );
}
