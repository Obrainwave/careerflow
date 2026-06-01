import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Target, RefreshCw, BarChart, ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Our Methodology | CareerFlow',
  description: 'Learn how CareerFlow sources, ranks, and verifies remote jobs to ensure you get the best opportunities.',
};

export default function MethodologyPage() {
  return (
    <div className="w-full bg-[#fcfdfe] text-slate-800 antialiased font-sans pt-12 pb-20">
      <div className="max-w-[1024px] mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        
        {/* Header */}
        <div className="text-center space-y-6 max-w-3xl mx-auto">
          <span className="text-xs font-black uppercase tracking-[0.2em] text-[#1a45d0]">Transparency First</span>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[#071275] leading-tight">
            How We Source and Rank Opportunities
          </h1>
          <p className="text-sm sm:text-base text-slate-500 font-medium leading-relaxed">
            At CareerFlow, trust is our currency. We employ a rigorous, multi-layered approach to ensure every job listing, salary estimate, and company profile meets our high standards for quality and authenticity.
          </p>
        </div>

        {/* Pillars of Methodology */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Pillar 1 */}
          <div className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-6">
              <ShieldCheck size={28} />
            </div>
            <h3 className="text-xl font-black text-[#071275]">Verification & Authenticity</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              Every employer on CareerFlow undergoes a strict verification process. We cross-reference company registration details, domain authority, and active digital footprints to filter out scams and ghost jobs.
            </p>
          </div>

          {/* Pillar 2 */}
          <div className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-6">
              <Target size={28} />
            </div>
            <h3 className="text-xl font-black text-[#071275]">Algorithmic Ranking</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              Listings aren't just chronological. Our ranking algorithm prioritizes jobs based on response rates, salary transparency, and historical candidate satisfaction, ensuring the best roles surface first.
            </p>
          </div>

          {/* Pillar 3 */}
          <div className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-6">
              <RefreshCw size={28} />
            </div>
            <h3 className="text-xl font-black text-[#071275]">Real-time Updates</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              The job market moves fast. Our platform syncs data every 15 minutes. Filled positions are automatically deprecated to prevent you from wasting time applying to closed roles.
            </p>
          </div>

          {/* Pillar 4 */}
          <div className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mb-6">
              <BarChart size={28} />
            </div>
            <h3 className="text-xl font-black text-[#071275]">Salary Estimates</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              When a company doesn't disclose pay, we utilize a proprietary model analyzing over 500,000 data points across similar roles, locations, and company sizes to provide a highly accurate estimated range.
            </p>
          </div>

        </div>

        {/* CTA */}
        <div className="bg-[#071275] rounded-[40px] p-10 text-center relative overflow-hidden flex flex-col items-center">
          <div className="absolute right-[-10%] top-[-20%] w-[400px] h-[400px] bg-blue-500/10 rounded-full blur-[80px]" />
          <h2 className="text-2xl font-black text-white mb-4 z-10">Ready to find your next role?</h2>
          <p className="text-blue-100/70 text-sm mb-8 z-10 max-w-lg">
            Experience the difference of a curated, verified, and transparent career platform.
          </p>
          <Link 
            href="/jobs"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-white text-[#071275] hover:bg-blue-50 transition-all font-bold text-xs uppercase tracking-wider z-10"
          >
            <span>Explore Jobs Now</span>
            <ArrowRight size={16} />
          </Link>
        </div>

      </div>
    </div>
  );
}
