'use client';

import React, { useState, useEffect } from 'react';
import { 
  Briefcase, 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Loader2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ChevronDown,
  Users,
  CheckCircle2,
  XCircle,
  Lock,
  Archive,
  Clock,
  Sparkles,
  Layers,
  ClipboardCheck,
  MoreVertical,
  FileCheck,
  Video,
  Copy,
  Calendar
} from 'lucide-react';
import moment from 'moment';
import { employerApi, jobBoardApi } from '@/lib/api';

import SponsorJobModal from './components/SponsorJobModal';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { useSubscription } from '@/lib/contexts/SubscriptionContext';
import { useFeatureGuard } from '@/lib/hooks/useFeatureGuard';

export default function CompanyJobsPage() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  


  // Sponsorship State
  const [isSponsorOpen, setIsSponsorOpen] = useState(false);
  const [sponsoringJob, setSponsoringJob] = useState<any | null>(null);

  // Deletion State
  const [jobToDelete, setJobToDelete] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null);
  const [dropdownPos, setDropdownPos] = useState({ bottom: 0, right: 0 });

  useEffect(() => {
    if (openDropdownId) {
      const handleScroll = () => setOpenDropdownId(null);
      window.addEventListener('scroll', handleScroll, true);
      return () => window.removeEventListener('scroll', handleScroll, true);
    }
  }, [openDropdownId]);

  const toggleDropdown = (e: React.MouseEvent, id: number) => {
    if (openDropdownId === id) {
      setOpenDropdownId(null);
    } else {
      const rect = e.currentTarget.getBoundingClientRect();
      setDropdownPos({ bottom: window.innerHeight - rect.top, right: window.innerWidth - rect.right });
      setOpenDropdownId(id);
    }
  };

  const handleOpenSponsorModal = (job: any) => {
    setSponsoringJob(job);
    setIsSponsorOpen(true);
  };

  const handleCopyLink = (job: any) => {
    if (!job.company?.slug || !job.slug) {
      toast.error('Unable to generate link. Missing slugs.');
      return;
    }
    const url = `${window.location.origin}/jobs/${job.slug}/${job.company.slug}`;
    navigator.clipboard.writeText(url);
    toast.success('Public job link copied to clipboard!');
  };

  // Category & Status State
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<any | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, rejected: 0, closed: 0 });

  const [noCompanyProfile, setNoCompanyProfile] = useState(false);
  const { checkLimit } = useFeatureGuard();

  useEffect(() => {
    fetchCategories();
    fetchStats();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await jobBoardApi.getCategories({ type: 'job', per_page: 'all' });
      const flatCats = res.data || res;
      setCategories(buildTree(flatCats));
    } catch (err) {
      console.error('Failed to fetch categories:', err);
    }
  };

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

  const fetchStats = async () => {
    try {
      const data = await employerApi.getJobStats();
      setStats(data);
    } catch (err: any) {
      if (err.status === 403 && err.message?.includes('Company profile required')) {
        setNoCompanyProfile(true);
      }
      // Suppress console error if it's a feature permission error or missing profile
      if (err.status !== 403 && !err.message?.includes('Company profile required')) {
        console.error('Failed to fetch stats:', err);
      }
    }
  };

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!noCompanyProfile) {
      fetchJobs();
    }
  }, [page, debouncedSearch, selectedCategory, selectedStatus, noCompanyProfile]);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const data = await employerApi.getJobs({ 
        page, 
        q: debouncedSearch, 
        category_id: selectedCategory?.id,
        status: selectedStatus || undefined
      });
      setJobs(data.data);
      setMeta(data);
    } catch (error: any) {
      if (error.status === 403 && error.message?.includes('Company profile required')) {
        setNoCompanyProfile(true);
      }
      if (error.status !== 403 && !error.message?.includes('Company profile required')) {
        console.error('Failed to fetch jobs:', error);
      }
    } finally {
      setLoading(false);
    }
  };



  const confirmDelete = async () => {
    if (!jobToDelete) return;
    setIsDeleting(true);
    try {
      await employerApi.deleteJob(jobToDelete);
      toast.success('Job deleted successfully');
      setJobToDelete(null);
      fetchJobs();
      fetchStats();
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete');
    } finally {
      setIsDeleting(false);
    }
  };

  if (noCompanyProfile) {
    return (
      <div className="py-16 text-center max-w-xl mx-auto space-y-6">
        <div className="w-20 h-20 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mx-auto shadow-md">
          <Briefcase size={44} />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-slate-800">Create Business Profile First</h2>
          <p className="text-slate-500 font-medium">
            You must create your Company Profile under Settings before you can manage jobs, pipelines, and track applicants.
          </p>
        </div>
        <a 
          href="/company/settings" 
          className="inline-block px-8 py-3 bg-blue-600 text-white font-bold rounded-xl shadow-premium hover:scale-[1.02] active:scale-[0.98] transition-all text-sm"
        >
          Go to Settings
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-primary">Job Listings</h1>
          <p className="text-sm md:text-base mt-1 text-slate-500 font-medium">Manage and monitor your company's career opportunities.</p>
        </div>
        <Link 
          href="/company/jobs/create"
          className="flex items-center justify-center text-center gap-2 px-6 py-2 bg-[var(--secondary)] text-white font-bold rounded-xl shadow-lg hover:scale-105 active:scale-95 transition-all"
        >
          <Plus size={18} />
          <span>Post New Job</span>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2">
        {(() => {
          const jobLimit = checkLimit('max_job_posts');
          const jobUsageText = jobLimit.limit === -1 || jobLimit.limit >= 999999 
            ? `${jobLimit.used} / Unlimited` 
            : `${jobLimit.used} / ${jobLimit.limit}`;

          return [
            { label: 'Total Jobs', value: stats.total, icon: Briefcase, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100', dot: 'bg-blue-400', usageText: jobUsageText },
            { label: 'Pending Approval', value: stats.pending, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100', dot: 'bg-amber-400' },
            { label: 'Live Listings', value: stats.approved, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100', dot: 'bg-emerald-400' },
            { label: 'Rejected', value: stats.rejected, icon: XCircle, color: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-100', dot: 'bg-rose-400' },
            { label: 'Closed', value: stats.closed, icon: Archive, color: 'text-slate-600', bg: 'bg-slate-50', border: 'border-slate-100', dot: 'bg-slate-400' },
          ];
        })().map((stat, idx) => (
          <div 
            key={idx}
            className={`relative overflow-hidden bg-white rounded-2xl border ${stat.border} px-5 pt-5 pb-3 shadow-sm hover:shadow-md transition-all group`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className={`w-8 h-8 ${stat.bg} ${stat.color} rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform`}>
                <stat.icon size={15} />
              </div>
              <div className={`w-1.5 h-1.5 rounded-full ${stat.dot} ${stat.value > 0 && stat.label === 'Live Listings' ? 'animate-pulse' : ''}`} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">{stat.label}</p>
              <div className="flex items-end justify-between">
                <h3 className="text-2xl font-black text-slate-700">{stat.value}</h3>
                {stat.usageText && (
                  <span className="text-[10px] font-black text-secondary flex-end">
                    Monthly Usage: {stat.usageText}
                  </span>
                )}
              </div>
            </div>
            
            {/* Subtle background decoration */}
            <div className={`absolute -right-2 -bottom-2 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity`}>
              <stat.icon size={45} />
            </div>
          </div>
        ))}
      </div>

      {/* Main Layout */}
      <div className="flex flex-col gap-8">
        {/* Jobs Table Area */}
        <div className="flex-1 min-w-0 space-y-6">
          {/* Status Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: null, label: 'All Listings' },
              { id: 'pending', label: 'Pending' },
              { id: 'approved', label: 'Approved' },
              { id: 'rejected', label: 'Rejected' },
              { id: 'closed', label: 'Closed' }
            ].map((status) => (
              <button
                key={status.id || 'all'}
                onClick={() => setSelectedStatus(status.id)}
                className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${
                  selectedStatus === status.id
                    ? 'bg-blue-600 text-white border-secondary shadow-md scale-105'
                    : 'bg-white text-slate-500 border-gray-100 hover:border-gray-200 hover:bg-slate-50'
                }`}
              >
                {status.label}
              </button>
            ))}
          </div>

          <div className="rounded-3xl border border-gray-100 shadow-sm overflow-hidden bg-white">
            <div className="p-6 border-b border-gray-50 bg-slate-50/30">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative group flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors" size={18} />
                  <input 
                    type="text" 
                    placeholder="Search jobs by title..." 
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="w-full h-12 pl-12 pr-6 rounded-2xl bg-white border border-gray-200 focus:ring-4 focus:ring-blue-50 focus:border-blue-400 outline-none text-sm font-bold text-slate-700 transition-all"
                  />
                </div>
                
                {/* Category Dropdown */}
                <div className="relative min-w-[240px]">
                  <select 
                    value={selectedCategory?.id || ''}
                    onChange={(e) => {
                      const id = e.target.value;
                      if (!id) {
                        setSelectedCategory(null);
                      } else {
                        // Find the category in the flat list if possible, or just pass an object with id
                        setSelectedCategory({ id: parseInt(id) });
                      }
                    }}
                    className="w-full h-12 px-5 rounded-2xl bg-white border border-gray-200 focus:ring-4 focus:ring-blue-50 focus:border-blue-400 outline-none text-sm font-bold text-slate-700 appearance-none cursor-pointer"
                  >
                    <option value="">All Categories</option>
                    {categories.map(cat => (
                      <React.Fragment key={cat.id}>
                        <option value={cat.id}>{cat.name}</option>
                        {cat.children?.map((child: any) => (
                          <option key={child.id} value={child.id}>&nbsp;&nbsp;{child.name}</option>
                        ))}
                      </React.Fragment>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/20 border-b border-gray-50">
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Job Details</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Posted Date</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Status</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Review</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Applicants</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {loading ? (
                    [...Array(3)].map((_, i) => (
                      <tr key={i} className="animate-pulse">
                        <td colSpan={6} className="px-8 py-8">
                          <div className="h-10 bg-slate-50 rounded-xl w-full" />
                        </td>
                      </tr>
                    ))
                  ) : jobs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-8 py-20 text-center">
                        <div className="w-16 h-16 bg-slate-50 rounded-3xl flex items-center justify-center mx-auto mb-4">
                           <Briefcase size={24} className="text-slate-300" />
                        </div>
                        <p className="text-slate-400 font-bold italic">No jobs posted yet.</p>
                      </td>
                    </tr>
                  ) : (
                    jobs.map((job) => (
                      <tr key={job.id} className="group hover:bg-slate-50/50 transition-colors">
                        <td className="px-8 py-5">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 shrink-0 group-hover:scale-110 transition-transform">
                              <Briefcase size={20} />
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-slate-700 line-clamp-1">{job.title}</span>
                                {job.is_promoted && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[8px] font-black uppercase tracking-wider bg-amber-50 text-amber-600 border border-amber-100 shrink-0">
                                    <Sparkles size={8} className="text-amber-500 fill-amber-500" />
                                    Sponsored
                                  </span>
                                )}
                                <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[8px] font-black uppercase tracking-wider shrink-0 border ${job.application_type === 'external' ? 'bg-purple-50 text-purple-600 border-purple-100' : 'bg-blue-50 text-blue-600 border-blue-100'}`}>
                                  {job.application_type === 'external' ? 'External Link' : 'Internal ATS'}
                                </span>
                                <Link href={`/jobs/${job.slug}`} target="_blank">
                                  <ExternalLink size={14} className="text-slate-300 hover:text-blue-600 transition-colors" />
                                </Link>
                              </div>
                              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">{job.category?.name} • {job.type}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-8 py-5 text-center whitespace-nowrap">
                          <div className="flex flex-col items-center justify-center">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                              <Calendar size={13} className="text-slate-400 shrink-0" />
                              <span>{(job.created_at || job.posted_at) ? moment(job.created_at || job.posted_at).format('MMM D, YYYY') : 'N/A'}</span>
                            </div>
                            {(job.created_at || job.posted_at) && (
                              <span className="text-[10px] font-semibold text-slate-400 mt-0.5">
                                {moment(job.created_at || job.posted_at).fromNow()}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-8 py-5 text-center">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                            job.is_active 
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' 
                            : 'bg-rose-50 text-rose-600 border border-rose-100'
                          }`}>
                            <div className={`w-1.5 h-1.5 rounded-full ${job.is_active ? 'bg-emerald-600' : 'bg-rose-600'} ${job.is_active ? 'animate-pulse' : ''}`} />
                            {job.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-8 py-5 text-center">
                          <div className="flex flex-col items-center gap-1.5">
                            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                              job.status === 'approved' ? 'bg-blue-50 text-blue-600 border border-blue-100' :
                              job.status === 'pending' ? 'bg-amber-50 text-amber-600 border border-amber-100' :
                              job.status === 'rejected' ? 'bg-rose-50 text-rose-600 border border-rose-100' :
                              'bg-gray-50 text-gray-600 border border-gray-100'
                            }`}>
                              {job.status === 'approved' && <div className="w-1.5 h-1.5 rounded-full bg-blue-600" />}
                              {job.status === 'pending' && <div className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse" />}
                              {job.status === 'rejected' && <div className="w-1.5 h-1.5 rounded-full bg-rose-600" />}
                              <span className="capitalize">{job.status}</span>
                            </span>
                            {job.status === 'rejected' && job.rejection_reason && (
                              <p className="text-[9px] font-bold text-rose-500 max-w-[150px] leading-tight italic">
                                "{job.rejection_reason}"
                              </p>
                            )}
                          </div>
                        </td>
                        <td className="px-8 py-5 text-center">
                          <Link 
                            href={`/company/jobs/${job.id}/applications`}
                            className="inline-flex items-center gap-2 hover:text-blue-600 transition-colors"
                          >
                            <Users size={16} className="text-slate-300" />
                            <span className="text-sm font-black text-slate-700">{job.applications_count || 0}</span>
                          </Link>
                        </td>
                        <td className="px-8 py-5 text-right">
                          <div className="relative flex justify-end">
                            <button 
                              onClick={(e) => toggleDropdown(e, job.id)}
                              className="p-2 rounded-xl border border-transparent hover:border-slate-200 hover:bg-slate-50 text-slate-400 transition-all relative z-50"
                            >
                              <MoreVertical size={18} />
                            </button>
                            
                            {openDropdownId === job.id && (
                              <>
                                <div className="fixed inset-0 z-40" onClick={() => setOpenDropdownId(null)} />
                                <div 
                                  className="fixed w-56 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-[60] flex flex-col text-left"
                                  style={{ bottom: dropdownPos.bottom + 8, right: dropdownPos.right }}
                                >
                                <button onClick={() => { setOpenDropdownId(null); handleOpenSponsorModal(job); }} className="w-full px-4 py-2 text-left text-sm font-medium text-slate-600 hover:text-amber-600 hover:bg-amber-50 flex items-center gap-3">
                                  <Sparkles size={16} /> Sponsor Job
                                </button>
                                <button onClick={() => { setOpenDropdownId(null); handleCopyLink(job); }} className="w-full px-4 py-2 text-left text-sm font-medium text-slate-600 hover:text-blue-600 hover:bg-blue-50 flex items-center gap-3">
                                  <Copy size={16} /> Copy Public Link
                                </button>
                                <Link onClick={() => setOpenDropdownId(null)} href={`/company/jobs/${job.id}/edit`} className="w-full px-4 py-2 text-left text-sm font-medium text-slate-600 hover:text-blue-600 hover:bg-blue-50 flex items-center gap-3">
                                  <Edit2 size={16} /> Edit Job
                                </Link>
                                <Link onClick={() => setOpenDropdownId(null)} href={`/company/jobs/${job.id}/pipeline`} className="w-full px-4 py-2 text-left text-sm font-medium text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 flex items-center gap-3">
                                  <Layers size={16} /> Manage Pipeline
                                </Link>
                                {job.pipeline?.stages?.find((s: any) => ['quiz', 'coding'].includes(s.type)) && (
                                  <Link onClick={() => setOpenDropdownId(null)} href={`/company/pipelines/${job.pipeline_id}/assessments/${job.pipeline.stages.find((s: any) => ['quiz', 'coding'].includes(s.type)).id}`} className="w-full px-4 py-2 text-left text-sm font-medium text-slate-600 hover:text-purple-600 hover:bg-purple-50 flex items-center gap-3">
                                    <ClipboardCheck size={16} /> Configure Assessment
                                  </Link>
                                )}
                                <Link onClick={() => setOpenDropdownId(null)} href={`/company/jobs/${job.id}/applications`} className="w-full px-4 py-2 text-left text-sm font-medium text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 flex items-center gap-3">
                                  <Users size={16} /> View Applications
                                </Link>
                                <Link onClick={() => setOpenDropdownId(null)} href={`/company/attempts?jobId=${job.id}`} className="w-full px-4 py-2 text-left text-sm font-medium text-slate-600 hover:text-teal-600 hover:bg-teal-50 flex items-center gap-3">
                                  <FileCheck size={16} /> Assessment Results
                                </Link>
                                {job.pipeline?.stages?.find((s: any) => ['quiz', 'coding'].includes(s.type)) && (
                                  <Link onClick={() => setOpenDropdownId(null)} href={`/company/jobs/${job.id}/proctoring`} className="w-full px-4 py-2 text-left text-sm font-medium text-slate-600 hover:text-cyan-600 hover:bg-cyan-50 flex items-center gap-3">
                                    <Video size={16} /> Proctoring Logs
                                  </Link>
                                )}
                                <div className="h-px bg-slate-100 my-1 mx-2" />
                                <button onClick={() => { setOpenDropdownId(null); setJobToDelete(job.id); }} className="w-full px-4 py-2 text-left text-sm font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-3">
                                  <Trash2 size={16} /> Delete Job
                                </button>
                              </div>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {meta && meta.last_page > 1 && (
              <div className="p-6 border-t border-gray-50 bg-slate-50/30 flex items-center justify-between">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  Page <span className="text-slate-700">{page}</span> of <span className="text-slate-700">{meta.last_page}</span>
                </p>
                <div className="flex items-center gap-2">
                  <button 
                    disabled={page === 1}
                    onClick={() => setPage(p => p - 1)}
                    className="p-2 rounded-xl border border-gray-200 bg-white text-slate-600 disabled:opacity-50 hover:bg-slate-50 transition-all"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button 
                    disabled={page === meta.last_page}
                    onClick={() => setPage(p => p + 1)}
                    className="p-2 rounded-xl border border-gray-200 bg-white text-slate-600 disabled:opacity-50 hover:bg-slate-50 transition-all"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>



      <SponsorJobModal 
        isOpen={isSponsorOpen} 
        onClose={() => setIsSponsorOpen(false)} 
        job={sponsoringJob} 
      />

      {/* Delete Confirmation Modal */}
      {jobToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity" onClick={() => !isDeleting && setJobToDelete(null)} />
          <div className="relative bg-white rounded-3xl shadow-xl max-w-sm w-full p-6 animate-scale text-center">
            <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-red-500">
              <Trash2 size={32} />
            </div>
            <h3 className="text-xl font-black text-slate-900 mb-2">Delete Job?</h3>
            <p className="text-sm font-medium text-slate-500 mb-8 leading-relaxed">
              Are you sure you want to permanently delete this job listing? This action cannot be undone and will remove all associated applications.
            </p>
            <div className="flex gap-3">
              <button
                disabled={isDeleting}
                onClick={() => setJobToDelete(null)}
                className="flex-1 h-12 rounded-xl font-bold text-sm bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                disabled={isDeleting}
                onClick={confirmDelete}
                className="flex-1 h-12 rounded-xl font-bold text-sm bg-red-500 hover:bg-red-600 text-white transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isDeleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
