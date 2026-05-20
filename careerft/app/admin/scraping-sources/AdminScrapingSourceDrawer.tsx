'use client';

import React, { useState, useEffect } from 'react';
import { X, Loader2, Globe, CheckCircle2, AlertCircle, Save, Briefcase, Plane, Clock } from 'lucide-react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';

interface AdminScrapingSourceDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  source: any | null; // null for create mode
}

export default function AdminScrapingSourceDrawer({ isOpen, onClose, onSuccess, source }: AdminScrapingSourceDrawerProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    url: '',
    type: 'job',
    frequency: 'daily',
    is_active: true,
    config: {},
  });

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      if (source) {
        setFormData({
          name: source.name || '',
          url: source.url || '',
          type: source.type || 'job',
          frequency: source.frequency || 'daily',
          is_active: !!source.is_active,
          config: source.config || {},
        });
      } else {
        setFormData({
          name: '',
          url: '',
          type: 'job',
          frequency: 'daily',
          is_active: true,
          config: {},
        });
      }
      setTimeout(() => setIsVisible(true), 10);
    } else {
      setIsVisible(false);
      const timer = setTimeout(() => setShouldRender(false), 500);
      return () => clearTimeout(timer);
    }
  }, [isOpen, source]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (source) {
        await adminApi.updateScrapingSource(source.id, formData);
        toast.success('Scraping source updated!');
      } else {
        await adminApi.createScrapingSource(formData);
        toast.success('Scraping source created!');
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  if (!shouldRender) return null;

  return (
    <div className="fixed inset-0 z-[100] flex justify-end">
      <div 
        className={`absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity duration-500 ${isVisible ? 'opacity-100' : 'opacity-0'}`} 
        onClick={onClose} 
      />
      
      <div 
        className={`relative w-full max-w-xl h-full bg-white shadow-2xl flex flex-col transition-transform duration-500 ease-out ${isVisible ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* Header */}
        <div className="px-8 py-4 border-b border-gray-100 flex items-center justify-between bg-white sticky top-0 z-10">
          <div>
            <h2 className="text-sm font-black tracking-tight text-slate-900 uppercase">
              {source ? 'Edit Source' : 'New Scraping Source'}
            </h2>
            <p className="text-[10px] mt-1 font-bold text-slate-400 tracking-widest uppercase">CONFIGURATION PANEL</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-50 transition-colors text-slate-400"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <form id="source-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">
          
          {/* Basic Info */}
          <div className="space-y-4">
             <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Source Name</label>
                <input 
                  type="text" 
                  required
                  value={formData.name}
                  onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. LinkedIn Engineering"
                  className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                />
             </div>

             <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Target URL</label>
                <div className="relative">
                  <Globe size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <input 
                    type="url" 
                    required
                    value={formData.url}
                    onChange={e => setFormData(p => ({ ...p, url: e.target.value }))}
                    placeholder="https://..."
                    className="w-full h-12 pl-12 pr-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                  />
                </div>
             </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
             <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Data Type</label>
                <select 
                  value={formData.type}
                  onChange={e => setFormData(p => ({ ...p, type: e.target.value }))}
                  className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all appearance-none cursor-pointer"
                >
                  <option value="job">Jobs</option>
                  <option value="travel">Travel</option>
                </select>
             </div>

             <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Frequency</label>
                <select 
                  value={formData.frequency}
                  onChange={e => setFormData(p => ({ ...p, frequency: e.target.value }))}
                  className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all appearance-none cursor-pointer"
                >
                  <option value="hourly">Every Hour</option>
                  <option value="6-hours">Every 6 Hours</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                </select>
             </div>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-100 text-amber-700 flex items-start gap-3">
             <AlertCircle size={18} className="shrink-0 mt-0.5" />
             <div className="space-y-1">
                <p className="text-[10px] font-black uppercase tracking-tight leading-none">Security Notice</p>
                <p className="text-[10px] font-bold leading-tight">
                  Ensure the target site allows automated scraping. Highly aggressive scraping may lead to IP blacklisting.
                </p>
             </div>
          </div>

          <div 
            className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${formData.is_active ? 'bg-emerald-50 border-emerald-100' : 'bg-slate-50 border-gray-100'}`}
            onClick={() => setFormData(p => ({ ...p, is_active: !p.is_active }))}
          >
            <div>
               <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Monitoring Status</p>
               <p className={`text-sm font-black ${formData.is_active ? 'text-emerald-600' : 'text-slate-400'}`}>{formData.is_active ? 'ACTIVE' : 'PAUSED'}</p>
            </div>
            <div className={`w-12 h-6 rounded-full relative transition-all duration-300 ${formData.is_active ? 'bg-emerald-500' : 'bg-slate-300'}`}>
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all duration-300 ${formData.is_active ? 'left-7' : 'left-1'}`} />
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="p-8 border-t border-gray-100 flex gap-4">
          <button 
            type="button"
            onClick={onClose}
            className="flex-1 h-10 rounded-xl font-bold text-sm text-slate-400 border border-gray-100 hover:bg-slate-50 transition-all"
          >
            Cancel
          </button>
          <button 
            form="source-form"
            type="submit"
            disabled={loading}
            className="flex-[2] h-10 bg-[var(--secondary)] text-white font-bold rounded-xl shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70"
          >
            {loading ? <Loader2 size={20} className="animate-spin" /> : (
                <>
                  <Save size={18} />
                  <span>{source ? 'Update Source' : 'Save Source'}</span>
                </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
