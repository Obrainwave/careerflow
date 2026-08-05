'use client';

import React, { useState, useEffect } from 'react';
import { jobBoardApi } from '@/lib/api';
import { Clock, Eye, List, Search, ArrowRight, Loader2 } from 'lucide-react';
import Link from 'next/link';
import AdSlot from '../components/AdSlot';

export default function InterviewPackList() {
  const [packs, setPacks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<any>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const fetchPacks = async () => {
      setLoading(true);
      try {
        let guestPrefsParam: string | undefined;
        if (!debouncedSearch) {
          try {
            const stored = localStorage.getItem('guest_preferences');
            if (stored) {
              const arr: string[] = JSON.parse(stored);
              if (arr.length > 0) {
                guestPrefsParam = arr.join(', ');
              }
            }
          } catch (_) { }
        }

        const res = await jobBoardApi.getInterviewPacks({ 
          q: debouncedSearch, 
          page,
          ...(guestPrefsParam ? { guest_preferences: guestPrefsParam } : {})
        });
        
        // Handle both paginated and direct array responses safely
        setPacks(Array.isArray(res) ? res : (res?.data || []));
        setMeta(res);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchPacks();
  }, [debouncedSearch, page]);

  return (
    <div className="space-y-8">
      <AdSlot page="interview_list" position="below_header" />
      <AdSlot page="interview_list" position="in_feed" />
      {/* Search Bar */}
      <div className="max-w-xl mx-auto relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search for an interview role (e.g. HR, Project Manager)..."
          className="w-full pl-12 pr-4 py-3.5 bg-white border-2 border-slate-100 rounded-2xl text-sm focus:outline-none focus:ring-4 focus:ring-[#071275]/10 focus:border-[#071275] transition-all font-medium text-slate-800 shadow-sm"
        />
      </div>

      {/* Grid */}
      {loading && packs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400">
          <Loader2 size={32} className="animate-spin mb-4" />
          <p className="font-bold">Loading packs...</p>
        </div>
      ) : packs.length === 0 ? (
        <div className="text-center py-20 bg-slate-50 rounded-3xl border border-slate-100">
          <p className="text-slate-500 font-medium">No interview packs found matching your search.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {packs.map((pack) => (
              <div key={pack.id} className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm hover:shadow-xl hover:border-blue-100 transition-all duration-300 flex flex-col group">
                <div className="flex-1">
                  <h3 className="text-xl font-black text-[#071275] mb-3 group-hover:text-secondary transition-colors">
                    {pack.title}
                  </h3>
                  <p className="text-sm text-slate-500 font-medium mb-6 line-clamp-2">
                    {pack.description || `Prepare for your next role with our comprehensive list of ${pack.title.toLowerCase()}.`}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 mb-6">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50 px-3 py-1.5 rounded-xl">
                      <List size={14} className="text-slate-400" />
                      {pack.questions_count} Qs
                    </div>
                    {pack.estimated_read_time && (
                      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50 px-3 py-1.5 rounded-xl">
                        <Clock size={14} className="text-slate-400" />
                        {pack.estimated_read_time}m Read
                      </div>
                    )}
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50 px-3 py-1.5 rounded-xl">
                      <Eye size={14} className="text-slate-400" />
                      {pack.views_count} Views
                    </div>
                  </div>
                </div>

                <Link href={`/interviews/${pack.slug}`} className="flex items-center justify-center gap-2 w-full py-3 bg-[#071275]/5 text-[#071275] font-black uppercase tracking-widest text-[11px] rounded-xl group-hover:bg-[#071275] group-hover:text-white transition-all">
                  View Questions <ArrowRight size={14} />
                </Link>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {meta && meta.last_page > 1 && (
            <div className="flex justify-center items-center gap-4 pt-8">
              <button
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
                className="px-6 py-2.5 text-xs font-black uppercase tracking-widest bg-white border-2 border-slate-100 rounded-xl disabled:opacity-50 hover:border-[#071275] hover:text-[#071275] transition-all"
              >
                Previous
              </button>
              <span className="text-sm font-bold text-slate-400">
                Page {page} of {meta.last_page}
              </span>
              <button
                disabled={page === meta.last_page}
                onClick={() => setPage(p => p + 1)}
                className="px-6 py-2.5 text-xs font-black uppercase tracking-widest bg-white border-2 border-slate-100 rounded-xl disabled:opacity-50 hover:border-[#071275] hover:text-[#071275] transition-all"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
