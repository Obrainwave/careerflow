'use client';

import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Megaphone,
  ToggleLeft,
  ToggleRight
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';

interface AdvertSlot {
  id: number;
  name: string;
  slug: string;
  placement: string;
  dimensions: string;
  price_ngn_per_day: number;
  price_usd_per_day: number;
  description: string | null;
  is_active: boolean;
  is_vacant: boolean;
  created_at: string;
}

export default function AdvertSlotsPage() {
  const [slots, setSlots] = useState<AdvertSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // UI State
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<AdvertSlot | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingSlotId, setDeletingSlotId] = useState<number | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    placement: '',
    dimensions: '',
    price_ngn_per_day: 0,
    price_usd_per_day: 0,
    description: '',
    is_active: true,
  });

  useEffect(() => {
    fetchSlots();
  }, []);

  const fetchSlots = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getAdvertSlots();
      setSlots(res);
    } catch (err) {
      toast.error('Failed to load advert slots');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDrawer = (slot: AdvertSlot | null = null) => {
    if (slot) {
      setEditingSlot(slot);
      setFormData({
        name: slot.name,
        placement: slot.placement,
        dimensions: slot.dimensions,
        price_ngn_per_day: slot.price_ngn_per_day,
        price_usd_per_day: slot.price_usd_per_day,
        description: slot.description || '',
        is_active: slot.is_active,
      });
    } else {
      setEditingSlot(null);
      setFormData({
        name: '',
        placement: '',
        dimensions: '',
        price_ngn_per_day: 0,
        price_usd_per_day: 0,
        description: '',
        is_active: true,
      });
    }
    setIsDrawerOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);

    try {
      if (editingSlot) {
        await adminApi.updateAdvertSlot(editingSlot.id, formData);
        toast.success('Advert slot updated successfully!');
      } else {
        await adminApi.createAdvertSlot(formData);
        toast.success('Advert slot created successfully!');
      }

      await fetchSlots();
      setIsDrawerOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'Operation failed');
    } finally {
      setFormLoading(false);
    }
  };

  const handleToggleActive = async (slot: AdvertSlot) => {
    try {
      const updatedStatus = !slot.is_active;
      
      // Optimistic update
      setSlots(slots.map(s => s.id === slot.id ? { ...s, is_active: updatedStatus } : s));
      
      await adminApi.updateAdvertSlot(slot.id, { is_active: updatedStatus });
      toast.success(`Advert slot ${updatedStatus ? 'enabled' : 'disabled'} successfully.`);
      fetchSlots(); // ensure in sync
    } catch (err: any) {
      toast.error(err.message || 'Failed to update status');
      fetchSlots(); // revert on fail
    }
  };

  const confirmDelete = (id: number) => {
    setDeletingSlotId(id);
    setIsDeleteModalOpen(true);
  };

  const executeDelete = async () => {
    if (!deletingSlotId) return;
    try {
      await adminApi.deleteAdvertSlot(deletingSlotId);
      fetchSlots();
      toast.success('Advert slot deleted successfully');
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete advert slot');
    } finally {
      setIsDeleteModalOpen(false);
      setDeletingSlotId(null);
    }
  };

  const displaySlots = slots.filter(slot => 
    slot.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    slot.placement.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // --- Drawer Animation Logic ---
  const [isVisible, setIsVisible] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);

  useEffect(() => {
    if (isDrawerOpen) {
      setShouldRender(true);
      setTimeout(() => setIsVisible(true), 10);
    } else {
      setIsVisible(false);
      const timer = setTimeout(() => setShouldRender(false), 500);
      return () => clearTimeout(timer);
    }
  }, [isDrawerOpen]);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Advert Slots</h1>
          <p className="text-sm mt-1 text-slate-500">
            Manage advert placeholders on the platform. Toggle them on or off to control where ads can appear.
          </p>
        </div>
        <button 
          onClick={() => handleOpenDrawer()}
          className="flex items-center gap-2 px-6 py-2 bg-[var(--secondary)] text-white font-bold rounded-xl shadow-lg hover:scale-105 active:scale-95 transition-all"
        >
          <Plus size={18} />
          <span>Add Advert Slot</span>
        </button>
      </div>

      {/* Filters & Table Card */}
      <div className="rounded-3xl border border-gray-200 shadow-sm overflow-hidden bg-white">
        {/* Toolbar */}
        <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row items-center gap-4">
          <div className="relative flex-1 group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 transition-colors group-focus-within:text-blue-600 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search by name or placement..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full h-12 pl-12 pr-4 rounded-2xl outline-none font-medium text-sm transition-all border-2 border-transparent focus:border-blue-100 bg-slate-50 text-slate-900"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-200 bg-slate-50/50">
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Slot Name / Placement</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Dimensions</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Price (NGN / USD)</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 text-center">Status (On/Off)</th>
                <th className="px-8 py-5 text-right text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center">
                    <Loader2 size={32} className="animate-spin mx-auto mb-4 text-blue-600" />
                    <span className="text-sm font-medium text-slate-400">Fetching advert slots...</span>
                  </td>
                </tr>
              ) : displaySlots.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center">
                    <div className="w-16 h-16 bg-slate-100 rounded-3xl flex items-center justify-center mx-auto mb-4">
                      <Megaphone size={24} className="text-slate-400" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">No advert slots found</h3>
                    <p className="text-xs mt-1 text-slate-500">Try adjusting your search or add a new slot.</p>
                  </td>
                </tr>
              ) : displaySlots.map((slot) => (
                <tr key={slot.id} className="group hover:bg-slate-100 transition-colors">
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shadow-sm bg-white border border-gray-100 text-blue-600">
                        <Megaphone size={18} />
                      </div>
                      <div>
                        <span className="text-sm font-bold block text-slate-900">{slot.name}</span>
                        <code className="text-[11px] font-mono text-slate-500">{slot.placement}</code>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border bg-white text-slate-900 border-gray-200">
                      {slot.dimensions || 'Responsive'}
                    </span>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex flex-col text-xs font-bold text-slate-700">
                      <span>₦{Number(slot.price_ngn_per_day).toLocaleString()} / day</span>
                      <span className="text-[10px] text-slate-500">${Number(slot.price_usd_per_day).toLocaleString()} / day</span>
                    </div>
                  </td>
                  <td className="px-6 py-5 text-center">
                    <button
                      onClick={() => handleToggleActive(slot)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full transition-all border ${
                        slot.is_active 
                          ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100' 
                          : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      {slot.is_active ? <ToggleRight size={18} className="text-emerald-500" /> : <ToggleLeft size={18} className="text-slate-400" />}
                      <span className="text-[10px] font-black uppercase tracking-widest">{slot.is_active ? 'ON' : 'OFF'}</span>
                    </button>
                  </td>
                  <td className="px-8 py-5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => handleOpenDrawer(slot)}
                        className="p-2.5 rounded-xl hover:bg-white hover:shadow-md hover:text-blue-600 transition-all text-slate-400" 
                      >
                        <Edit2 size={16} />
                      </button>
                      <button 
                        onClick={() => confirmDelete(slot.id)}
                        className="p-2.5 rounded-xl hover:bg-red-50 hover:text-red-500 transition-all text-slate-400" 
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Slide-over Drawer */}
      {shouldRender && (
        <div className="fixed inset-0 z-[100] flex justify-end">
          <div 
            className={`absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity duration-500 ${isVisible ? 'opacity-100' : 'opacity-0'}`} 
            onClick={() => setIsDrawerOpen(false)} 
          />
          
          <div 
            className={`relative w-full max-w-lg h-full bg-white shadow-2xl flex flex-col transition-transform duration-500 ease-out ${isVisible ? 'translate-x-0' : 'translate-x-full'}`}
          >
            {/* Drawer Header */}
            <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-black tracking-tight text-slate-900">
                  {editingSlot ? 'Edit Advert Slot' : 'Create Advert Slot'}
                </h2>
                <p className="text-sm mt-1 text-slate-500">
                  Configure the placeholder and pricing.
                </p>
              </div>
              <button 
                onClick={() => setIsDrawerOpen(false)}
                className="p-3 rounded-2xl hover:bg-slate-100 transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-6">
              {/* Name */}
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Slot Name *</label>
                <input 
                  type="text" 
                  required
                  value={formData.name}
                  onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Right Sidebar Top"
                  className="w-full h-12 px-5 rounded-xl border-2 border-gray-100 outline-none font-bold text-sm transition-all focus:border-blue-100 bg-white text-slate-900"
                />
              </div>

              {/* Placement */}
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Placement ID *</label>
                <input 
                  type="text" 
                  required
                  value={formData.placement}
                  onChange={e => setFormData(prev => ({ ...prev, placement: e.target.value }))}
                  placeholder="e.g. right_sidebar_top"
                  className="w-full h-12 px-5 rounded-xl border-2 border-gray-100 outline-none font-bold text-sm transition-all focus:border-blue-100 bg-white text-slate-900"
                />
                <p className="text-[10px] text-slate-500 px-1">Must match the internal component identifier.</p>
              </div>

              {/* Dimensions */}
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Dimensions *</label>
                <input 
                  type="text" 
                  required
                  value={formData.dimensions}
                  onChange={e => setFormData(prev => ({ ...prev, dimensions: e.target.value }))}
                  placeholder="e.g. 300x250"
                  className="w-full h-12 px-5 rounded-xl border-2 border-gray-100 outline-none font-bold text-sm transition-all focus:border-blue-100 bg-white text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-6">
                {/* Price NGN */}
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Price (NGN) / Day *</label>
                  <input 
                    type="number" 
                    required
                    min="0"
                    step="0.01"
                    value={formData.price_ngn_per_day}
                    onChange={e => setFormData(prev => ({ ...prev, price_ngn_per_day: Number(e.target.value) }))}
                    className="w-full h-12 px-5 rounded-xl border-2 border-gray-100 outline-none font-bold text-sm transition-all focus:border-blue-100 bg-white text-slate-900"
                  />
                </div>

                {/* Price USD */}
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Price (USD) / Day *</label>
                  <input 
                    type="number" 
                    required
                    min="0"
                    step="0.01"
                    value={formData.price_usd_per_day}
                    onChange={e => setFormData(prev => ({ ...prev, price_usd_per_day: Number(e.target.value) }))}
                    className="w-full h-12 px-5 rounded-xl border-2 border-gray-100 outline-none font-bold text-sm transition-all focus:border-blue-100 bg-white text-slate-900"
                  />
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Description</label>
                <textarea 
                  rows={4}
                  value={formData.description}
                  onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Describe this advert slot..."
                  className="w-full p-5 rounded-xl border-2 border-gray-100 outline-none font-bold text-sm transition-all focus:border-blue-100 resize-none bg-white text-slate-900"
                />
              </div>

              {/* Active Toggle */}
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, is_active: !prev.is_active }))}
                  className={`relative w-12 h-6 rounded-full transition-colors ${formData.is_active ? 'bg-emerald-500' : 'bg-slate-300'}`}
                >
                  <div className={`absolute top-1 bottom-1 w-4 bg-white rounded-full transition-transform ${formData.is_active ? 'left-7' : 'left-1'}`} />
                </button>
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-slate-900">Active</span>
                  <span className="text-xs text-slate-500">If inactive, this slot will not appear on the frontend.</span>
                </div>
              </div>
            </form>

            {/* Footer */}
            <div className="p-8 border-t border-gray-100 flex gap-4 bg-slate-50">
              <button 
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                className="flex-1 h-12 rounded-xl font-bold text-sm transition-all bg-white border border-gray-200 hover:bg-slate-50 text-slate-900"
              >
                Cancel
              </button>
              <button 
                onClick={handleSubmit}
                disabled={formLoading}
                className="flex-[2] h-12 bg-blue-600 text-white font-bold rounded-xl shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:scale-100"
              >
                {formLoading ? <Loader2 size={20} className="animate-spin" /> : editingSlot ? 'Update Advert Slot' : 'Create Advert Slot'}
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Delete Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsDeleteModalOpen(false)} />
          <div className="relative w-full max-w-sm bg-white rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertCircle size={32} />
            </div>
            <h3 className="text-xl font-black text-center text-slate-900 mb-2">Delete Advert Slot?</h3>
            <p className="text-sm text-center text-slate-500 font-medium mb-8">
              Are you sure you want to permanently delete this advert slot? This action cannot be undone.
            </p>
            <div className="flex gap-4">
              <button 
                onClick={() => setIsDeleteModalOpen(false)}
                className="flex-1 h-12 rounded-xl font-bold text-sm bg-slate-100 hover:bg-slate-200 text-slate-900 transition-all"
              >
                Cancel
              </button>
              <button 
                onClick={executeDelete}
                className="flex-1 h-12 rounded-xl font-bold text-sm bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/30 transition-all"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
