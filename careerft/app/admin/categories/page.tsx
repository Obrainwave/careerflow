'use client';

import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  ChevronRight,
  FolderTree,
  Tag,
  Briefcase,
  FileText,
  Plane,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';

interface Category {
  id: number;
  name: string;
  slug: string;
  type: string;
  description: string | null;
  parent_id: number | null;
  parent?: Category | null;
  created_at: string;
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  
  // Pagination State
  const [pagination, setPagination] = useState({
    currentPage: 1,
    lastPage: 1,
    total: 0,
    perPage: 10
  });
  
  // UI State
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingCategoryId, setDeletingCategoryId] = useState<number | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    type: 'job',
    parent_id: '' as string | number,
    description: ''
  });

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPagination(prev => ({ ...prev, currentPage: 1 })); // Reset to page 1 on search
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    fetchCategories();
  }, [pagination.currentPage, typeFilter, debouncedSearch]);

  useEffect(() => {
    fetchAllCategories();
  }, []);

  const fetchAllCategories = async () => {
    try {
      const res = await adminApi.getCategories({ per_page: 'all' }); // Get a large amount for parents
      setAllCategories(Array.isArray(res) ? res : (res?.data ?? []));
    } catch (err) {
      console.error('Failed to load all categories');
    }
  };

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getCategories({
        page: pagination.currentPage,
        search: debouncedSearch,
        type: typeFilter,
        per_page: pagination.perPage
      });
      
      setCategories(res.data);
      setPagination({
        currentPage: res.current_page,
        lastPage: res.last_page,
        total: res.total,
        perPage: res.per_page
      });
    } catch (err) {
      setErrorMsg('Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDrawer = (cat: Category | null = null) => {
    if (cat) {
      setEditingCategory(cat);
      setFormData({
        name: cat.name,
        slug: cat.slug,
        type: cat.type,
        parent_id: cat.parent_id || '',
        description: cat.description || ''
      });
    } else {
      setEditingCategory(null);
      setFormData({
        name: '',
        slug: '',
        type: 'job',
        parent_id: '',
        description: ''
      });
    }
    setIsDrawerOpen(true);
    setSuccessMsg('');
    setErrorMsg('');
  };

  const handleSlugify = (name: string) => {
    if (editingCategory) {
      setFormData(prev => ({ ...prev, name }));
      return;
    }
    const slug = name.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    setFormData(prev => ({ ...prev, name, slug }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    setErrorMsg('');

    try {
      const payload = {
        ...formData,
        parent_id: formData.parent_id === '' ? null : Number(formData.parent_id)
      };

      if (editingCategory) {
        await adminApi.updateCategory(editingCategory.id, payload);
        setSuccessMsg('Category updated successfully!');
      } else {
        await adminApi.createCategory(payload);
        setSuccessMsg('Category created successfully!');
      }

      await fetchCategories();
      await fetchAllCategories();
      setTimeout(() => setIsDrawerOpen(false), 1500);
    } catch (err: any) {
      setErrorMsg(err.message || 'Operation failed');
    } finally {
      setFormLoading(false);
    }
  };

  const confirmDelete = (id: number) => {
    setDeletingCategoryId(id);
    setIsDeleteModalOpen(true);
  };

  const executeDelete = async () => {
    if (!deletingCategoryId) return;
    try {
      await adminApi.deleteCategory(deletingCategoryId);
      fetchCategories();
      fetchAllCategories();
      toast.success('Category deleted successfully');
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete category');
    } finally {
      setIsDeleteModalOpen(false);
      setDeletingCategoryId(null);
    }
  };

  // Client side filtering is now handled by the API, but we keep this for type mapping if needed
  // or just use 'categories' directly.
  const displayCategories = categories;

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'job': return <Briefcase size={14} />;
      case 'blog': return <FileText size={14} />;
      case 'travel': return <Plane size={14} />;
      case 'resume': return <FileText size={14} />;
      default: return <Tag size={14} />;
    }
  };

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
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Categories</h1>
          <p className="text-sm mt-1 text-slate-500">
            Manage classifications for jobs, blog posts, and travel guides.
          </p>
        </div>
        <button 
          onClick={() => handleOpenDrawer()}
          className="flex items-center gap-2 px-6 py-2 bg-[var(--secondary)] text-white font-bold rounded-xl shadow-lg hover:scale-105 active:scale-95 transition-all"
        >
          <Plus size={18} />
          <span>Add Category</span>
        </button>
      </div>

      {/* Filters & Table Card */}
      <div 
        className="rounded-3xl border border-gray-200 shadow-sm overflow-hidden bg-white" 
      >
        {/* Toolbar */}
        <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row items-center gap-4">
          <div className="relative flex-1 group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 transition-colors group-focus-within:text-blue-600 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search categories..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full h-12 pl-12 pr-48 rounded-2xl outline-none font-medium text-sm transition-all border-2 border-transparent focus:border-blue-100 bg-slate-50 text-slate-900"
            />
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-initial">
              <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <select 
                value={typeFilter}
                onChange={e => {
                  setTypeFilter(e.target.value);
                  setPagination(prev => ({ ...prev, currentPage: 1 }));
                }}
                className="h-12 pl-11 pr-10 rounded-2xl outline-none font-bold text-xs uppercase tracking-widest appearance-none transition-all cursor-pointer border-2 border-transparent hover:border-blue-50 bg-slate-50 text-slate-900"
              >
                <option value="all">All Types</option>
                <option value="job">Jobs</option>
                <option value="blog">Blog</option>
                <option value="travel">Travel</option>
                <option value="resume">Resume</option>
              </select>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Name</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Type</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Parent</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Slug</th>
                <th className="px-8 py-5 text-right text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center">
                    <Loader2 size={32} className="animate-spin mx-auto mb-4 text-blue-600" />
                    <span className="text-sm font-medium text-slate-400">Fetching categories...</span>
                  </td>
                </tr>
              ) : displayCategories.length === 0 ? (
                <tr className="border-y border-gray-200">
                  <td colSpan={5} className="px-8 py-20 text-center">
                    <div className="w-16 h-16 bg-slate-100 rounded-3xl flex items-center justify-center mx-auto mb-4">
                      <FolderTree size={24} className="text-slate-400" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">No categories found</h3>
                    <p className="text-xs mt-1 text-slate-500">Try adjusting your search or filters.</p>
                  </td>
                </tr>
              ) : displayCategories.map((cat) => (
                <tr key={cat.id} className="group hover:bg-slate-100 transition-colors">
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shadow-sm bg-white border border-gray-100">
                        {getTypeIcon(cat.type)}
                      </div>
                      <div>
                        <span className="text-sm font-bold block text-slate-900">{cat.name}</span>
                        {cat.description && (
                          <span className="text-[11px] font-medium truncate max-w-[200px] block text-slate-500">{cat.description}</span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border bg-white text-slate-900 border-gray-200">
                      {cat.type}
                    </span>
                  </td>
                  <td className="px-6 py-5">
                    {cat.parent ? (
                      <div className="flex items-center gap-2 text-xs font-bold" style={{ color: 'color-mix(in srgb, var(--primary) 60%, transparent)' }}>
                        <FolderTree size={14} className="text-blue-600" />
                        {cat.parent.name}
                      </div>
                    ) : (
                      <span className="text-xs font-medium italic opacity-40">—</span>
                    )}
                  </td>
                  <td className="px-6 py-5">
                    <code className="text-[11px] font-mono bg-slate-100 px-2 py-1 rounded text-slate-900">/{cat.slug}</code>
                  </td>
                  <td className="px-8 py-5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => handleOpenDrawer(cat)}
                        className="p-2.5 rounded-xl hover:bg-white hover:shadow-md hover:text-blue-600 transition-all text-slate-400" 
                      >
                        <Edit2 size={16} />
                      </button>
                      <button 
                        onClick={() => confirmDelete(cat.id)}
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

        {/* Pagination Controls */}
        {!loading && categories.length > 0 && (
          <div className="p-6 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50/50">
            <p className="text-xs font-bold text-slate-500">
              Showing <span className="text-slate-900">{categories.length}</span> of <span className="text-slate-900">{pagination.total}</span> categories
            </p>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setPagination(prev => ({ ...prev, currentPage: Math.max(1, prev.currentPage - 1) }))}
                disabled={pagination.currentPage === 1}
                className="p-2 rounded-xl border border-gray-200 bg-white text-slate-600 disabled:opacity-50 disabled:bg-slate-50 transition-all hover:bg-slate-50"
              >
                <ChevronLeft size={18} />
              </button>
              
              <div className="flex items-center gap-1">
                {[...Array(pagination.lastPage)].map((_, i) => {
                  const pageNum = i + 1;
                  // Only show current, first, last, and pages around current
                  if (
                    pageNum === 1 || 
                    pageNum === pagination.lastPage || 
                    (pageNum >= pagination.currentPage - 1 && pageNum <= pagination.currentPage + 1)
                  ) {
                    return (
                      <button 
                        key={pageNum}
                        onClick={() => setPagination(prev => ({ ...prev, currentPage: pageNum }))}
                        className={`w-10 h-10 rounded-xl font-bold text-xs transition-all ${
                          pagination.currentPage === pageNum 
                            ? 'bg-blue-600 text-white shadow-md' 
                            : 'bg-white border border-gray-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  } else if (
                    pageNum === pagination.currentPage - 2 || 
                    pageNum === pagination.currentPage + 2
                  ) {
                    return <span key={pageNum} className="px-1 text-slate-400">...</span>;
                  }
                  return null;
                })}
              </div>

              <button 
                onClick={() => setPagination(prev => ({ ...prev, currentPage: Math.min(pagination.lastPage, prev.currentPage + 1) }))}
                disabled={pagination.currentPage === pagination.lastPage}
                className="p-2 rounded-xl border border-gray-200 bg-white text-slate-600 disabled:opacity-50 disabled:bg-slate-50 transition-all hover:bg-slate-50"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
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
            <div className="px-8 py-3 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-black tracking-tight text-slate-900">
                  {editingCategory ? 'Edit Category' : 'Create Category'}
                </h2>
                <p className="text-sm mt-1 text-slate-500">
                  Enter the details for the classification.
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
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-8">
              {/* Messages */}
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
                {/* Name */}
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Name</label>
                  <input 
                    type="text" 
                    required
                    value={formData.name}
                    onChange={e => handleSlugify(e.target.value)}
                    placeholder="e.g. Software Development"
                    className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm transition-all focus:border-blue-100 bg-slate-50 text-slate-900"
                  />
                </div>

                {/* Slug */}
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">URL Slug</label>
                  <div className="relative">
                    <span className="absolute left-5 top-1/2 -translate-y-1/2 text-xs font-bold opacity-30">/</span>
                    <input 
                      type="text" 
                      required
                      value={formData.slug}
                      onChange={e => setFormData(prev => ({ ...prev, slug: e.target.value }))}
                      placeholder="software-development"
                      className="w-full h-12 pl-8 pr-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm transition-all focus:border-blue-100 bg-slate-50 text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  {/* Type */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Type</label>
                    <select 
                      value={formData.type}
                      onChange={e => setFormData(prev => ({ ...prev, type: e.target.value }))}
                      className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm transition-all cursor-pointer focus:border-blue-100 bg-slate-50 text-slate-900"
                    >
                      <option value="job">Job</option>
                      <option value="blog">Blog</option>
                      <option value="travel">Travel</option>
                      <option value="resume">Resume</option>
                    </select>
                  </div>

                  {/* Parent */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Parent <span className="font-medium opacity-30 text-[10px]">(Optional)</span></label>
                    <select 
                      value={formData.parent_id}
                      onChange={e => setFormData(prev => ({ ...prev, parent_id: e.target.value }))}
                      className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm transition-all cursor-pointer focus:border-blue-100 bg-slate-50 text-slate-900"
                    >
                      <option value="">None (Top Level)</option>
                      {(() => {
                        const buildTree = (items: Category[]) => {
                          const map = new Map();
                          const roots: any[] = [];
                          items.forEach(cat => map.set(cat.id, { ...cat, children: [] }));
                          items.forEach(cat => {
                            if (cat.parent_id) {
                              const parent = map.get(cat.parent_id);
                              if (parent) parent.children.push(map.get(cat.id));
                              else roots.push(map.get(cat.id));
                            } else {
                              roots.push(map.get(cat.id));
                            }
                          });
                          return roots;
                        };

                        const flatten = (tree: any[], level = 0): any[] => {
                          let res: any[] = [];
                          tree.forEach(node => {
                            res.push({ ...node, level });
                            if (node.children) res = [...res, ...flatten(node.children, level + 1)];
                          });
                          return res;
                        };

                        const tree = buildTree(allCategories.filter(c => c.id !== editingCategory?.id));
                        const flat = flatten(tree);

                        return flat.map(c => (
                          <option key={c.id} value={c.id}>
                            {'\u00A0'.repeat(c.level * 4)}
                            {c.level > 0 ? '\u21B3 ' : ''}
                            {c.name}
                          </option>
                        ));
                      })()}
                    </select>
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Description</label>
                  <textarea 
                    rows={4}
                    value={formData.description}
                    onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe this category..."
                    className="w-full p-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm transition-all focus:border-blue-100 resize-none bg-slate-50 text-slate-900"
                  />
                </div>
              </div>
            </form>

            {/* Footer */}
            <div className="p-8 border-t border-gray-100 flex gap-4">
              <button 
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                className="flex-1 h-10 rounded-xl font-bold text-sm transition-all hover:bg-slate-100 text-slate-900"
              >
                Cancel
              </button>
              <button 
                onClick={handleSubmit}
                disabled={formLoading}
                className="flex-[2] h-10 bg-blue-600 text-white font-bold rounded-xl shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:scale-100"
              >
                {formLoading ? <Loader2 size={20} className="animate-spin" /> : editingCategory ? 'Update Category' : 'Create Category'}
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
            <h3 className="text-xl font-black text-center text-slate-900 mb-2">Delete Category?</h3>
            <p className="text-sm text-center text-slate-500 font-medium mb-8">
              Are you sure you want to permanently delete this category? This action cannot be undone.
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
