'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { adminApi } from '@/lib/api';
import { Plus, Edit2, Trash2, Layers, Loader2, X, Save, Search, ChevronDown, Check, FolderTree, Tag, AlertTriangle, Users } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminAuthorTopicsPage() {
  const [topics, setTopics] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal / Form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  // Delete Modal state
  const [deletingTopic, setDeletingTopic] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [formData, setFormData] = useState({
    category_id: '',
    title: '',
    description: '',
    total_slots: 5,
    min_words: 800,
    max_plagiarism_percent: 10,
    approval_amount: 50.00,
    views_amount_per_100: 2.50,
    is_active: true
  });

  const fetchTopics = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getAdminTopics();
      setTopics(res.data?.data || res.data || res || []);
    } catch (err) {
      toast.error('Failed to load author topics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTopics();
    adminApi.getCategories({ type: 'blog', per_page: 'all' }).then((res: any) => {
      const data = res.data?.data || res.data || res || [];
      const blogCategories = (Array.isArray(data) ? data : []).filter((c: any) => !c.type || c.type === 'blog');
      setCategories(blogCategories);
    }).catch(() => { });
  }, []);

  const handleOpenModal = (topic: any = null) => {
    if (topic) {
      setEditingTopic(topic);
      setFormData({
        category_id: String(topic.category_id || ''),
        title: topic.topic || topic.title || '',
        description: topic.description || '',
        total_slots: topic.author_limit ?? topic.total_slots ?? 2,
        min_words: topic.min_words ?? 1000,
        max_plagiarism_percent: topic.accepted_plagiarism_percentage ?? topic.max_plagiarism_percent ?? 10,
        approval_amount: topic.amount ?? topic.approval_amount ?? 5.00,
        views_amount_per_100: topic.views_amount_per_100 ?? 0.50,
        is_active: topic.is_active ?? true
      });
    } else {
      setEditingTopic(null);
      setFormData({
        category_id: categories[0]?.id ? String(categories[0].id) : '',
        title: '',
        description: '',
        total_slots: 2,
        min_words: 1000,
        max_plagiarism_percent: 10,
        approval_amount: 5.00,
        views_amount_per_100: 0.50,
        is_active: true
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const payload = {
      category_id: formData.category_id,
      topic: formData.title,
      description: formData.description,
      author_limit: formData.total_slots,
      min_words: formData.min_words,
      accepted_plagiarism_percentage: formData.max_plagiarism_percent,
      amount: formData.approval_amount,
      views_amount_per_100: formData.views_amount_per_100,
      is_active: formData.is_active
    };

    try {
      if (editingTopic) {
        await adminApi.updateAdminTopic(editingTopic.id, payload);
        toast.success('Topic updated successfully');
      } else {
        await adminApi.createAdminTopic(payload);
        toast.success('Topic created successfully');
      }
      setIsModalOpen(false);
      fetchTopics();
    } catch (err: any) {
      toast.error(err?.error || err?.message || 'Failed to save topic');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTopic) return;
    setIsDeleting(true);
    try {
      await adminApi.deleteAdminTopic(deletingTopic.id);
      toast.success('Topic deleted successfully');
      setDeletingTopic(null);
      fetchTopics();
    } catch (err: any) {
      toast.error(err?.error || err?.message || 'Failed to delete topic');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-primary">Author Writing Topics</h1>
          <p className="text-sm mt-1 text-slate-500">
            Create and configure open topics, slots, guidelines, and reward rates for authors.
          </p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="flex items-center gap-2 px-6 py-2.5 bg-[var(--secondary)] text-white font-bold rounded-xl shadow-lg hover:scale-105 transition-all text-xs"
        >
          <Plus size={16} />
          <span>Create Topic</span>
        </button>
      </div>

      <div className="rounded-3xl border border-gray-200 shadow-sm overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-200 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                <th className="px-6 py-5">Topic & Category</th>
                <th className="px-4 py-5 text-center">Authors</th>
                <th className="px-4 py-5 text-center">Slots</th>
                <th className="px-4 py-5 text-center">Min Words</th>
                <th className="px-4 py-5 text-center">Plagiarism</th>
                <th className="px-6 py-5 text-right">Pay</th>
                <th className="px-6 py-5 text-right">$/100 Views</th>
                <th className="px-6 py-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 text-xs font-medium text-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-8 py-20 text-center">
                    <Loader2 size={32} className="animate-spin mx-auto mb-4 text-blue-600" />
                    <span className="text-sm font-medium text-slate-400">Loading topics...</span>
                  </td>
                </tr>
              ) : topics.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-8 py-20 text-center">
                    <div className="w-16 h-16 bg-slate-100 rounded-3xl flex items-center justify-center mx-auto mb-4">
                      <Layers size={24} className="text-slate-400" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">No author topics created</h3>
                  </td>
                </tr>
              ) : (
                topics.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 max-w-sm">
                      <div className="font-bold text-slate-900 truncate text-sm">{t.topic || t.title}</div>
                      <div className="mt-1">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-semibold">
                          <Tag size={11} className="text-blue-500" />
                          {t.category ? (t.category.parent ? `${t.category.parent.name} › ${t.category.name}` : t.category.name) : 'General'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-5 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 text-xs font-bold" title="Authors working on this topic">
                        <Users size={13} className="text-blue-600" />
                        {t.selections_count ?? t.authors_count ?? 0}
                      </span>
                    </td>
                    <td className="px-4 py-5 text-center font-bold">{t.author_limit ?? t.total_slots ?? 2}</td>
                    <td className="px-4 py-5 text-center">{t.min_words ?? 1000}</td>
                    <td className="px-4 py-5 text-center font-bold text-amber-600">&lt; {t.accepted_plagiarism_percentage ?? t.max_plagiarism_percent ?? 10}%</td>
                    <td className="px-6 py-5 text-right font-extrabold text-emerald-600">${t.amount ?? t.approval_amount ?? '5.00'}</td>
                    <td className="px-6 py-5 text-right font-extrabold text-indigo-600">${t.views_amount_per_100 ?? '0.50'}</td>
                    <td className="px-6 py-5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => handleOpenModal(t)} className="p-2 hover:bg-blue-200 rounded-lg text-blue-500">
                          <Edit2 size={15} />
                        </button>
                        <button onClick={() => setDeletingTopic(t)} className="p-2 hover:bg-rose-100 rounded-lg text-rose-600">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Form */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <form onSubmit={handleSubmit} className="bg-white rounded-[28px] max-w-lg w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-primary">{editingTopic ? 'Edit Topic' : 'Create New Writing Topic'}</h3>
              <button type="button" onClick={() => setIsModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Category Taxonomy</label>
              <SearchableCategorySelect
                required
                categories={categories}
                value={formData.category_id}
                onChange={val => setFormData({ ...formData, category_id: val })}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Topic Title</label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
              <textarea
                rows={3}
                required
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Total Slots</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={formData.total_slots}
                  onChange={e => setFormData({ ...formData, total_slots: Number(e.target.value) })}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Min Words</label>
                <input
                  type="number"
                  required
                  min={500}
                  value={formData.min_words}
                  onChange={e => setFormData({ ...formData, min_words: Number(e.target.value) })}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Max Plagiarism %</label>
                <input
                  type="number"
                  required
                  min={0}
                  max={50}
                  value={formData.max_plagiarism_percent}
                  onChange={e => setFormData({ ...formData, max_plagiarism_percent: Number(e.target.value) })}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Approval Pay ($)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.approval_amount}
                  onChange={e => setFormData({ ...formData, approval_amount: Number(e.target.value) })}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Per 100 Views ($)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.views_amount_per_100}
                  onChange={e => setFormData({ ...formData, views_amount_per_100: Number(e.target.value) })}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-xs font-bold text-slate-500">
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2 bg-[#061276] text-white font-extrabold text-xs rounded-xl shadow-md"
              >
                {submitting ? 'Saving...' : 'Save Topic'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingTopic && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-[28px] max-w-md w-full p-6 space-y-5 shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle size={24} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Delete Writing Topic</h3>
                <p className="text-xs text-slate-500 mt-0.5">This action cannot be undone.</p>
              </div>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-1 text-xs">
              <p className="font-bold text-slate-900 truncate">{deletingTopic.topic || deletingTopic.title}</p>
              <p className="text-slate-500 font-medium">Category: {deletingTopic.category?.name || 'General'}</p>
            </div>

            <p className="text-xs text-slate-600 font-medium leading-relaxed">
              Are you sure you want to permanently delete this topic? Authors will no longer be able to select it for new submissions.
            </p>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeletingTopic(null)}
                className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center gap-2"
              >
                {isDeleting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={14} />
                    <span>Delete Topic</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface SearchableCategorySelectProps {
  categories: any[];
  value: string | number;
  onChange: (value: string) => void;
  required?: boolean;
}

function SearchableCategorySelect({ categories, value, onChange, required }: SearchableCategorySelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const categoryMap = useMemo(() => {
    const map = new Map<number, any>();
    categories.forEach(c => map.set(c.id, c));
    return map;
  }, [categories]);

  const getTaxonomyPath = (cat: any): string => {
    if (!cat) return '';
    const parent = cat.parent || (cat.parent_id ? categoryMap.get(cat.parent_id) : null);
    if (parent && parent.id !== cat.id) {
      return `${getTaxonomyPath(parent)} › ${cat.name}`;
    }
    return cat.name;
  };

  const getRootCategory = (cat: any): any => {
    if (!cat) return null;
    const parent = cat.parent || (cat.parent_id ? categoryMap.get(cat.parent_id) : null);
    if (parent && parent.id !== cat.id) {
      return getRootCategory(parent);
    }
    return cat;
  };

  const groupedCategories = useMemo(() => {
    const groups: { [key: string]: any[] } = {};
    categories.forEach(cat => {
      const root = getRootCategory(cat);
      const groupName = root ? root.name.toUpperCase() : 'BLOG CATEGORIES';
      if (!groups[groupName]) groups[groupName] = [];
      groups[groupName].push({
        ...cat,
        taxonomyPath: getTaxonomyPath(cat)
      });
    });

    Object.keys(groups).forEach(key => {
      groups[key].sort((a, b) => a.taxonomyPath.localeCompare(b.taxonomyPath));
    });

    return groups;
  }, [categories, categoryMap]);

  const filteredGroups = useMemo(() => {
    if (!search.trim()) return groupedCategories;
    const q = search.toLowerCase();
    const filtered: { [key: string]: any[] } = {};
    Object.entries(groupedCategories).forEach(([type, items]) => {
      const matchingItems = items.filter(cat =>
        cat.name.toLowerCase().includes(q) ||
        cat.taxonomyPath.toLowerCase().includes(q) ||
        type.toLowerCase().includes(q)
      );
      if (matchingItems.length > 0) {
        filtered[type] = matchingItems;
      }
    });
    return filtered;
  }, [groupedCategories, search]);

  const selectedCategory = categories.find(c => String(c.id) === String(value));
  const selectedPath = selectedCategory ? getTaxonomyPath(selectedCategory) : '';
  const selectedType = selectedCategory ? (selectedCategory.type || 'general').toUpperCase() : '';

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium flex items-center justify-between text-left focus:outline-none focus:border-blue-500 focus:bg-white transition-all shadow-sm"
      >
        {selectedCategory ? (
          <div className="flex items-center gap-2 overflow-hidden truncate">
            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-800 shrink-0">
              BLOG
            </span>
            <span className="text-slate-900 font-semibold truncate">{selectedPath}</span>
          </div>
        ) : (
          <span className="text-slate-400">Select Blog Category...</span>
        )}
        <ChevronDown size={16} className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {required && (
        <input
          type="text"
          value={value || ''}
          onChange={() => { }}
          required
          className="sr-only"
          tabIndex={-1}
        />
      )}

      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl border border-slate-200 shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="p-2.5 border-b border-slate-100 bg-slate-50/80 sticky top-0 backdrop-blur-sm flex items-center gap-2">
            <Search size={16} className="text-slate-400 shrink-0 ml-1" />
            <input
              type="text"
              placeholder="Search by category, parent, or type..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              autoFocus
              className="w-full bg-transparent text-xs font-semibold text-slate-800 focus:outline-none placeholder:text-slate-400"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="p-1 hover:bg-slate-200 rounded-full text-slate-400 hover:text-slate-600"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="max-h-60 overflow-y-auto p-2 space-y-3 custom-scrollbar">
            {Object.keys(filteredGroups).length === 0 ? (
              <div className="py-6 text-center text-xs font-medium text-slate-400">
                No matching categories found
              </div>
            ) : (
              Object.entries(filteredGroups).map(([type, items]) => (
                <div key={type} className="space-y-1">
                  <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Tag size={12} className="text-blue-500" />
                    <span>{type} CATEGORIES ({items.length})</span>
                  </div>
                  <div className="space-y-0.5">
                    {items.map(cat => {
                      const isSelected = String(cat.id) === String(value);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            onChange(String(cat.id));
                            setIsOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between transition-colors ${isSelected
                            ? 'bg-blue-50 text-blue-900 font-bold'
                            : 'hover:bg-slate-100 text-slate-700 font-medium'
                            }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <FolderTree size={14} className={isSelected ? 'text-blue-600' : 'text-slate-400'} />
                            <span className="truncate">{cat.taxonomyPath}</span>
                          </div>
                          {isSelected && <Check size={14} className="text-blue-600 shrink-0 ml-2" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
