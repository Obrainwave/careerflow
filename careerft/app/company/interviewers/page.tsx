'use client';

import React, { useState, useEffect } from 'react';
import { employerApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { UserCheck, Plus, Trash2, KeyRound, Loader2, Search, Mail, Building, Edit2 } from 'lucide-react';
import { formatDate } from '@/lib/formatDate';

export default function InterviewersPage() {
  const [interviewers, setInterviewers] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  
  // Selected Interviewer for actions
  const [selectedInterviewer, setSelectedInterviewer] = useState<any>(null);

  // Form states
  const [formData, setFormData] = useState({ name: '', email: '', password: '', job_ids: [] as number[] });
  const [resetPassword, setResetPassword] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchInterviewers();
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      const res = await employerApi.getJobs({ page: 1 });
      setJobs(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const toggleJob = (jobId: number) => {
    setFormData(prev => ({
      ...prev,
      job_ids: prev.job_ids.includes(jobId) 
        ? prev.job_ids.filter(id => id !== jobId)
        : [...prev.job_ids, jobId]
    }));
  };

  const fetchInterviewers = async () => {
    try {
      const data = await employerApi.getInterviewers();
      setInterviewers(data);
    } catch (err) {
      toast.error('Failed to load interviewers');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      await employerApi.createInterviewer(formData);
      toast.success('Interviewer added successfully!');
      setIsCreateOpen(false);
      setFormData({ name: '', email: '', password: '', job_ids: [] });
      fetchInterviewers();
    } catch (err: any) {
      toast.error(err?.error || 'Failed to add interviewer. Limit reached?');
    } finally {
      setActionLoading(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInterviewer) return;
    setActionLoading(true);
    try {
      await employerApi.updateInterviewer(selectedInterviewer.id, formData);
      toast.success('Interviewer updated successfully!');
      setIsEditOpen(false);
      setSelectedInterviewer(null);
      setFormData({ name: '', email: '', password: '', job_ids: [] });
      fetchInterviewers();
    } catch (err: any) {
      toast.error(err?.error || 'Failed to update interviewer.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInterviewer) return;
    setActionLoading(true);
    try {
      await employerApi.resetInterviewerPassword(selectedInterviewer.id, { password: resetPassword });
      toast.success('Password reset successfully!');
      setIsResetOpen(false);
      setResetPassword('');
      setSelectedInterviewer(null);
    } catch (err: any) {
      toast.error(err?.error || 'Failed to reset password');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedInterviewer) return;
    setActionLoading(true);
    try {
      await employerApi.deleteInterviewer(selectedInterviewer.id);
      toast.success('Interviewer removed');
      setIsDeleteOpen(false);
      setSelectedInterviewer(null);
      fetchInterviewers();
    } catch (err: any) {
      toast.error(err?.error || 'Failed to remove interviewer');
    } finally {
      setActionLoading(false);
    }
  };

  const filtered = interviewers.filter(i => 
    i.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
    i.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-primary tracking-tight">Interviewers</h1>
          <p className="text-slate-500 mt-2 font-medium">Manage your team members who conduct interviews.</p>
        </div>
        <button
          onClick={() => {
            setFormData({ name: '', email: '', password: '', job_ids: [] });
            setIsCreateOpen(true);
          }}
          className="h-11 px-5 rounded-xl font-bold text-sm bg-[var(--secondary)] text-white hover:bg-[var(--secondary)]/80 transition-colors flex items-center justify-center gap-2 shadow-lg shadow-[var(--primary)]/20"
        >
          <Plus size={18} /> Add Interviewer
        </button>
      </div>

      <div className="bg-white border border-slate-100 rounded-3xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-50 flex items-center bg-slate-50/50">
          <div className="relative flex-1 max-w-md">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search interviewers..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full h-11 pl-11 pr-4 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary)]/10 transition-all font-medium text-sm"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-20 flex justify-center">
            <Loader2 size={32} className="animate-spin text-slate-300" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-20 text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-slate-400">
              <UserCheck size={32} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">No Interviewers Found</h3>
            <p className="text-slate-500 text-sm max-w-sm mx-auto">
              You haven't added any interviewers yet, or none match your search.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 text-[10px] uppercase tracking-widest text-slate-400 font-black border-b border-slate-100">
                  <th className="p-4 pl-6 font-bold whitespace-nowrap">Name</th>
                  <th className="p-4 font-bold whitespace-nowrap">Email</th>
                  <th className="p-4 font-bold whitespace-nowrap">Assigned Jobs</th>
                  <th className="p-4 font-bold whitespace-nowrap">Added On</th>
                  <th className="p-4 pr-6 text-right font-bold whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {filtered.map((interviewer) => (
                  <tr key={interviewer.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 pl-6">
                      <div className="font-bold text-slate-900">{interviewer.name}</div>
                    </td>
                    <td className="p-4 text-slate-500 font-medium">{interviewer.email}</td>
                    <td className="p-4 text-slate-500 font-medium">
                      {interviewer.assigned_jobs?.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {interviewer.assigned_jobs.map((job: any) => (
                            <span key={job.id} className="inline-block px-2 py-1 bg-[var(--primary)]/10 text-[var(--primary)] rounded text-[10px] font-bold">
                              {job.title}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-bold italic">None</span>
                      )}
                    </td>
                    <td className="p-4 text-slate-500 font-medium">{formatDate(interviewer.created_at)}</td>
                    <td className="p-4 pr-6 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => {
                            setSelectedInterviewer(interviewer);
                            setFormData({
                              name: interviewer.name,
                              email: interviewer.email,
                              password: '',
                              job_ids: interviewer.assigned_jobs?.map((j: any) => j.id) || []
                            });
                            setIsEditOpen(true);
                          }}
                          className="p-2 text-slate-400 hover:text-[var(--primary)] hover:bg-[var(--primary)]/10 rounded-lg transition-colors"
                          title="Edit Interviewer"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button
                          onClick={() => { setSelectedInterviewer(interviewer); setIsResetOpen(true); }}
                          className="p-2 text-slate-400 hover:text-[var(--primary)] hover:bg-[var(--primary)]/10 rounded-lg transition-colors"
                          title="Reset Password"
                        >
                          <KeyRound size={18} />
                        </button>
                        <button
                          onClick={() => { setSelectedInterviewer(interviewer); setIsDeleteOpen(true); }}
                          className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="Remove"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => !actionLoading && setIsCreateOpen(false)} />
          <div className="relative bg-white rounded-3xl shadow-xl w-full max-w-md p-6 animate-scale">
            <h3 className="text-xl font-black text-primary mb-2">Add Interviewer</h3>
            <p className="text-sm text-slate-500 font-medium mb-6">Create credentials for a team member to conduct interviews.</p>
            
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Full Name</label>
                <div className="relative">
                  <UserCheck size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    className="w-full h-11 pl-11 pr-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-[var(--primary)] transition-all font-medium text-sm"
                    placeholder="e.g. Sarah Connor"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Email Address</label>
                <div className="relative">
                  <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    className="w-full h-11 pl-11 pr-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-[var(--primary)] transition-all font-medium text-sm"
                    placeholder="sarah@company.com"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Password</label>
                <div className="relative">
                  <KeyRound size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    minLength={8}
                    value={formData.password}
                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                    className="w-full h-11 pl-11 pr-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-[var(--primary)] transition-all font-medium text-sm"
                    placeholder="Minimum 8 characters"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Assigned Jobs</label>
                <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl p-3 bg-slate-50 space-y-2">
                  {jobs.length === 0 ? (
                    <div className="text-sm text-slate-500">No jobs available to assign.</div>
                  ) : (
                    jobs.map(job => (
                      <label key={job.id} className="flex items-center gap-3 cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={formData.job_ids.includes(job.id)}
                          onChange={() => toggleJob(job.id)}
                          className="w-4 h-4 rounded border-slate-300 text-[var(--primary)] focus:ring-[var(--primary)]"
                        />
                        <span className="text-sm font-medium text-slate-700">{job.title}</span>
                      </label>
                    ))
                  )}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  disabled={actionLoading}
                  className="flex-1 h-11 rounded-xl font-bold text-sm bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="flex-1 h-11 rounded-xl font-bold text-sm bg-[var(--primary)] text-white hover:bg-[var(--secondary)] transition-colors flex items-center justify-center"
                >
                  {actionLoading ? <Loader2 size={18} className="animate-spin" /> : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isEditOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => !actionLoading && setIsEditOpen(false)} />
          <div className="relative bg-white rounded-3xl shadow-xl w-full max-w-md p-6 animate-scale">
            <h3 className="text-xl font-black text-primary mb-2">Edit Interviewer</h3>
            <p className="text-sm text-slate-500 font-medium mb-6">Update details and job assignments.</p>
            
            <form onSubmit={handleEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Full Name</label>
                <div className="relative">
                  <UserCheck size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    className="w-full h-11 pl-11 pr-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-[var(--primary)] transition-all font-medium text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Email Address</label>
                <div className="relative">
                  <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    className="w-full h-11 pl-11 pr-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-[var(--primary)] transition-all font-medium text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Assigned Jobs</label>
                <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl p-3 bg-slate-50 space-y-2">
                  {jobs.length === 0 ? (
                    <div className="text-sm text-slate-500">No jobs available to assign.</div>
                  ) : (
                    jobs.map(job => (
                      <label key={job.id} className="flex items-center gap-3 cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={formData.job_ids.includes(job.id)}
                          onChange={() => toggleJob(job.id)}
                          className="w-4 h-4 rounded border-slate-300 text-[var(--primary)] focus:ring-[var(--primary)]"
                        />
                        <span className="text-sm font-medium text-slate-700">{job.title}</span>
                      </label>
                    ))
                  )}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  disabled={actionLoading}
                  className="flex-1 h-11 rounded-xl font-bold text-sm bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="flex-1 h-11 rounded-xl font-bold text-sm bg-[var(--primary)] text-white hover:bg-[var(--secondary)] transition-colors flex items-center justify-center"
                >
                  {actionLoading ? <Loader2 size={18} className="animate-spin" /> : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {isResetOpen && selectedInterviewer && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => !actionLoading && setIsResetOpen(false)} />
          <div className="relative bg-white rounded-3xl shadow-xl w-full max-w-sm p-6 animate-scale text-center">
            <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-[var(--primary)]">
              <KeyRound size={32} />
            </div>
            <h3 className="text-xl font-black text-slate-900 mb-2">Reset Password</h3>
            <p className="text-sm text-slate-500 font-medium mb-6">
              Enter a new password for <span className="text-slate-800 font-bold">{selectedInterviewer.name}</span>.
            </p>
            
            <form onSubmit={handleResetPassword}>
              <input
                type="text"
                required
                minLength={8}
                value={resetPassword}
                onChange={e => setResetPassword(e.target.value)}
                className="w-full h-11 px-4 mb-6 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-[var(--primary)] transition-all font-medium text-sm"
                placeholder="New Password"
              />
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsResetOpen(false)}
                  disabled={actionLoading}
                  className="flex-1 h-11 rounded-xl font-bold text-sm bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="flex-1 h-11 rounded-xl font-bold text-sm bg-[var(--primary)] text-white hover:bg-[var(--secondary)] transition-colors flex items-center justify-center"
                >
                  {actionLoading ? <Loader2 size={18} className="animate-spin" /> : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteOpen && selectedInterviewer && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => !actionLoading && setIsDeleteOpen(false)} />
          <div className="relative bg-white rounded-3xl shadow-xl w-full max-w-sm p-6 animate-scale text-center">
            <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-red-500">
              <Trash2 size={32} />
            </div>
            <h3 className="text-xl font-black text-slate-900 mb-2">Remove Interviewer?</h3>
            <p className="text-sm text-slate-500 font-medium mb-6 leading-relaxed">
              Are you sure you want to remove <span className="text-slate-800 font-bold">{selectedInterviewer.name}</span>? They will no longer be able to log in or access interviews.
            </p>
            
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setIsDeleteOpen(false)}
                disabled={actionLoading}
                className="flex-1 h-11 rounded-xl font-bold text-sm bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={actionLoading}
                className="flex-1 h-11 rounded-xl font-bold text-sm bg-red-500 text-white hover:bg-red-600 transition-colors flex items-center justify-center gap-2"
              >
                {actionLoading ? <Loader2 size={18} className="animate-spin" /> : <Trash2 size={18} />}
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
