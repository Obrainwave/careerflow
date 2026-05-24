'use client';

import React, { useState, useEffect } from 'react';
import { 
  Shield, 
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
  Plus
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';

interface Admin {
  id: number;
  name: string;
  email: string;
  account: number;
  email_verified_at: string | null;
  suspended_at: string | null;
  created_at: string;
}

export default function AdminAdminsPage() {
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ q: '', page: 1 });
  const [meta, setMeta] = useState<any>(null);
  
  const [editingAdmin, setEditingAdmin] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchAdmins = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getAdmins(filters);
      setAdmins(data.data);
      setMeta(data);
    } catch (err) {
      toast.error('Failed to load admins');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, [filters]);

  const handleToggleVerification = async (id: number) => {
    try {
      await adminApi.toggleAdminVerification(id);
      toast.success('Verification status updated');
      fetchAdmins();
    } catch (err) {
      toast.error('Action failed');
    }
  };

  const handleToggleSuspension = async (id: number) => {
    try {
      await adminApi.toggleAdminSuspension(id);
      toast.success('Admin suspension status updated');
      fetchAdmins();
    } catch (err: any) {
      toast.error(err.message || 'Action failed');
    }
  };

  const handleDeleteAdmin = (id: number) => {
    setDeleteConfirmId(id);
  };

  const performDelete = async () => {
    if (!deleteConfirmId) return;
    setIsDeleting(true);
    try {
      await adminApi.deleteAdmin(deleteConfirmId);
      toast.success('Admin deleted');
      setDeleteConfirmId(null);
      fetchAdmins();
    } catch (err: any) {
      toast.error(err.message || 'Delete failed');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSaveAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (editingAdmin.id) {
        await adminApi.updateAdmin(editingAdmin.id, editingAdmin);
        toast.success('Admin updated successfully');
      } else {
        await adminApi.createAdmin(editingAdmin);
        toast.success('Admin created successfully');
      }
      setIsModalOpen(false);
      fetchAdmins();
    } catch (err: any) {
      toast.error(err.message || 'Action failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openCreateModal = () => {
    setEditingAdmin({
      name: '',
      email: '',
      password: '',
      account: 5 // Default to regular admin
    });
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-[#071275] tracking-tight flex items-center gap-3">
            <Shield size={32} className="text-blue-600" />
            Admin Management
          </h1>
          <p className="text-slate-500 font-medium mt-1">Manage system administrators and their permissions.</p>
        </div>
        <button 
          onClick={openCreateModal}
          className="flex items-center gap-2 px-6 py-2 bg-[#1a45d0] text-white font-bold rounded-xl shadow-lg hover:scale-105 active:scale-95 transition-all"
        >
          <Plus size={18} />
          <span>Add Admin</span>
        </button>
      </div>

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

      {/* Admins Table */}
      <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100">
                <th className="px-8 py-5 text-[11px] font-black uppercase tracking-widest text-slate-400">Admin</th>
                <th className="px-8 py-5 text-[11px] font-black uppercase tracking-widest text-slate-400">Role</th>
                <th className="px-8 py-5 text-[11px] font-black uppercase tracking-widest text-slate-400">Status</th>
                <th className="px-8 py-5 text-[11px] font-black uppercase tracking-widest text-slate-400">Joined</th>
                <th className="px-8 py-5 text-[11px] font-black uppercase tracking-widest text-slate-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={5} className="px-8 py-6 h-20 bg-slate-50/20" />
                  </tr>
                ))
              ) : admins.length > 0 ? (
                admins.map((admin) => (
                  <tr key={admin.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-[#071275]/5 text-[#071275] flex items-center justify-center font-black">
                          {admin.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-[#071275]">{admin.name}</p>
                          <p className="text-xs text-slate-400 font-medium flex items-center gap-1.5 mt-0.5">
                            <Mail size={12} /> {admin.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      {admin.account === 9 ? (
                        <span className="px-2.5 py-1 rounded-full bg-red-50 text-red-600 text-[10px] font-black uppercase tracking-widest border border-red-100 flex items-center gap-1.5 w-fit">
                          <Shield size={10} /> Superadmin
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-600 text-[10px] font-black uppercase tracking-widest border border-amber-100 flex items-center gap-1.5 w-fit">
                          <Shield size={10} /> Admin
                        </span>
                      )}
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex flex-col gap-1.5">
                        {admin.suspended_at ? (
                          <span className="flex items-center gap-1.5 text-xs font-bold text-red-500">
                            <AlertTriangle size={14} /> Suspended
                          </span>
                        ) : admin.email_verified_at ? (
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
                      <p className="text-xs font-bold text-slate-500">
                        {new Date(admin.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          onClick={() => handleToggleSuspension(admin.id)}
                          className={`p-2 rounded-lg transition-all ${admin.suspended_at ? 'text-green-500 hover:bg-green-50' : 'text-red-500 hover:bg-red-50'}`}
                          title={admin.suspended_at ? 'Unsuspend admin' : 'Suspend admin'}
                        >
                          <Ban size={18} />
                        </button>
                        <button 
                          onClick={() => handleToggleVerification(admin.id)}
                          className={`p-2 rounded-lg transition-all ${admin.email_verified_at ? 'text-amber-500 hover:bg-amber-50' : 'text-green-500 hover:bg-green-50'}`}
                          title={admin.email_verified_at ? 'Unverify admin' : 'Verify admin'}
                        >
                          {admin.email_verified_at ? <Lock size={18} /> : <Unlock size={18} />}
                        </button>
                        <button 
                          onClick={() => { setEditingAdmin(admin); setIsModalOpen(true); }}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                          title="Edit admin"
                        >
                          <Edit3 size={18} />
                        </button>
                        <button 
                          onClick={() => handleDeleteAdmin(admin.id)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-all"
                          title="Delete admin"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center">
                    <div className="flex flex-col items-center gap-3 text-slate-400">
                      <Shield size={48} className="opacity-20" />
                      <p className="text-sm font-bold">No admins found</p>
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

      {/* Edit/Create Modal */}
      {isModalOpen && editingAdmin && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="relative bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl p-10 animate-in zoom-in-95 duration-200">
            <h2 className="text-2xl font-black text-[#071275] mb-6">{editingAdmin.id ? 'Edit Admin' : 'Create Admin'}</h2>
            <form onSubmit={handleSaveAdmin} className="space-y-6">
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Full Name</label>
                <input 
                  type="text" 
                  className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500/20 font-bold"
                  value={editingAdmin.name}
                  onChange={e => setEditingAdmin({ ...editingAdmin, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Email Address</label>
                <input 
                  type="email" 
                  className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500/20 font-bold"
                  value={editingAdmin.email}
                  onChange={e => setEditingAdmin({ ...editingAdmin, email: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Password {editingAdmin.id && '(Leave blank to keep)'}</label>
                <input 
                  type="password" 
                  className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500/20 font-bold"
                  value={editingAdmin.password || ''}
                  onChange={e => setEditingAdmin({ ...editingAdmin, password: e.target.value })}
                  required={!editingAdmin.id}
                  minLength={8}
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Account Role</label>
                <select 
                  className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500/20 font-bold appearance-none cursor-pointer"
                  value={editingAdmin.account}
                  onChange={e => setEditingAdmin({ ...editingAdmin, account: parseInt(e.target.value) })}
                >
                  <option value={5}>Admin</option>
                  <option value={9}>Superadmin</option>
                </select>
              </div>

              <div className="pt-4 flex gap-4">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-slate-200 transition-all"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 py-4 bg-[#1a45d0] text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-blue-500/20 hover:bg-[#071275] transition-all disabled:opacity-50 flex items-center justify-center"
                >
                  {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : 'Save Admin'}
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
              This action will permanently delete the admin account. This cannot be undone.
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
    </div>
  );
}
