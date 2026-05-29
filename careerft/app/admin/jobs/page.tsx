'use client';

import React, { useState, useEffect } from 'react';
import {
  Briefcase,
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Pin,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ChevronDown,
  Layers,
  Play,
  BarChart2
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import AdminJobDrawer from './AdminJobDrawer';
import ScraperDrawer from './ScraperDrawer';
import ScrapingStatusIndicator from '../components/ScrapingStatusIndicator';
import DeleteJobModal from './DeleteJobModal';
import SocialShareModal from '../components/SocialShareModal';
import CancelScheduleModal from '../components/CancelScheduleModal';
import { Share2 } from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';

export default function AdminJobsPage() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isScraperOpen, setIsScraperOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<any | null>(null);

  // Deletion State
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [jobToDelete, setJobToDelete] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Category Tree State
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<any | null>(null);

  // Social Share State
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [shareData, setShareData] = useState<{ id: number; text: string; image: string | null }>({ id: 0, text: '', image: null });

  // Cancel Schedule State
  const [cancelScheduleId, setCancelScheduleId] = useState<number | null>(null);
  const [isCancelingSchedule, setIsCancelingSchedule] = useState(false);

  // Advanced filters
  const [filterCompanyId, setFilterCompanyId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [companies, setCompanies] = useState<any[]>([]);

  useEffect(() => {
    fetchCategories();
    fetchCompanies();
    if (typeof window !== 'undefined' && window.location.search.includes('new=true')) {
      handleOpenDrawer();
    }
  }, []);

  const fetchCompanies = async () => {
    try {
      const res = await adminApi.getAdminCompanies({ per_page: 1000 });
      setCompanies(res.data || []);
    } catch (err) {
      console.error('Failed to fetch companies:', err);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await adminApi.getCategories({ type: 'job', per_page: 100 });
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

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    fetchJobs();
  }, [page, debouncedSearch, selectedCategory, filterCompanyId, filterStatus, filterDateFrom, filterDateTo]);

  const confirmCancelSchedule = async () => {
    if (!cancelScheduleId) return;
    setIsCancelingSchedule(true);
    try {
      await adminApi.deleteSocialSchedule(cancelScheduleId);
      toast.success('Schedule cancelled');
      fetchJobs();
      setCancelScheduleId(null);
    } catch (err: any) {
      toast.error(err.message || 'Failed to cancel schedule');
    } finally {
      setIsCancelingSchedule(false);
    }
  };

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getAdminJobs({
        page,
        q: debouncedSearch,
        category_id: selectedCategory?.id,
        company_id: filterCompanyId || undefined,
        status: filterStatus || undefined,
        date_from: filterDateFrom || undefined,
        date_to: filterDateTo || undefined,
      });
      setJobs(data.data);
      setMeta(data);
    } catch (error) {
      console.error('Failed to fetch jobs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDrawer = (job: any | null = null) => {
    setEditingJob(job);
    setIsDrawerOpen(true);
  };

  const handleOpenShareModal = (job: any) => {
    setShareData({
      id: job.id,
      text: `We are hiring for: ${job.title} at ${job.company?.name || 'our company'}`,
      image: null // jobs might not have standard thumbnails in the row data
    });
    setIsShareModalOpen(true);
  };

  const handleDeleteClick = (job: any) => {
    setJobToDelete(job);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!jobToDelete) return;
    setIsDeleting(true);
    try {
      await adminApi.deleteAdminJob(jobToDelete.id);
      toast.success('Job deleted successfully');
      setIsDeleteModalOpen(false);
      setJobToDelete(null);
      fetchJobs();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete job');
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleStatus = async (job: any) => {
    try {
      await adminApi.updateAdminJob(job.id, { is_active: !job.is_active });
      toast.success(`Job ${!job.is_active ? 'activated' : 'deactivated'}`);
      fetchJobs();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update status');
    }
  };

  const togglePinned = async (job: any) => {
    try {
      await adminApi.updateAdminJob(job.id, { is_pinned: !job.is_pinned });
      toast.success(`Job ${!job.is_pinned ? 'pinned' : 'unpinned'}`);
      fetchJobs();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update pinned status');
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">Job Management</h1>
          <p className="text-xs mt-1 text-slate-500">Manage all platform job listings, visibility, and promotions.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsScraperOpen(true)}
            className="flex items-center gap-2 px-6 py-2 bg-white text-slate-600 border border-slate-200 font-bold rounded-xl shadow-sm hover:bg-slate-50 active:scale-95 transition-all"
          >
            <Play size={16} fill="currentColor" />
            <span>Scrape Jobs</span>
          </button>
          <button
            onClick={() => handleOpenDrawer()}
            className="flex items-center gap-2 px-6 py-2 bg-[var(--secondary)] text-white font-bold rounded-xl shadow-lg hover:scale-105 active:scale-95 transition-all"
          >
            <Plus size={18} />
            <span>Post New Job</span>
          </button>
        </div>
      </div>

      <ScrapingStatusIndicator type="job" />

      {/* Stats Overview */}
      {(() => {
        const totalListings = meta?.total ?? 0;
        const activeCount = jobs.filter(j => j.is_active).length;
        const pendingCount = jobs.filter(j => j.status === 'pending' || !j.status).length;
        const pinnedCount = jobs.filter(j => j.is_pinned).length;

        const cards = [
          {
            label: 'Total Listings',
            value: loading ? '—' : totalListings,
            icon: <BarChart2 size={20} />,
            gradient: 'from-blue-500 to-indigo-600',
            bg: 'bg-blue-50',
            text: 'text-blue-600',
            border: 'border-blue-100',
            sub: 'All job listings',
          },
          {
            label: 'Active Now',
            value: loading ? '—' : `${activeCount} / ${jobs.length}`,
            icon: <CheckCircle2 size={20} />,
            gradient: 'from-emerald-500 to-teal-600',
            bg: 'bg-emerald-50',
            text: 'text-emerald-600',
            border: 'border-emerald-100',
            sub: jobs.length ? `${Math.round((activeCount / jobs.length) * 100)}% on this page` : 'No jobs loaded',
          },
          {
            label: 'Pending Approval',
            value: loading ? '—' : pendingCount,
            icon: <Loader2 size={20} />,
            gradient: 'from-amber-400 to-orange-500',
            bg: 'bg-amber-50',
            text: 'text-amber-600',
            border: 'border-amber-100',
            sub: 'On this page',
          },
          {
            label: 'Pinned / Featured',
            value: loading ? '—' : pinnedCount,
            icon: <Pin size={20} />,
            gradient: 'from-violet-500 to-purple-600',
            bg: 'bg-violet-50',
            text: 'text-violet-600',
            border: 'border-violet-100',
            sub: 'On this page',
          },
        ];

        return (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {cards.map((card) => (
              <div
                key={card.label}
                className={`relative overflow-hidden rounded-2xl bg-white border ${card.border} shadow-sm p-5 flex flex-col gap-3 group hover:shadow-md transition-all duration-300`}
              >
                {/* Gradient accent bar */}
                <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${card.gradient} rounded-t-2xl`} />

                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-widest text-slate-400">
                    {card.label}
                  </span>
                  <span className={`${card.bg} ${card.text} ${card.border} border p-2 rounded-xl group-hover:scale-110 transition-transform`}>
                    {card.icon}
                  </span>
                </div>

                <div>
                  <div className="text-3xl font-black text-slate-900 tabular-nums">
                    {card.value}
                  </div>
                  <div className="text-xs font-medium text-slate-400 mt-0.5">{card.sub}</div>
                </div>
              </div>
            ))}
          </div>
        );
      })()}

      {/* Main Layout: Sidebar + Table */}
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Filters & Table Card */}
        <div className="flex-1 min-w-0 space-y-6">
          <div className="rounded-3xl border border-gray-200 shadow-sm overflow-hidden bg-white">
            <div className="p-6 border-b border-gray-100 bg-slate-50/50 flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors" size={18} />
                <input
                  type="text"
                  placeholder="Search by title, company, or ID..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full h-12 pl-12 pr-6 rounded-2xl bg-white border border-gray-200 focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none text-sm font-bold text-slate-900 transition-all"
                />
              </div>
            </div>

            {/* Advanced Filters Row */}
            <div className="px-6 py-3 grid grid-cols-1 md:grid-cols-6 gap-3 items-center border-b border-gray-100">
              {/* Company Filter */}
              <div className="col-span-1 md:col-span-2 relative ml-4">
                <select
                  value={filterCompanyId}
                  onChange={e => { setFilterCompanyId(e.target.value); setPage(1); }}
                  className="h-9 pl-3 pr-8 rounded-xl border border-gray-200 bg-white text-xs font-bold text-slate-700 outline-none cursor-pointer appearance-none focus:ring-2 focus:ring-blue-100 focus:border-blue-300"
                >
                  <option value="">All Companies</option>
                  {companies.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>

              <div className="col-span-1 md:col-span-2 relative flex gap-3 ml-3">
                {/* Date From */}
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">From</span>
                  <input
                    type="date"
                    value={filterDateFrom}
                    onChange={e => { setFilterDateFrom(e.target.value); setPage(1); }}
                    className="h-9 px-3 rounded-xl border border-gray-200 bg-white text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-300"
                  />
                </div>

                {/* Date To */}
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">To</span>
                  <input
                    type="date"
                    value={filterDateTo}
                    onChange={e => { setFilterDateTo(e.target.value); setPage(1); }}
                    className="h-9 px-3 rounded-xl border border-gray-200 bg-white text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-300"
                  />
                </div>
              </div>

              {/* Status Filter */}
              <div className="col-span-1 md:col-span-1 relative flex flex-end ml-12">
                <select
                  value={filterStatus}
                  onChange={e => { setFilterStatus(e.target.value); setPage(1); }}
                  className="h-9 pl-3 pr-8 rounded-xl border border-gray-200 bg-white text-xs font-bold text-slate-700 outline-none cursor-pointer appearance-none focus:ring-2 focus:ring-blue-100 focus:border-blue-300"
                >
                  <option value="">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="closed">Closed</option>
                </select>
                <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>

              {/* Clear Filters */}
              <div className="col-span-1 col-span-1 relative">
                {(filterCompanyId || filterStatus || filterDateFrom || filterDateTo) && (
                  <button
                    onClick={() => {
                      setFilterCompanyId('');
                      setFilterStatus('');
                      setFilterDateFrom('');
                      setFilterDateTo('');
                      setPage(1);
                    }}
                    className="h-9 px-3 rounded-xl border border-red-100 bg-red-50 text-red-500 text-xs font-bold hover:bg-red-100 transition-colors"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/30 border-b border-gray-100">
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Job Details</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Visibility</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Status</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Featured</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center text-nowrap">Posted At</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    [...Array(5)].map((_, i) => (
                      <tr key={i} className="animate-pulse">
                        <td colSpan={6} className="px-8 py-10">
                          <div className="h-12 bg-slate-50 rounded-2xl w-full" />
                        </td>
                      </tr>
                    ))
                  ) : jobs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-8 py-20 text-center">
                        <div className="w-16 h-16 bg-slate-50 rounded-3xl flex items-center justify-center mx-auto mb-4">
                          <Briefcase size={24} className="text-slate-300" />
                        </div>
                        <p className="text-slate-400 font-bold italic">No job listings found.</p>
                      </td>
                    </tr>
                  ) : (
                    jobs.map((job) => (
                      <tr key={job.id} className="group hover:bg-slate-50/80 transition-colors">
                        <td className="px-8 py-5">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center border border-gray-100 shadow-sm shrink-0 group-hover:scale-110 transition-transform">
                              <Briefcase className="text-blue-600" size={20} />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-900 line-clamp-1">{job.title}</span>
                                <Link href={`/jobs/${job.slug}`} target="_blank">
                                  <ExternalLink size={14} className="text-slate-300 hover:text-blue-600 transition-colors" />
                                </Link>
                              </div>
                              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400 mt-0.5 line-clamp-1">{job.company?.name} • {job.category?.name}</p>
                              {job.social_posts && job.social_posts.some((p: any) => p.status === 'pending' || p.status === 'processing') && (
                                <div className="flex items-center gap-1 mt-1">
                                  <span
                                    className="text-[8px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded flex items-center gap-1 cursor-help"
                                    title={job.social_posts.filter((p: any) => p.status === 'pending' || p.status === 'processing').map((p: any) => `Scheduled for ${p.platforms?.map((pl: any) => pl.platform).join(', ')} at ${new Date(p.scheduled_at || p.created_at).toLocaleString()}`).join('\n')}
                                  >
                                    <Share2 size={8} /> Scheduled
                                  </span>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const pendingPost = job.social_posts?.find((p: any) => p.status === 'pending' || p.status === 'processing');
                                      if (pendingPost) setCancelScheduleId(pendingPost.id);
                                    }}
                                    className="text-red-400 hover:text-red-600 transition-colors ml-0.5"
                                    title="Cancel Schedule"
                                  >
                                    <XCircle size={10} />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-8 py-5 text-center">
                          <button
                            onClick={() => toggleStatus(job)}
                            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${job.is_active
                                ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                                : 'bg-red-50 text-red-600 border border-red-100'
                              }`}
                          >
                            <div className={`w-1.5 h-1.5 rounded-full ${job.is_active ? 'bg-emerald-600' : 'bg-red-600'} animate-pulse`} />
                            {job.is_active ? 'Active' : 'Inactive'}
                          </button>
                        </td>
                        <td className="px-8 py-5 text-center" title={`${job.status === 'rejected' ? `Reason: ${job.rejection_reason}` : ''}`}>
                          <div className="flex flex-col items-center gap-1.5">
                            <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${job.status === 'approved' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                                job.status === 'rejected' ? 'bg-red-50 text-red-600 border-red-100' :
                                  job.status === 'closed' ? 'bg-slate-50 text-slate-400 border-slate-100' :
                                    'bg-amber-50 text-amber-600 border-amber-100' // pending
                              }`}>
                              {job.status || 'pending'}
                            </div>
                          </div>
                        </td>
                        <td className="px-8 py-5 text-center">
                          <button
                            onClick={() => togglePinned(job)}
                            className={`p-2.5 rounded-xl transition-all ${job.is_pinned
                                ? 'bg-amber-50 text-amber-600 border border-amber-100 shadow-sm'
                                : 'bg-slate-50 text-slate-300 border border-gray-100 hover:text-amber-400'
                              }`}
                          >
                            <Pin size={18} fill={job.is_pinned ? 'currentColor' : 'none'} />
                          </button>
                        </td>
                        <td className="px-8 py-5 text-center text-xs font-bold text-slate-400">
                          {new Date(job.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-8 py-5 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleOpenShareModal(job)}
                              className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 hover:bg-indigo-600 hover:text-white hover:shadow-lg transition-all"
                              title="Share to Social Media"
                            >
                              <Share2 size={16} />
                            </button>
                            <button
                              onClick={() => handleOpenDrawer(job)}
                              className="p-2.5 rounded-xl bg-white border border-gray-100 text-slate-400 hover:text-blue-600 hover:shadow-md transition-all"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              onClick={() => handleDeleteClick(job)}
                              className="p-2.5 rounded-xl bg-white border border-gray-100 text-slate-400 hover:text-red-500 hover:shadow-md transition-all"
                            >
                              <Trash2 size={16} />
                            </button>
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
              <div className="p-6 border-t border-gray-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-4">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                  Showing <span className="text-slate-900">{jobs.length}</span> of <span className="text-slate-900">{meta.total}</span> jobs
                </p>
                <div className="flex items-center gap-2">
                  <button
                    disabled={page === 1}
                    onClick={() => setPage(p => p - 1)}
                    className="p-2 rounded-xl border border-gray-200 bg-white text-slate-600 disabled:opacity-50 transition-all hover:bg-slate-50"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <div className="flex items-center gap-1">
                    {[...Array(meta.last_page)].map((_, i) => (
                      <button
                        key={i + 1}
                        onClick={() => setPage(i + 1)}
                        className={`w-10 h-10 rounded-xl font-bold text-xs transition-all ${page === i + 1
                            ? 'bg-blue-600 text-white shadow-md'
                            : 'bg-white border border-gray-200 text-slate-600 hover:bg-slate-50'
                          }`}
                      >
                        {i + 1}
                      </button>
                    ))}
                  </div>
                  <button
                    disabled={page === meta.last_page}
                    onClick={() => setPage(p => p + 1)}
                    className="p-2 rounded-xl border border-gray-200 bg-white text-slate-600 disabled:opacity-50 transition-all hover:bg-slate-50"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <AdminJobDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onSuccess={fetchJobs}
        job={editingJob}
      />

      <ScraperDrawer
        isOpen={isScraperOpen}
        onClose={() => setIsScraperOpen(false)}
      />

      <DeleteJobModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        jobTitle={jobToDelete?.title || ''}
        loading={isDeleting}
      />

      <SocialShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        onSuccess={fetchJobs}
        entityType="Job"
        entityId={shareData.id}
        defaultText={shareData.text}
        defaultImage={shareData.image}
      />

      <CancelScheduleModal
        isOpen={cancelScheduleId !== null}
        onClose={() => setCancelScheduleId(null)}
        onConfirm={confirmCancelSchedule}
        loading={isCancelingSchedule}
      />
    </div>
  );
}
function CategoryItem({ category, selected, onSelect, depth }: any) {
  const [isOpen, setIsOpen] = useState(true);
  const hasChildren = category.children && category.children.length > 0;

  return (
    <div className="space-y-1">
      <div
        className={`flex items-center gap-2 px-3 py-2 rounded-xl cursor-pointer transition-all group ${selected
            ? 'bg-blue-50 text-blue-600'
            : 'hover:bg-slate-50 text-slate-600'
          }`}
        style={{ marginLeft: `${depth * 12}px` }}
        onClick={() => onSelect(category)}
      >
        {hasChildren && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen(!isOpen);
            }}
            className="p-1 hover:bg-slate-100 rounded-md transition-colors"
          >
            <ChevronDown
              size={12}
              className={`transition-transform duration-300 ${isOpen ? '' : '-rotate-90'}`}
            />
          </button>
        )}
        {!hasChildren && <div className="w-6" />}
        <span className={`text-[11px] font-bold ${selected ? 'text-blue-700' : 'text-slate-600'}`}>
          {category.name}
        </span>
        {hasChildren && (
          <span className="ml-auto text-[9px] font-black px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-400 group-hover:bg-blue-100 group-hover:text-blue-600 transition-colors">
            {category.children.length}
          </span>
        )}
      </div>

      {hasChildren && isOpen && (
        <div className="animate-in slide-in-from-top-1 duration-200">
          {category.children.map((child: any) => (
            <CategoryItem
              key={child.id}
              category={child}
              selected={selected}
              onSelect={onSelect}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
