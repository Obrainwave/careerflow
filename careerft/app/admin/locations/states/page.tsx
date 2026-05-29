'use client';

import React, { useState, useEffect } from 'react';
import { Search, Loader2, Plus, Edit2, Trash2 } from 'lucide-react';
import { adminApi, jobBoardApi } from '@/lib/api';
import toast from 'react-hot-toast';

export default function AdminStatesPage() {
  const [states, setStates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [countryId, setCountryId] = useState('');
  const [countries, setCountries] = useState<any[]>([]);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingState, setEditingState] = useState<any | null>(null);

  useEffect(() => {
    jobBoardApi.getCountries().then((res: any) => setCountries(Array.isArray(res) ? res : [])).catch(console.error);
  }, []);

  const fetchStates = async (reset = false, targetPage?: number) => {
    try {
      const currentPage = reset ? 1 : (targetPage || page);
      if (reset) {
        setLoading(true);
        setPage(1);
      }
      const res = await adminApi.getAdminStates({ page: currentPage, q: search, country_id: countryId ? Number(countryId) : undefined });
      if (reset) {
        setStates(res.data);
      } else {
        setStates(prev => {
          const existingIds = new Set(prev.map(item => item.id));
          const newItems = res.data.filter((item: any) => !existingIds.has(item.id));
          return [...prev, ...newItems];
        });
      }
      setHasMore(res.current_page < res.last_page);
    } catch (err: any) {
      toast.error(err.message || 'Failed to fetch states');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStates(true);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, countryId]);

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this state? All related cities will be deleted.')) return;
    try {
      await adminApi.deleteAdminState(id);
      toast.success('State deleted');
      fetchStates(true);
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete');
    }
  };

  return (
    <div className="p-4 md:p-8 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900">States</h1>
          <p className="text-slate-500 text-sm mt-1">Manage states and regions.</p>
        </div>
        <button
          onClick={() => { setEditingState(null); setIsDrawerOpen(true); }}
          className="flex items-center gap-2 px-6 py-2 bg-[var(--secondary)] text-white font-bold rounded-xl shadow-lg hover:scale-105 transition-all"
        >
          <Plus size={18} />
          <span>Add State</span>
        </button>
      </div>

      <div className="rounded-3xl border border-gray-200 shadow-sm overflow-hidden bg-white">
        <div className="p-6 border-b border-gray-100 bg-slate-50/50 flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors" size={18} />
            <input 
              type="text" 
              placeholder="Search states..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full h-12 pl-12 pr-6 rounded-2xl bg-white border border-gray-200 focus:ring-2 focus:ring-blue-100 outline-none text-sm font-bold text-slate-900 transition-all"
            />
          </div>
          <select
            value={countryId}
            onChange={e => setCountryId(e.target.value)}
            className="h-12 px-4 rounded-2xl bg-white border border-gray-200 text-sm font-bold text-slate-900 outline-none w-full md:w-64"
          >
            <option value="">All Countries</option>
            {countries.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/30 border-b border-gray-100">
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Name</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Country</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Cities</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading && states.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-8 py-10 text-center"><Loader2 className="animate-spin mx-auto text-slate-300" /></td>
                </tr>
              ) : states.map(state => (
                <tr key={state.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-8 py-4 font-bold text-slate-900">{state.name}</td>
                  <td className="px-8 py-4 text-sm font-bold text-slate-500">{state.country?.name}</td>
                  <td className="px-8 py-4 text-sm font-bold text-slate-500">{state.cities_count}</td>
                  <td className="px-8 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => { setEditingState(state); setIsDrawerOpen(true); }} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => handleDelete(state.id)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {hasMore && !loading && (
          <div className="p-6 border-t border-gray-100 text-center">
            <button onClick={() => { const nextPage = page + 1; setPage(nextPage); fetchStates(false, nextPage); }} className="px-6 py-2 rounded-xl border border-gray-200 text-sm font-bold hover:bg-slate-50 transition-colors">
              Load More
            </button>
          </div>
        )}
      </div>

      {isDrawerOpen && (
        <StateDrawer
          stateItem={editingState}
          countries={countries}
          onClose={() => setIsDrawerOpen(false)}
          onSuccess={() => fetchStates(true)}
        />
      )}
    </div>
  );
}

function StateDrawer({ stateItem, countries, onClose, onSuccess }: any) {
  const [formData, setFormData] = useState({
    name: stateItem?.name || '',
    country_id: stateItem?.country_id || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (stateItem) {
        await adminApi.updateAdminState(stateItem.id, formData);
        toast.success('State updated');
      } else {
        await adminApi.createAdminState(formData);
        toast.success('State created');
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-300">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-lg font-black text-slate-900">{stateItem ? 'Edit State' : 'Add State'}</h2>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 rounded-lg"><Plus className="rotate-45" size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1">Name</label>
              <input type="text" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full h-12 px-4 rounded-xl border border-gray-200 outline-none font-bold focus:border-blue-500" />
            </div>
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1">Country</label>
              <select required value={formData.country_id} onChange={e => setFormData({...formData, country_id: Number(e.target.value)})} className="w-full h-12 px-4 rounded-xl border border-gray-200 outline-none font-bold focus:border-blue-500 bg-white">
                <option value="">Select Country</option>
                {countries.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="p-6 border-t border-gray-100 bg-slate-50">
            <button disabled={saving} type="submit" className="w-full h-12 rounded-xl bg-blue-600 text-white font-bold disabled:opacity-50 flex items-center justify-center gap-2">
              {saving ? <Loader2 className="animate-spin" size={18} /> : null}
              {saving ? 'Saving...' : 'Save State'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
