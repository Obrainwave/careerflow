'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { employerApi, jobBoardApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, CheckCircle2, ChevronRight, ChevronLeft, Briefcase, Globe, Layers, Clock, Sparkles, MousePointer2, Link as LinkIcon, ToggleLeft, ToggleRight } from 'lucide-react';
import RichEditor from '@/app/components/shared/RichEditor';
import SponsorJobModal from '../components/SponsorJobModal';
import { formatNumber, isNairaAllowed } from '@/lib/util';

import { useFeatureGuard } from '@/lib/hooks/useFeatureGuard';

export default function CreateJobPage() {
  const { requireFeature, requireLimit } = useFeatureGuard();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [companies, setCompanies] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [pipelines, setPipelines] = useState<any[]>([]);

  const [isSponsorOpen, setIsSponsorOpen] = useState(false);
  const [createdJob, setCreatedJob] = useState<any | null>(null);

  const [countries, setCountries] = useState<any[]>([]);
  const [states, setStates] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);

  const [formData, setFormData] = useState({
    title: '',
    category_id: '',
    company_id: '',
    description: '',
    location: '',
    country_id: '',
    state_id: '',
    city_id: '',
    type: 'full-time',
    salary_min: '',
    salary_max: '',
    salary_period: 'Yearly',
    currency: 'USD',
    application_type: 'internal',
    external_url: '',
    pipeline_id: '',
    is_active: true,
    resume_required: true,
    ai_scoring_enabled: false,
    keyword_scoring_enabled: true,
  });

  useEffect(() => {
    fetchMetadata();
    setFormData(prev => ({
      ...prev,
      currency: isNairaAllowed() ? 'NGN' : 'USD'
    }));
  }, []);

  const fetchMetadata = async () => {
    try {
      const [compsRes, catsRes, pipesRes, countriesRes] = await Promise.all([
        employerApi.getCompanies(),
        jobBoardApi.getCategories({ type: 'job', per_page: 'all' }),
        employerApi.getPipelines(),
        jobBoardApi.getCountries()
      ]);
      const compsList = compsRes.data || compsRes || [];
      setCompanies(compsList);

      const flatCats = catsRes.data || catsRes || [];
      setCategories(formatCategoriesToTree(flatCats));

      const pipesList = pipesRes.data || pipesRes || [];
      setPipelines(pipesList);

      const countriesList = countriesRes.data || countriesRes || [];
      setCountries(countriesList);

      if (compsList.length > 0) {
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

  useEffect(() => {
    if (formData.country_id) {
      jobBoardApi.getStatesByCountry(Number(formData.country_id)).then(res => {
        setStates(res.data || res || []);
      }).catch(console.error);
    } else {
      setStates([]);
    }
  }, [formData.country_id]);

  useEffect(() => {
    if (formData.state_id) {
      jobBoardApi.getCitiesByState(Number(formData.state_id)).then(res => {
        setCities(res.data || res || []);
      }).catch(console.error);
    } else {
      setCities([]);
    }
  }, [formData.state_id]);

  const handleSubmit = async () => {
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
      const newJob = await employerApi.createJob(payload);
      toast.success('Job listing created successfully!');
      setCreatedJob(newJob);
      setIsSponsorOpen(true);
    } catch (err: any) {
      const responseData = err.response?.data;
      const errorMsg = responseData?.error || responseData?.message || err.message || 'Something went wrong';
      if (responseData?.errors) {
        const firstField = Object.keys(responseData.errors)[0];
        toast.error(responseData.errors[firstField][0]);
      } else {
        toast.error(errorMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-2">
      <div className="mb-5">
        <h1 className="text-2xl md:text-3xl font-bold text-primary">Create a New Job Listing</h1>
        <p className="text-slate-500 mt-1">Attract top talent with a great job post and pipeline</p>
      </div>

      {/* Progress */}
      <div className="flex items-center mb-4 bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
        {[1, 2, 3].map((num) => {
          if (formData.application_type === 'external' && num === 2) return null;
          return (
            <React.Fragment key={num}>
              <div className="flex flex-col items-center flex-1">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-colors ${step >= num ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'
                  }`}>
                  {step > num ? <CheckCircle2 size={16} /> : num}
                </div>
                <span className={`text-[10px] mt-2 font-black uppercase tracking-widest ${step >= num ? 'text-slate-900' : 'text-slate-400'
                  }`}>
                  {num === 1 ? 'Job Details' : num === 2 ? 'Pipeline Selection' : 'Review'}
                </span>
              </div>
              {num < 3 && !(formData.application_type === 'external' && num === 1) && (
                <div className={`flex-1 h-1 rounded-full mx-2 ${step > num ? 'bg-blue-600' : 'bg-slate-100'}`} />
              )}
            </React.Fragment>
          );
        })}
      </div>

      <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100">
        {step === 1 && (
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-slate-900 mb-6">Basic Information</h2>

            {/* Status & Visibility */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-xl ${formData.is_active ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                    {formData.is_active ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
                  </div>
                  <div>
                    <p className={`text-sm font-black uppercase tracking-widest ${formData.is_active ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {formData.is_active ? 'Active' : 'Inactive'}
                    </p>
                    <p className="text-[10px] text-slate-500">Visible to candidates</p>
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

              <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-xl ${formData.resume_required ? 'bg-blue-100 text-blue-600' : 'bg-slate-200 text-slate-600'}`}>
                    {formData.resume_required ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
                  </div>
                  <div>
                    <p className={`text-sm font-black uppercase tracking-widest ${formData.resume_required ? 'text-blue-700' : 'text-slate-700'}`}>
                      {formData.resume_required ? 'Resume Required' : 'Resume Optional'}
                    </p>
                    <p className="text-[10px] text-slate-500">For internal applications</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setFormData(p => ({ ...p, resume_required: !p.resume_required }))}
                  className={`relative w-12 h-6 rounded-full transition-colors ${formData.resume_required ? 'bg-blue-600' : 'bg-slate-300'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${formData.resume_required ? 'left-7' : 'left-1'}`} />
                </button>
              </div>
            </div>



            {/* Application Choice */}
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

            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Job Title</label>
              <div className="relative">
                <Briefcase size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                <input
                  type="text"
                  value={formData.title}
                  onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g. Senior Software Engineer"
                  className="w-full h-12 pl-12 pr-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Category</label>
                <select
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
                <select
                  value={formData.type}
                  onChange={e => setFormData(prev => ({ ...prev, type: e.target.value }))}
                  className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all cursor-pointer appearance-none"
                >
                  <option value="full-time">Full-time</option>
                  <option value="part-time">Part-time</option>
                  <option value="contract">Contract</option>
                  <option value="internship">Internship</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Workplace Type</label>
                <div className="relative">
                  <Globe size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <select
                    value={formData.location}
                    onChange={e => setFormData(prev => ({ ...prev, location: e.target.value }))}
                    className="w-full h-12 pl-12 pr-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all cursor-pointer appearance-none"
                  >
                    <option value="">Select Type</option>
                    <option value="remote">Remote</option>
                    <option value="hybrid">Hybrid</option>
                    <option value="on-site">On-Site</option>
                  </select>
                </div>
              </div>
            </div>

            {(formData.location === 'hybrid' || formData.location === 'on-site') && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-in slide-in-from-top-2">
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Country (Optional)</label>
                  <select
                    value={formData.country_id}
                    onChange={e => setFormData(prev => ({ ...prev, country_id: e.target.value, state_id: '', city_id: '' }))}
                    className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all cursor-pointer appearance-none"
                  >
                    <option value="">Select Country</option>
                    {countries.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">State (Optional)</label>
                  <select
                    value={formData.state_id}
                    onChange={e => setFormData(prev => ({ ...prev, state_id: e.target.value, city_id: '' }))}
                    disabled={!formData.country_id}
                    className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all cursor-pointer appearance-none disabled:opacity-50"
                  >
                    <option value="">Select State</option>
                    {states.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">City (Optional)</label>
                  <select
                    value={formData.city_id}
                    onChange={e => setFormData(prev => ({ ...prev, city_id: e.target.value }))}
                    disabled={!formData.state_id}
                    className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all cursor-pointer appearance-none disabled:opacity-50"
                  >
                    <option value="">Select City</option>
                    {cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Min Salary</label>
                <input
                  type="number"
                  value={formData.salary_min}
                  onChange={e => setFormData(prev => ({ ...prev, salary_min: e.target.value }))}
                  className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Max Salary</label>
                <input
                  type="number"
                  value={formData.salary_max}
                  onChange={e => setFormData(prev => ({ ...prev, salary_max: e.target.value }))}
                  className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Currency</label>
                <select
                  value={formData.currency}
                  onChange={e => setFormData(prev => ({ ...prev, currency: e.target.value }))}
                  className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 cursor-pointer appearance-none"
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
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Salary Period</label>
                <div className="relative">
                  <Clock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <select
                    value={formData.salary_period}
                    onChange={e => setFormData(prev => ({ ...prev, salary_period: e.target.value }))}
                    className="w-full h-12 pl-12 pr-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 cursor-pointer appearance-none"
                  >
                    <option value="Hourly">Hourly</option>
                    <option value="Weekly">Weekly</option>
                    <option value="Monthly">Monthly</option>
                    <option value="Yearly">Yearly</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Detailed Description *</label>
              <RichEditor
                simple={true}
                height="300px"
                content={formData.description}
                onChange={(html) => setFormData(prev => ({ ...prev, description: html }))}
              />
            </div>

            <div className="mt-6 p-4 border border-slate-100 rounded-xl bg-slate-50">
              <h4 className="text-sm font-bold text-slate-900 mb-4">Application Scoring Settings</h4>
              <div className="space-y-3">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.keyword_scoring_enabled}
                    onChange={e => setFormData(prev => ({ ...prev, keyword_scoring_enabled: e.target.checked }))}
                    className="mt-1 w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                  />
                  <div>
                    <p className="text-sm font-bold text-slate-800">Enable Keyword Matching</p>
                    <p className="text-xs text-slate-500">Automatically calculate a keyword match score based on candidate resumes and this job description.</p>
                  </div>
                </label>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.ai_scoring_enabled}
                    onChange={e => setFormData(prev => ({ ...prev, ai_scoring_enabled: e.target.checked }))}
                    className="mt-1 w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                  />
                  <div>
                    <p className="text-sm font-bold text-slate-800">Enable AI Scoring</p>
                    <p className="text-xs text-slate-500">Automatically grade applications using AI (deducts AI credits per application).</p>
                  </div>
                </label>
              </div>
            </div>
          </div>
        )}

        {step === 2 && formData.application_type === 'internal' && (
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-slate-900 mb-6">Select Recruitment Pipeline</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pipelines.map(pipeline => (
                <div
                  key={pipeline.id}
                  onClick={() => {
                    const hasTechnicalTests = pipeline.stages?.some((s: any) => ['coding', 'quiz'].includes(s.type));
                    if (hasTechnicalTests) {
                      requireFeature('technical_tests', () => {
                        setFormData(p => ({ ...p, pipeline_id: pipeline.id }));
                      });
                    } else {
                      setFormData(p => ({ ...p, pipeline_id: pipeline.id }));
                    }
                  }}
                  className={`p-6 rounded-2xl border-2 cursor-pointer transition-all ${formData.pipeline_id === pipeline.id
                    ? 'border-blue-600 bg-blue-50/50 shadow-md'
                    : 'border-slate-100 hover:border-slate-200'
                    }`}
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="font-black text-slate-900">{pipeline.name}</h3>
                      <p className="text-xs font-bold text-slate-500 mt-1 uppercase tracking-widest">
                        {pipeline.stages?.length || 0} Stages
                      </p>
                    </div>
                    {formData.pipeline_id === pipeline.id && <CheckCircle2 size={24} className="text-blue-600" />}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {pipeline.stages?.map((stage: any, index: number) => (
                      <span key={stage.id} className="text-xs font-bold bg-white border border-slate-200 text-slate-600 px-2 py-1 rounded-md">
                        {index + 1}. {stage.name}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-slate-900 mb-6">Review & Publish</h2>
            <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 space-y-6">

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Job Title</h4>
                  <p className="font-bold text-slate-900 mt-1">{formData.title || 'N/A'}</p>
                </div>
                <div>
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Category</h4>
                  <p className="font-bold text-slate-900 mt-1">
                    {categories.find(c => c.id === Number(formData.category_id))?.name || 'N/A'}
                  </p>
                </div>

                <div>
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Job Type</h4>
                  <p className="font-bold text-slate-900 mt-1 capitalize">{formData.type.replace('-', ' ')}</p>
                </div>
                <div>
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Salary</h4>
                  <p className="font-bold text-slate-900 mt-1">
                    {formData.currency} {formatNumber(formData.salary_min)} - {formatNumber(formData.salary_max)} / {formData.salary_period}
                  </p>
                </div>

                <div>
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Workplace Type</h4>
                  <p className="font-bold text-slate-900 mt-1 capitalize">{formData.location || 'N/A'}</p>
                </div>
                {(formData.location === 'hybrid' || formData.location === 'on-site') && (
                  <div>
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Location Details</h4>
                    <p className="font-bold text-slate-900 mt-1">
                      {[
                        cities.find(c => c.id === Number(formData.city_id))?.name,
                        states.find(s => s.id === Number(formData.state_id))?.name,
                        countries.find(c => c.id === Number(formData.country_id))?.name
                      ].filter(Boolean).join(', ') || 'Not specified'}
                    </p>
                  </div>
                )}

                <div>
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Status</h4>
                  <p className="font-bold mt-1">
                    {formData.is_active ? <span className="text-emerald-600">Active</span> : <span className="text-rose-600">Inactive</span>}
                  </p>
                </div>

                <div>
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Keyword Matching</h4>
                  <p className="font-bold mt-1">
                    {formData.keyword_scoring_enabled ? <span className="text-purple-600">Enabled</span> : <span className="text-slate-600">Disabled</span>}
                  </p>
                </div>
                <div>
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">AI Scoring</h4>
                  <p className="font-bold mt-1">
                    {formData.ai_scoring_enabled ? <span className="text-orange-600">Enabled</span> : <span className="text-slate-600">Disabled</span>}
                  </p>
                </div>
                <div>
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Resume Requirement</h4>
                  <p className="font-bold mt-1">
                    {formData.resume_required ? <span className="text-blue-600">Required</span> : <span className="text-slate-600">Optional</span>}
                  </p>
                </div>

                {formData.application_type === 'internal' ? (
                  <div className="md:col-span-2">
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Selected Pipeline</h4>
                    <p className="font-bold text-slate-900 mt-1">
                      {pipelines.find(p => p.id === formData.pipeline_id)?.name || 'None selected'}
                    </p>
                  </div>
                ) : (
                  <div className="md:col-span-2">
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Application Source (External URL)</h4>
                    <p className="font-bold text-blue-600 mt-1 break-all">
                      {formData.external_url}
                    </p>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-200">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Description Preview</h4>
                <div
                  className="prose prose-sm max-w-none text-slate-600 bg-white p-4 rounded-xl border border-slate-200 max-h-48 overflow-y-auto"
                  dangerouslySetInnerHTML={{ __html: formData.description || '<p class="italic text-slate-400">No description provided.</p>' }}
                />
              </div>

            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="mt-8 pt-8 border-t border-slate-100 flex justify-between">
          <button
            type="button"
            onClick={() => {
              if (step === 3 && formData.application_type === 'external') setStep(1);
              else if (step > 1) setStep(step - 1);
              else router.back();
            }}
            className="h-12 px-6 rounded-xl font-bold text-sm bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center gap-2"
          >
            <ChevronLeft size={18} />
            {step === 1 ? 'Cancel' : 'Back'}
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={() => {
                if (step === 1 && !formData.title) return toast.error('Title is required');
                if (step === 1 && (!formData.description || formData.description === '<p><br></p>' || formData.description.trim() === '')) return toast.error('Detailed Description is required');
                if (step === 1 && formData.application_type === 'external' && !formData.external_url) return toast.error('External URL is required');
                if (step === 1) {
                  const proceed = () => {
                    if (formData.application_type === 'external') {
                      setStep(3); // skip pipeline
                    } else {
                      setStep(2);
                    }
                  };

                  requireLimit('max_job_posts', () => {
                    if (formData.ai_scoring_enabled) {
                      requireFeature('ai_scoring', () => {
                        requireLimit('monthly_ai_credits', proceed);
                      });
                    } else {
                      proceed();
                    }
                  });
                  return;
                }

                if (step === 2 && !formData.pipeline_id) return toast.error('Please select a pipeline');

                if (step === 2) {
                  setStep(3);
                  return;
                }
              }}
              className="h-12 px-6 bg-secondary hover:bg-primary text-white font-black text-sm rounded-xl flex items-center gap-2"
            >
              <span className="hidden md:block">Next Step</span>
              <span className="block sm:hidden">Next</span>
              <ChevronRight size={18} />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="h-12 px-8 bg-blue-600 hover:bg-primary text-white font-black text-sm rounded-xl flex items-center gap-2"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
              <span className="hidden md:block">Publish Job Listing</span>
              <span className="block md:hidden">Publish</span>
            </button>
          )}
        </div>
      </div>

      <SponsorJobModal
        isOpen={isSponsorOpen}
        onClose={() => {
          setIsSponsorOpen(false);
          if (formData.application_type === 'internal') {
            router.push(`/company/jobs/${createdJob?.id}/pipeline`);
          } else {
            router.push(`/company/jobs`);
          }
        }}
        job={createdJob}
      />
    </div>
  );
}
