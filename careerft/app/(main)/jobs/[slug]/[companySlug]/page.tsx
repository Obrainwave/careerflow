'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { publicJobsApi } from '@/lib/api';
import {
  Briefcase, MapPin, DollarSign, Clock, Building2,
  CheckCircle2, Eye, EyeOff, Loader2, AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getImageUrl } from '@/lib/util';

export default function PublicJobPage() {
  const params = useParams();
  const router = useRouter();
  const companySlug = params.companySlug as string;
  const jobSlug = params.slug as string;

  const [job, setJob] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    if (companySlug && jobSlug) {
      fetchJobDetails();
    }
  }, [companySlug, jobSlug]);

  const fetchJobDetails = async () => {
    try {
      const data = await publicJobsApi.getJob(companySlug, jobSlug);
      setJob(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load job details');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await publicJobsApi.applyToJob(companySlug, jobSlug, formData);
      if (res?.requires_verification) {
        toast.success('Application submitted! Please verify your email.');
        router.push(`/verify-email?email=${encodeURIComponent(formData.email)}`);
      } else {
        setSuccess(true);
        toast.success('Application submitted successfully!');
        setIsDrawerOpen(false);
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit application');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="animate-spin text-blue-600" size={40} />
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white p-8 rounded-3xl shadow-sm text-center max-w-md w-full">
          <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle size={32} />
          </div>
          <h1 className="text-xl font-black text-slate-800 mb-2">Job Not Found</h1>
          <p className="text-slate-500">{error || 'This job posting may have been removed or is no longer active.'}</p>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white p-6 rounded-2xl shadow-sm text-center max-w-md w-full animate-in zoom-in-95 duration-500">
          <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 size={40} />
          </div>
          <h1 className="text-2xl font-black text-primary mb-3">Application Submitted!</h1>
          <p className="text-slate-500 mb-4 font-medium">
            Thank you for applying to the <span className="font-bold text-accent">{job.title}</span> position at <span className="font-bold text-secondary">{job.company?.name}</span>. We will review your application shortly.
          </p>
          <button
            onClick={() => router.push('/candidate')}
            className="w-full h-12 bg-blue-600 text-white rounded-xl font-bold shadow-premium hover:bg-blue-700 transition-colors"
          >
            Go to My Dashboard
          </button>
        </div>
      </div>
    );
  }

  const applicationForm = (
    <form onSubmit={handleApply} className="space-y-4">
      <div>
        <label className="block text-xs font-black uppercase tracking-widest text-slate-600 mb-1.5">Full Name</label>
        <input
          required
          type="text"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 outline-none transition-all"
          placeholder="John Doe"
        />
      </div>

      <div>
        <label className="block text-xs font-black uppercase tracking-widest text-slate-600 mb-1.5">Email Address</label>
        <input
          required
          type="email"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 outline-none transition-all"
          placeholder="john@example.com"
        />
      </div>

      <div>
        <label className="block text-xs font-black uppercase tracking-widest text-slate-600 mb-1.5">Phone Number <span className="text-slate-400 font-semibold lowercase">(Optional)</span></label>
        <input
          type="tel"
          value={formData.phone}
          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 outline-none transition-all"
          placeholder="+1 (555) 000-0000"
        />
      </div>

      <div>
        <label className="block text-xs font-black uppercase tracking-widest text-slate-600 mb-1.5">Create Password</label>
        <div className="relative">
          <input
            required
            type={showPassword ? 'text' : 'password'}
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            className="w-full h-11 pl-4 pr-12 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 outline-none transition-all"
            placeholder="Min. 8 characters"
            minLength={8}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        <p className="text-[10px] font-bold text-slate-400 mt-1.5">You will use this to track your application status later.</p>
      </div>

      <div className="pt-4">
        <button
          type="submit"
          disabled={submitting}
          className="w-full h-11 bg-blue-600 text-white rounded-xl font-bold text-sm shadow-premium hover:bg-blue-700 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center disabled:opacity-70 disabled:hover:scale-100"
        >
          {submitting ? <Loader2 size={20} className="animate-spin" /> : 'Submit Application'}
        </button>
      </div>
    </form>
  );

  return (
    <div className="min-h-screen bg-slate-50/50 py-0 px-1 md:px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-7xl mx-auto">
        {/* Mobile Apply button at top */}
        <div className="lg:hidden mb-4 px-2">
          <button
            onClick={() => setIsDrawerOpen(true)}
            className="w-full h-11 bg-secondary text-white rounded-xl font-bold shadow-premium hover:bg-blue-700 transition-colors"
          >
            Apply Now
          </button>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

          {/* Left Column: Job Details */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-xl md:rounded-2xl shadow-sm border border-slate-100 p-5 md:p-8">
              <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-4 sm:gap-6 mb-8">
                {job.company?.logo ? (
                  <img src={getImageUrl(job.company.logo)} alt={job.company.name} className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-2xl object-cover border border-slate-100 shadow-sm" />
                ) : (
                  <div className="w-14 h-14 md:w-18 md:h-18 shrink-0 bg-blue-600 rounded-xl flex items-center justify-center text-white font-black text-2xl sm:text-3xl shadow-premium">
                    {job.company?.name?.charAt(0) || <Building2 className="w-8 h-8 sm:w-10 sm:h-10" />}
                  </div>
                )}
                <div className="flex-1 min-w-0 w-full">
                  <h1 className="text-xl sm:text-3xl font-black text-primary tracking-tight leading-tight mb-2">
                    {job.title}
                  </h1>
                  <p className="text-base sm:text-lg font-bold text-secondary mb-4">{job.company?.name}</p>

                  <div className="flex flex-wrap justify-center sm:justify-start gap-3">
                    {job.location && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-100 text-sm font-bold text-slate-600">
                        <MapPin size={16} className="text-slate-400" />
                        {job.location}
                      </span>
                    )}
                    {job.type && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-100 text-sm font-bold text-slate-600">
                        <Clock size={16} className="text-slate-400" />
                        {job.type}
                      </span>
                    )}
                    {job.salary_metadata?.min && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-100 text-sm font-bold text-emerald-700">
                        <DollarSign size={16} className="text-emerald-500" />
                        {job.salary_metadata.currency || '$'}{job.salary_metadata.min.toLocaleString()} - {job.salary_metadata.max?.toLocaleString()} / {job.salary_metadata.period || 'yr'}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="prose prose-slate max-w-none">
                <h3 className="text-md md:text-xl font-black text-primary mb-4">About the Role</h3>
                <div
                  className="text-slate-600 leading-relaxed text-sm md:text-lg font-medium whitespace-pre-wrap"
                  dangerouslySetInnerHTML={{ __html: job.description }}
                />
              </div>
            </div>
            {/* Mobile Apply button at bottom */}
            <div className="lg:hidden mb-4 px-2">
              <button
                onClick={() => setIsDrawerOpen(true)}
                className="w-full h-11 bg-secondary text-white rounded-xl font-bold shadow-premium hover:bg-blue-700 transition-colors"
              >
                Apply Now
              </button>
            </div>
          </div>

          {/* Right Column: Application Form (desktop only) */}
          <div className="lg:col-span-1 hidden lg:block">
            <div className="bg-white rounded-xl md:rounded-2xl shadow-xl shadow-blue-900/5 border border-slate-100 p-8 sticky top-8">
              <h2 className="text-xl md:text-2xl font-black text-primary mb-2">Apply Now</h2>
              <p className="text-xs md:text-sm font-medium text-slate-500 mb-6">Create your profile to submit your application directly to the hiring team.</p>
              {applicationForm}
            </div>
          </div>

        </div>
      </div>

      {/* Mobile Drawer */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden mb-15">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setIsDrawerOpen(false)} />
          <div className="absolute left-0 right-0 bottom-0 h-[86vh] bg-white rounded-t-2xl shadow-xl p-6 overflow-auto animate-in slide-in-from-bottom-80">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-black text-primary">Apply Now</h3>
              <button onClick={() => setIsDrawerOpen(false)} className="text-slate-500 font-bold">Close</button>
            </div>
            <p className="text-xs text-slate-500 mb-4">Create your profile to submit your application directly to the hiring team.</p>
            {applicationForm}
          </div>
        </div>
      )}
    </div>
  );
}
