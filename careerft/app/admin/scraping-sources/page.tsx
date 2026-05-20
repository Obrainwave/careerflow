'use client';

import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  MoreVertical, 
  Play, 
  Clock, 
  ExternalLink,
  Briefcase,
  Plane,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Edit2,
  Loader2,
  Settings
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';
import AdminScrapingSourceDrawer from './AdminScrapingSourceDrawer';
import ScrapingStatusIndicator from '../components/ScrapingStatusIndicator';

export default function ScrapingSourcesPage() {
  const [sources, setSources] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedSource, setSelectedSource] = useState<any | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState<number | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchSources();
  }, []);

  const fetchSources = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getScrapingSources();
      setSources(res.data);
    } catch (err: any) {
      toast.error(err.message || 'Failed to fetch scraping sources');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirmId) return;
    setIsDeleting(true);
    try {
      await adminApi.deleteScrapingSource(deleteConfirmId);
      toast.success('Source deleted successfully');
      setDeleteConfirmId(null);
      fetchSources();
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete source');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleTriggerScrape = async (id: number) => {
    try {
      await adminApi.triggerScrape({ ids: [id] });
      toast.success('Scraper triggered in background');
    } catch (err: any) {
      toast.error(err.message || 'Failed to trigger scraper');
    }
  };

  const filteredSources = sources.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.url.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black tracking-tight text-slate-900">Scraping Sources</h1>
          <p className="text-xs mt-1 text-slate-500 font-medium">Configure and monitor automated data extraction targets.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Search targets..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="h-10 pl-11 pr-4 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-100 transition-all w-64 font-bold"
            />
          </div>
          <button 
            onClick={() => { setSelectedSource(null); setIsDrawerOpen(true); }}
            className="flex items-center gap-2 px-6 py-2 bg-[var(--secondary)] text-white font-bold rounded-xl shadow-lg hover:scale-105 active:scale-95 transition-all"
          >
            <Plus size={18} />
            <span>New Source</span>
          </button>
        </div>
      </div>

      {/* Scraping Progress Indicator */}
      <ScrapingStatusIndicator />

      {loading ? (
        <div className="flex flex-col items-center justify-center py-32 space-y-4">
          <Loader2 size={40} className="animate-spin text-blue-500" />
          <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Fetching Data Sources...</p>
        </div>
      ) : filteredSources.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-32 space-y-4 bg-white rounded-[2rem] border-2 border-dashed border-slate-100">
          <div className="w-16 h-16 rounded-3xl bg-slate-50 flex items-center justify-center text-slate-300">
             <Settings size={32} />
          </div>
          <div className="text-center">
            <p className="text-sm font-black text-slate-900">No sources found</p>
            <p className="text-xs font-bold text-slate-400 mt-1">Add your first scraping target to begin data ingestion.</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSources.map((source) => (
            <div 
              key={source.id}
              className="bg-white rounded-[2rem] border border-slate-200 p-6 flex flex-col gap-5 hover:shadow-xl hover:shadow-slate-200/50 transition-all group relative"
            >
              <div className="flex items-start justify-between">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-inner ${
                  source.type === 'job' ? 'bg-blue-50 text-blue-600' : 'bg-emerald-50 text-emerald-600'
                }`}>
                  {source.type === 'job' ? <Briefcase size={24} /> : <Plane size={24} />}
                </div>
                
                <div className="relative">
                  <button 
                    onClick={() => setIsDropdownOpen(isDropdownOpen === source.id ? null : source.id)}
                    className="p-2 rounded-xl hover:bg-slate-50 text-slate-400 transition-colors"
                  >
                    <MoreVertical size={20} />
                  </button>

                  {isDropdownOpen === source.id && (
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-2xl border border-slate-50 py-2 z-20 animate-in fade-in zoom-in duration-200">
                      <button 
                        onClick={() => { setSelectedSource(source); setIsDrawerOpen(true); setIsDropdownOpen(null); }}
                        className="w-full px-4 py-2.5 text-left text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center gap-3"
                      >
                        <Edit2 size={14} className="text-blue-500" /> Edit Source
                      </button>
                      <button 
                        onClick={() => { handleTriggerScrape(source.id); setIsDropdownOpen(null); }}
                        className="w-full px-4 py-2.5 text-left text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center gap-3"
                      >
                        <Play size={14} className="text-emerald-500" /> Run Now
                      </button>
                      <div className="my-1 border-t border-slate-50" />
                      <button 
                        onClick={() => { setDeleteConfirmId(source.id); setIsDropdownOpen(null); }}
                        className="w-full px-4 py-2.5 text-left text-xs font-bold text-red-500 hover:bg-red-50 flex items-center gap-3"
                      >
                        <Trash2 size={14} /> Delete Source
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  {source.name}
                  {source.is_active ? (
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  ) : (
                    <div className="w-2 h-2 rounded-full bg-slate-300" />
                  )}
                </h3>
                <p className="text-[12px] font-bold text-slate-400 flex items-center gap-1 truncate">
                  <ExternalLink size={10} />
                  {source.url}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-50 grid grid-cols-2 gap-4">
                <div className="space-y-0.5">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Frequency</p>
                  <p className="text-[11px] font-black text-slate-700 capitalize">{source.frequency}</p>
                </div>
                <div className="space-y-0.5 text-right">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Type</p>
                  <p className="text-[11px] font-black text-blue-600 uppercase tracking-tighter">{source.type}</p>
                </div>
              </div>

              <button 
                onClick={() => handleTriggerScrape(source.id)}
                className="w-full h-10 mt-2 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center gap-2 text-[11px] font-black text-slate-600 hover:bg-[var(--secondary)] hover:text-white hover:border-transparent transition-all active:scale-95 group"
              >
                <Play size={14} fill="currentColor" className="group-hover:text-white" />
                <span>Trigger Manual Sync</span>
              </button>
            </div>
          ))}
        </div>
      )}

      <AdminScrapingSourceDrawer 
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onSuccess={fetchSources}
        source={selectedSource}
      />

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-6 py-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setDeleteConfirmId(null)} />
          <div className="relative bg-white w-full max-w-sm rounded-[1.5rem] shadow-2xl p-8 animate-in zoom-in-95 duration-200 text-center border border-slate-100">
            <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-6 shadow-sm">
              <Trash2 size={32} />
            </div>
            <h2 className="text-2xl font-black text-[#071275] mb-2 tracking-tight">Delete Source?</h2>
            <p className="text-slate-500 font-medium mb-10 leading-relaxed">
              Are you sure you want to delete this scraping source? This will stop all automated schedules for this target.
            </p>
            <div className="flex gap-4">
              <button 
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-xl font-black uppercase tracking-widest text-[10px] hover:bg-slate-200 transition-all"
              >
                Cancel
              </button>
              <button 
                onClick={handleDelete}
                disabled={isDeleting}
                className="flex-1 py-4 bg-red-500 text-white rounded-xl font-black uppercase tracking-widest text-[10px] shadow-xl shadow-red-500/20 hover:bg-red-600 transition-all disabled:opacity-50"
              >
                {isDeleting ? <Loader2 className="animate-spin mx-auto" size={18} /> : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
