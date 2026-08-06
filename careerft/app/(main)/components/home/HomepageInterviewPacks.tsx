'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { jobBoardApi } from '@/lib/api';
import { Clock, Eye, List, ArrowRight, Loader2 } from 'lucide-react';

export default function HomepageInterviewPacks() {
  const [packs, setPacks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    jobBoardApi
      .getInterviewPacks({ page: 1 })
      .then((res: any) => {
        const list = Array.isArray(res) ? res : (res?.data || []);
        setPacks(list.slice(0, 6));
      })
      .catch(() => setPacks([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 size={28} className="animate-spin text-slate-300" />
      </div>
    );
  }

  if (packs.length === 0) return null;

  return (
    <section className="py-8 md:py-12 bg-gradient-to-br from-[#071275]/5 via-white to-blue-50/30 border-t border-slate-100">
      <div className="max-w-[1280px] mx-auto px-3 lg:px-4 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-2">
            <span className="text-xs font-black uppercase tracking-[0.2em] text-[#1a45d0]">
              Interview Prep Hub
            </span>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#071275]">
              Ace Your Next <span className="text-[#1a45d0]">Interview</span>
            </h2>
            <p className="text-sm text-slate-500 font-medium max-w-lg">
              Expert-curated question packs across HR, Sales, Tech, and more — with in-depth answers.
            </p>
          </div>
          <Link
            href="/interviews"
            className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 text-slate-700 text-sm font-bold rounded-xl hover:bg-slate-50 hover:text-[#1a45d0] transition-colors shadow-sm shrink-0"
          >
            Browse All Packs
            <ArrowRight size={14} />
          </Link>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {packs.map((pack) => (
            <div
              key={pack.id}
              className="group bg-white rounded-3xl border border-slate-100 p-6 shadow-sm hover:shadow-xl hover:border-blue-100 transition-all duration-300 flex flex-col"
            >
              {/* Accent bar */}
              <div className="w-10 h-1 rounded-full bg-gradient-to-r from-[#1a45d0] to-blue-400 mb-4" />

              <div className="flex-1">
                <h3 className="text-lg font-black text-[#071275] mb-2 group-hover:text-[#1a45d0] transition-colors line-clamp-2 leading-snug">
                  {pack.title}
                </h3>
                <p className="text-sm text-slate-500 font-medium mb-5 line-clamp-2 leading-relaxed">
                  {pack.description ||
                    `Prepare for your next role with our comprehensive ${pack.title.toLowerCase()} guide.`}
                </p>

                <div className="flex flex-wrap items-center gap-2 mb-5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50 px-3 py-1.5 rounded-xl">
                    <List size={13} />
                    {pack.questions_count} Qs
                  </div>
                  {pack.estimated_read_time && (
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50 px-3 py-1.5 rounded-xl">
                      <Clock size={13} />
                      {pack.estimated_read_time}m Read
                    </div>
                  )}
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50 px-3 py-1.5 rounded-xl">
                    <Eye size={13} />
                    {pack.views_count} Views
                  </div>
                </div>
              </div>

              <Link
                href={`/interviews/${pack.slug}`}
                className="flex items-center justify-center gap-2 w-full py-3 bg-[#071275]/5 text-[#071275] font-black uppercase tracking-widest text-[11px] rounded-xl group-hover:bg-[#1a45d0] group-hover:text-white transition-all"
              >
                View Questions
                <ArrowRight size={13} />
              </Link>
            </div>
          ))}
        </div>

        {/* Mobile CTA */}
        <div className="sm:hidden text-center">
          <Link
            href="/interviews"
            className="inline-flex items-center gap-2 px-8 py-3 rounded-xl bg-[#1a45d0] text-white hover:bg-[#1538a8] transition-all font-bold text-xs uppercase tracking-wider shadow-lg shadow-blue-900/10 active:scale-95 group"
          >
            Browse All Question Packs
            <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>
    </section>
  );
}
