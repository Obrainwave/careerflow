'use client';

import React, { useState, useEffect } from 'react';
import {
  Briefcase,
  Search,
  Mail,
  CheckCircle2,
  XCircle,
  Edit3,
  Trash2,
  Loader2,
  Lock,
  Unlock,
  AlertTriangle,
  Ban,
  Eye,
  MapPin,
  FileText
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';
import EmployerDrawer from './EmployerDrawer';
import { getImageUrl } from '@/lib/util';
import { CURRENCIES } from '@/app/constants/currencies';

export interface Employer {
  id: number;
  name: string;
  email: string;
  account: number;
  email_verified_at: string | null;
  suspended_at: string | null;
  created_at: string;
  is_auto_generated?: boolean;
  location?: string;
  avatar?: string | null;
  settings?: any;
  company?: {
    name?: string;
    logo?: string;
    website?: string;
    contact_email?: string;
    contact_phone?: string;
    description?: string;
    job_postings_count?: number;
    total_jobs_count?: number;
    active_jobs_count?: number;
    last_date_posted?: string | null;
    active_subscription?: {
      end_date?: string;
      pricing_plan?: {
        name: string;
      };
    };
  };
}

export default function AdminEmployersPage() {
  const [employers, setEmployers] = useState<Employer[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ q: '', page: 1 });
  const [meta, setMeta] = useState<any>(null);

  const [editingUser, setEditingUser] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [pricingPlans, setPricingPlans] = useState<any[]>([]);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [viewingUser, setViewingUser] = useState<Employer | null>(null);

  const [companyQuery, setCompanyQuery] = useState('');
  const [companyResults, setCompanyResults] = useState<any[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<any | null>(null);
  const [isSearchingCompany, setIsSearchingCompany] = useState(false);
  const [sendEmail, setSendEmail] = useState(false);

  const fetchEmployers = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getEmployers(filters);
      setEmployers(data.data);
      setMeta(data);
    } catch (err) {
      toast.error('Failed to load employers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployers();
  }, [filters]);

  useEffect(() => {
    adminApi.getPricingPlans().then((res: any) => setPricingPlans(res.data || res)).catch(() => { });
  }, []);

  useEffect(() => {
    if (!companyQuery || selectedCompany) {
      setCompanyResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setIsSearchingCompany(true);
      try {
        const res = await adminApi.searchCompanies(companyQuery);
        setCompanyResults(res || []);
      } catch (err) {
        console.error(err);
      } finally {
        setIsSearchingCompany(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [companyQuery, selectedCompany]);

  const handleToggleVerification = async (id: number) => {
    try {
      await adminApi.toggleEmployerVerification(id);
      toast.success('Verification status updated');
      fetchEmployers();
    } catch (err) {
      toast.error('Action failed');
    }
  };

  const handleToggleSuspension = async (id: number) => {
    try {
      await adminApi.toggleEmployerSuspension(id);
      toast.success('Employer suspension status updated');
      fetchEmployers();
    } catch (err: any) {
      toast.error(err.message || 'Action failed');
    }
  };

  const handleDeleteEmployer = (id: number) => {
    setDeleteConfirmId(id);
  };

  const performDelete = async () => {
    if (!deleteConfirmId) return;
    setIsDeleting(true);
    try {
      await adminApi.deleteEmployer(deleteConfirmId);
      toast.success('Employer deleted');
      setDeleteConfirmId(null);
      fetchEmployers();
    } catch (err) {
      toast.error('Delete failed');
    } finally {
      setIsDeleting(false);
    }
  };

  const openCreateModal = () => {
    setEditingUser({
      name: '',
      email: '',
      password: '',
      company_name: '',
      phone: '',
      website: '',
      currency: 'USD',
      pricing_plan_id: '',
      duration_days: ''
    });
    setSelectedCompany(null);
    setCompanyQuery('');
    setSendEmail(false);
    setModalMode('create');
    setIsModalOpen(true);
  };

  const openEditModal = (user: any) => {
    setEditingUser({
      id: user.id,
      name: user.name,
      email: user.email,
      password: '',
      company_name: user.company?.name || '',
      phone: user.company?.contact_phone || user.phone || '',
      website: user.company?.website || '',
      currency: user.settings?.currency || 'USD',
      pricing_plan_id: user.company?.active_subscription?.pricing_plan_id || '',
      duration_days: ''
    });
    setModalMode('edit');
    setIsModalOpen(true);
  };

  const handleSaveEmployer = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      if (modalMode === 'create') {
        const payload = { ...editingUser };
        if (!selectedCompany && !payload.company_name) {
          toast.error("Company name is required if no company is selected");
          setIsSaving(false);
          return;
        }
        if (selectedCompany) {
          payload.company_id = selectedCompany.id;
        }
        if (sendEmail) {
          payload.send_email = 1;
        }
        await adminApi.createEmployer(payload);
        toast.success('Employer created successfully');
      } else {
        await adminApi.updateEmployer(editingUser.id, editingUser);
        toast.success('Employer updated successfully');
      }
      setIsModalOpen(false);
      fetchEmployers();
    } catch (err: any) {
      toast.error(err.message || 'Action failed');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-[#071275] tracking-tight flex items-center gap-3">
            <Briefcase size={32} className="text-blue-600" />
            Employer Management
          </h1>
          <p className="text-slate-500 font-medium mt-1">Monitor, verify, and manage employer accounts.</p>
        </div>
        <button
          onClick={openCreateModal}
          className="bg-[#1a45d0] text-white px-5 py-3 rounded-xl font-black uppercase tracking-widest text-xs shadow-lg shadow-blue-500/20 hover:bg-[#071275] transition-all"
        >
          + Create Employer
        </button>
      </div>
      {/* Stats Cards */}
      {meta?.stats && (() => {
        const total = meta.stats.total ?? 0;
        const verified = meta.stats.verified ?? 0;
        const notVerified = meta.stats.not_verified ?? 0;
        const withJobs = meta.stats.with_jobs ?? 0;

        const cards = [
          {
            label: 'Total Employers',
            value: loading ? '—' : total,
            icon: <Briefcase size={20} />,
            gradient: 'from-blue-500 to-indigo-600',
            bg: 'bg-blue-50',
            text: 'text-blue-600',
            border: 'border-blue-100',
            sub: meta?.last_page > 1 ? `Across ${meta.last_page} pages` : 'All employers',
          },
          {
            label: 'Verified',
            value: loading ? '—' : verified,
            icon: <CheckCircle2 size={20} />,
            gradient: 'from-emerald-500 to-teal-600',
            bg: 'bg-emerald-50',
            text: 'text-emerald-600',
            border: 'border-emerald-100',
            sub: 'Email verified users',
          },
          {
            label: 'Not Verified',
            value: loading ? '—' : notVerified,
            icon: <XCircle size={20} />,
            gradient: 'from-amber-400 to-orange-500',
            bg: 'bg-amber-50',
            text: 'text-amber-600',
            border: 'border-amber-100',
            sub: 'Pending verification',
          },
          {
            label: 'Has Jobs',
            value: loading ? '—' : withJobs,
            icon: <FileText size={20} />,
            gradient: 'from-violet-500 to-purple-600',
            bg: 'bg-violet-50',
            text: 'text-violet-600',
            border: 'border-violet-100',
            sub: 'Active job posters',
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
      {/* Filters Bar */}
      <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-100 flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Search by name or email..."
            className="w-full pl-12 pr-4 py-3 bg-slate-50 rounded-2xl border-none outline-none focus:ring-2 focus:ring-blue-500/20 text-sm font-medium"
            value={filters.q}
            onChange={e => setFilters({ ...filters, q: e.target.value, page: 1 })}
          />
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setFilters({ q: '', page: 1 })}
            className="p-3 text-slate-400 hover:text-red-500 transition-colors"
            title="Clear filters"
          >
            <XCircle size={20} />
          </button>
        </div>
      </div>

      {/* Employers Table */}
      <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100">
                <th className="px-8 py-5 text-[11px] font-black uppercase tracking-widest text-slate-400">Employer</th>
                <th className="px-8 py-5 text-[11px] font-black uppercase tracking-widest text-slate-400">Status</th>
                <th className="px-8 py-5 text-[11px] font-black uppercase tracking-widest text-slate-400">Location</th>
                <th className="px-8 py-5 text-[11px] font-black uppercase tracking-widest text-slate-400">Jobs</th>
                <th className="px-8 py-5 text-[11px] font-black uppercase tracking-widest text-slate-400">Joined</th>
                <th className="px-8 py-5 text-[11px] font-black uppercase tracking-widest text-slate-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={7} className="px-8 py-6 h-20 bg-slate-50/20" />
                  </tr>
                ))
              ) : employers.length > 0 ? (
                employers.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        {user.avatar ? (
                          <img src={getImageUrl(user.avatar)} alt={user.name} className="w-10 h-10 rounded-xl object-cover" />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-[#071275]/5 text-[#071275] flex items-center justify-center font-black">
                            {user.name.charAt(0)}
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-[#071275]">{user.name}</p>
                            {user.is_auto_generated && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-purple-100 text-purple-600 border border-purple-200">
                                Auto Gen
                              </span>
                            )}
                          </div>
                          {user.company?.name && (
                            <p className="text-xs text-blue-600 font-bold flex items-center gap-1.5 mt-0.5">
                              <Briefcase size={12} /> {user.company.name}
                            </p>
                          )}
                          <p className="text-xs text-slate-400 font-medium flex items-center gap-1.5 mt-0.5">
                            <Mail size={12} /> {user.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex flex-col gap-1.5">
                        {user.suspended_at ? (
                          <span className="flex items-center gap-1.5 text-xs font-bold text-red-500">
                            <AlertTriangle size={14} /> Suspended
                          </span>
                        ) : user.email_verified_at ? (
                          <span className="flex items-center gap-1.5 text-xs font-bold text-green-500">
                            <CheckCircle2 size={14} /> Verified
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5 text-xs font-bold text-amber-500">
                            <XCircle size={14} /> Pending
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <p className="text-sm font-bold text-slate-600 flex items-center gap-2">
                        {user.location ? (
                          <>
                            <MapPin size={14} className="text-slate-400" />
                            {user.location}
                          </>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </p>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-600 text-xs font-black">
                          {user.company?.total_jobs_count || 0}
                        </span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <p className="text-xs font-bold text-slate-500">
                        {new Date(user.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setViewingUser(user)}
                          className="p-2 text-slate-400 hover:text-[#071275] hover:bg-slate-100 rounded-lg transition-all"
                          title="View details"
                        >
                          <Eye size={18} />
                        </button>
                        <button
                          onClick={() => handleToggleSuspension(user.id)}
                          className={`p-2 rounded-lg transition-all ${user.suspended_at ? 'text-green-500 hover:bg-green-50' : 'text-red-500 hover:bg-red-50'}`}
                          title={user.suspended_at ? 'Unsuspend employer' : 'Suspend employer'}
                        >
                          <Ban size={18} />
                        </button>
                        <button
                          onClick={() => handleToggleVerification(user.id)}
                          className={`p-2 rounded-lg transition-all ${user.email_verified_at ? 'text-amber-500 hover:bg-amber-50' : 'text-green-500 hover:bg-green-50'}`}
                          title={user.email_verified_at ? 'Unverify employer' : 'Verify employer'}
                        >
                          {user.email_verified_at ? <Lock size={18} /> : <Unlock size={18} />}
                        </button>
                        <button
                          onClick={() => openEditModal(user)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                          title="Edit employer"
                        >
                          <Edit3 size={18} />
                        </button>
                        <button
                          onClick={() => handleDeleteEmployer(user.id)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-all"
                          title="Delete employer"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-8 py-20 text-center">
                    <div className="flex flex-col items-center gap-3 text-slate-400">
                      <Briefcase size={48} className="opacity-20" />
                      <p className="text-sm font-bold">No employers found</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {meta && meta.last_page > 1 && (
          <div className="px-8 py-6 border-t border-slate-100 flex items-center justify-between">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
              Page {meta.current_page} of {meta.last_page}
            </p>
            <div className="flex gap-2">
              <button
                disabled={meta.current_page === 1}
                onClick={() => setFilters({ ...filters, page: meta.current_page - 1 })}
                className="px-4 py-2 bg-slate-50 rounded-xl text-xs font-black uppercase tracking-widest text-[#071275] disabled:opacity-30"
              >
                Prev
              </button>
              <button
                disabled={meta.current_page === meta.last_page}
                onClick={() => setFilters({ ...filters, page: meta.current_page + 1 })}
                className="px-4 py-2 bg-[#071275] rounded-xl text-xs font-black uppercase tracking-widest text-white disabled:opacity-30 shadow-lg shadow-blue-500/10"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {isModalOpen && editingUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="relative bg-white w-full h-full max-w-2xl rounded-2xl shadow-2xl px-10 py-6 animate-in zoom-in-95 duration-200">
            <h2 className="text-2xl font-black text-primary mb-6">
              {modalMode === 'create' ? 'Create Employer' : 'Edit Employer'}
            </h2>
            <form onSubmit={handleSaveEmployer} className="space-y-6 max-h-[70vh] overflow-y-auto px-2 -mx-2">
              {modalMode === 'create' && (
                <div className="mb-6 space-y-4 p-5 bg-blue-50/50 border border-blue-100 rounded-2xl">
                  <div className="space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">
                      Link Existing Company
                    </label>
                    {!selectedCompany ? (
                      <div className="relative">
                        <div className="relative">
                          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            value={companyQuery}
                            onChange={(e) => setCompanyQuery(e.target.value)}
                            placeholder="Search existing companies by name..."
                            className="w-full h-12 pl-12 pr-5 rounded-xl border-2 border-transparent outline-none font-medium text-sm text-slate-900 focus:border-blue-200 bg-white shadow-sm transition-all"
                          />
                          {isSearchingCompany && (
                            <Loader2 size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 animate-spin" />
                          )}
                        </div>
                        {companyResults.length > 0 && (
                          <div className="absolute z-10 w-full mt-2 bg-white rounded-xl shadow-xl border border-slate-100 max-h-60 overflow-y-auto">
                            {companyResults.map(comp => {
                              const isLinked = !!comp.user_id;
                              return (
                                <div
                                  key={comp.id}
                                  onClick={() => {
                                    if (isLinked) return;
                                    setSelectedCompany(comp);
                                    setCompanyQuery('');
                                    setCompanyResults([]);
                                  }}
                                  className={`p-3 flex items-center gap-3 border-b border-slate-100 last:border-0 ${isLinked ? 'opacity-60 cursor-not-allowed bg-slate-50' : 'cursor-pointer hover:bg-slate-50'}`}
                                >
                                  {comp.logo ? (
                                    <img src={getImageUrl(comp.logo)} className="w-8 h-8 rounded-lg object-contain" />
                                  ) : (
                                    <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                                      {comp.name.charAt(0)}
                                    </div>
                                  )}
                                  <div className="flex-1">
                                    <p className="text-sm font-bold text-slate-800">{comp.name}</p>
                                    <p className="text-xs text-slate-500">{comp.website || 'No website'}</p>
                                  </div>
                                  {isLinked && (
                                    <span className="text-[10px] bg-amber-100 text-amber-700 font-bold px-2 py-1 rounded-md shrink-0">Already linked</span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center justify-between p-3 bg-white border border-blue-200 rounded-xl shadow-sm">
                        <div className="flex items-center gap-3">
                          {selectedCompany.logo ? (
                            <img src={getImageUrl(selectedCompany.logo)} className="w-10 h-10 rounded-lg object-contain" />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-lg">
                              {selectedCompany.name.charAt(0)}
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-bold text-slate-800">{selectedCompany.name}</p>
                            <p className="text-xs text-slate-500">{selectedCompany.website || 'No website'}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedCompany(null)}
                          className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <XCircle size={18} />
                        </button>
                      </div>
                    )}
                  </div>

                  {!selectedCompany && (
                    <div className="text-xs font-medium text-slate-500 bg-white p-4 rounded-xl border border-slate-100">
                      <span className="block font-bold text-slate-700 mb-1">Auto-create company</span>
                      If no company is selected, a new company will be created for this employer. <br/>
                      <span className="text-blue-600 font-bold">Company Name is required.</span>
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-500 ml-1">Full Name *</label>
                  <input
                    type="text"
                    className="w-full px-5 py-2.5 bg-slate-50 rounded-xl outline-none focus:ring-1 focus:ring-blue-500/20"
                    value={editingUser.name || ''}
                    onChange={e => setEditingUser({ ...editingUser, name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-500 ml-1">Email Address *</label>
                  <input
                    type="email"
                    className="w-full px-5 py-2.5 bg-slate-50 rounded-xl outline-none focus:ring-1 focus:ring-blue-500/20"
                    value={editingUser.email || ''}
                    onChange={e => setEditingUser({ ...editingUser, email: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-500 ml-1">Company Name {modalMode === 'create' && !selectedCompany && <span className="text-red-500">*</span>}</label>
                  <input
                    type="text"
                    className="w-full px-5 py-2.5 bg-slate-50 rounded-xl outline-none focus:ring-1 focus:ring-blue-500/20"
                    value={editingUser.company_name || ''}
                    onChange={e => setEditingUser({ ...editingUser, company_name: e.target.value })}
                    required={modalMode === 'create' && !selectedCompany}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-500 ml-1">Phone</label>
                  <input
                    type="text"
                    className="w-full px-5 py-2.5 bg-slate-50 rounded-xl outline-none focus:ring-1 focus:ring-blue-500/20"
                    value={editingUser.phone || ''}
                    onChange={e => setEditingUser({ ...editingUser, phone: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-500 ml-1">Website</label>
                  <input
                    type="url"
                    className="w-full px-5 py-2.5 bg-slate-50 rounded-xl outline-none focus:ring-1 focus:ring-blue-500/20"
                    value={editingUser.website || ''}
                    onChange={e => setEditingUser({ ...editingUser, website: e.target.value })}
                    placeholder="https://"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-500 ml-1">Currency</label>
                  <select
                    className="w-full px-5 py-2.5 bg-slate-50 rounded-xl outline-none focus:ring-1 focus:ring-blue-500/20"
                    value={editingUser.currency || ''}
                    onChange={e => setEditingUser({ ...editingUser, currency: e.target.value })}
                  >
                    <option value="USD">USD ($)</option>
                    <option value="NGN">NGN (₦)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="CAD">CAD ($)</option>
                    <option value="AUD">AUD ($)</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-500 ml-1">Pricing Plan</label>
                  <select
                    className="w-full px-5 py-2.5 bg-slate-50 rounded-xl outline-none focus:ring-1 focus:ring-blue-500/20"
                    value={editingUser.pricing_plan_id}
                    onChange={e => setEditingUser({ ...editingUser, pricing_plan_id: e.target.value })}
                  >
                    <option value="">-- No Plan Change --</option>
                    {(pricingPlans || []).map(plan => (
                      <option key={plan.id} value={plan.id}>{plan.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-500 ml-1">Custom Period (Days)</label>
                  <input
                    type="number"
                    min="1"
                    className="w-full px-5 py-2.5 bg-slate-50 rounded-xl outline-none focus:ring-1 focus:ring-blue-500/20"
                    value={editingUser.duration_days}
                    onChange={e => setEditingUser({ ...editingUser, duration_days: e.target.value })}
                    placeholder="Defaults to Plan Duration"
                  />
                </div>

                <div className="space-y-2 md:col-span-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-500 ml-1">
                    {modalMode === 'create' ? 'Password *' : 'New Password (Optional)'}
                  </label>
                  <input
                    type="text"
                    className="w-full px-5 py-2.5 bg-slate-50 rounded-xl outline-none focus:ring-1 focus:ring-blue-500/20"
                    value={editingUser.password}
                    onChange={e => setEditingUser({ ...editingUser, password: e.target.value })}
                    required={modalMode === 'create'}
                    placeholder={modalMode === 'create' ? "Set temporary password" : "Leave blank to keep unchanged"}
                  />
                </div>
              </div>

              <div className="pt-4 flex gap-4 sticky bottom-0 bg-white pb-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl font-black uppercase tracking-widest text-xs hover:bg-slate-200 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 py-3 bg-secondary text-white rounded-xl font-black uppercase tracking-widest text-xs shadow-xl shadow-blue-500/20 hover:bg-[#071275] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSaving && <Loader2 className="animate-spin" size={16} />}
                  {modalMode === 'create' ? (isSaving ? 'Creating...' : 'Create Employer') : (isSaving ? 'Saving...' : 'Save Changes')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setDeleteConfirmId(null)} />
          <div className="relative bg-white w-full max-w-sm rounded-[2.5rem] shadow-2xl p-10 animate-in zoom-in-95 duration-200 text-center">
            <div className="w-20 h-20 rounded-3xl bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-6">
              <Trash2 size={40} />
            </div>
            <h2 className="text-2xl font-black text-[#071275] mb-2">Are you sure?</h2>
            <p className="text-slate-500 font-medium mb-8">
              This action will permanently delete the employer account and all associated data. This cannot be undone.
            </p>
            <div className="flex gap-4">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-slate-200 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={performDelete}
                disabled={isDeleting}
                className="flex-1 py-4 bg-red-500 text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-red-500/20 hover:bg-red-600 transition-all disabled:opacity-50"
              >
                {isDeleting ? <Loader2 className="animate-spin mx-auto" size={18} /> : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Drawer */}
      {viewingUser && (
        <EmployerDrawer
          viewingUser={viewingUser}
          onClose={() => setViewingUser(null)}
          onEdit={() => { setViewingUser(null); setEditingUser(viewingUser); setIsModalOpen(true); }}
        />
      )}
    </div>
  );
}
