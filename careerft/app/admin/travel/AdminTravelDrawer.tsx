'use client';

import React, { useState, useEffect } from 'react';
import { X, Loader2, CheckCircle2, AlertCircle, MapPin, Globe, DollarSign, Wifi, Image as ImageIcon, ToggleLeft, ToggleRight, Upload, Tag, ExternalLink, Type, User, Plus, Trash2 } from 'lucide-react';
import { adminApi, jobBoardApi } from '@/lib/api';
import RichEditor from '@/app/components/shared/RichEditor';
import { toast } from 'react-hot-toast';
import { getImageUrl } from '@/lib/util';

interface AdminTravelDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  destination: any | null;
}

export default function AdminTravelDrawer({ isOpen, onClose, onSuccess, destination }: AdminTravelDrawerProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const [loading, setLoading] = useState(false);
  const [travelCategories, setTravelCategories] = useState<{ id: number; name: string; parent_id?: number | null }[]>([]);
  const [authors, setAuthors] = useState<any[]>([]);
  const [tagInput, setTagInput] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    country: '',
    cost_of_living: '',
    internet_speed: '',
    description: '',
    excerpt: '',
    thumbnail: null as File | string | null,
    external_link: '',
    is_active: true,
    category_id: '' as number | string,
    author_id: '' as number | string,
    tags: [] as string[],
    sources: [] as { name: string; url: string }[],
  });

  const [imagePreview, setImagePreview] = useState<string | null>(null);


  useEffect(() => {
    // Fetch travel categories once
    jobBoardApi.getCategories({ type: 'travel', per_page: 'all' })
      .then(res => {
        const data = res.data || res;
        setTravelCategories(Array.isArray(data) ? data : []);
      })
      .catch(() => { });
  }, []);

  // Helper to build a flattened hierarchical list for the select dropdown
  const getHierarchicalCategories = () => {
    const tree: any[] = [];
    const map: Record<number, any> = {};

    travelCategories.forEach(cat => {
      map[cat.id] = { ...cat, children: [] };
    });

    travelCategories.forEach(cat => {
      if (cat.parent_id && map[cat.parent_id]) {
        map[cat.parent_id].children.push(map[cat.id]);
      } else if (!cat.parent_id) {
        tree.push(map[cat.id]);
      }
    });

    const flattened: { id: number; name: string; depth: number }[] = [];
    const flatten = (nodes: any[], depth = 0) => {
      nodes.forEach(node => {
        flattened.push({ id: node.id, name: node.name, depth });
        if (node.children && node.children.length > 0) {
          flatten(node.children, depth + 1);
        }
      });
    };

    flatten(tree);
    return flattened;
  };

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      fetchAuthors();
      if (destination) {
        setFormData({
          name: destination.name || '',
          country: destination.country || '',
          cost_of_living: destination.cost_of_living || '',
          internet_speed: destination.internet_speed || '',
          description: destination.description || '',
          excerpt: destination.excerpt || '',
          thumbnail: destination.thumbnail || null,
          external_link: destination.external_link || '',
          is_active: !!destination.is_active,
          category_id: destination.category_id ?? '',
          author_id: destination.author_id ?? '',
          tags: Array.isArray(destination.tags) ? destination.tags : [],
          sources: Array.isArray(destination.sources) ? destination.sources : typeof destination.sources === 'string' ? JSON.parse(destination.sources) : [],
        });
        setImagePreview(destination.thumbnail || null);
      } else {
        setFormData({
          name: '',
          country: '',
          cost_of_living: '',
          internet_speed: '',
          description: '',
          excerpt: '',
          thumbnail: null,
          external_link: '',
          is_active: true,
          category_id: '',
          author_id: '',
          tags: [],
          sources: [],
        });
        setImagePreview(null);
      }
      setTimeout(() => setIsVisible(true), 10);
    } else {
      setIsVisible(false);
      const timer = setTimeout(() => {
        setShouldRender(false);
        setImagePreview(null);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isOpen, destination]);

  const fetchAuthors = async () => {
    try {
      const res = await adminApi.getAuthors({ per_page: 100 });
      const authorsList = res.data?.data || res.data || res;
      setAuthors(Array.isArray(authorsList) ? authorsList : []);
    } catch (err) {
      console.error('Failed to fetch authors:', err);
    }
  };

  const addTag = () => {
    const trimmed = tagInput.trim().toLowerCase().replace(/,/g, '');
    if (trimmed && !formData.tags.includes(trimmed)) {
      if (formData.tags.length >= 10) {
        toast.error('Maximum 10 tags allowed');
        return;
      }
      setFormData(prev => ({ ...prev, tags: [...prev.tags, trimmed] }));
    }
    setTagInput('');
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag();
    }
  };

  const removeTag = (indexToRemove: number) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter((_, idx) => idx !== indexToRemove)
    }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData(prev => ({ ...prev, thumbnail: file }));
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (destination) {
        await adminApi.updateDestination(destination.id, formData);
        toast.success('Destination updated!');
      } else {
        await adminApi.createDestination(formData);
        toast.success('Destination created!');
      }
      onSuccess();
      setTimeout(onClose, 1000);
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
        className={`relative w-full max-w-2xl h-full bg-white shadow-2xl flex flex-col transition-transform duration-500 ease-out ${isVisible ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* Header */}
        <div className="px-8 py-4 border-b border-gray-100 flex items-center justify-between bg-white sticky top-0 z-10">
          <div>
            <h2 className="text-xl font-black tracking-tight text-slate-900 uppercase">
              {destination ? 'Edit Destination' : 'New Travel Hub'}
            </h2>
            <p className="text-xs mt-1 font-bold text-slate-400 tracking-wider">GEOGRAPHIC EXPANSION</p>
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

          <div className="space-y-6">
            {/* Status Toggle */}
            <div
              className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${formData.is_active ? 'bg-emerald-50 border-emerald-100' : 'bg-slate-50 border-gray-100'}`}
              onClick={() => setFormData(p => ({ ...p, is_active: !p.is_active }))}
            >
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Hub Availability</p>
                <p className={`text-sm font-black ${formData.is_active ? 'text-emerald-600' : 'text-slate-400'}`}>{formData.is_active ? 'ACTIVE HUB' : 'MAINTENANCE'}</p>
              </div>
              {formData.is_active ? <ToggleRight className="text-emerald-500" size={28} /> : <ToggleLeft className="text-slate-300" size={28} />}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Name */}
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Hub Name</label>
                <div className="relative">
                  <MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g. Bali, Ubud"
                    className="w-full h-14 pl-12 pr-5 rounded-2xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                  />
                </div>
              </div>

              {/* Country */}
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Country</label>
                <div className="relative">
                  <Globe size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <input
                    type="text"
                    required
                    value={formData.country}
                    onChange={e => setFormData(prev => ({ ...prev, country: e.target.value }))}
                    placeholder="e.g. Indonesia"
                    className="w-full h-14 pl-12 pr-5 rounded-2xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                  />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Category */}
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Category</label>
                <div className="relative">
                  <Tag size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none" />
                  <select
                    value={formData.category_id}
                    onChange={e => setFormData(prev => ({ ...prev, category_id: e.target.value ? Number(e.target.value) : '' }))}
                    className="w-full h-14 pl-12 pr-5 rounded-2xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all appearance-none"
                  >
                    <option value="">— No Category —</option>
                    {getHierarchicalCategories().map(cat => (
                      <option key={cat.id} value={cat.id}>
                        {'\u00A0'.repeat(cat.depth * 4)}{cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>


              {/* Author */}
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Author (Optional)</label>
                <div className="relative">
                  <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <select
                    value={formData.author_id}
                    onChange={e => setFormData(p => ({ ...p, author_id: e.target.value ? Number(e.target.value) : '' }))}
                    className="w-full h-14 pl-12 pr-5 rounded-2xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all appearance-none cursor-pointer"
                  >
                    <option value="">Select Author...</option>
                    {authors.map((author: any) => (
                      <option key={author.id} value={author.id}>
                        {author.name} {author.title ? `(${author.title})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Excerpt */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Hub Excerpt (Shown on Card)</label>
              <div className="relative">
                <Type size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                <input
                  type="text"
                  value={formData.excerpt}
                  onChange={e => setFormData(prev => ({ ...prev, excerpt: e.target.value }))}
                  placeholder="Short 1-sentence teaser..."
                  className="w-full h-14 pl-12 pr-5 rounded-2xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                />
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Description</label>
              <RichEditor
                content={formData.description}
                onChange={(html) => setFormData(p => ({ ...p, description: html }))}
                placeholder="Break down why this hub is great for nomads..."
              />
            </div>


            {/* Tags Input */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Destination Tags</label>
              <div className="relative">
                <Tag size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                <input
                  type="text"
                  value={tagInput}
                  onChange={e => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                  onBlur={addTag}
                  placeholder="Press Enter or Comma to add tags..."
                  className="w-full h-14 pl-12 pr-5 rounded-2xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                />
              </div>

              {formData.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {formData.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-50/80 text-blue-600 border border-blue-100 transition-all hover:bg-blue-100"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() => removeTag(idx)}
                        className="p-0.5 rounded-full hover:bg-blue-200 text-blue-500 hover:text-blue-700 transition-colors"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Thumbnail */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Thumbnail Image</label>
              <div className="relative group">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                  id="travel-image-upload"
                />
                <label
                  htmlFor="travel-image-upload"
                  className="flex flex-col items-center justify-center w-full min-h-[160px] rounded-3xl border-2 border-dashed border-slate-200 bg-slate-50 hover:bg-white hover:border-blue-400 hover:shadow-xl hover:shadow-blue-50/50 transition-all cursor-pointer overflow-hidden relative"
                >
                  {imagePreview ? (
                    <>
                      <img src={getImageUrl(imagePreview)} alt="Preview" className="w-full h-40 object-cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Upload className="text-white" size={24} />
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col items-center gap-3 text-slate-400">
                      <div className="w-12 h-12 rounded-2xl bg-white border border-slate-100 flex items-center justify-center shadow-sm">
                        <Upload size={20} />
                      </div>
                      <div className="text-center">
                        <p className="text-xs font-black uppercase tracking-widest">Upload Cover Image</p>
                        <p className="text-[10px] font-bold mt-1">JPG, PNG or WebP (Max 2MB)</p>
                      </div>
                    </div>
                  )}
                </label>
              </div>
            </div>

            {/* Dynamic Sources */}
            <div className="space-y-2 mt-5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Official Sources / References</label>
                <button
                  type="button"
                  onClick={() => setFormData(p => ({ ...p, sources: [...p.sources, { name: '', url: '' }] }))}
                  className="flex items-center gap-1 text-[10px] font-bold text-blue-600 hover:text-blue-800 uppercase tracking-widest px-2 py-1 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                >
                  <Plus size={14} /> Add Source
                </button>
              </div>

              {formData.sources.length === 0 ? (
                <div className="text-center p-6 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50">
                  <p className="text-sm font-bold text-slate-400">No sources added yet.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {formData.sources.map((source, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                      <div className="flex-1 space-y-2">
                        <input
                          type="text"
                          value={source.name}
                          onChange={e => {
                            const newSources = [...formData.sources];
                            newSources[idx].name = e.target.value;
                            setFormData(p => ({ ...p, sources: newSources }));
                          }}
                          placeholder="Source Name (e.g., NomadList)"
                          className="w-full h-10 px-4 rounded-xl border border-transparent outline-none font-medium text-sm text-slate-900 focus:border-blue-100 bg-white transition-all shadow-sm"
                        />
                        <input
                          type="url"
                          value={source.url}
                          onChange={e => {
                            const newSources = [...formData.sources];
                            newSources[idx].url = e.target.value;
                            setFormData(p => ({ ...p, sources: newSources }));
                          }}
                          placeholder="https://..."
                          className="w-full h-10 px-4 rounded-xl border border-transparent outline-none font-medium text-sm text-slate-900 focus:border-blue-100 bg-white transition-all shadow-sm"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const newSources = [...formData.sources];
                          newSources.splice(idx, 1);
                          setFormData(p => ({ ...p, sources: newSources }));
                        }}
                        className="p-3 rounded-xl hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors shrink-0"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Cost of Living */}
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Cost of Living</label>
                <div className="relative">
                  <DollarSign size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <input
                    type="text"
                    value={formData.cost_of_living}
                    onChange={e => setFormData(prev => ({ ...prev, cost_of_living: e.target.value }))}
                    placeholder="e.g. $1,200/mo"
                    className="w-full h-14 pl-12 pr-5 rounded-2xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                  />
                </div>
              </div>

              {/* Internet Speed */}
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Internet Speed</label>
                <div className="relative">
                  <Wifi size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <input
                    type="text"
                    value={formData.internet_speed}
                    onChange={e => setFormData(prev => ({ ...prev, internet_speed: e.target.value }))}
                    placeholder="e.g. 150 Mbps"
                    className="w-full h-14 pl-12 pr-5 rounded-2xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                  />
                </div>
              </div>
            </div>

            {/* External Link */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">External URL (Official Resource)</label>
              <div className="relative">
                <ExternalLink size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                <input
                  type="url"
                  value={formData.external_link}
                  onChange={e => setFormData(prev => ({ ...prev, external_link: e.target.value }))}
                  placeholder="https://example.com/guide-to-bali"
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
            {loading ? <Loader2 size={20} className="animate-spin" /> : destination ? 'Update Hub' : 'Launch Hub'}
          </button>
        </div>
      </div>
    </div>
  );
}
