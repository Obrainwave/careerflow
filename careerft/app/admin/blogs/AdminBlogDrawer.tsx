'use client';

import React, { useState, useEffect } from 'react';

import { X, Loader2, CheckCircle2, AlertCircle, FileText, ToggleLeft, ToggleRight, Type, AlignLeft, Globe, Image as ImageIcon, Upload, User, Clock, Tag, ChevronDown } from 'lucide-react';
import { adminApi } from '@/lib/api';
import { getImageUrl } from '@/lib/util';
import RichEditor from '@/app/components/shared/RichEditor';
import toast from 'react-hot-toast';

interface AdminBlogDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  blog: any | null; // null for create mode
}

export default function AdminBlogDrawer({ isOpen, onClose, onSuccess, blog }: AdminBlogDrawerProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const [categorySearch, setCategorySearch] = useState('');
  const [authors, setAuthors] = useState<any[]>([]);
  const [tagInput, setTagInput] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    category_id: '',
    content: '',
    excerpt: '',
    status: 'draft',
    author_id: '',
    reading_time: 0,
    image: null as File | null,
    tags: [] as string[],
  });

  const [imagePreview, setImagePreview] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      fetchCategories();
      fetchAuthors();
      if (blog) {
        setFormData({
          title: blog.title || '',
          category_id: blog.category_id || '',
          content: blog.content || '',
          excerpt: blog.excerpt || '',
          status: blog.status || 'draft',
          author_id: blog.author_id || '',
          reading_time: blog.reading_time || 0,
          image: null,
          tags: blog.tags || [],
        });
        setImagePreview(blog.image ? getImageUrl(blog.image) : null);
      } else {
        setFormData({
          title: '',
          category_id: '',
          content: '',
          excerpt: '',
          status: 'draft',
          author_id: '',
          reading_time: 0,
          image: null,
          tags: [],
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
  }, [isOpen, blog]);

  // Update reading time when content changes
  useEffect(() => {
    const text = formData.content.replace(/<[^>]*>/g, ''); // strip html
    const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
    const time = Math.max(1, Math.ceil(wordCount / 225)); // ~225 wpm
    setFormData(prev => ({ ...prev, reading_time: time }));
  }, [formData.content]);

  const buildTree = (flatList: any[]) => {
    const tree: any[] = [];
    const map = new Map();
    flatList.forEach(cat => map.set(cat.id, { ...cat, children: [] }));
    flatList.forEach(cat => {
      if (cat.parent_id && map.has(cat.parent_id)) {
        map.get(cat.parent_id).children.push(map.get(cat.id));
      } else {
        tree.push(map.get(cat.id));
      }
    });
    return tree;
  };

  const flattenTree = (tree: any[], depth = 0, path = ''): any[] => {
    let result: any[] = [];
    tree.forEach(node => {
      const currentPath = path ? `${path} > ${node.name}` : node.name;
      result.push({ 
        ...node, 
        displayName: `${'\u00A0'.repeat(depth * 4)}${depth > 0 ? '↳ ' : ''}${node.name}`,
        taxonomyPath: currentPath
      });
      if (node.children && node.children.length > 0) {
        result = result.concat(flattenTree(node.children, depth + 1, currentPath));
      }
    });
    return result;
  };

  const fetchCategories = async () => {
    try {
      const res = await adminApi.getCategories({ type: 'blog', per_page: 'all' });
      const flatCats = res.data || res;
      const tree = buildTree(flatCats);
      setCategories(flattenTree(tree));
    } catch (err) {
      console.error('Failed to fetch categories:', err);
    }
  };

  const fetchAuthors = async () => {
    try {
      const res = await adminApi.getAuthors({ per_page: 100 });
      const authorsList = res.data?.data || res.data || res;
      setAuthors(Array.isArray(authorsList) ? authorsList : []);
    } catch (err) {
      console.error('Failed to fetch authors:', err);
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData(prev => ({ ...prev, image: file }));
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const addTag = () => {
    const trimmed = tagInput.trim().toLowerCase().replace(/,/g, '');
    if (trimmed && !formData.tags.includes(trimmed)) {
      if (formData.tags.length >= 10) {
        toast.error('Maximum 10 tags allowed');
        return;
      }
      if (trimmed.length > 50) {
        toast.error('Tag is too long (max 50 chars)');
        return;
      }
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, trimmed]
      }));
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (blog) {
        await adminApi.updateBlog(blog.id, formData);
        toast.success('Blog post updated successfully!');
      } else {
        await adminApi.createBlog(formData);
        toast.success('Blog post created successfully!');
      }
      onSuccess();
      setTimeout(onClose, 500);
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
        className={`relative w-full max-w-3xl h-full bg-white shadow-2xl flex flex-col transition-transform duration-500 ease-out ${isVisible ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* Header */}
        <div className="px-8 py-4 border-b border-gray-100 flex items-center justify-between bg-white sticky top-0 z-10">
          <div>
            <h2 className="text-xl font-black tracking-tight text-slate-900">
              {blog ? 'Edit Blog Post' : 'Create New Post'}
            </h2>
            <p className="text-xs mt-1 font-bold text-slate-400 tracking-wider">EDITORIAL MANAGEMENT</p>
          </div>
          <button 
            onClick={onClose}
            className="p-3 rounded-2xl hover:bg-slate-50 transition-colors text-slate-400"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">
          <div className="space-y-4">
            {/* Title */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-400">Post Title</label>
              <div className="relative">
                <Type size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                <input 
                  type="text" 
                  required
                  value={formData.title}
                  onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g. 10 Best Digital Nomad Hubs in 2026"
                  className="w-full h-12 pl-12 pr-5 rounded-2xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                />
              </div>
            </div>

            {/* Status & Category */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2 relative">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-400">Category</label>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsCategoryDropdownOpen(!isCategoryDropdownOpen)}
                    className="w-full h-12 px-5 rounded-2xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all flex items-center justify-between"
                  >
                    {formData.category_id ? (
                      <span>{categories.find(c => String(c.id) === String(formData.category_id))?.displayName || categories.find(c => String(c.id) === String(formData.category_id))?.name}</span>
                    ) : (
                      <span className="text-slate-400">Select Category</span>
                    )}
                    <ChevronDown size={18} className={`text-slate-400 transition-transform ${isCategoryDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isCategoryDropdownOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setIsCategoryDropdownOpen(false)} />
                      <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-3xl shadow-2xl border border-gray-100 z-50 max-h-72 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
                        <div className="p-3 border-b border-gray-50">
                          <input
                            type="text"
                            placeholder="Search categories..."
                            className="w-full h-10 px-4 rounded-xl bg-slate-50 border-none outline-none text-xs font-bold text-slate-900"
                            value={categorySearch}
                            autoFocus
                            onChange={e => setCategorySearch(e.target.value)}
                          />
                        </div>
                        <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
                          <div
                            onClick={() => {
                              setFormData(p => ({ ...p, category_id: '' }));
                              setIsCategoryDropdownOpen(false);
                              setCategorySearch('');
                            }}
                            className={`flex items-center gap-3 p-3 rounded-2xl cursor-pointer transition-all ${!formData.category_id ? 'bg-blue-50 text-blue-700' : 'hover:bg-slate-50 text-slate-700'}`}
                          >
                            <span className="text-sm font-bold">Select Category</span>
                          </div>
                          {categories
                            .filter(c => (c.displayName || c.name).toLowerCase().includes(categorySearch.toLowerCase()) || (c.taxonomyPath && c.taxonomyPath.toLowerCase().includes(categorySearch.toLowerCase())))
                            .map(cat => (
                              <div
                                key={cat.id}
                                onClick={() => {
                                  setFormData(p => ({ ...p, category_id: String(cat.id) }));
                                  setIsCategoryDropdownOpen(false);
                                  setCategorySearch('');
                                }}
                                className={`flex items-center gap-3 p-3 rounded-2xl cursor-pointer transition-all ${String(formData.category_id) === String(cat.id) ? 'bg-blue-50 text-blue-700' : 'hover:bg-slate-50 text-slate-700'}`}
                              >
                                <span className="text-sm font-bold">{categorySearch ? (cat.taxonomyPath || cat.name) : (cat.displayName || cat.name)}</span>
                              </div>
                            ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-400">Publish Status</label>
                <select 
                  value={formData.status}
                  onChange={e => setFormData(p => ({ ...p, status: e.target.value }))}
                  className="w-full h-12 px-5 rounded-2xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all cursor-pointer appearance-none"
                >
                  <option value="draft">Draft (Private)</option>
                  <option value="published">Published (Public)</option>
                  <option value="archived">Archived (Hidden)</option>
                </select>
              </div>
            </div>

            {/* Author & Reading Time */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-400">Author</label>
                <div className="relative">
                  <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <select 
                    value={formData.author_id}
                    onChange={e => setFormData(p => ({ ...p, author_id: e.target.value }))}
                    className="w-full h-12 pl-12 pr-5 rounded-2xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all cursor-pointer appearance-none"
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
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-400">Est. Reading Time</label>
                <div className="relative">
                  <Clock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <input 
                    type="number" 
                    value={formData.reading_time}
                    onChange={e => setFormData(p => ({ ...p, reading_time: parseInt(e.target.value) || 0 }))}
                    className="w-full h-12 pl-12 pr-5 rounded-2xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-300 uppercase">MINUTES</span>
                </div>
              </div>
            </div>

            {/* Excerpt */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-400">Excerpt / Short Description</label>
              <textarea 
                rows={2}
                value={formData.excerpt}
                onChange={e => setFormData(prev => ({ ...prev, excerpt: e.target.value }))}
                placeholder="A brief summary for cards and search results..."
                className="w-full p-5 rounded-2xl border-2 border-transparent outline-none font-medium text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all resize-none"
              />
            </div>

            {/* Content */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-400">Post Body</label>
              <RichEditor 
                content={formData.content} 
                onChange={(html) => setFormData(prev => ({ ...prev, content: html }))} 
              />
            </div>
            {/* Tags Input */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-400">Post Tags</label>
              <div className="relative">
                <Tag size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                <input 
                  type="text" 
                  value={tagInput}
                  onChange={e => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                  onBlur={addTag}
                  placeholder="Press Enter or Comma to add tags..."
                  className="w-full h-12 pl-12 pr-5 rounded-2xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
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

             {/* Thumbnail Upload */}
            <div className="space-y-2 mb-15">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-400">Thumbnail Image</label>
              <div className="relative group">
                <input 
                  type="file" 
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                  id="blog-image-upload"
                />
                <label 
                  htmlFor="blog-image-upload"
                  className="flex flex-col items-center justify-center w-full min-h-[160px] rounded-3xl border-2 border-dashed border-slate-200 bg-slate-50 hover:bg-white hover:border-blue-400 hover:shadow-xl hover:shadow-blue-50/50 transition-all cursor-pointer overflow-hidden relative"
                >
                  {imagePreview ? (
                    <>
                      <img src={imagePreview} alt="Preview" className="w-full h-50 object-cover" />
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
            {loading ? <Loader2 size={20} className="animate-spin" /> : blog ? 'Update Post' : 'Publish Post'}
          </button>
        </div>
      </div>
    </div>
  );
}
