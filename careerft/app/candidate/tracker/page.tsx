'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Plus,
  Search,
  Filter,
  Briefcase,
  Building2,
  Calendar,
  DollarSign,
  Clock,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Award,
  ChevronRight,
  MoreVertical,
  Edit3,
  Trash2,
  LayoutGrid,
  List as ListIcon,
  ExternalLink,
  Sparkles,
  FileText,
  AlertCircle,
  X,
  Download,
  FileSpreadsheet
} from 'lucide-react';
import { candidateApi } from '@/lib/api';
import { getCurrencySymbol, isNairaAllowed } from '@/lib/util';
import toast from 'react-hot-toast';
import { CURRENCIES } from '@/app/constants/currencies';

interface TrackedApp {
  id: number;
  company: string;
  position: string;
  application_date: string;
  source: string;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string;
  status: string;
  notes: string | null;
  follow_up_date: string | null;
  created_at: string;
}

const SOURCES = [
  { id: 'careerflow', label: 'CareerFlow' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'company_website', label: 'Company Website' },
  { id: 'referral', label: 'Referral' },
  { id: 'freelance', label: 'Freelance' },
  { id: 'other', label: 'Other' },
];

const STATUSES = [
  { id: 'saved', label: 'Saved', color: 'bg-slate-100 text-slate-700 border-slate-200' },
  { id: 'applied', label: 'Applied', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { id: 'assessment', label: 'Assessment', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  { id: 'interview', label: 'Interview', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { id: 'final_interview', label: 'Final Interview', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { id: 'offer', label: 'Offer', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'rejected', label: 'Rejected', color: 'bg-rose-50 text-rose-700 border-rose-200' },
  { id: 'accepted', label: 'Accepted', color: 'bg-emerald-600 text-white border-emerald-600' },
];

export default function ApplicationTrackerPage() {
  const [applications, setApplications] = useState<TrackedApp[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'table' | 'board'>('table');

  // Filters & Search
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [page, setPage] = useState(1);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<TrackedApp | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    company: '',
    position: '',
    application_date: new Date().toISOString().split('T')[0],
    source: 'company_website',
    salary_min: '',
    salary_max: '',
    salary_currency: 'USD',
    status: 'applied',
    notes: '',
    follow_up_date: '',
  });

  // Autocomplete state
  const [companySuggestions, setCompanySuggestions] = useState<string[]>([]);
  const [showCompanyDropdown, setShowCompanyDropdown] = useState(false);
  const companyInputRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchData();
  }, [page, statusFilter, sourceFilter, search]);

  useEffect(() => {
    fetchStats();
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (companyInputRef.current && !companyInputRef.current.contains(event.target as Node)) {
        setShowCompanyDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchStats = async () => {
    try {
      const data = await candidateApi.getTrackerStats();
      setStats(data);
      if (data?.company_suggestions) {
        setCompanySuggestions(data.company_suggestions);
      }
    } catch (err) {
      console.error('Failed to load tracker stats:', err);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await candidateApi.getTrackedApplications(page, statusFilter, sourceFilter, search);
      setApplications(data.data || []);
    } catch (err) {
      console.error('Failed to load tracked applications:', err);
      toast.error('Failed to load application tracker data');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (app?: TrackedApp) => {
    if (app) {
      setEditingApp(app);
      setFormData({
        company: app.company,
        position: app.position,
        application_date: app.application_date,
        source: app.source,
        salary_min: app.salary_min !== null ? String(app.salary_min) : '',
        salary_max: app.salary_max !== null ? String(app.salary_max) : '',
        salary_currency: app.salary_currency || 'USD',
        status: app.status,
        notes: app.notes || '',
        follow_up_date: app.follow_up_date || '',
      });
    } else {
      setEditingApp(null);
      setFormData({
        company: '',
        position: '',
        application_date: new Date().toISOString().split('T')[0],
        source: 'company_website',
        salary_min: '',
        salary_max: '',
        salary_currency: 'USD',
        status: 'applied',
        notes: '',
        follow_up_date: '',
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.company.trim() || !formData.position.trim()) {
      toast.error('Company and Position are required');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        salary_min: formData.salary_min !== '' ? parseInt(formData.salary_min, 10) : null,
        salary_max: formData.salary_max !== '' ? parseInt(formData.salary_max, 10) : null,
        follow_up_date: formData.follow_up_date || null,
        notes: formData.notes || null,
      };

      if (editingApp) {
        await candidateApi.updateTrackedApplication(editingApp.id, payload);
        toast.success('Application updated successfully');
      } else {
        await candidateApi.createTrackedApplication(payload);
        toast.success('Application tracked successfully');
      }

      setIsModalOpen(false);
      fetchData();
      fetchStats();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save application');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await candidateApi.deleteTrackedApplication(deleteId);
      toast.success('Application removed');
      setDeleteId(null);
      fetchData();
      fetchStats();
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete application');
    }
  };

  const getStatusBadge = (statusId: string) => {
    const s = STATUSES.find(item => item.id === statusId) || { label: statusId, color: 'bg-slate-100 text-slate-700 border-slate-200' };
    return (
      <span className={`px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider border ${s.color}`}>
        {s.label}
      </span>
    );
  };

  const getSourceLabel = (sourceId: string) => {
    const found = SOURCES.find(s => s.id === sourceId);
    return found ? found.label : sourceId;
  };

  const formatSalary = (min: number | null, max: number | null, currency: string) => {
    let cleanCurrency = currency || 'USD';
    let cleanMin = min;
    let cleanMax = max;

    const symbol = getCurrencySymbol(cleanCurrency);
    const formatNum = (num: number) => {
      if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(/\\.0$/, '')}m`;
      if (num >= 1000) return `${(num / 1000).toFixed(0)}k`;
      return num.toString();
    };

    if (cleanMin && cleanMax) return `${symbol}${formatNum(cleanMin)} - ${symbol}${formatNum(cleanMax)}`;
    if (cleanMin) return `${symbol}${formatNum(cleanMin)}+`;
    if (cleanMax) return `Up to ${symbol}${formatNum(cleanMax)}`;
    return 'N/A';
  };

  const filteredCompanySuggestions = companySuggestions.filter(c =>
    c.toLowerCase().includes(formData.company.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-primary flex items-center gap-2">
            <Sparkles className="text-secondary" size={28} />
            Application Tracker
          </h1>
          <p className="text-xs mt-1 text-slate-500 font-bold tracking-wider">
            Manage all your applications, internal and external jobs from LinkedIn, company career portals & referrals
          </p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <button
            onClick={async () => {
              const toastId = toast.loading('Preparing Excel CSV export...');
              try {
                await candidateApi.exportTrackedApplications();
                toast.success('Excel CSV downloaded successfully!', { id: toastId });
              } catch (err: any) {
                toast.error(err.message || 'Failed to export applications', { id: toastId });
              }
            }}
            className="flex flex-1 md:flex-none items-center justify-center gap-2 px-5 py-3 bg-white border border-slate-200 text-slate-700 hover:text-emerald-600 hover:border-emerald-200 font-bold rounded-xl hover:scale-105 active:scale-95 transition-all shadow-sm"
            title="Export applications to Excel CSV"
          >
            <FileSpreadsheet size={18} className="text-emerald-600" />
            Export <span className='hidden md:block'>Excel</span>
          </button>
          <button
            onClick={() => handleOpenModal()}
            className="flex flex-1 md:flex-none items-center justify-center gap-2 px-6 py-3 bg-secondary text-white font-bold rounded-xl hover:scale-105 active:scale-95 transition-all shadow-lg shadow-blue-500/20"
          >
            <Plus size={20} />
            Add <span className='hidden md:block'>Application</span>
          </button>
        </div>
      </div>

      {/* Smart Dashboard Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-1">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Applications</p>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl md:text-3xl font-black text-primary">{stats?.total_applications ?? 0}</span>
            <Briefcase size={20} className="text-blue-500/40" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-1">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Interviews</p>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl md:text-3xl font-black text-amber-500">{stats?.interviews ?? 0}</span>
            <Clock size={20} className="text-amber-500/40" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-1">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Offers Received</p>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl md:text-3xl font-black text-emerald-600">{stats?.offers ?? 0}</span>
            <Award size={20} className="text-emerald-500/40" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-1">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Rejections</p>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl md:text-3xl font-black text-rose-500">{stats?.rejections ?? 0}</span>
            <XCircle size={20} className="text-rose-500/40" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-600 to-indigo-700 text-white p-5 rounded-2xl shadow-md space-y-1">
          <p className="text-[10px] font-black text-white/70 uppercase tracking-widest">Response Rate</p>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl md:text-3xl font-black">{stats?.response_rate ?? 0}%</span>
            <TrendingUp size={20} className="text-white/40" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-600 to-indigo-800 text-white p-5 rounded-2xl shadow-md space-y-1">
          <p className="text-[10px] font-black text-white/70 uppercase tracking-widest">Interview Rate</p>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl md:text-3xl font-black">{stats?.interview_rate ?? 0}%</span>
            <Sparkles size={20} className="text-white/40" />
          </div>
        </div>
      </div>

      {/* Control Bar: Filters, Search & View Toggle */}
      <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-1 items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Search position or company..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:border-secondary transition-all"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-secondary"
            >
              <option value="all">All Statuses</option>
              {STATUSES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>

            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-secondary"
            >
              <option value="all">All Sources</option>
              {SOURCES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl shrink-0 self-end md:self-auto">
          <button
            onClick={() => setViewMode('table')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${viewMode === 'table' ? 'bg-white text-primary shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
          >
            <ListIcon size={16} />
            List
          </button>
          <button
            onClick={() => setViewMode('board')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${viewMode === 'board' ? 'bg-white text-primary shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
          >
            <LayoutGrid size={16} />
            Board
          </button>
        </div>
      </div>

      {/* Applications View */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-44 bg-white rounded-3xl border border-slate-100 animate-pulse" />
          ))}
        </div>
      ) : applications.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-100 p-16 text-center space-y-4 shadow-sm">
          <div className="w-16 h-16 bg-blue-50 text-secondary rounded-full flex items-center justify-center mx-auto">
            <Building2 size={32} />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-900">No applications tracked yet</h3>
            <p className="text-slate-400 text-xs font-medium mt-1">Add applications you've submitted across LinkedIn, company sites, or referrals to track your pipeline.</p>
          </div>
          <button
            onClick={() => handleOpenModal()}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-secondary text-white font-bold rounded-xl hover:scale-105 transition-all shadow-md"
          >
            <Plus size={18} />
            Add Application
          </button>
        </div>
      ) : viewMode === 'table' ? (
        /* TABLE VIEW */
        <div className="bg-white rounded-3xl border border-slate-100 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-black uppercase tracking-wider text-slate-400">
                  <th className="py-4 px-6">Company & Position</th>
                  <th className="py-4 px-4">Applied Date</th>
                  <th className="py-4 px-4">Source</th>
                  <th className="py-4 px-4">Salary Range</th>
                  <th className="py-4 px-4">Status</th>
                  <th className="py-4 px-4">Follow-up</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-xs font-bold text-slate-700">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="py-4 px-6">
                      <div>
                        <p className="font-black text-primary group-hover:text-secondary transition-colors text-sm">{app.position}</p>
                        <p className="text-xs font-bold text-slate-400">{app.company}</p>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-slate-500 whitespace-nowrap">
                      {new Date(app.application_date).toLocaleDateString()}
                    </td>
                    <td className="py-4 px-4">
                      <span className="px-2.5 py-1 bg-slate-100 rounded-lg text-[11px] font-bold text-slate-600">
                        {getSourceLabel(app.source)}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-slate-600 whitespace-nowrap">
                      {formatSalary(app.salary_min, app.salary_max, app.salary_currency)}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      {getStatusBadge(app.status)}
                    </td>
                    <td className="py-4 px-4 text-slate-500 whitespace-nowrap">
                      {app.follow_up_date ? (
                        <span className="flex items-center gap-1 text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md text-[11px] border border-amber-100">
                          <Clock size={12} />
                          {new Date(app.follow_up_date).toLocaleDateString()}
                        </span>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>
                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleOpenModal(app)}
                          className="p-2 rounded-xl text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-all"
                          title="Edit"
                        >
                          <Edit3 size={16} />
                        </button>
                        <button
                          onClick={() => setDeleteId(app.id)}
                          className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition-all"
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
        </div>
      ) : (
        /* BOARD / KANBAN VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 overflow-x-auto pb-4">
          {STATUSES.map((status) => {
            const statusApps = applications.filter(a => a.status === status.id);
            return (
              <div key={status.id} className="bg-slate-50/70 p-4 rounded-3xl border border-slate-100 space-y-4 min-w-[280px]">
                <div className="flex items-center justify-between px-1">
                  <span className={`px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider border ${status.color}`}>
                    {status.label}
                  </span>
                  <span className="text-xs font-black text-slate-400">{statusApps.length}</span>
                </div>

                <div className="space-y-3">
                  {statusApps.map((app) => (
                    <div
                      key={app.id}
                      className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all space-y-3 group"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-black text-primary group-hover:text-secondary transition-colors text-sm">{app.position}</h4>
                          <p className="text-xs font-bold text-slate-400 mt-0.5">{app.company}</p>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => handleOpenModal(app)} className="p-1 text-slate-400 hover:text-blue-600">
                            <Edit3 size={14} />
                          </button>
                          <button onClick={() => setDeleteId(app.id)} className="p-1 text-slate-400 hover:text-red-600">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      <div className="text-[11px] font-bold text-slate-500 flex items-center justify-between border-t border-slate-50 pt-2">
                        <span>{getSourceLabel(app.source)}</span>
                        <span>{formatSalary(app.salary_min, app.salary_max, app.salary_currency)}</span>
                      </div>
                    </div>
                  ))}
                  {statusApps.length === 0 && (
                    <div className="py-8 text-center border border-dashed border-slate-200 rounded-2xl text-slate-300 text-xs font-medium">
                      Empty stage
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ADD / EDIT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 py-6">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="relative bg-white rounded-3xl p-6 md:p-8 max-w-lg w-full shadow-2xl animate-in zoom-in-95 duration-200 border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
              <h3 className="text-xl font-black text-primary tracking-tight">
                {editingApp ? 'Edit Tracked Application' : 'Add New Application'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Company with Smart Autocomplete */}
              <div className="relative" ref={companyInputRef}>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1">Company Name *</label>
                <input
                  type="text"
                  placeholder="Enter company name e.g. Google, Stripe, Acme Corp"
                  value={formData.company}
                  onChange={(e) => {
                    setFormData({ ...formData, company: e.target.value });
                    setShowCompanyDropdown(true);
                  }}
                  onFocus={() => setShowCompanyDropdown(true)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:border-secondary"
                  required
                />

                {showCompanyDropdown && filteredCompanySuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-100 rounded-2xl shadow-xl z-50 max-h-48 overflow-y-auto divide-y divide-slate-50">
                    <div className="px-3 py-1.5 text-[10px] font-black uppercase text-slate-400 tracking-wider bg-slate-50/50">Suggested Companies</div>
                    {filteredCompanySuggestions.map((comp, idx) => (
                      <div
                        key={idx}
                        onClick={() => {
                          setFormData({ ...formData, company: comp });
                          setShowCompanyDropdown(false);
                        }}
                        className="px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-600 cursor-pointer transition-colors flex items-center gap-2"
                      >
                        <Building2 size={16} className="text-slate-400" />
                        {comp}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Position */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1">Position Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Senior Frontend Engineer"
                  value={formData.position}
                  onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:border-secondary"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Application Date */}
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1">Application Date *</label>
                  <input
                    type="date"
                    value={formData.application_date}
                    onChange={(e) => setFormData({ ...formData, application_date: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:border-secondary"
                    required
                  />
                </div>

                {/* Source */}
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1">Application Source *</label>
                  <select
                    value={formData.source}
                    onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:border-secondary"
                  >
                    {SOURCES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                </div>
              </div>

              {/* Status */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1">Current Status *</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:border-secondary font-bold"
                >
                  {STATUSES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </div>

              {/* Salary Range */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1">Salary Range (Annual)</label>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={formData.salary_currency}
                    onChange={(e) => setFormData({ ...formData, salary_currency: e.target.value })}
                    className="px-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:border-secondary"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                  <input
                    type="number"
                    placeholder="Min (e.g. 80000)"
                    value={formData.salary_min}
                    onChange={(e) => setFormData({ ...formData, salary_min: e.target.value })}
                    className="px-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:border-secondary"
                  />
                  <input
                    type="number"
                    placeholder="Max (e.g. 110000)"
                    value={formData.salary_max}
                    onChange={(e) => setFormData({ ...formData, salary_max: e.target.value })}
                    className="px-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:border-secondary"
                  />
                </div>
              </div>

              {/* Follow Up Date */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1">Reminder / Follow-Up Date</label>
                <input
                  type="date"
                  value={formData.follow_up_date}
                  onChange={(e) => setFormData({ ...formData, follow_up_date: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:border-secondary"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1">Notes & Next Steps</label>
                <textarea
                  rows={3}
                  placeholder="Recruiter contact, interview prep notes, links, referral names..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:border-secondary"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all text-xs uppercase tracking-wider"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 bg-secondary text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50 text-xs uppercase tracking-wider"
                >
                  {submitting ? 'Saving...' : editingApp ? 'Save Changes' : 'Track Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 py-2">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setDeleteId(null)} />
          <div className="relative bg-white rounded-3xl px-8 py-6 max-w-sm w-full shadow-2xl animate-in zoom-in-95 duration-200 border border-slate-100">
            <div className="w-12 h-12 bg-red-50 rounded-xl flex items-center justify-center mb-3">
              <AlertCircle size={20} className="text-red-500" />
            </div>
            <h3 className="text-xl font-black text-slate-900 tracking-tight">Delete Application?</h3>
            <p className="text-slate-500 text-sm mt-2 leading-relaxed font-medium">
              Are you sure you want to remove this application from your tracker?
            </p>
            <div className="grid grid-cols-2 gap-4 mt-5">
              <button
                onClick={() => setDeleteId(null)}
                className="py-3 px-6 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all text-xs uppercase tracking-widest"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="py-3 px-6 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-500/20 text-xs uppercase tracking-widest"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
