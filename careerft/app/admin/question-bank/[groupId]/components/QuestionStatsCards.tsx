import React from 'react';
import { ListChecks, Type, Code } from 'lucide-react';

interface QuestionStatsCardsProps {
  stats: {
    mcq?: number;
    multiselect?: number;
    true_false?: number;
    essay?: number;
    coding?: number;
  };
}

export default function QuestionStatsCards({ stats }: QuestionStatsCardsProps) {
  if (!stats) return null;

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
      <div className="bg-white px-5 pt-3 pb-4 rounded-2xl border border-slate-200 border-l-[4px] border-l-blue-500 shadow-sm flex flex-col items-start relative overflow-hidden group hover:shadow-md transition-all cursor-default">
        <div className="flex items-center justify-between w-full mb-1">
          <span className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">MCQ</span>
          <div className="p-2 bg-blue-50 rounded-lg text-blue-500"><ListChecks size={18} /></div>
        </div>
        <span className="text-2xl font-black text-slate-800 tracking-tight">{stats.mcq || 0}</span>
      </div>

      <div className="bg-white px-5 pt-3 pb-4 rounded-2xl border border-slate-200 border-l-[4px] border-l-indigo-500 shadow-sm flex flex-col items-start relative overflow-hidden group hover:shadow-md transition-all cursor-default">
        <div className="flex items-center justify-between w-full mb-1">
          <span className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">Multi</span>
          <div className="p-2 bg-indigo-50 rounded-lg text-indigo-500"><ListChecks size={18} /></div>
        </div>
        <span className="text-2xl font-black text-slate-800 tracking-tight">{stats.multiselect || 0}</span>
      </div>

      <div className="bg-white px-5 pt-3 pb-4 rounded-2xl border border-slate-200 border-l-[4px] border-l-emerald-500 shadow-sm flex flex-col items-start relative overflow-hidden group hover:shadow-md transition-all cursor-default">
        <div className="flex items-center justify-between w-full mb-1">
          <span className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">True / False</span>
          <div className="p-2 bg-emerald-50 rounded-lg text-emerald-500"><ListChecks size={18} /></div>
        </div>
        <span className="text-2xl font-black text-slate-800 tracking-tight">{stats.true_false || 0}</span>
      </div>

      <div className="bg-white px-5 pt-3 pb-4 rounded-2xl border border-slate-200 border-l-[4px] border-l-amber-500 shadow-sm flex flex-col items-start relative overflow-hidden group hover:shadow-md transition-all cursor-default">
        <div className="flex items-center justify-between w-full mb-1">
          <span className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">Essay</span>
          <div className="p-2 bg-amber-50 rounded-lg text-amber-500"><Type size={18} /></div>
        </div>
        <span className="text-2xl font-black text-slate-800 tracking-tight">{stats.essay || 0}</span>
      </div>

      <div className="bg-white px-5 pt-3 pb-4 rounded-2xl border border-slate-200 border-l-[4px] border-l-purple-500 shadow-sm flex flex-col items-start relative overflow-hidden group hover:shadow-md transition-all cursor-default">
        <div className="flex items-center justify-between w-full mb-1">
          <span className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">Coding</span>
          <div className="p-2 bg-purple-50 rounded-lg text-purple-500"><Code size={18} /></div>
        </div>
        <span className="text-2xl font-black text-slate-800 tracking-tight">{stats.coding || 0}</span>
      </div>
    </div>
  );
}
