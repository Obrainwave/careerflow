'use client';

import React, { useState, useEffect } from 'react';
import { 
  X, 
  Loader2, 
  Briefcase, 
  Globe, 
  Building2, 
  Clock, 
  Layers,
  Link as LinkIcon,
  MousePointer2,
  CheckCircle2,
  ToggleLeft,
  ToggleRight,
  Sparkles,
  Zap,
  TrendingUp,
  Rocket
} from 'lucide-react';
import { employerApi, jobBoardApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { isNairaAllowed } from '@/lib/util';
import RichEditor from '@/app/components/shared/RichEditor';
import { CURRENCIES } from '@/app/constants/currencies';

interface CompanyJobDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  job: any | null;
  onPromote?: (job: any) => void;
}

export default function CompanyJobDrawer({ isOpen, onClose, onSuccess, job, onPromote }: CompanyJobDrawerProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const [loading, setLoading] = useState(false);
  const [companies, setCompanies] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  
  const [createdJob, setCreatedJob] = useState<any | null>(null);
  const [showPromoteScreen, setShowPromoteScreen] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    category_id: '',
    company_id: '',
    description: '',
    location: '',
    type: 'full-time',
    salary_min: '',
    salary_max: '',
    salary_period: 'Yearly',
    currency: 'USD',
    application_type: 'internal',
    external_url: '',
    is_active: true,
  });

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      fetchMetadata();
      setCreatedJob(null);
      setShowPromoteScreen(false);
      if (job) {
        setFormData({
          title: job.title || '',
          category_id: job.category_id || '',
          company_id: job.company_id || '',
          description: job.description || '',
          location: job.location || '',
          type: job.type || 'full-time',
          salary_min: job.salary_metadata?.min || '',
          salary_max: job.salary_metadata?.max || '',
          salary_period: job.salary_metadata?.period || 'Yearly',
          currency: job.salary_metadata?.currency || 'USD',
          application_type: job.application_type || 'internal',
          external_url: job.external_url || '',
          is_active: job.is_active ?? true,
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
          salary_period: 'Yearly',
          currency: isNairaAllowed() ? 'NGN' : 'USD',
          application_type: 'internal',
          external_url: '',
          is_active: true,
        });
      }
      setTimeout(() => setIsVisible(true), 10);
    } else {
      setIsVisible(false);
      const timer = setTimeout(() => setShouldRender(false), 500);
      return () => clearTimeout(timer);
    }
  }, [isOpen, job]);

  const fetchMetadata = async () => {
    try {
      const [compsRes, catsRes] = await Promise.all([
        employerApi.getCompanies(),
        jobBoardApi.getCategories({ type: 'job', per_page: 'all' })
      ]);
      setCompanies(compsRes.data || compsRes || []);
      
      const flatCats = catsRes.data || catsRes || [];
      setCategories(formatCategoriesToTree(flatCats));

      // Auto-select first company if none selected
      const compsList = compsRes.data || compsRes || [];
      if (!job && compsList.length > 0 && !formData.company_id) {
        setFormData(prev => ({ ...prev, company_id: compsList[0].id }));
      }
    } catch (err) {
      console.error('Failed to fetch metadata:', err);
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
    const flatten = (items: any[], level = 0) => {
      items.forEach(item => {
        result.push({
          ...item,
          displayName: `${'—'.repeat(level)}${level > 0 ? ' ' : ''}${item.name}`
        });
        if (item.children.length > 0) flatten(item.children, level + 1);
      });
    };
    flatten(tree);
    return result;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const payload = {
      ...formData,
      salary_metadata: {
        min: formData.salary_min,
        max: formData.salary_max,
        period: formData.salary_period,
        currency: formData.currency,
      }
    };

    try {
      if (job) {
        await employerApi.updateJob(job.id, payload);
        toast.success('Job listing updated!');
        onSuccess();
        onClose();
      } else {
        const newJob = await employerApi.createJob(payload);
        toast.success('New job listing posted successfully!');
        setCreatedJob(newJob);
        setShowPromoteScreen(true);
        onSuccess();
      }
    } catch (err: any) {
      // Extract the most readable error message
      const responseData = err.response?.data;
      const errorMsg = responseData?.error || responseData?.message || err.message || 'Something went wrong';
      
      // If there are specific field errors, show the first one
      if (responseData?.errors) {
        const firstField = Object.keys(responseData.errors)[0];
        const firstError = responseData.errors[firstField][0];
        toast.error(firstError);
      } else {
        toast.error(errorMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  if (!shouldRender) return null;

  return (
    <div className="fixed inset-0 z-[100] flex justify-end overflow-hidden">
      <div 
        className={`absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity duration-500 ${isVisible ? 'opacity-100' : 'opacity-0'}`} 
        onClick={onClose} 
      />
      
      <div 
        className={`relative w-full max-w-2xl h-full bg-white shadow-2xl flex flex-col transition-transform duration-500 ease-out ${isVisible ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-white sticky top-0 z-10">
          <div>
            <h2 className="text-sm font-black tracking-tight text-slate-900 uppercase">
              {showPromoteScreen ? '🚀 Maximize Visibility' : job ? 'Edit Job Posting' : 'Create New Opportunity'}
            </h2>
            <p className="text-[10px] mt-0.5 font-bold text-slate-400 uppercase tracking-widest">
              {showPromoteScreen ? 'Stand Out & Attract Top Talent' : 'Employer Dashboard'}
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-50 transition-colors text-slate-400">
            <X size={24} />
          </button>
        </div>

        {showPromoteScreen ? (
          /* Convincing Promotion Screen */
          <div className="flex-1 overflow-y-auto p-8 flex flex-col justify-between custom-scrollbar bg-slate-50/20">
            <div className="space-y-8 my-auto animate-scale">
              {/* Graphic/Icon */}
              <div className="flex justify-center">
                <div className="relative">
                  <div className="w-20 h-20 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shadow-inner relative z-10 animate-bounce">
                    <Rocket size={40} className="text-blue-600" />
                  </div>
                  {/* Subtle pulsing background rings */}
                  <div className="absolute inset-0 bg-blue-400/20 rounded-3xl animate-ping scale-110" />
                  <div className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-amber-100 text-amber-500 flex items-center justify-center shadow-md animate-pulse">
                    <Sparkles size={16} className="fill-amber-500" />
                  </div>
                </div>
              </div>

              {/* Catchy Header */}
              <div className="text-center space-y-3">
                <h3 className="text-2xl font-black text-primary tracking-tight leading-tight">
                  Reach 3x More Candidates & Fill This Role 2x Faster!
                </h3>
                <p className="text-xs font-semibold text-slate-500 max-w-md mx-auto leading-relaxed">
                  Congratulations! Your job posting for <strong className="text-slate-800 font-bold">"{createdJob?.title}"</strong> has been successfully posted. Want to maximize your reach immediately?
                </p>
              </div>

              {/* Convincing Benefit Points */}
              <div className="grid grid-cols-1 gap-4 max-w-lg mx-auto">
                <div className="flex gap-4 p-4 rounded-2xl bg-white border border-slate-100 shadow-sm hover:shadow-md transition-all">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <Zap size={18} className="fill-amber-500" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-800 uppercase tracking-wide">Instant Priority Placement</h4>
                    <p className="text-xs font-semibold text-slate-500 mt-0.5 leading-relaxed">
                      Your job will be pinned at the very top of search results and target category listings for maximum views.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4 p-4 rounded-2xl bg-white border border-slate-100 shadow-sm hover:shadow-md transition-all">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <TrendingUp size={18} />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-800 uppercase tracking-wide">Featured Badge & E-mail Blasts</h4>
                    <p className="text-xs font-semibold text-slate-500 mt-0.5 leading-relaxed">
                      Stand out with a high-trust visual premium badge, plus automated push alerts to thousands of matching active candidates.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Actions Footer */}
            <div className="pt-8 border-t border-slate-100 flex flex-col sm:flex-row gap-4 bg-white/50 sticky bottom-0">
              <button 
                type="button"
                onClick={onClose}
                className="flex-1 h-12 rounded-xl font-bold text-sm transition-all hover:bg-slate-50 text-slate-400 border border-slate-100 uppercase tracking-widest"
              >
                No, Keep it Regular
              </button>
              <button 
                type="button"
                onClick={() => {
                  if (onPromote && createdJob) {
                    onPromote(createdJob);
                  }
                }}
                className="flex-[2] h-12 bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-widest rounded-xl shadow-xl shadow-blue-100 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                <Sparkles size={14} className="fill-white animate-pulse" />
                <span>Yes, Promote Job Listing 🚀</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
              
              {/* Status & Visibility */}
              <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-xl ${formData.is_active ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                    {formData.is_active ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
                  </div>
                  <div>
                    <p className={`text-sm font-black uppercase tracking-widest ${formData.is_active ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {formData.is_active ? 'Active' : 'Inactive'}
                    </p>
                  </div>
                </div>
                <button 
                  type="button"
                  onClick={() => setFormData(p => ({ ...p, is_active: !p.is_active }))}
                  className={`relative w-12 h-6 rounded-full transition-colors ${formData.is_active ? 'bg-emerald-500' : 'bg-slate-300'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${formData.is_active ? 'left-7' : 'left-1'}`} />
                </button>
              </div>

              {/* Application Choice - The requested feature */}
              <div className="space-y-4">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Where should candidates apply?</label>
                <div className="grid grid-cols-2 gap-4">
                  <div 
                    onClick={() => setFormData(p => ({ ...p, application_type: 'internal' }))}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer relative overflow-hidden group ${formData.application_type === 'internal' ? 'border-blue-600 bg-blue-50/50 shadow-md' : 'border-gray-100 bg-white hover:border-gray-200'}`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className={`p-2 rounded-xl ${formData.application_type === 'internal' ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-slate-100 text-slate-400'}`}>
                        <MousePointer2 size={18} />
                      </div>
                      {formData.application_type === 'internal' && <CheckCircle2 size={20} className="text-blue-600" />}
                    </div>
                    <h4 className={`text-sm font-black mb-1 ${formData.application_type === 'internal' ? 'text-blue-900' : 'text-slate-700'}`}>CareerFlow Portal</h4>
                    <p className="text-[10px] font-bold text-slate-400 leading-relaxed uppercase tracking-wider">Receive resumes directly on our platform.</p>
                  </div>

                  <div 
                    onClick={() => setFormData(p => ({ ...p, application_type: 'external' }))}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer relative overflow-hidden group ${formData.application_type === 'external' ? 'border-blue-600 bg-blue-50/50 shadow-md' : 'border-gray-100 bg-white hover:border-gray-200'}`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className={`p-2 rounded-xl ${formData.application_type === 'external' ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-slate-100 text-slate-400'}`}>
                        <LinkIcon size={18} />
                      </div>
                      {formData.application_type === 'external' && <CheckCircle2 size={20} className="text-blue-600" />}
                    </div>
                    <h4 className={`text-sm font-black mb-1 ${formData.application_type === 'external' ? 'text-blue-900' : 'text-slate-700'}`}>External Link</h4>
                    <p className="text-[10px] font-bold text-slate-400 leading-relaxed uppercase tracking-wider">Redirect users to your careers page or ATS.</p>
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
                        placeholder="https://company.com/careers/apply"
                        className="w-full h-12 pl-12 pr-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-6">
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
                      placeholder="e.g. Senior Software Engineer"
                      className="w-full h-12 pl-12 pr-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                    />
                  </div>
                </div>

                {/* Category & Type */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Category</label>
                    <select 
                      required
                      value={formData.category_id}
                      onChange={e => setFormData(prev => ({ ...prev, category_id: e.target.value }))}
                      className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all cursor-pointer appearance-none"
                    >
                      <option value="">Select Category</option>
                      {categories.map(cat => (
                        <option key={cat.id} value={cat.id}>{cat.displayName}</option>
                      ))}
                    </select>
                  </div>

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
                      </select>
                    </div>
                  </div>
                </div>

                {/* Location & Salary Period */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Work Location</label>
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

                  <div className="space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Salary Cycle</label>
                    <div className="relative">
                      <Clock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                      <select 
                        value={formData.salary_period}
                        onChange={e => setFormData(prev => ({ ...prev, salary_period: e.target.value }))}
                        className="w-full h-12 pl-12 pr-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all cursor-pointer appearance-none"
                      >
                        <option value="Yearly">Yearly</option>
                        <option value="Monthly">Monthly</option>
                        <option value="Hourly">Hourly</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Salary Range */}
                <div className="grid grid-cols-3 gap-4">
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

                {/* Description */}
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Detailed Description</label>
                  <RichEditor 
                    simple={true}
                    height="300px"
                    content={formData.description} 
                    onChange={(html) => setFormData(prev => ({ ...prev, description: html }))} 
                  />
                </div>
              </div>
            </form>

            <div className="p-8 border-t border-gray-100 flex gap-4 bg-white sticky bottom-0">
              <button 
                type="button"
                onClick={onClose}
                className="flex-1 h-12 rounded-xl font-bold text-sm transition-all hover:bg-slate-50 text-slate-400 border border-gray-100 uppercase tracking-widest"
              >
                Cancel
              </button>
              <button 
                onClick={handleSubmit}
                disabled={loading}
                className="flex-[2] h-12 bg-blue-600 text-white font-black text-xs uppercase tracking-widest rounded-xl shadow-xl shadow-blue-100 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {loading ? <Loader2 size={20} className="animate-spin" /> : job ? 'Update Job' : 'Publish Listing'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
