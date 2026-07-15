'use client';

import React, { useState, useEffect } from 'react';
import { adminApi } from '@/lib/api';
import { X, Save, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface InterviewPackDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  pack: any | null;
  onSuccess: () => void;
}

export default function InterviewPackDrawer({ isOpen, onClose, pack, onSuccess }: InterviewPackDrawerProps) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    meta_title: '',
    meta_description: '',
    estimated_read_time: 5,
    is_published: false,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (pack) {
      setFormData({
        title: pack.title || '',
        description: pack.description || '',
        meta_title: pack.meta_title || '',
        meta_description: pack.meta_description || '',
        estimated_read_time: pack.estimated_read_time || 5,
        is_published: pack.is_published || false,
      });
    } else {
      setFormData({
        title: '',
        description: '',
        meta_title: '',
        meta_description: '',
        estimated_read_time: 5,
        is_published: false,
      });
    }
  }, [pack, isOpen]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else if (type === 'number') {
      setFormData(prev => ({ ...prev, [name]: parseInt(value) || 0 }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (pack) {
        await adminApi.updateInterviewPack(pack.id, formData);
        toast.success('Pack updated successfully');
      } else {
        await adminApi.createInterviewPack(formData);
        toast.success('Pack created successfully');
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] transition-opacity"
        onClick={onClose}
      />
      <div className="fixed inset-y-0 right-0 w-full max-w-[600px] bg-white shadow-2xl z-[110] flex flex-col transform transition-transform duration-300 translate-x-0">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h2 className="text-lg font-black text-primary">
              {pack ? 'Edit Interview Pack' : 'Create Interview Pack'}
            </h2>
            <p className="text-sm text-slate-500 font-medium">
              {pack ? 'Update the details of this pack' : 'Add a new collection of questions'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 rounded-xl transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
          <form id="pack-form" onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Title *</label>
              <input
                required
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="e.g. HR Interview Questions"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#071275]/20 focus:border-[#071275] transition-all font-medium text-slate-800"
              />
            </div>

            {pack && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Slug (Auto-generated)</label>
                <input
                  readOnly
                  value={pack.slug}
                  className="w-full px-4 py-2 bg-slate-100 border border-slate-200 rounded-xl text-sm font-mono text-slate-500 cursor-not-allowed"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={4}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#071275]/20 focus:border-[#071275] transition-all font-medium text-slate-800"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Read Time (Mins)</label>
                <input
                  type="number"
                  name="estimated_read_time"
                  value={formData.estimated_read_time}
                  onChange={handleChange}
                  min={1}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#071275]/20 focus:border-[#071275] transition-all font-medium text-slate-800"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Status</label>
                <label className="flex items-center gap-3 h-[42px] px-4 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-100 transition-colors">
                  <div className="relative">
                    <input
                      type="checkbox"
                      name="is_published"
                      checked={formData.is_published}
                      onChange={handleChange}
                      className="sr-only"
                    />
                    <div className={`block w-10 h-6 rounded-full transition-colors ${formData.is_published ? 'bg-green-500' : 'bg-slate-300'}`}></div>
                    <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${formData.is_published ? 'transform translate-x-4' : ''}`}></div>
                  </div>
                  <span className="text-sm font-bold text-slate-700">{formData.is_published ? 'Published' : 'Draft'}</span>
                </label>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-6 space-y-4">
              <h3 className="text-sm font-black text-primary">SEO Settings</h3>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Meta Title</label>
                <input
                  name="meta_title"
                  value={formData.meta_title}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#071275]/20 focus:border-[#071275] transition-all font-medium text-slate-800"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Meta Description</label>
                <textarea
                  name="meta_description"
                  value={formData.meta_description}
                  onChange={handleChange}
                  rows={3}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#071275]/20 focus:border-[#071275] transition-all font-medium text-slate-800"
                />
              </div>
            </div>
          </form>
        </div>

        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 active:scale-95 transition-all"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="pack-form"
            disabled={loading}
            className="flex items-center gap-2 px-6 py-2.5 text-sm font-bold text-white bg-[#071275] rounded-xl hover:bg-[#0a1899] active:scale-95 transition-all disabled:opacity-70 shadow-md shadow-[#071275]/20"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
            {pack ? 'Update Pack' : 'Create Pack'}
          </button>
        </div>
      </div>
    </>
  );
}
