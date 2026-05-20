'use client';

import React from 'react';
import { Loader2, Briefcase, FileText, Plane } from 'lucide-react';
import { JobBoardFeed } from './components/Feed';
import { useFilters } from './context/FiltersContext';
import { FlowType } from './layout';

export default function LandingPage() {
  const { filters, setFilters, flow, setFlow, isLoading, setIsLoading } = useFilters();

  const handleFlowChange = (nextFlow: FlowType) => {
    setFlow(nextFlow);
    setFilters(prev => ({
      ...prev,
      category_id: undefined,
      salary_min: undefined,
      salary_max: undefined,
      type: undefined,
      location: undefined,
      page: 1,
    }));
  };

  const title = flow === 'jobs' 
    ? 'Trending Roles & Insights' 
    : flow === 'blog' 
      ? 'Latest Career Insights' 
      : 'Explore Your Next Destination';

  return (
    <div className="space-y-8 pb-20">
      {/* Mobile-First Flow Switcher (Tabs) */}
      <div className="lg:hidden">
        <div className="bg-white/50 backdrop-blur-md p-1.5 rounded-2xl border border-slate-100 flex items-center gap-1 shadow-sm">
          {(['jobs', 'blog', 'travel'] as FlowType[]).map((f) => {
            const Icon = f === 'jobs' ? Briefcase : f === 'blog' ? FileText : Plane;
            const isActive = flow === f;
            return (
              <button
                key={f}
                onClick={() => handleFlowChange(f)}
                className={`flex-1 flex items-center justify-center py-3 rounded-xl transition-all gap-2 font-bold text-xs uppercase tracking-widest ${
                  isActive ? 'bg-[#1a45d0] text-white shadow-lg shadow-blue-100 scale-[1.02]' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <Icon size={16} strokeWidth={isActive ? 3 : 2} />
                <span>{f}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Title Section */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-[#071275]">
            {title}
          </h1>
          {isLoading && (
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-50 text-blue-600">
              <Loader2 size={16} className="animate-spin" />
            </div>
          )}
        </div>
        {(filters.q || filters.category_id || filters.location || filters.type) && (
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
            Filtering Results
            {filters.q && <> for <span className="text-secondary">"{filters.q}"</span></>}
          </p>
        )}
      </div>

      {/* Live Backend Feed */}
      <JobBoardFeed filters={filters} flow={flow} onLoadingChange={setIsLoading} />
    </div>
  );
}
