'use client';

import React, { useState, useEffect } from 'react';
import { adminApi } from '@/lib/api';
import {
  Building2,
  Plus,
  Search,
  Edit2,
  Trash2,
  Globe,
  ExternalLink,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Loader2
} from 'lucide-react';
import AdminCompanyDrawer from './AdminCompanyDrawer';
import toast from 'react-hot-toast';
import { getImageUrl } from '@/lib/util';

export default function AdminCompaniesPage() {
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<any | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    fetchCompanies();
  }, [page, debouncedSearch]);

  const fetchCompanies = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getAdminCompanies({ page, q: debouncedSearch });
      setCompanies(data.data);
      setMeta(data);
    } catch (error) {
      console.error('Failed to fetch companies:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this company? All associated jobs may be affected.')) return;
    try {
      await adminApi.deleteCompany(id);
      toast.success('Company deleted');
      fetchCompanies();
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete');
    }
  };

  const handleOpenDrawer = (company: any | null = null) => {
    setEditingCompany(company);
    setIsDrawerOpen(true);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-primary">Companies</h1>
          <p className="text-xs mt-1 text-slate-500 font-bold uppercase tracking-widest">Manage partner companies and their profiles.</p>
        </div>
        <button
          onClick={() => handleOpenDrawer()}
          className="flex items-center gap-2 px-6 py-2 bg-secondary text-white font-bold rounded-xl shadow-lg hover:scale-105 active:scale-95 transition-all"
        >
          <Plus size={18} />
          <span>Add Company</span>
        </button>
      </div>

      {/* Main Table Card */}
      <div className="rounded-3xl border border-gray-200 shadow-sm overflow-hidden bg-white">
        <div className="p-6 border-b border-gray-100 bg-slate-50/50">
          <div className="relative group max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors" size={18} />
            <input
              type="text"
              placeholder="Search by name or website..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full h-12 pl-12 pr-6 rounded-2xl bg-white border border-gray-200 focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none text-sm font-bold text-slate-900 transition-all"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/30 border-b border-gray-100">
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Company</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Active Jobs</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center text-nowrap">Website</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={4} className="px-8 py-10">
                      <div className="h-12 bg-slate-50 rounded-2xl w-full" />
                    </td>
                  </tr>
                ))
              ) : companies.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-8 py-20 text-center">
                    <div className="w-16 h-16 bg-slate-50 rounded-3xl flex items-center justify-center mx-auto mb-4">
                      <Building2 size={24} className="text-slate-300" />
                    </div>
                    <p className="text-slate-400 font-bold italic">No companies found.</p>
                  </td>
                </tr>
              ) : (
                companies.map((comp) => (
                  <tr key={comp.id} className="group hover:bg-slate-50/80 transition-colors">
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center border border-gray-100 shadow-sm overflow-hidden shrink-0 group-hover:scale-110 transition-transform">
                          {comp.logo ? (
                            <img src={getImageUrl(comp.logo)} alt={comp.name} className="w-full h-full object-contain p-1" />
                          ) : (
                            <Building2 className="text-blue-600" size={20} />
                          )}
                        </div>
                        <div>
                          <span className="font-bold text-slate-900 block">{comp.name}</span>
                          {comp.user ? (
                            <span className="text-[10px] font-black text-slate-400 tracking-widest uppercase">
                              <span className="text-slate-600">{comp.user.name}</span> • <span className="lowercase">{comp.user.email}</span>
                            </span>
                          ) : (
                            <span className="text-[10px] font-black text-slate-400 tracking-widest uppercase">Unassigned</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5 text-center">
                      <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-xl text-[10px] font-black uppercase tracking-widest">
                        <Briefcase size={14} />
                        {comp.job_postings_count || 0} Jobs
                      </div>
                    </td>
                    <td className="px-8 py-5 text-center">
                      {comp.website ? (
                        <a
                          href={comp.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-slate-50 text-slate-400 hover:text-blue-600 transition-all"
                        >
                          <Globe size={18} />
                          <ExternalLink size={12} />
                        </a>
                      ) : (
                        <span className="text-slate-200">—</span>
                      )}
                    </td>
                    <td className="px-8 py-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleOpenDrawer(comp)}
                          className="p-2.5 rounded-xl bg-white border border-gray-100 text-slate-400 hover:text-blue-600 hover:shadow-md transition-all"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(comp.id)}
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
              Showing <span className="text-slate-900">{companies.length}</span> of <span className="text-slate-900">{meta.total}</span> companies
            </p>
            <div className="flex items-center gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
                className="p-2 rounded-xl border border-gray-200 bg-white disabled:opacity-50 transition-all hover:bg-slate-50"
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
                className="p-2 rounded-xl border border-gray-200 bg-white disabled:opacity-50 transition-all hover:bg-slate-50"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>

      <AdminCompanyDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onSuccess={fetchCompanies}
        company={editingCompany}
      />
    </div>
  );
}
