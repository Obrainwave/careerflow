'use client';

import React, { useState, useEffect } from 'react';
import { X, Loader2, CheckCircle2, AlertCircle, Briefcase, DollarSign, Globe, Info, ToggleLeft, ToggleRight, ChevronDown, Building2, Clock, Layers, MousePointer2, Link as LinkIcon, FileText } from 'lucide-react';
import { adminApi, employerApi, jobBoardApi } from '@/lib/api';
import toast from 'react-hot-toast';
import RichEditor from '@/app/components/shared/RichEditor';
import { getImageUrl } from '@/lib/util';

interface AdminJobDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  job: any | null; // null for create mode
}

export default function AdminJobDrawer({ isOpen, onClose, onSuccess, job }: AdminJobDrawerProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const [loading, setLoading] = useState(false);
  const [companies, setCompanies] = useState<any[]>([]);
  const [duplicateJob, setDuplicateJob] = useState<any | null>(null);
  const [pendingPayload, setPendingPayload] = useState<any | null>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const [categorySearch, setCategorySearch] = useState('');
  const [isCompanyDropdownOpen, setIsCompanyDropdownOpen] = useState(false);
  const [companySearch, setCompanySearch] = useState('');
  const [countries, setCountries] = useState<any[]>([]);
  const [states, setStates] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);
  const [loadingStates, setLoadingStates] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    category_id: '',
    company_id: '',
    description: '',
    location: '',
    type: 'full-time',
    salary_min: '',
    salary_max: '',
    salary_period: 'Monthly',
    currency: 'USD',
    application_type: 'internal',
    external_url: '',
    is_active: true,
    is_pinned: false,
    status: 'pending',
    rejection_reason: '',
    resume_required: true,
    country_id: '',
    state_id: '',
    city_id: '',
    contact_email: '',
    contact_phone: '',
    contact_whatsapp: '',
    contact_instructions: '',
  });

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      fetchMetadata();
      if (job) {
        setFormData({
          title: job.title || '',
          category_id: job.category_id || '',
          company_id: job.company_id || '',
          description: job.description || '',
          location: job.location ? job.location.toLowerCase() : '',
          type: job.type || 'full-time',
          salary_min: job.salary_metadata?.min || '',
          salary_max: job.salary_metadata?.max || '',
          salary_period: job.salary_metadata?.period || 'Monthly',
          currency: job.salary_metadata?.currency || 'USD',
          application_type: job.application_type || 'internal',
          external_url: job.external_url || '',
          is_active: !!job.is_active,
          is_pinned: !!job.is_pinned,
          status: job.status || 'pending',
          rejection_reason: job.rejection_reason || '',
          resume_required: job.resume_required !== undefined ? !!job.resume_required : true,
          country_id: job.country_id || '',
          state_id: job.state_id || '',
          city_id: job.city_id || '',
          contact_email: job.admin_sourced_contact?.email || '',
          contact_phone: job.admin_sourced_contact?.phone || '',
          contact_whatsapp: job.admin_sourced_contact?.whatsapp || '',
          contact_instructions: job.admin_sourced_contact?.instructions || '',
        });
      } else {
        setFormData({
          title: '',
          category_id: '',
          company_id: '',
          description: '',
          location: '',
          type: 'full-time',
          salary_min: '',
          salary_max: '',
          salary_period: 'Monthly',
          currency: 'USD',
          application_type: 'internal',
          external_url: '',
          is_active: true,
          is_pinned: false,
          status: 'pending',
          rejection_reason: '',
          resume_required: true,
          country_id: '',
          state_id: '',
          city_id: '',
          contact_email: '',
          contact_phone: '',
          contact_whatsapp: '',
          contact_instructions: '',
        });
      }
      setTimeout(() => setIsVisible(true), 10);
    } else {
      setIsVisible(false);
      const timer = setTimeout(() => {
        setShouldRender(false);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isOpen, job]);

  const fetchMetadata = async () => {
    try {
      const [compsRes, cats, countriesRes] = await Promise.all([
        adminApi.getAdminCompanies({ per_page: 1000 }),
        adminApi.getCategories({ type: 'job', per_page: 'all' }),
        jobBoardApi.getCountries(),
      ]);
      setCompanies(compsRes.data || []);
      setCountries(Array.isArray(countriesRes) ? countriesRes : []);

      const flatCats = cats.data || cats;
      setCategories(formatCategoriesToTree(flatCats));
    } catch (err) {
      console.error('Failed to fetch metadata:', err);
    }
  };

  const handleCountryChange = async (countryId: string) => {
    setFormData(prev => ({ ...prev, country_id: countryId, state_id: '', city_id: '' }));
    setStates([]);
    setCities([]);
    if (!countryId) return;
    setLoadingStates(true);
    try {
      const res = await jobBoardApi.getStatesByCountry(Number(countryId));
      setStates(Array.isArray(res) ? res : []);
    } catch (err) {
      console.error('Failed to fetch states:', err);
    } finally {
      setLoadingStates(false);
    }
  };

  const handleStateChange = async (stateId: string) => {
    setFormData(prev => ({ ...prev, state_id: stateId, city_id: '' }));
    setCities([]);
    if (!stateId) return;
    setLoadingCities(true);
    try {
      const res = await jobBoardApi.getCitiesByState(Number(stateId));
      setCities(Array.isArray(res) ? res : []);
    } catch (err) {
      console.error('Failed to fetch cities:', err);
    } finally {
      setLoadingCities(false);
    }
  };

  const formatCategoriesToTree = (flatList: any[]) => {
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

    const result: any[] = [];
    const flatten = (items: any[], level = 0, path = '') => {
      items.forEach(item => {
        const currentPath = path ? `${path} > ${item.name}` : item.name;
        result.push({
          ...item,
          displayName: `${'—'.repeat(level)}${level > 0 ? ' ' : ''}${item.name}`,
          taxonomyPath: currentPath
        });
        if (item.children.length > 0) flatten(item.children, level + 1, currentPath);
      });
    };
    flatten(tree);
    return result;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // Frontend validation: min <= max
    if (formData.salary_min && formData.salary_max && Number(formData.salary_min) > Number(formData.salary_max)) {
      toast.error('Maximum salary cannot be less than minimum salary');
      setLoading(false);
      return;
    }

    const payload = {
      title: formData.title,
      category_id: formData.category_id,
      company_id: formData.company_id,
      description: formData.description,
      location: formData.location,
      type: formData.type,
      application_type: formData.application_type,
      external_url: formData.external_url,
      is_active: formData.is_active,
      is_pinned: formData.is_pinned,
      status: formData.status,
      rejection_reason: formData.status === 'rejected' ? formData.rejection_reason : '',
      resume_required: formData.resume_required,
      salary_metadata: {
        min: formData.salary_min,
        max: formData.salary_max,
        period: formData.salary_period,
        currency: formData.currency,
      },
      country_id: formData.country_id || null,
      state_id: formData.state_id || null,
      city_id: formData.city_id || null,
      contact_email: formData.contact_email,
      contact_phone: formData.contact_phone,
      contact_whatsapp: formData.contact_whatsapp,
      contact_instructions: formData.contact_instructions,
    };

    try {
      if (job) {
        await adminApi.updateAdminJob(job.id, payload);
        toast.success('Job listing updated!');
        onSuccess();
        onClose();
      } else {
        // Create mode: Check for duplicate first
        if (formData.company_id) {
          const checkRes = await adminApi.getAdminJobs({ company_id: formData.company_id });
          const duplicate = (checkRes.data || []).find(
            (j: any) => j.title.trim().toLowerCase() === formData.title.trim().toLowerCase()
          );
          if (duplicate) {
            setPendingPayload(payload);
            setDuplicateJob(duplicate);
            setLoading(false);
            return; // Show modal instead of creating
          }
        }

        await adminApi.createAdminJob(payload);
        toast.success('New job listing created!');
        onSuccess();
        onClose();
      }
    } catch (err: any) {
      toast.error(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleDiscard = () => {
    setDuplicateJob(null);
    setPendingPayload(null);
    onClose();
  };

  const handleCreateAnyway = async () => {
    if (!pendingPayload) return;
    setLoading(true);
    try {
      await adminApi.createAdminJob(pendingPayload);
      toast.success('New job listing created!');
      setDuplicateJob(null);
      setPendingPayload(null);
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
        className={`relative w-full max-w-2xl h-full bg-white shadow-2xl flex flex-col transition-transform duration-500 ease-out ${isVisible ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* Header */}
        <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between bg-white sticky top-0 z-10">
          <div>
            <h2 className="text-sm font-black tracking-tight text-slate-900 uppercase">
              {job ? 'Edit Listing' : 'Manual Entry'}
            </h2>
            <p className="text-xs mt-1 font-semibold text-slate-400 tracking-wider">ADMIN OVERRIDE</p>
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
            {/* Toggles */}
            <div className="grid grid-cols-2 gap-4">
              <div
                className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${formData.is_active ? 'bg-emerald-50 border-emerald-100' : 'bg-slate-50 border-gray-100'}`}
                onClick={() => setFormData(p => ({ ...p, is_active: !p.is_active }))}
              >
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Status</p>
                  <p className={`text-sm font-black ${formData.is_active ? 'text-emerald-600' : 'text-slate-400'}`}>{formData.is_active ? 'ACTIVE' : 'INACTIVE'}</p>
                </div>
                {formData.is_active ? <ToggleRight className="text-emerald-500" size={28} /> : <ToggleLeft className="text-slate-300" size={28} />}
              </div>

              <div
                className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${formData.is_pinned ? 'bg-amber-50 border-amber-100' : 'bg-slate-50 border-gray-100'}`}
                onClick={() => setFormData(p => ({ ...p, is_pinned: !p.is_pinned }))}
              >
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Visibility</p>
                  <p className={`text-sm font-black ${formData.is_pinned ? 'text-amber-600' : 'text-slate-400'}`}>{formData.is_pinned ? 'PINNED' : 'REGULAR'}</p>
                </div>
                {formData.is_pinned ? <ToggleRight className="text-amber-500" size={28} /> : <ToggleLeft className="text-slate-300" size={28} />}
              </div>
            </div>

            {/* Admin Status Selection */}
            <div className="space-y-3">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Admin Approval Status</label>
              <div className="grid grid-cols-4 gap-2">
                {['pending', 'approved', 'rejected', 'closed'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setFormData(p => ({ ...p, status: s }))}
                    className={`py-3 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${formData.status === s
                        ? (s === 'approved' ? 'bg-emerald-50 text-emerald-600 border-emerald-200 shadow-sm' :
                          s === 'rejected' ? 'bg-red-50 text-red-600 border-red-200 shadow-sm' :
                            s === 'closed' ? 'bg-slate-100 text-slate-600 border-slate-300 shadow-sm' :
                              'bg-amber-50 text-amber-600 border-amber-200 shadow-sm')
                        : 'bg-white text-slate-400 border-gray-100 hover:bg-slate-50'
                      }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {formData.status === 'rejected' && (
              <div className="animate-in slide-in-from-top-2 duration-300 space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-red-600 flex items-center gap-2">
                  <AlertCircle size={14} />
                  Rejection Reason (Visible to Employer)
                </label>
                <textarea
                  value={formData.rejection_reason}
                  onChange={e => setFormData(p => ({ ...p, rejection_reason: e.target.value }))}
                  placeholder="e.g. Please provide a more detailed company description or a valid website URL."
                  className="w-full h-24 p-4 rounded-xl border-2 border-red-50 outline-none font-bold text-sm text-slate-900 focus:border-red-100 bg-red-50/30 transition-all resize-none"
                />
              </div>
            )}

            {/* Application Choice */}
            <div className="space-y-4">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Application Method</label>
              <div className="grid grid-cols-2 gap-4">
                <div
                  onClick={() => setFormData(p => ({ ...p, application_type: 'internal' }))}
                  className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center gap-2 text-center ${formData.application_type === 'internal' ? 'border-blue-600 bg-blue-50/50' : 'border-gray-100 bg-white hover:border-gray-200'}`}
                >
                  <MousePointer2 size={20} className={formData.application_type === 'internal' ? 'text-blue-600' : 'text-slate-300'} />
                  <span className={`text-[10px] font-black uppercase tracking-widest ${formData.application_type === 'internal' ? 'text-blue-900' : 'text-slate-400'}`}>Internal</span>
                </div>

                <div
                  onClick={() => setFormData(p => ({ ...p, application_type: 'external' }))}
                  className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center gap-2 text-center ${formData.application_type === 'external' ? 'border-blue-600 bg-blue-50/50' : 'border-gray-100 bg-white hover:border-gray-200'}`}
                >
                  <LinkIcon size={20} className={formData.application_type === 'external' ? 'text-blue-600' : 'text-slate-300'} />
                  <span className={`text-[10px] font-black uppercase tracking-widest ${formData.application_type === 'external' ? 'text-blue-900' : 'text-slate-400'}`}>External Link</span>
                </div>
              </div>

              {formData.application_type === 'external' && (
                <div className="animate-in slide-in-from-top-2 duration-300">
                  <div className="relative">
                    <LinkIcon size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                    <input
                      type="url"
                      required
                      value={formData.external_url}
                      onChange={e => setFormData(prev => ({ ...prev, external_url: e.target.value }))}
                      placeholder="https://external-link.com/apply"
                      className="w-full h-12 pl-12 pr-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                    />
                  </div>
                </div>
              )}

              {formData.application_type === 'internal' && (
                <div
                  className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between bg-slate-50 border-gray-100 mt-2`}
                  onClick={() => setFormData(p => ({ ...p, resume_required: !p.resume_required }))}
                >
                  <div className="flex items-center gap-3">
                    <FileText size={20} className={formData.resume_required ? 'text-blue-600' : 'text-slate-300'} />
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Resume Policy</p>
                      <p className={`text-sm font-black ${formData.resume_required ? 'text-blue-600' : 'text-slate-400'}`}>
                        {formData.resume_required ? 'RESUME REQUIRED' : 'RESUME OPTIONAL'}
                      </p>
                    </div>
                  </div>
                  {formData.resume_required ? <ToggleRight className="text-blue-500" size={28} /> : <ToggleLeft className="text-slate-300" size={28} />}
                </div>
              )}
            </div>

            {/* Title */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Job Title</label>
              <div className="relative">
                <Briefcase size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g. Lead Product Designer"
                  className="w-full h-12 pl-12 pr-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Category */}
              <div className="space-y-2 relative">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Category</label>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsCategoryDropdownOpen(!isCategoryDropdownOpen)}
                    className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all flex items-center justify-between"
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

              {/* Company */}
              <div className="space-y-2 relative">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Company</label>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsCompanyDropdownOpen(!isCompanyDropdownOpen)}
                    className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all flex items-center justify-between"
                  >
                    {formData.company_id ? (
                      <div className="flex items-center gap-3">
                        <div className="w-6 h-6 rounded-md bg-white border border-gray-200 flex items-center justify-center overflow-hidden">
                          {companies.find(c => c.id == formData.company_id)?.logo ? (
                            <img src={getImageUrl(companies.find(c => c.id == formData.company_id)?.logo)} className="w-full h-full object-contain" />
                          ) : (
                            <Building2 size={12} className="text-slate-300" />
                          )}
                        </div>
                        <span>{companies.find(c => c.id == formData.company_id)?.name}</span>
                      </div>
                    ) : (
                      <span className="text-slate-400">Select Company</span>
                    )}
                    <ChevronDown size={18} className={`text-slate-400 transition-transform ${isCompanyDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isCompanyDropdownOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setIsCompanyDropdownOpen(false)} />
                      <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-3xl shadow-2xl border border-gray-100 z-50 max-h-72 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
                        <div className="p-3 border-b border-gray-50">
                          <input
                            type="text"
                            placeholder="Search companies..."
                            className="w-full h-10 px-4 rounded-xl bg-slate-50 border-none outline-none text-xs font-bold text-slate-900"
                            value={companySearch}
                            autoFocus
                            onChange={e => setCompanySearch(e.target.value)}
                          />
                        </div>
                        <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
                          {companies
                            .filter(c => c.name.toLowerCase().includes(companySearch.toLowerCase()))
                            .map(comp => (
                              <div
                                key={comp.id}
                                onClick={() => {
                                  setFormData(p => ({ ...p, company_id: comp.id }));
                                  setIsCompanyDropdownOpen(false);
                                  setCompanySearch('');
                                }}
                                className={`flex items-center gap-3 p-3 rounded-2xl cursor-pointer transition-all ${formData.company_id == comp.id ? 'bg-blue-50 text-blue-700' : 'hover:bg-slate-50 text-slate-700'}`}
                              >
                                <div className="w-10 h-10 rounded-xl bg-white border border-gray-100 flex items-center justify-center overflow-hidden shrink-0 group-hover:scale-110 transition-transform">
                                  {comp.logo ? (
                                    <img src={getImageUrl(comp.logo)} className="w-full h-full object-contain p-1" />
                                  ) : (
                                    <Building2 size={16} className="text-slate-300" />
                                  )}
                                </div>
                                <span className="text-sm font-bold">{comp.name}</span>
                              </div>
                            ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Job Type */}
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Job Type</label>
                <div className="relative">
                  <Layers size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <select
                    required
                    value={formData.type}
                    onChange={e => setFormData(prev => ({ ...prev, type: e.target.value }))}
                    className="w-full h-12 pl-12 pr-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all cursor-pointer appearance-none"
                  >
                    <option value="full-time">Full-time</option>
                    <option value="part-time">Part-time</option>
                    <option value="contract">Contract</option>
                    <option value="internship">Internship</option>
                    <option value="voluntary">Voluntary</option>
                  </select>
                </div>
              </div>

              {/* Location */}
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Location</label>
                <div className="relative">
                  <Globe size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <select
                    value={formData.location}
                    onChange={e => setFormData(prev => ({ ...prev, location: e.target.value }))}
                    className="w-full h-12 pl-12 pr-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all cursor-pointer appearance-none"
                  >
                    <option value="">Select Location</option>
                    <option value="remote">Remote</option>
                    <option value="hybrid">Hybrid</option>
                    <option value="on-site">On-Site</option>
                  </select>
                </div>
              </div>

              {/* Country / State / City — shown only for Hybrid or On-site */}
              {(formData.location === 'hybrid' || formData.location === 'on-site') && (
                <div className="col-span-2 grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Country */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Country</label>
                    <select
                      value={formData.country_id}
                      onChange={e => handleCountryChange(e.target.value)}
                      className="w-full h-12 pl-4 pr-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all cursor-pointer appearance-none"
                    >
                      <option value="">Select Country</option>
                      {countries.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  {/* State */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">
                      State {loadingStates && <span className="text-blue-400 text-[9px]">loading...</span>}
                    </label>
                    <select
                      value={formData.state_id}
                      onChange={e => handleStateChange(e.target.value)}
                      disabled={!formData.country_id || loadingStates}
                      className="w-full h-12 pl-4 pr-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all cursor-pointer appearance-none disabled:opacity-50"
                    >
                      <option value="">Select State</option>
                      {states.map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                  {/* City */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">
                      City {loadingCities && <span className="text-blue-400 text-[9px]">loading...</span>}
                    </label>
                    <select
                      value={formData.city_id}
                      onChange={e => setFormData(prev => ({ ...prev, city_id: e.target.value }))}
                      disabled={!formData.state_id || loadingCities}
                      className="w-full h-12 pl-4 pr-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all cursor-pointer appearance-none disabled:opacity-50"
                    >
                      <option value="">Select City</option>
                      {cities.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

            </div>
            <div className="grid grid-cols-2 gap-4">
              {/* Salary Period */}
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Salary Period</label>
                <div className="relative">
                  <Clock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <select
                    value={formData.salary_period}
                    onChange={e => setFormData(prev => ({ ...prev, salary_period: e.target.value }))}
                    className="w-full h-12 pl-12 pr-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all cursor-pointer appearance-none"
                  >
                    <option value="Monthly">Monthly</option>
                    <option value="Weekly">Weekly</option>
                    <option value="Yearly">Yearly</option>
                    <option value="Hourly">Hourly</option>
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Currency</label>
                <select
                  value={formData.currency}
                  onChange={e => setFormData(prev => ({ ...prev, currency: e.target.value }))}
                  className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all cursor-pointer appearance-none"
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="NGN">NGN (₦)</option>
                  <option value="CAD">CAD (C$)</option>
                  <option value="AUD">AUD (A$)</option>
                  <option value="ZAR">ZAR (R)</option>
                  <option value="GHS">GHS (GH₵)</option>
                  <option value="KES">KES (KSh)</option>
                  <option value="INR">INR (₹)</option>
                  <option value="BRL">BRL (R$)</option>
                  <option value="CHF">CHF (CHF)</option>
                  <option value="JPY">JPY (¥)</option>
                  <option value="SGD">SGD (S$)</option>
                  <option value="MYR">MYR (RM)</option>
                  <option value="AED">AED (AED)</option>
                  <option value="CNY">CNY (¥)</option>
                  <option value="SAR">SAR (SR)</option>
                </select>
              </div>
            </div>
            {/* Salary Range */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Min Salary</label>
                <input
                  type="number"
                  value={formData.salary_min}
                  onChange={e => setFormData(prev => ({ ...prev, salary_min: e.target.value }))}
                  placeholder="0"
                  className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Max Salary</label>
                <input
                  type="number"
                  value={formData.salary_max}
                  onChange={e => setFormData(prev => ({ ...prev, salary_max: e.target.value }))}
                  placeholder="0"
                  className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                />
              </div>

            </div>

            {/* Description */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Job Description</label>
              <RichEditor
                simple={true}
                height="400px"
                content={formData.description}
                onChange={(html) => setFormData(prev => ({ ...prev, description: html }))}
              />
            </div>

            {/* Application Contact Details */}
            <div className="pt-6 border-t border-gray-100">
              <div className="mb-4">
                <h4 className="text-sm font-bold text-slate-900">Application Contact Details (Admin Only)</h4>
                <p className="text-xs text-slate-500 mt-1">
                  Optional. If provided, these will be hidden from guests and only revealed to authenticated users who click "Reveal Contact Details".
                </p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Email Address</label>
                  <input
                    type="email"
                    value={formData.contact_email}
                    onChange={e => setFormData(prev => ({ ...prev, contact_email: e.target.value }))}
                    placeholder="careers@example.com"
                    className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Phone Number</label>
                  <input
                    type="text"
                    value={formData.contact_phone}
                    onChange={e => setFormData(prev => ({ ...prev, contact_phone: e.target.value }))}
                    placeholder="+1234567890"
                    className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">WhatsApp Number</label>
                  <input
                    type="text"
                    value={formData.contact_whatsapp}
                    onChange={e => setFormData(prev => ({ ...prev, contact_whatsapp: e.target.value }))}
                    placeholder="+1234567890"
                    className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                  />
                </div>
                <div className="space-y-2 col-span-1 md:col-span-2">
                  <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Application Instructions</label>
                  <textarea
                    value={formData.contact_instructions}
                    onChange={e => setFormData(prev => ({ ...prev, contact_instructions: e.target.value }))}
                    placeholder="E.g., Send CV with subject 'Senior Backend Developer'"
                    className="w-full h-24 p-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all resize-none"
                  />
                </div>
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
            {loading ? <Loader2 size={20} className="animate-spin" /> : job ? 'Update Listing' : 'Finalize Posting'}
          </button>
        </div>
      </div>

      {duplicateJob && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl relative border border-slate-100 flex flex-col gap-6 animate-in zoom-in-95 duration-200">
            
            {/* Header */}
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0 border border-amber-100 shadow-sm">
                <AlertCircle size={24} />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900">Duplicate Job Detected</h3>
                <p className="text-slate-500 text-sm mt-1">
                  An active listing with the same title already exists for this company.
                </p>
              </div>
            </div>

            {/* Existing Job Card Summary */}
            <div className="bg-slate-50/70 border border-slate-100 rounded-2xl p-5 space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-bold text-slate-900 text-base">{duplicateJob.title}</h4>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mt-0.5">
                    {companies.find(c => String(c.id) === String(duplicateJob.company_id))?.name || 'Selected Company'}
                  </p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm ${
                  duplicateJob.is_active 
                    ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' 
                    : 'bg-slate-100 text-slate-500 border border-slate-200'
                }`}>
                  {duplicateJob.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs border-t border-slate-100/80 pt-3">
                <div className="flex items-center gap-2 text-slate-600">
                  <Briefcase size={14} className="text-slate-400" />
                  <span className="capitalize">{duplicateJob.type || 'Full-time'}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <Globe size={14} className="text-slate-400" />
                  <span className="capitalize">{duplicateJob.location || 'Remote'}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-600 col-span-2">
                  <Clock size={14} className="text-slate-400" />
                  <span>Posted: {new Date(duplicateJob.created_at || Date.now()).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-4">
              <button
                type="button"
                onClick={handleDiscard}
                className="flex-1 py-3 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold rounded-xl border border-slate-200/60 transition-all hover:scale-[1.02] active:scale-[0.98] text-sm"
              >
                Discard Job
              </button>
              <button
                type="button"
                onClick={handleCreateAnyway}
                disabled={loading}
                className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg shadow-blue-500/20 transition-all hover:scale-[1.02] active:scale-[0.98] text-sm flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 size={16} className="animate-spin" /> : 'Create Anyway'}
              </button>
            </div>
            
          </div>
        </div>
      )}
    </div>
  );
}
