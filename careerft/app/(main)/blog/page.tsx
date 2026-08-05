'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronRight, LayoutGrid, X } from 'lucide-react';
import { JobBoardFeed } from '../components/Feed';
import { useFilters } from '../context/FiltersContext';
import BlogSidebar from './components/BlogSidebar';
import BlogTracker from '../components/BlogTracker';
import AdSlot from '../components/AdSlot';

export default function BlogPage() {
  const { filters, setFilters, setFlow } = useFilters();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [committedSearch, setCommittedSearch] = useState<string | null>(null);
  const [committedCategory, setCommittedCategory] = useState<string | null>(null);

  React.useEffect(() => {
    setFlow('blog');
  }, [setFlow]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3">
      {(committedSearch || committedCategory) && (
        <BlogTracker searchQuery={committedSearch ?? undefined} categoryName={committedCategory ?? undefined} />
      )}
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-6">
        <Link href="/" className="hover:text-secondary transition-colors">Home</Link>
        <ChevronRight size={10} strokeWidth={3} className="text-slate-300" />
        <span className="text-slate-600">Blog</span>
      </div>

      {/* Hero */}
      <div className="mb-8 border-b border-slate-100 pb-6">
        <h1 className="text-3xl md:text-5xl font-black tracking-tight text-[#071275] mb-4 leading-[1.1]">
          Ideas worth <span className="text-secondary">reading.</span>
        </h1>
        <p className="text-sm md:text-base text-slate-400 font-medium max-w-xl leading-relaxed">
          Career moves, industry signals, and perspectives from the people shaping modern work.
        </p>
      </div>

      {/* Mobile Sidebar Trigger */}
      <div className="lg:hidden sticky top-20 z-30 mb-8">
        <button
          onClick={() => setIsSidebarOpen(true)}
          className="flex items-center justify-center gap-3 w-full py-4 bg-white border-2 border-slate-100 text-[#071275] font-black uppercase tracking-widest text-[11px] rounded-2xl shadow-sm active:scale-[0.98] transition-all"
        >
          <LayoutGrid size={16} className="text-secondary" />
          <span>Browse Categories</span>
          {filters.category_id && (
            <span className="w-2 h-2 bg-secondary rounded-full" />
          )}
        </button>
      </div>

      {/* Main Content Layout */}
      <div className="flex flex-col lg:flex-row gap-12">
        {/* Left Column: Feed */}
        <div className="flex-1 min-w-0">
          <AdSlot page="blog_list" position="below_header" /><br />
          <AdSlot page="blog_list" position="in_feed" /><br />
          <JobBoardFeed filters={filters} flow="blog" showTaxonomy={true} /><br />
          <AdSlot page="blog_list" position="in_feed" />
        </div>

        {/* Right Column: Sidebar / Mobile Drawer */}
        <div className={`
          fixed inset-0 z-50 lg:relative lg:inset-auto lg:z-auto lg:w-80 shrink-0
          ${isSidebarOpen ? 'pointer-events-auto' : 'pointer-events-none lg:pointer-events-auto'}
        `}>
          {/* Overlay */}
          <div
            className={`absolute inset-0 bg-slate-900/40 backdrop-blur-sm lg:hidden transition-opacity duration-300 ${isSidebarOpen ? 'opacity-100' : 'opacity-0'}`}
            onClick={() => setIsSidebarOpen(false)}
          />

          {/* Drawer Content - Sliding from right */}
          <div className={`
            absolute right-0 top-0 w-[85%] max-w-[320px] h-full bg-white p-6 overflow-y-auto lg:relative lg:right-auto lg:top-auto lg:p-0 lg:w-full lg:bg-transparent lg:overflow-visible transition-transform duration-300 lg:transform-none
            ${isSidebarOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}
          `}>
            {/* Mobile Header */}
            <div className="flex items-center justify-between mb-8 lg:hidden">
              <h2 className="text-lg font-black text-[#071275]">Categories</h2>
              <button
                onClick={() => setIsSidebarOpen(false)}
                className="p-2 rounded-xl bg-slate-50 text-slate-400"
              >
                <X size={20} />
              </button>
            </div>

            <div className="lg:sticky lg:top-24 self-start pb-10 lg:pb-0">
              <BlogSidebar
                filters={filters}
                onFiltersChange={(newFilters) => {
                  setFilters(newFilters);
                  // Close on mobile after selection for better UX
                  setIsSidebarOpen(false);
                }}
                onCategoryCommit={(name) => {
                  setCommittedCategory(name);
                }}
                onSearchCommit={(q) => {
                  setCommittedSearch(q);
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
