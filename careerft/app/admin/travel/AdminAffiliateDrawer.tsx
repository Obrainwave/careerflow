'use client';

import React, { useState, useEffect } from 'react';
import { X, Loader2, CheckCircle2, AlertCircle, Link as LinkIcon, Tag, MapPin, Hash, ToggleLeft, ToggleRight } from 'lucide-react';
import { adminApi } from '@/lib/api';

interface AdminAffiliateDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  affiliate: any | null;
}

export default function AdminAffiliateDrawer({ isOpen, onClose, onSuccess, affiliate }: AdminAffiliateDrawerProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const [loading, setLoading] = useState(false);
  const [destinations, setDestinations] = useState<any[]>([]);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    type: 'flight',
    deep_link: '',
    destination_id: '',
    priority: 0,
    is_active: true,
  });

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      fetchDestinations();
      if (affiliate) {
        setFormData({
          name: affiliate.name || '',
          type: affiliate.type || 'flight',
          deep_link: affiliate.deep_link || '',
          destination_id: affiliate.destination_id || '',
          priority: affiliate.priority || 0,
          is_active: !!affiliate.is_active,
        });
      } else {
        setFormData({
          name: '',
          type: 'flight',
          deep_link: '',
          destination_id: '',
          priority: 0,
          is_active: true,
        });
      }
      setTimeout(() => setIsVisible(true), 10);
    } else {
      setIsVisible(false);
      const timer = setTimeout(() => {
        setShouldRender(false);
        setSuccessMsg('');
        setErrorMsg('');
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isOpen, affiliate]);

  const fetchDestinations = async () => {
    try {
      const res = await adminApi.getDestinations({ per_page: 100 });
      setDestinations(res.data || []);
    } catch (err) {
      console.error('Failed to fetch destinations:', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      if (affiliate) {
        await adminApi.updateAffiliate(affiliate.id, formData);
        setSuccessMsg('Affiliate link updated!');
      } else {
        await adminApi.createAffiliate(formData);
        setSuccessMsg('Affiliate link created!');
      }
      onSuccess();
      setTimeout(onClose, 1500);
    } catch (err: any) {
      setErrorMsg(err.message || 'Something went wrong');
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
            <h2 className="text-xl font-black tracking-tight text-slate-900 uppercase">
              {affiliate ? 'Edit Partner Link' : 'New Partnership'}
            </h2>
            <p className="text-xs mt-1 font-bold text-slate-400 tracking-wider">AFFILIATE REVENUE</p>
          </div>
          <button 
            onClick={onClose}
            className="p-3 rounded-2xl hover:bg-slate-50 transition-colors text-slate-400"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
          {successMsg && (
            <div className="flex items-center gap-3 p-4 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-100 animate-in zoom-in-95">
              <CheckCircle2 size={20} />
              <span className="text-sm font-bold">{successMsg}</span>
            </div>
          )}
          {errorMsg && (
            <div className="flex items-center gap-3 p-4 rounded-2xl bg-red-50 text-red-700 border border-red-100 animate-in zoom-in-95">
              <AlertCircle size={20} />
              <span className="text-sm font-bold">{errorMsg}</span>
            </div>
          )}

          <div className="space-y-6">
            {/* Status & Priority */}
            <div className="grid grid-cols-2 gap-4">
              <div 
                className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${formData.is_active ? 'bg-emerald-50 border-emerald-100' : 'bg-slate-50 border-gray-100'}`}
                onClick={() => setFormData(p => ({ ...p, is_active: !p.is_active }))}
              >
                <div>
                   <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Link Status</p>
                   <p className={`text-sm font-black ${formData.is_active ? 'text-emerald-600' : 'text-slate-400'}`}>{formData.is_active ? 'LIVE' : 'PAUSED'}</p>
                </div>
                {formData.is_active ? <ToggleRight className="text-emerald-500" size={28} /> : <ToggleLeft className="text-slate-300" size={28} />}
              </div>

              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Priority (Sort)</label>
                <div className="relative">
                  <Hash size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <input 
                    type="number" 
                    value={formData.priority}
                    onChange={e => setFormData(prev => ({ ...prev, priority: parseInt(e.target.value) }))}
                    className="w-full h-14 pl-12 pr-5 rounded-2xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Partner Name */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Partner / Product Name</label>
              <div className="relative">
                <Tag size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                <input 
                  type="text" 
                  required
                  value={formData.name}
                  onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Booking.com Hotels"
                  className="w-full h-14 pl-12 pr-5 rounded-2xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                />
              </div>
            </div>

            {/* Type */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Category Type</label>
              <select 
                required
                value={formData.type}
                onChange={e => setFormData(prev => ({ ...prev, type: e.target.value }))}
                className="w-full h-14 px-5 rounded-2xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all cursor-pointer appearance-none"
              >
                <option value="flight">Flight</option>
                <option value="hotel">Hotel</option>
                <option value="insurance">Insurance</option>
                <option value="sim">Travel SIM / Data</option>
                <option value="visa">Visa Services</option>
                <option value="equipment">Nomad Equipment</option>
              </select>
            </div>

            {/* Destination Assignment */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Assign to Hub (Optional)</label>
              <div className="relative">
                <MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                <select 
                  value={formData.destination_id}
                  onChange={e => setFormData(prev => ({ ...prev, destination_id: e.target.value }))}
                  className="w-full h-14 pl-12 pr-5 rounded-2xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all cursor-pointer appearance-none"
                >
                  <option value="">Global / Unassigned</option>
                  {destinations.map(dest => (
                    <option key={dest.id} value={dest.id}>{dest.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Deep Link */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Affiliate Deep Link</label>
              <div className="relative">
                <LinkIcon size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                <input 
                  type="url" 
                  required
                  value={formData.deep_link}
                  onChange={e => setFormData(prev => ({ ...prev, deep_link: e.target.value }))}
                  placeholder="https://partner.com/track/..."
                  className="w-full h-14 pl-12 pr-5 rounded-2xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                />
              </div>
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="p-8 border-t border-gray-100 flex gap-4">
          <button 
            type="button"
            onClick={onClose}
            className="flex-1 h-10 rounded-xl font-bold text-sm transition-all hover:bg-slate-50 text-slate-400 border border-gray-100"
          >
            Cancel
          </button>
          <button 
            onClick={handleSubmit}
            disabled={loading}
            className="flex-[2] h-10 bg-blue-600 text-white font-bold rounded-xl shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70"
          >
            {loading ? <Loader2 size={20} className="animate-spin" /> : affiliate ? 'Save Changes' : 'Create Link'}
          </button>
        </div>
      </div>
    </div>
  );
}
