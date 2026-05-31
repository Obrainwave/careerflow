'use client';

import React, { useState, useEffect, useRef } from 'react';
import { adminApi } from '@/lib/api';
import { getImageUrl } from '@/lib/util';
import toast from 'react-hot-toast';
import { 
  Loader2, Trash2, Edit2, Plus, Star, Search, User, 
  Upload, X, CheckCircle, AlertTriangle 
} from 'lucide-react';

export default function AdminTestimonialsPage() {
  const [testimonials, setTestimonials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal states
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  
  // Form fields
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [rating, setRating] = useState(5);
  const [quote, setQuote] = useState('');
  const [content, setContent] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Delete modal states
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchTestimonials();
  }, []);

  const fetchTestimonials = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getTestimonialsAdmin();
      setTestimonials(res.data || []);
    } catch (error) {
      toast.error('Failed to load testimonials');
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setName('');
    setTitle('');
    setRating(5);
    setQuote('');
    setContent('');
    setIsActive(true);
    setAvatarFile(null);
    setAvatarPreview(null);
    setFormOpen(true);
  };

  const openEditModal = (item: any) => {
    setEditingItem(item);
    setName(item.name || '');
    setTitle(item.title || '');
    setRating(item.rating || 5);
    setQuote(item.quote || '');
    setContent(item.content || '');
    setIsActive(item.is_active ?? true);
    setAvatarFile(null);
    setAvatarPreview(item.avatar ? getImageUrl(item.avatar) : null);
    setFormOpen(true);
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error('Image size must be less than 2MB');
        return;
      }
      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !title.trim() || !quote.trim() || !content.trim()) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsSaving(true);
    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('title', title);
      formData.append('rating', String(rating));
      formData.append('quote', quote);
      formData.append('content', content);
      formData.append('is_active', isActive ? '1' : '0');
      
      if (avatarFile) {
        formData.append('avatar', avatarFile);
      }

      if (editingItem) {
        await adminApi.updateTestimonial(editingItem.id, formData);
        toast.success('Testimonial updated successfully');
      } else {
        await adminApi.createTestimonial(formData);
        toast.success('Testimonial created successfully');
      }
      
      setFormOpen(false);
      fetchTestimonials();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save testimonial');
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = (id: number) => {
    setItemToDelete(id);
    setDeleteModalOpen(true);
  };

  const handleDelete = async () => {
    if (!itemToDelete) return;
    setIsDeleting(true);
    try {
      await adminApi.deleteTestimonial(itemToDelete);
      toast.success('Testimonial deleted successfully');
      setTestimonials(testimonials.filter(t => t.id !== itemToDelete));
      setDeleteModalOpen(false);
    } catch (error) {
      toast.error('Failed to delete testimonial');
    } finally {
      setIsDeleting(false);
      setItemToDelete(null);
    }
  };

  const filteredItems = testimonials.filter(item => 
    item.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    item.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.quote?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary">Dynamic Testimonials</h1>
          <p className="text-slate-500 text-sm mt-1">Manage user success stories and testimonials for the landing page</p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-5 py-3 bg-[#1a45d0] hover:bg-[#1538a8] text-white text-sm font-bold rounded-xl transition-all duration-200 shadow-md hover:shadow-lg active:scale-95 self-start sm:self-center"
        >
          <Plus size={16} />
          <span>Add Testimonial</span>
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex items-center bg-white rounded-xl border border-slate-200 px-4 py-3 shadow-sm max-w-md">
        <Search className="text-slate-400 shrink-0 mr-3" size={18} />
        <input
          type="text"
          placeholder="Search by name, title, or key phrase..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full text-sm outline-none text-slate-700 bg-transparent placeholder:text-slate-400 font-medium"
        />
        {searchTerm && (
          <button onClick={() => setSearchTerm('')} className="text-slate-400 hover:text-slate-600">
            <X size={16} />
          </button>
        )}
      </div>

      {/* Main Table Content */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="flex justify-center items-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-[#1a45d0]" />
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-16 text-center text-slate-500">
            <div className="w-16 h-16 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center mx-auto mb-4 text-4xl">
              💬
            </div>
            <p className="text-lg font-bold text-slate-700">No testimonials found</p>
            <p className="text-slate-400 text-sm mt-1">Create your first success story to feature on the homepage.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs font-black uppercase tracking-wider">
                  <th className="p-4">User</th>
                  <th className="p-4">Rating</th>
                  <th className="p-4 w-2/5">Testimonial Quote</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Date</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredItems.map((item) => {
                  const avatarUrl = item.avatar ? getImageUrl(item.avatar) : null;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50 transition-colors group">
                      
                      {/* User Identity Column */}
                      <td className="p-4 align-top">
                        <div className="flex items-center gap-3">
                          {avatarUrl ? (
                            <img 
                              src={avatarUrl} 
                              alt={item.name} 
                              className="w-11 h-11 rounded-full object-cover border border-slate-200" 
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-full bg-blue-50 border border-blue-100/50 flex items-center justify-center text-blue-600 text-base font-bold shrink-0">
                              {item.name?.[0] || 'U'}
                            </div>
                          )}
                          <div>
                            <div className="font-bold text-slate-800 text-sm">{item.name}</div>
                            <div className="text-xs text-slate-500 font-semibold">{item.title}</div>
                          </div>
                        </div>
                      </td>

                      {/* Rating Column */}
                      <td className="p-4 align-top">
                        <div className="flex items-center gap-0.5 mt-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star 
                              key={i} 
                              size={14} 
                              className={`${
                                i < (item.rating || 5) 
                                  ? 'fill-amber-400 text-amber-400' 
                                  : 'text-slate-200 fill-slate-100'
                              }`} 
                            />
                          ))}
                        </div>
                      </td>

                      {/* Quote Snippet Column */}
                      <td className="p-4 align-top">
                        <div className="font-bold text-slate-700 leading-snug">"{item.quote}"</div>
                        <div className="text-slate-400 text-xs mt-1.5 line-clamp-2" title={item.content}>
                          {item.content}
                        </div>
                      </td>

                      {/* Status Column */}
                      <td className="p-4 align-top">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          item.is_active 
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-100/50' 
                            : 'bg-slate-100 text-slate-400 border border-slate-200/50'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${item.is_active ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                          <span>{item.is_active ? 'Active' : 'Inactive'}</span>
                        </span>
                      </td>

                      {/* Date Column */}
                      <td className="p-4 align-top text-slate-400 text-xs font-bold whitespace-nowrap">
                        {new Date(item.created_at).toLocaleDateString()}
                      </td>

                      {/* Actions Column */}
                      <td className="p-4 align-top text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openEditModal(item)}
                            className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Edit Testimonial"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => confirmDelete(item.id)}
                            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete Testimonial"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Form Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-lg transform overflow-hidden rounded-2xl bg-white text-left align-middle shadow-2xl transition-all border border-slate-100 animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
            
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between shrink-0">
              <h3 className="text-lg font-black text-slate-900">
                {editingItem ? 'Edit Testimonial' : 'Add Testimonial'}
              </h3>
              <button 
                onClick={() => setFormOpen(false)} 
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5">
              
              {/* Profile Image Upload */}
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-wider text-slate-500">Avatar Image</label>
                <div className="flex items-center gap-4">
                  {avatarPreview ? (
                    <div className="relative w-16 h-16 rounded-full overflow-hidden border border-slate-200 shrink-0">
                      <img src={avatarPreview} alt="Preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => { setAvatarFile(null); setAvatarPreview(null); }}
                        className="absolute inset-0 bg-black/50 flex items-center justify-center text-white opacity-0 hover:opacity-100 transition-opacity"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-slate-50 border-2 border-dashed border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                      <User size={24} />
                    </div>
                  )}
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleAvatarChange}
                    accept="image/*"
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-200 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-all active:scale-95"
                  >
                    <Upload size={14} />
                    <span>Upload Image</span>
                  </button>
                </div>
              </div>

              {/* Grid Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Name */}
                <div className="space-y-1.5">
                  <label className="text-xs font-black uppercase tracking-wider text-slate-500">Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Marcus Vance"
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm outline-none text-slate-700 placeholder:text-slate-400 font-medium focus:border-blue-500 focus:ring-1 focus:ring-blue-100"
                  />
                </div>

                {/* Title */}
                <div className="space-y-1.5">
                  <label className="text-xs font-black uppercase tracking-wider text-slate-500">Role/Title *</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Senior UX Specialist"
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm outline-none text-slate-700 placeholder:text-slate-400 font-medium focus:border-blue-500 focus:ring-1 focus:ring-blue-100"
                  />
                </div>
              </div>

              {/* Rating Dropdown */}
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-slate-500">Rating (1-5 Stars)</label>
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm outline-none text-slate-700 font-bold focus:border-blue-500 focus:ring-1"
                >
                  <option value={5}>5 Stars (Excellent)</option>
                  <option value={4}>4 Stars (Good)</option>
                  <option value={3}>3 Stars (Average)</option>
                  <option value={2}>2 Stars (Poor)</option>
                  <option value={1}>1 Star (Awful)</option>
                </select>
              </div>

              {/* Quote summary */}
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-slate-500">Quote summary *</label>
                <input
                  type="text"
                  required
                  value={quote}
                  onChange={(e) => setQuote(e.target.value)}
                  placeholder="e.g. I got my dream job with this platform very easy and fast."
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm outline-none text-slate-700 placeholder:text-slate-400 font-medium focus:border-blue-500 focus:ring-1 focus:ring-blue-100"
                />
              </div>

              {/* Paragraph content */}
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-slate-500">Testimonial Paragraph *</label>
                <textarea
                  required
                  rows={4}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write the full user success story paragraph here..."
                  className="w-full px-4 py-3 rounded-lg border border-slate-200 text-sm outline-none text-slate-700 placeholder:text-slate-400 font-medium focus:border-blue-500 focus:ring-1 focus:ring-blue-100 resize-none"
                />
              </div>

              {/* Active Status Checkbox */}
              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <label htmlFor="isActive" className="text-xs font-black uppercase tracking-wider text-slate-600 cursor-pointer select-none">
                  Display active on landing page
                </label>
              </div>

              {/* Modal Footer Controls */}
              <div className="border-t border-slate-100 pt-6 mt-8 flex justify-end gap-3 shrink-0">
                <button
                  type="button"
                  className="px-4 py-2 text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all duration-200"
                  onClick={() => setFormOpen(false)}
                  disabled={isSaving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-bold text-white bg-[#1a45d0] hover:bg-[#1538a8] rounded-xl transition-all duration-200 flex items-center gap-2 shadow-md"
                  disabled={isSaving}
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>Save Testimonial</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md transform overflow-hidden rounded-2xl bg-white p-6 text-left align-middle shadow-2xl transition-all border border-slate-100 animate-in zoom-in-95 duration-200">
            <h3 className="text-lg font-black leading-6 text-slate-900 flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center text-red-600 shrink-0">
                <AlertTriangle size={20} />
              </div>
              <span>Delete Testimonial</span>
            </h3>
            <div className="mt-4">
              <p className="text-sm text-slate-500 font-semibold leading-relaxed">
                Are you sure you want to delete this testimonial? This action is permanent and will instantly remove it from the homepage.
              </p>
            </div>

            <div className="mt-8 flex justify-end gap-3">
              <button
                type="button"
                className="px-4 py-2 text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all duration-200"
                onClick={() => setDeleteModalOpen(false)}
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-4 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-all duration-200 flex items-center gap-2 shadow-md shadow-red-100"
                onClick={handleDelete}
                disabled={isDeleting}
              >
                {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
