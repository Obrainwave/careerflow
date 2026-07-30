'use client';

import React, { useState, useEffect } from 'react';
import { X, Loader2, Building2, Globe, Image as ImageIcon, Search } from 'lucide-react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { getImageUrl } from '@/lib/util';
import RichEditor from '@/app/components/shared/RichEditor';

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

  const [employerQuery, setEmployerQuery] = useState('');
  const [employerResults, setEmployerResults] = useState<any[]>([]);
  const [selectedEmployer, setSelectedEmployer] = useState<any | null>(null);
  const [sendEmail, setSendEmail] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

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
        setSelectedEmployer(null);
        setEmployerQuery('');
        setSendEmail(false);
      }
      setTimeout(() => setIsVisible(true), 10);
    } else {
      setIsVisible(false);
      const timer = setTimeout(() => setShouldRender(false), 500);
      return () => clearTimeout(timer);
    }
  }, [isOpen, company]);

  useEffect(() => {
    if (!employerQuery || selectedEmployer) {
      setEmployerResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await adminApi.searchEmployers(employerQuery);
        setEmployerResults(res || []);
      } catch (err) {
        console.error(err);
      } finally {
        setIsSearching(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [employerQuery, selectedEmployer]);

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
        if (!selectedEmployer && (!payload.contact_person || !payload.contact_email)) {
          toast.error("Contact person and email are required to auto-create an employer account");
          setLoading(false);
          return;
        }
        if (selectedEmployer) {
          payload.employer_id = selectedEmployer.id;
        }
        if (sendEmail) {
          payload.send_email = 1;
        }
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
          {!company && (
            <div className="space-y-4 p-5 bg-blue-50/50 border border-blue-100 rounded-2xl">
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">
                  Link Employer Account
                </label>
                {!selectedEmployer ? (
                  <div className="relative">
                    <div className="relative">
                      <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={employerQuery}
                        onChange={(e) => setEmployerQuery(e.target.value)}
                        placeholder="Search existing employers by name or email..."
                        className="w-full h-12 pl-12 pr-5 rounded-xl border-2 border-transparent outline-none font-medium text-sm text-slate-900 focus:border-blue-200 bg-white shadow-sm transition-all"
                      />
                      {isSearching && (
                        <Loader2 size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 animate-spin" />
                      )}
                    </div>
                    {employerResults.length > 0 && (
                      <div className="absolute z-10 w-full mt-2 bg-white rounded-xl shadow-xl border border-slate-100 max-h-60 overflow-y-auto">
                        {employerResults.map(emp => (
                          <div
                            key={emp.id}
                            onClick={() => {
                              setSelectedEmployer(emp);
                              setEmployerQuery('');
                              setEmployerResults([]);
                            }}
                            className="p-3 hover:bg-slate-50 cursor-pointer flex items-center gap-3 border-b border-slate-100 last:border-0"
                          >
                            {emp.avatar ? (
                              <img src={getImageUrl(emp.avatar)} className="w-8 h-8 rounded-lg object-cover" />
                            ) : (
                              <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                                {emp.name.charAt(0)}
                              </div>
                            )}
                            <div>
                              <p className="text-sm font-bold text-slate-800">{emp.name}</p>
                              <p className="text-xs text-slate-500">{emp.email}</p>
                              {emp.company && (
                                <p className="text-[10px] text-amber-500 font-bold mt-0.5">Currently linked to: {emp.company.name}</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-between p-3 bg-white border border-blue-200 rounded-xl shadow-sm">
                    <div className="flex items-center gap-3">
                      {selectedEmployer.avatar ? (
                        <img src={getImageUrl(selectedEmployer.avatar)} className="w-10 h-10 rounded-lg object-cover" />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-lg">
                          {selectedEmployer.name.charAt(0)}
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-bold text-slate-800">{selectedEmployer.name}</p>
                        <p className="text-xs text-slate-500">{selectedEmployer.email}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedEmployer(null)}
                      className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <X size={18} />
                    </button>
                  </div>
                )}
              </div>

              {!selectedEmployer && (
                <div className="text-xs font-medium text-slate-500 bg-white p-4 rounded-xl border border-slate-100">
                  <span className="block font-bold text-slate-700 mb-1">Auto-create employer</span>
                  If no employer is selected, an account will be auto-created from the Contact Person details below. <br/>
                  <span className="text-blue-600 font-bold">Contact Person and Contact Email are required.</span>
                </div>
              )}

              <label className="flex items-center gap-3 p-3 bg-white border border-slate-100 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors">
                <input
                  type="checkbox"
                  checked={sendEmail}
                  onChange={(e) => setSendEmail(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm font-bold text-slate-700">Send credentials email to employer</span>
              </label>
            </div>
          )}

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
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">
                Contact Person {!company && !selectedEmployer && <span className="text-red-500">*</span>}
              </label>
              <input
                type="text"
                required={!company && !selectedEmployer}
                value={formData.contact_person}
                onChange={e => setFormData((p: any) => ({ ...p, contact_person: e.target.value }))}
                placeholder="John Doe"
                className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">
                Contact Email {!company && !selectedEmployer && <span className="text-red-500">*</span>}
              </label>
              <input
                type="email"
                required={!company && !selectedEmployer}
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
            <RichEditor
              content={formData.description || ''}
              onChange={(val) => setFormData((p: any) => ({ ...p, description: val }))}
              placeholder="Tell us about the company..."
              simple={true}
              height="200px"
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
