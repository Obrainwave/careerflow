'use client';

import React, { useState, useEffect } from 'react';
import { 
  X, 
  Loader2, 
  Search, 
  Tag, 
  Globe, 
  CheckCircle2, 
  AlertCircle, 
  Zap,
  Play
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';

interface BlogFetchDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function BlogFetchDrawer({ isOpen, onClose, onSuccess }: BlogFetchDrawerProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Fetch Options
  const [query, setQuery] = useState('career');
  const [tag, setTag] = useState('');
  const [pages, setPages] = useState(3);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      setTimeout(() => setIsVisible(true), 10);
    } else {
      setIsVisible(false);
      const timer = setTimeout(() => setShouldRender(false), 500);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const handleRunFetch = async () => {
    setLoading(true);
    try {
      await adminApi.fetchAdminBlogsFromApi({
        query: query || undefined,
        tag: tag || undefined,
        pages: pages
      });
      toast.success('Blog fetch triggered successfully!');
      onSuccess?.();
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to trigger blog fetch');
    } finally {
      setLoading(false);
    }
  };

  if (!shouldRender) return null;

  return (
    <div className="fixed inset-0 z-[100] flex justify-end">
      <div 
        className={`absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity duration(500) ${isVisible ? 'opacity-100' : 'opacity-0'}`} 
        onClick={onClose} 
      />
      
      <div 
        className={`relative w-full max-w-lg h-full bg-white shadow-2xl flex flex-col transition-transform duration-500 ease-out ${isVisible ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* Header */}
        <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between bg-white sticky top-0 z-10">
          <div>
            <h2 className="text-xl font-black tracking-tight text-slate-900 uppercase">
              Manual API Fetch
            </h2>
            <p className="text-xs mt-1 font-bold text-slate-400 tracking-wider text-nowrap">GUARDIAN CONTENT INGESTION</p>
          </div>
          <button 
            onClick={onClose}
            className="p-3 rounded-2xl hover:bg-slate-50 transition-colors text-slate-400"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
          
          <div className="flex items-center gap-4 p-5 bg-blue-50 rounded-2xl border border-blue-100">
            <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center text-white shrink-0 shadow-lg shadow-blue-200">
               <Globe size={24} />
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900">Guardian Content API</h4>
              <p className="text-[11px] font-bold text-blue-600/70 uppercase tracking-tight">Connected & Secure</p>
            </div>
          </div>

          {/* Search Query */}
          <div className="space-y-3">
            <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Search Query</label>
            <div className="relative">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
              <input 
                type="text" 
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="e.g. career, interview, workplace"
                className="w-full h-14 pl-12 pr-5 rounded-2xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
              />
            </div>
            <p className="text-[10px] font-bold text-slate-400 px-1 italic leading-relaxed">
              Main search term used to filter articles from the Guardian database.
            </p>
          </div>

          {/* Tag Filtering */}
          <div className="space-y-3">
            <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Target Tag (Optional)</label>
            <div className="relative">
              <Tag size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
              <input 
                type="text" 
                value={tag}
                onChange={e => setTag(e.target.value)}
                placeholder="e.g. business/careers"
                className="w-full h-14 pl-12 pr-5 rounded-2xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
              />
            </div>
            <p className="text-[10px] font-bold text-slate-400 px-1 italic leading-relaxed">
              Specific Guardian section or tag to narrow down results.
            </p>
          </div>

          {/* Max Pages */}
          <div className="space-y-3">
            <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Max Pages</label>
            <input 
              type="number" 
              value={pages}
              onChange={e => setPages(Math.max(1, Math.min(10, parseInt(e.target.value) || 1)))}
              min="1"
              max="10"
              className="w-full h-14 px-5 rounded-2xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
            />
            <p className="text-[10px] font-bold text-slate-400 px-1 italic leading-relaxed">
              Number of pages to fetch (10 articles per page, max 10 pages).
            </p>
          </div>

          {/* Stealth / AI Info */}
          <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100 space-y-4">
            <div className="flex items-center gap-3">
               <Zap size={18} className="text-amber-500" />
               <span className="text-xs font-black uppercase tracking-widest text-slate-700">AI Transformation Active</span>
            </div>
            <p className="text-xs font-bold text-slate-500 leading-relaxed italic">
              Fetched articles will be automatically rewritten using AI to ensure uniqueness and brand alignment before being saved as drafts.
            </p>
          </div>

        </div>

        {/* Footer */}
        <div className="p-8 border-t border-gray-100 bg-slate-50/50 flex flex-col gap-4">
          <div className="flex items-center gap-3 p-4 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-700">
             <CheckCircle2 size={18} className="shrink-0" />
             <p className="text-[10px] font-bold leading-tight uppercase tracking-tight">
               Articles are saved as <span className="font-black underline">Drafts</span>. You can review and publish them from the blog list.
             </p>
          </div>
          <div className="flex gap-4">
            <button 
              type="button"
              onClick={onClose}
              className="flex-1 h-10 rounded-xl font-bold text-sm transition-all hover:bg-white text-slate-400 border border-gray-200"
            >
              Cancel
            </button>
            <button 
              onClick={handleRunFetch}
              disabled={loading}
              className="flex-[2] h-10 bg-blue-600 text-white font-black uppercase tracking-widest text-xs rounded-xl shadow-xl shadow-blue-200 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70"
            >
              {loading ? (
                <Loader2 size={20} className="animate-spin" />
              ) : (
                <>
                  <Play size={16} fill="currentColor" />
                  <span>Fetch Articles</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
