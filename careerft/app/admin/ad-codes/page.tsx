'use client';

import React, { useState, useEffect } from 'react';
import {
  Megaphone,
  Plus,
  Edit2,
  Trash2,
  CheckCircle,
  XCircle,
  Loader2,
  Code2,
  Save,
  X
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';

interface AdCode {
  id: number;
  name: string;
  ad_type: string;
  code: string;
  position: string;
  pages: string[];
  is_active: boolean;
  priority: number;
  notes: string | null;
}

const AD_TYPES = [
  { value: 'native_banner', label: 'Native Banner' },
  { value: 'smartlink', label: 'Smartlink' },
  { value: 'popunder', label: 'Popunder' },
  { value: 'social_bar', label: 'Social Bar' },
  { value: 'banner_160x600', label: 'Banner 160x600' },
  { value: 'banner_300x250', label: 'Banner 300x250' },
  { value: 'banner_468x60', label: 'Banner 468x60' },
  { value: 'banner_160x300', label: 'Banner 160x300' },
  { value: 'banner_320x50', label: 'Banner 320x50' },
  { value: 'banner_728x90', label: 'Banner 728x90' },
  { value: 'custom', label: 'Custom' },
];

const POSITIONS = [
  { value: 'right_sidebar', label: 'Right Sidebar' },
  { value: 'left_sidebar', label: 'Left Sidebar' },
  { value: 'in_feed', label: 'In Feed / Main Content' },
  { value: 'below_header', label: 'Below Header' },
  { value: 'above_footer', label: 'Above Footer' },
  { value: 'after_jobs', label: 'Homepage – After Jobs Section' },
  { value: 'after_interviews', label: 'Homepage – After Interview Packs Section' },
  { value: 'after_travel', label: 'Homepage – After Travel Section' },
  { value: 'after_features', label: 'Homepage – After Features Section' },
  { value: 'after_blog', label: 'Homepage – After Blog/Articles Section' },
  { value: 'custom', label: 'Custom' },
];


const PAGES = [
  { value: 'all', label: '🌐 All Pages (Site-wide)' },
  { value: 'homepage', label: 'Homepage' },
  { value: 'jobs', label: 'Jobs List' },
  { value: 'job_details', label: 'Job Details' },
  { value: 'blog_list', label: 'Blog List' },
  { value: 'blog_post', label: 'Blog Post' },
  { value: 'companies', label: 'Companies Page' },
  { value: 'travel_list', label: 'Travel / Destinations List' },
  { value: 'travel_details', label: 'Travel / Destination Details' },
  { value: 'interview_list', label: 'Interview Packs List' },
  { value: 'interview_details', label: 'Interview Pack Details' },
  { value: 'resume_builder', label: 'Resume Builder' },
];

export default function AdminAdCodesPage() {
  const [adCodes, setAdCodes] = useState<AdCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAd, setEditingAd] = useState<AdCode | null>(null);
  const [saving, setSaving] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    ad_type: 'native_banner',
    code: '',
    position: 'right_sidebar',
    pages: ['all'],
    is_active: false,
    priority: 0,
    notes: ''
  });

  const fetchAdCodes = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getAdCodes();
      setAdCodes(data);
    } catch (err) {
      toast.error('Failed to load ad codes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdCodes();
  }, []);

  const openAddModal = () => {
    setEditingAd(null);
    setFormData({
      name: '',
      ad_type: 'native_banner',
      code: '',
      position: 'right_sidebar',
      pages: ['all'],
      is_active: true,
      priority: 0,
      notes: ''
    });
    setIsModalOpen(true);
  };

  const openEditModal = (ad: AdCode) => {
    setEditingAd(ad);
    setFormData({
      name: ad.name,
      ad_type: ad.ad_type,
      code: ad.code,
      position: ad.position,
      pages: ad.pages,
      is_active: ad.is_active,
      priority: ad.priority,
      notes: ad.notes || ''
    });
    setIsModalOpen(true);
  };

  const handlePageToggle = (pageValue: string) => {
    setFormData(prev => {
      let newPages = [...prev.pages];
      if (pageValue === 'all') {
        newPages = ['all']; // If "All" is selected, deselect everything else
      } else {
        newPages = newPages.filter(p => p !== 'all'); // Deselect "All" if a specific page is clicked
        if (newPages.includes(pageValue)) {
          newPages = newPages.filter(p => p !== pageValue);
        } else {
          newPages.push(pageValue);
        }
      }
      if (newPages.length === 0) newPages = ['all']; // Fallback
      return { ...prev, pages: newPages };
    });
  };

  const saveAdCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.code || formData.pages.length === 0) {
      toast.error('Please fill in all required fields');
      return;
    }

    setSaving(true);
    try {
      if (editingAd) {
        await adminApi.updateAdCode(editingAd.id, formData);
        toast.success('Ad code updated successfully');
      } else {
        await adminApi.createAdCode(formData);
        toast.success('Ad code created successfully');
      }
      setIsModalOpen(false);
      fetchAdCodes();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save ad code');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (id: number) => {
    try {
      await adminApi.toggleAdCode(id);
      fetchAdCodes(); // Refresh to ensure correct state
      toast.success('Status toggled');
    } catch (err) {
      toast.error('Failed to toggle status');
    }
  };

  const deleteAd = async (id: number) => {
    if (!confirm('Are you sure you want to delete this ad code?')) return;
    try {
      await adminApi.deleteAdCode(id);
      toast.success('Ad code deleted');
      fetchAdCodes();
    } catch (err) {
      toast.error('Failed to delete ad code');
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-[#071275] tracking-tight flex items-center gap-3">
            <Megaphone size={32} className="text-blue-600" />
            Adsterra Codes Manager
          </h1>
          <p className="text-slate-500 font-medium mt-1">Manage global ad placements and injection scripts.</p>
        </div>
        <button
          onClick={openAddModal}
          className="flex items-center gap-2 bg-secondary text-white px-6 py-2 rounded-lg font-bold hover:bg-primary transition shadow-lg shadow-blue-500/20 active:scale-95"
        >
          <Plus size={18} />
          Add New Code
        </button>
      </div>

      <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
        {loading ? (
          <div className="flex justify-center items-center py-32">
            <Loader2 className="animate-spin text-blue-600" size={40} />
          </div>
        ) : adCodes.length === 0 ? (
          <div className="text-center py-20">
            <Code2 size={48} className="mx-auto text-slate-300 mb-4" />
            <h3 className="text-xl font-bold text-[#071275] mb-2">No Ad Codes Found</h3>
            <p className="text-slate-500">You haven't added any Adsterra codes yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                  <th className="px-6 py-4 font-bold">Status</th>
                  <th className="px-6 py-4 font-bold">Name & Type</th>
                  <th className="px-6 py-4 font-bold">Position</th>
                  <th className="px-6 py-4 font-bold">Pages</th>
                  <th className="px-6 py-4 font-bold text-center">Priority</th>
                  <th className="px-6 py-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {adCodes.map((ad) => (
                  <tr key={ad.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-5 whitespace-nowrap">
                      <button
                        onClick={() => toggleActive(ad.id)}
                        className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition ${ad.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'
                          }`}
                      >
                        {ad.is_active ? <CheckCircle size={14} /> : <XCircle size={14} />}
                        {ad.is_active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-6 py-5">
                      <div className="font-bold text-[#071275]">{ad.name}</div>
                      <div className="text-xs text-slate-500 mt-1">{AD_TYPES.find(t => t.value === ad.ad_type)?.label || ad.ad_type}</div>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap">
                      <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-lg text-xs font-semibold border border-blue-100">
                        {POSITIONS.find(p => p.value === ad.position)?.label || ad.position}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex flex-wrap gap-1">
                        {ad.pages.map(p => (
                          <span key={p} className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-xs font-medium">
                            {PAGES.find(page => page.value === p)?.label || p}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-center font-bold text-slate-600">
                      {ad.priority}
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditModal(ad)}
                          className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                          title="Edit"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => deleteAd(ad.id)}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                          title="Delete"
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
        )}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <form onSubmit={saveAdCode}>
              <div className="sticky top-0 bg-white/80 backdrop-blur-md px-8 py-4 border-b border-slate-100 flex items-center justify-between z-10">
                <h2 className="text-xl font-black text-primary">
                  {editingAd ? 'Edit Ad Code' : 'Add New Ad Code'}
                </h2>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-[#071275] mb-2">Ad Name <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-4 py-3 bg-slate-50 border-2 border-transparent focus:border-blue-500 rounded-xl font-medium transition outline-none"
                      placeholder="e.g. Homepage Top Banner"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#071275] mb-2">Ad Type</label>
                    <select
                      value={formData.ad_type}
                      onChange={e => setFormData({ ...formData, ad_type: e.target.value })}
                      className="w-full px-4 py-3 bg-slate-50 border-2 border-transparent focus:border-blue-500 rounded-xl font-medium transition outline-none"
                    >
                      {AD_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#071275] mb-2">Raw Adsterra Code <span className="text-red-500">*</span></label>
                  <p className="text-xs text-slate-500 mb-2">Paste the exact script and container HTML provided by Adsterra.</p>
                  <textarea
                    required
                    value={formData.code}
                    onChange={e => setFormData({ ...formData, code: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-900 text-green-400 font-mono text-sm border-2 border-transparent focus:border-blue-500 rounded-xl h-32 transition outline-none"
                    placeholder="<script>...</script>&#10;<div>...</div>"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-[#071275] mb-2">Position / Slot</label>
                    <select
                      value={formData.position}
                      onChange={e => setFormData({ ...formData, position: e.target.value })}
                      className="w-full px-4 py-3 bg-slate-50 border-2 border-transparent focus:border-blue-500 rounded-xl font-medium transition outline-none"
                    >
                      {POSITIONS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#071275] mb-2">Priority (Order)</label>
                    <input
                      type="number"
                      value={formData.priority}
                      onChange={e => setFormData({ ...formData, priority: parseInt(e.target.value) || 0 })}
                      className="w-full px-4 py-3 bg-slate-50 border-2 border-transparent focus:border-blue-500 rounded-xl font-medium transition outline-none"
                    />
                    <p className="text-xs text-slate-500 mt-1">Higher numbers show first in the slot.</p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#071275] mb-3">Target Pages</label>
                  <div className="flex flex-wrap gap-2">
                    {PAGES.map(p => (
                      <button
                        key={p.value}
                        type="button"
                        onClick={() => handlePageToggle(p.value)}
                        className={`px-4 py-2 rounded-xl text-sm font-bold transition border-2 ${formData.pages.includes(p.value)
                          ? 'bg-blue-50 border-blue-600 text-blue-700'
                          : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
                          }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={formData.is_active}
                      onChange={e => setFormData({ ...formData, is_active: e.target.checked })}
                    />
                    <div className="w-14 h-7 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-green-500"></div>
                  </label>
                  <span className="text-sm font-bold text-[#071275]">
                    {formData.is_active ? 'Active (Will serve to users)' : 'Inactive (Draft)'}
                  </span>
                </div>
              </div>

              <div className="sticky bottom-0 bg-white/80 backdrop-blur-md px-8 py-5 border-t border-slate-100 flex justify-end gap-3 z-10 rounded-b-[2rem]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-2 rounded-lg font-bold text-slate-600 hover:bg-slate-100 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 bg-secondary text-white px-8 py-2 rounded-lg font-bold hover:bg-primary transition shadow-lg shadow-blue-500/20 active:scale-95 disabled:opacity-70 disabled:scale-100"
                >
                  {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                  {saving ? 'Saving...' : 'Save Ad Code'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
