'use client';

import React, { useState, useEffect } from 'react';
import { X, Loader2, Building2, Globe, Image as ImageIcon } from 'lucide-react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';

interface AdminCompanyDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  company: any | null; // null for create mode
}

export default function AdminCompanyDrawer({ isOpen, onClose, onSuccess, company }: AdminCompanyDrawerProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState<any>({
    name: '',
    website: '',
    logo: null,
    logoPreview: '',
    contact_person: '',
    contact_phone: '',
    contact_email: '',
    address: '',
    description: '',
  });

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      if (company) {
        setFormData({
          name: company.name || '',
          website: company.website || '',
          logo: null,
          logoPreview: company.logo || '',
          contact_person: company.contact_person || '',
          contact_phone: company.contact_phone || '',
          contact_email: company.contact_email || '',
          address: company.address || '',
          description: company.description || '',
        });
      } else {
        setFormData({ 
          name: '', 
          website: '', 
          logo: null, 
          logoPreview: '',
          contact_person: '',
          contact_phone: '',
          contact_email: '',
          address: '',
          description: '',
        });
      }
      setTimeout(() => setIsVisible(true), 10);
    } else {
      setIsVisible(false);
      const timer = setTimeout(() => setShouldRender(false), 500);
      return () => clearTimeout(timer);
    }
  }, [isOpen, company]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData((p: any) => ({ ...p, logo: file, logoPreview: URL.createObjectURL(file) }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = { ...formData };
      delete payload.logoPreview;
      if (!payload.logo) delete payload.logo; // Don't send null logo if not changing

      if (company) {
        await adminApi.updateCompany(company.id, payload);
        toast.success('Company updated successfully!');
      } else {
        await adminApi.createCompany(payload);
        toast.success('Company created successfully!');
      }
      onSuccess();
      onClose();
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
        className={`relative w-full max-w-xl h-full bg-white shadow-2xl flex flex-col transition-transform duration-500 ease-out ${isVisible ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* Header */}
        <div className="px-8 py-3 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-black tracking-tight text-slate-900 uppercase">
              {company ? 'Edit Company' : 'Add Company'}
            </h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-50 transition-colors text-slate-400">
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <form id="company-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Company Name</label>
              <div className="relative">
                <Building2 size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                <input 
                  type="text" 
                  required
                  value={formData.name}
                  onChange={e => setFormData((p: any) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Acme Corp"
                  className="w-full h-12 pl-12 pr-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Website URL</label>
              <div className="relative">
                <Globe size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                <input 
                  type="url" 
                  value={formData.website}
                  onChange={e => setFormData((p: any) => ({ ...p, website: e.target.value }))}
                  placeholder="https://acme.com"
                  className="w-full h-12 pl-12 pr-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Logo Upload</label>
            <div className="flex items-center gap-6 p-6 rounded-3xl border-2 border-dashed border-gray-200 bg-slate-50/50 hover:bg-slate-50 hover:border-blue-200 transition-all group">
                <div className="w-20 h-20 rounded-2xl bg-white border border-gray-100 shadow-sm flex items-center justify-center overflow-hidden shrink-0">
                    {formData.logoPreview ? (
                        <img src={formData.logoPreview} alt="Preview" className="w-full h-full object-contain p-2" />
                    ) : (
                        <ImageIcon size={24} className="text-slate-300" />
                    )}
                </div>
                <div className="flex-1">
                    <input 
                        type="file" 
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden" 
                        id="logo-upload"
                    />
                    <label 
                        htmlFor="logo-upload" 
                        className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-xs font-black uppercase tracking-widest text-slate-600 cursor-pointer hover:bg-slate-100 transition-all shadow-sm"
                    >
                        Choose Image
                    </label>
                    <p className="mt-2 text-[10px] font-bold text-slate-400 uppercase">JPEG, PNG or WebP. Max 2MB.</p>
                </div>
            </div>
          </div>

          <div className="border-t border-gray-100 pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Contact Person</label>
              <input 
                type="text" 
                value={formData.contact_person}
                onChange={e => setFormData((p: any) => ({ ...p, contact_person: e.target.value }))}
                placeholder="John Doe"
                className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Contact Email</label>
              <input 
                type="email" 
                value={formData.contact_email}
                onChange={e => setFormData((p: any) => ({ ...p, contact_email: e.target.value }))}
                placeholder="hr@acme.com"
                className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Contact Phone</label>
              <input 
                type="text" 
                value={formData.contact_phone}
                onChange={e => setFormData((p: any) => ({ ...p, contact_phone: e.target.value }))}
                placeholder="+1 234 567 890"
                className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Address</label>
              <input 
                type="text" 
                value={formData.address}
                onChange={e => setFormData((p: any) => ({ ...p, address: e.target.value }))}
                placeholder="123 Business St, NY"
                className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Description</label>
            <textarea 
              value={formData.description}
              onChange={e => setFormData((p: any) => ({ ...p, description: e.target.value }))}
              placeholder="Tell us about the company..."
              rows={4}
              className="w-full p-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all resize-none"
            />
          </div>
        </form>

        {/* Footer */}
        <div className="p-8 border-t border-gray-100 flex gap-4">
          <button 
            type="button" 
            onClick={onClose} 
            className="flex-1 h-10 rounded-xl font-bold text-sm text-slate-400 border border-gray-100 hover:bg-slate-50 transition-all"
          >
            Cancel
          </button>
          <button 
            form="company-form"
            type="submit"
            disabled={loading}
            className="flex-[2] h-10 bg-secondary text-white font-bold rounded-xl shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70"
          >
            {loading ? <Loader2 size={20} className="animate-spin" /> : company ? 'Update Company' : 'Save Company'}
          </button>
        </div>
      </div>
    </div>
  );
}
