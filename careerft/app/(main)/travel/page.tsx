'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { JobBoardFeed } from '../components/Feed';
import { useFilters } from '../context/FiltersContext';
import TravelSidebar from './components/TravelSidebar';
import AdSlot from '../components/AdSlot';

export default function TravelPage() {
  const { filters, setFilters, setFlow } = useFilters();

  React.useEffect(() => {
    setFlow('travel');
  }, [setFlow]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-3">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-6">
        <Link href="/" className="hover:text-secondary transition-colors">Home</Link>
        <ChevronRight size={10} strokeWidth={3} className="text-slate-300" />
        <span className="text-slate-600">Travel</span>
      </div>

      {/* Hero */}
      <div className="mb-8 border-b border-slate-100 pb-6">
        <h1 className="text-2xl md:text-5xl font-black tracking-tight text-[#071275] mb-4 leading-[1.1]">
          Work from <span className="text-secondary">anywhere.</span>
        </h1>
        <p className="text-base text-slate-400 font-medium max-w-xl leading-relaxed">
          Top destinations for remote workers and digital nomads with cost of living, internet speeds, and curated essentials.
        </p>
      </div>

      {/* Main Content Layout */}
      <div className="flex flex-col lg:flex-row gap-12">
        {/* Left Column: Feed */}
        <div className="flex-1 min-w-0">
          <AdSlot page="travel_list" position="below_header" />
          <AdSlot page="travel_list" position="in_feed" />
          <JobBoardFeed filters={filters} flow="travel" variant="grid" />
        </div>

        {/* Right Column: Sidebar */}
        <div className="w-full lg:w-80 shrink-0">
          <div className="lg:sticky lg:top-24 self-start">
            <TravelSidebar filters={filters} onFiltersChange={setFilters} />
          </div>
        </div>
      </div><br />
      <AdSlot page="travel_list" position="above_footer" />
    </div>
  );
}
