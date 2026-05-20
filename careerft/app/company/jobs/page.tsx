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
  Sparkles
} from 'lucide-react';
import { employerApi, jobBoardApi } from '@/lib/api';
import CompanyJobDrawer from './CompanyJobDrawer';
import SponsorJobModal from './components/SponsorJobModal';
import Link from 'next/link';
import toast from 'react-hot-toast';

export default function CompanyJobsPage() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<any | null>(null);

  // Sponsorship State
  const [isSponsorOpen, setIsSponsorOpen] = useState(false);
  const [sponsoringJob, setSponsoringJob] = useState<any | null>(null);

  const handleOpenSponsorModal = (job: any) => {
    setSponsoringJob(job);
    setIsSponsorOpen(true);
  };

  // Category & Status State
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<any | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, rejected: 0, closed: 0 });

  useEffect(() => {
    fetchCategories();
    fetchStats();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await jobBoardApi.getCategories({ type: 'job', per_page: 100 });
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
    } catch (err) {
      console.error('Failed to fetch stats:', err);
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
    fetchJobs();
  }, [page, debouncedSearch, selectedCategory, selectedStatus]);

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

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this job?')) return;
    try {
      await employerApi.deleteJob(id);
      toast.success('Job deleted');
      fetchJobs();
      fetchStats();
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete');
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-primary">Job Listings</h1>
          <p className="text-sm md:text-base mt-1 text-slate-500 font-medium">Manage and monitor your company's career opportunities.</p>
        </div>
        <button 
          onClick={() => handleOpenDrawer()}
          className="flex items-center justify-center text-center gap-2 px-6 py-2 bg-[var(--secondary)] text-white font-bold rounded-xl shadow-lg hover:scale-105 active:scale-95 transition-all"
        >
          <Plus size={18} />
          <span>Post New Job</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Jobs', value: stats.total, icon: Briefcase, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100', dot: 'bg-blue-400' },
          { label: 'Pending Approval', value: stats.pending, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100', dot: 'bg-amber-400' },
          { label: 'Live Listings', value: stats.approved, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100', dot: 'bg-emerald-400' },
          { label: 'Rejected', value: stats.rejected, icon: XCircle, color: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-100', dot: 'bg-rose-400' },
          { label: 'Closed', value: stats.closed, icon: Archive, color: 'text-slate-600', bg: 'bg-slate-50', border: 'border-slate-100', dot: 'bg-slate-400' },
        ].map((stat, idx) => (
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
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">{stat.label}</p>
              <h3 className="text-2xl font-black text-slate-700">{stat.value}</h3>
            </div>
            
            {/* Subtle background decoration */}
            <div className={`absolute -right-2 -bottom-2 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity`}>
              <stat.icon size={60} />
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
                    ? 'bg-blue-600 text-white border-blue-600 shadow-md scale-105'
                    : 'bg-white text-slate-400 border-gray-100 hover:border-gray-200 hover:bg-slate-50'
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
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Status</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Admin Review</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Applicants</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {loading ? (
                    [...Array(3)].map((_, i) => (
                      <tr key={i} className="animate-pulse">
                        <td colSpan={5} className="px-8 py-8">
                          <div className="h-10 bg-slate-50 rounded-xl w-full" />
                        </td>
                      </tr>
                    ))
                  ) : jobs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-8 py-20 text-center">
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
                                <Link href={`/jobs/${job.slug}`} target="_blank">
                                  <ExternalLink size={14} className="text-slate-300 hover:text-blue-600 transition-colors" />
                                </Link>
                              </div>
                              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">{job.category?.name} • {job.type}</p>
                            </div>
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
                          <div className="flex items-center justify-end gap-2">
                            <button 
                              onClick={() => handleOpenSponsorModal(job)}
                              className="p-2 rounded-xl border border-gray-100 text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-all"
                              title="Sponsor / Promote Job"
                            >
                              <Sparkles size={16} />
                            </button>
                            <button 
                              onClick={() => handleOpenDrawer(job)}
                              className="p-2 rounded-xl border border-gray-100 text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-all"
                              title="Edit Job"
                            >
                              <Edit2 size={16} />
                            </button>
                            <Link
                              href={`/company/jobs/${job.id}/applications`}
                              className="p-2 rounded-xl border border-gray-100 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition-all"
                              title="View Applications"
                            >
                              <Users size={16} />
                            </Link>
                            <button 
                              onClick={() => handleDelete(job.id)}
                              className="p-2 rounded-xl border border-gray-100 text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all"
                              title="Delete Job"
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

      <CompanyJobDrawer 
        isOpen={isDrawerOpen} 
        onClose={() => setIsDrawerOpen(false)} 
        onSuccess={fetchJobs} 
        job={editingJob} 
        onPromote={(job) => {
          setIsDrawerOpen(false);
          handleOpenSponsorModal(job);
        }}
      />

      <SponsorJobModal 
        isOpen={isSponsorOpen} 
        onClose={() => setIsSponsorOpen(false)} 
        job={sponsoringJob} 
      />
    </div>
  );
}
