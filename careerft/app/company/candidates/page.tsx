'use client';

import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Search, 
  MessageSquare, 
  Download, 
  ExternalLink, 
  Trash2, 
  Briefcase, 
  Calendar, 
  User, 
  FileText, 
  Mail, 
  Phone, 
  MapPin, 
  Globe, 
  X, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  Loader2,
  ChevronDown,
  Eye,
  RefreshCw,
  Upload,
  Plus,
  AlertCircle
} from 'lucide-react';
import { employerApi, authApi } from '@/lib/api';
import toast from 'react-hot-toast';
import ChatDrawer from '@/app/components/ChatDrawer';
import Link from 'next/link';

// Removed hardcoded STAGES
export default function CandidatesDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState<any[]>([]);
  const [candidates, setCandidates] = useState<any[]>([]);
  const [pipelineStages, setPipelineStages] = useState<any[]>([]);
  
  // Search & filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedJobId, setSelectedJobId] = useState<string>('all');
  const [selectedStage, setSelectedStage] = useState<string>('all');

  // Interactive drawers/modals state
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [activeChatApp, setActiveChatApp] = useState<any>(null);
  const [activeResume, setActiveResume] = useState<any>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState<any>(null); // candidate object

  // New Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  useEffect(() => {
    fetchInitialData();
    authApi.me().then(user => {
      if (user) setCurrentUser(user);
    });
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      // Fetch Jobs for dropdowns
      const jobsRes = await employerApi.getJobs({ page: 1 });
      let allJobs = [...(jobsRes.data || [])];
      
      if (jobsRes.last_page > 1) {
        const promises = [];
        for (let i = 2; i <= jobsRes.last_page; i++) {
          promises.push(employerApi.getJobs({ page: i }));
        }
        const extraJobsRes = await Promise.all(promises);
        extraJobsRes.forEach(res => {
          if (res.data) {
            allJobs = [...allJobs, ...res.data];
          }
        });
      }
      setJobs(allJobs);

      // Fetch Unique Candidates
      const candidatesRes = await employerApi.getCandidates();
      setCandidates(candidatesRes.data || []);

      // Fetch Pipeline Stages
      const pipelinesRes = await employerApi.getPipelines();
      const allStages = (pipelinesRes || []).flatMap((p: any) => p.stages || []);
      // deduplicate by stage name or id
      const uniqueStages = Array.from(new Map(allStages.map((item: any) => [item.name, item])).values());
      setPipelineStages(uniqueStages as any[]);
      
    } catch (err) {
      toast.error('Failed to load candidates data');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCandidate = async (candidateId: number) => {
    // Optimistic Update
    setCandidates(prev => prev.filter(c => c.id !== candidateId));
    
    try {
      await employerApi.deleteCandidate(candidateId);
      toast.success('Candidate deleted successfully');
      setIsDeleteOpen(null);
      fetchInitialData();
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete candidate');
      fetchInitialData(); // Revert
    }
  };

  const handleExportClick = () => {
    setIsExportModalOpen(true);
  };

  const handleConfirmExport = () => {
    window.location.href = '/api/backend/employer/candidates/export';
    setIsExportModalOpen(false);
  };

  // Filtering Logic
  const filteredCandidates = candidates.filter(candidate => {
    const name = candidate.user?.name?.toLowerCase() || '';
    const email = candidate.user?.email?.toLowerCase() || '';
    const jobTitle = candidate.latest_application?.job_posting?.title?.toLowerCase() || '';
    const q = searchQuery.toLowerCase();
    
    const matchesSearch = name.includes(q) || email.includes(q) || jobTitle.includes(q);
    const matchesJob = selectedJobId === 'all' || String(candidate.latest_application?.job_posting_id) === selectedJobId;
    
    const candidateStage = candidate.latest_application?.pipeline_stage_id || candidate.latest_application?.stage || 'applied';
    const matchesStage = selectedStage === 'all' || String(candidateStage) === String(selectedStage);

    return matchesSearch && matchesJob && matchesStage;
  });

  const totalCount = filteredCandidates.length;

  if (loading) {
    return (
      <div className="h-96 flex flex-col items-center justify-center gap-4">
        <Loader2 className="animate-spin text-blue-600" size={40} />
        <p className="text-xs font-black uppercase tracking-widest text-slate-400">Assembling candidates...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-primary">Candidates</h1>
          <p className="text-xs md:text-sm mt-1 text-slate-400 font-bold">
            Manage your unique candidates, applications, and sourced talent.
          </p>
        </div>
        <div className="flex flex-wrap gap-1">
          <button 
            onClick={fetchInitialData}
            title="Refresh Candidates"
            className="w-full md:w-auto flex justify-center gap-1 px-3 py-2 bg-slate-50 border border-slate-200 text-slate-600 font-bold rounded-xl text-sm hover:bg-slate-100 hover:text-blue-600 transition-colors"
          >
            <RefreshCw size={16} />
            <span className="hidden md:inline">Refresh</span>
          </button>
          <button 
            onClick={handleExportClick}
            className="w-full md:w-auto flex justify-center gap-1 px-3 py-2 bg-slate-50 border border-slate-200 text-slate-600 font-bold rounded-xl text-sm hover:bg-slate-100 transition-colors"
          >
            <Download size={16} />
            Export Sourced
          </button>
          <button 
            onClick={() => setIsImportModalOpen(true)}
            className="w-full md:w-auto flex justify-center gap-1 px-3 py-2 bg-slate-50 border border-slate-200 text-slate-600 font-bold rounded-xl text-sm hover:bg-slate-100 transition-colors"
          >
            <Upload size={16} />
            Import CSV
          </button>
          <button 
            onClick={() => setIsAddModalOpen(true)}
            className="w-full md:w-auto flex justify-center gap-1 px-3 py-2 bg-blue-600 text-white font-bold rounded-xl text-sm hover:bg-blue-700 transition-colors"
          >
            <Plus size={16} />
            Add Candidate
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-slate-100 shadow-sm overflow-hidden bg-white">
        <div className="p-6 border-b border-slate-50 bg-slate-50/30">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Search Input */}
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors" size={18} />
              <input 
                type="text" 
                placeholder="Search by name, email, or job..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full h-12 pl-12 pr-6 rounded-xl bg-white border border-slate-200 focus:ring-4 focus:ring-blue-50 focus:border-blue-400 outline-none text-xs font-bold text-slate-700 transition-all placeholder:text-slate-400"
              />
            </div>

            {/* Filter by Job posting */}
            <CustomSelect
              value={selectedJobId}
              onChange={setSelectedJobId}
              options={jobs.map(j => ({ id: String(j.id), label: j.title }))}
              placeholder="All Job Postings"
            />

            {/* Filter by Stage */}
            <CustomSelect
              value={selectedStage}
              onChange={setSelectedStage}
              options={pipelineStages.map(s => ({ id: String(s.id), label: s.name }))}
              placeholder="All Stages"
            />

          </div>
        </div>

        {/* Candidates Table */}
        <div className="overflow-x-auto mb-5">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/20 border-b border-slate-50">
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Candidate</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Latest Application</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Applied Date</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredCandidates.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center">
                    <div className="w-16 h-16 bg-slate-50 rounded-3xl flex items-center justify-center mx-auto mb-4">
                      <Users size={24} className="text-slate-300" />
                    </div>
                    <p className="text-slate-400 font-bold italic">No candidates matching the criteria.</p>
                  </td>
                </tr>
              ) : (
                filteredCandidates.map((candidate) => {
                  const latestApp = candidate.latest_application;
                  const currentStage = latestApp ? (latestApp.pipeline_stage_id || latestApp.stage) : 'applied';

                  return (
                    <tr key={candidate.id} className="group hover:bg-slate-50/30 transition-colors">
                      {/* Candidate Avatar, Name, Email */}
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 font-black text-sm uppercase shrink-0">
                            {candidate.user?.name?.charAt(0) || <User size={18} />}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-black text-slate-700 text-sm">{candidate.user?.name}</h4>
                              {candidate.is_employer_created && (
                                <span className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-widest bg-blue-100 text-blue-700">Sourced</span>
                              )}
                            </div>
                            <div className="flex flex-col">
                              <p className="text-[10px] font-medium text-slate-400 lowercase">{candidate.user?.email}</p>
                              {candidate.user?.phone && <p className="text-[10px] font-medium text-slate-400">{candidate.user.phone}</p>}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Applied Job Info */}
                      <td className="px-8 py-5">
                        {latestApp ? (
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-slate-700 text-sm line-clamp-1">{latestApp.job_posting?.title || latestApp.job?.title}</span>
                              <Link href={`/jobs/${latestApp.job_posting?.slug || latestApp.job?.slug}`} target="_blank" title="View Job Page">
                                <ExternalLink size={13} className="text-slate-350 hover:text-blue-600 transition-colors" />
                              </Link>
                            </div>
                            {candidate.applications_count > 1 && (
                              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">
                                + {candidate.applications_count - 1} other applications
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-400">No applications</span>
                        )}
                      </td>

                      {/* Applied Date */}
                      <td className="px-8 py-5">
                        <span className="text-xs font-bold text-slate-500">
                          {new Date(candidate.created_at).toLocaleDateString(undefined, { 
                            year: 'numeric', 
                            month: 'short', 
                            day: 'numeric' 
                          })}
                        </span>
                      </td>

                      {/* Action buttons */}
                      <td className="px-8 py-5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          
                          {/* View Details */}
                          {latestApp && (
                            <Link
                              href={`/company/applications/${latestApp.id}`}
                              className="p-2 rounded-xl border border-slate-100 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition-all"
                              title="View Application Details"
                            >
                              <Eye size={15} />
                            </Link>
                          )}

                          {/* Messages */}
                          {latestApp && (
                            <button 
                              onClick={() => setActiveChatApp({ ...latestApp, user: candidate.user, job: latestApp.job_posting || latestApp.job })}
                              className="p-2 rounded-xl border border-slate-100 text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-all"
                              title="Chat Candidate"
                            >
                              <MessageSquare size={15} />
                            </button>
                          )}

                          {/* View Resume */}
                          {latestApp && (latestApp.resume || latestApp.resume_id) && (
                            <button 
                              onClick={() => {
                                if (latestApp.resume) {
                                  setActiveResume({ ...latestApp.resume, full_name: candidate.user?.name, email: candidate.user?.email });
                                } else {
                                  window.open(`/api/backend/resume/${latestApp.resume_id}/download`, '_blank');
                                }
                              }}
                              className="p-2 rounded-xl border border-slate-100 text-slate-400 hover:text-purple-600 hover:bg-purple-50 transition-all"
                              title="View Resume"
                            >
                              <FileText size={15} />
                            </button>
                          )}

                          {/* Delete Candidate */}
                          {candidate.is_employer_created && (
                            <button 
                              onClick={() => setIsDeleteOpen(candidate)}
                              className="p-2 rounded-xl border border-slate-100 text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all"
                              title="Delete Candidate"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}

                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      {isAddModalOpen && (
        <AddCandidateModal 
          onClose={() => setIsAddModalOpen(false)} 
          onSuccess={() => { setIsAddModalOpen(false); fetchInitialData(); }} 
          jobs={jobs} 
        />
      )}

      {isImportModalOpen && (
        <ImportCandidateModal 
          onClose={() => setIsImportModalOpen(false)} 
          onSuccess={() => { setIsImportModalOpen(false); fetchInitialData(); }} 
          jobs={jobs} 
        />
      )}

      {/* Realtime Chat Drawer Integration */}
      {activeChatApp && currentUser && (
        <ChatDrawer
          isOpen={!!activeChatApp}
          onClose={() => setActiveChatApp(null)}
          jobId={Number(activeChatApp.job?.id)}
          jobTitle={activeChatApp.job?.title}
          partnerId={Number(activeChatApp.user?.id || activeChatApp.user_id || activeChatApp.candidate_id || activeChatApp.candidate?.user_id || activeChatApp.candidate?.id)}
          partnerName={activeChatApp.user?.name || activeChatApp.candidate?.name || activeChatApp.candidate_name || "Candidate"}
          currentUser={currentUser}
        />
      )}

      {/* Resume Preview Modal Integration */}
      {activeResume && (
        <ResumePreviewModal
          resume={activeResume}
          onClose={() => setActiveResume(null)}
        />
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setIsDeleteOpen(null)}
        >
          <div 
            className="w-full max-w-md bg-white rounded-3xl border border-slate-100 shadow-2xl p-6 md:p-8 space-y-6 animate-in zoom-in-95 duration-200"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-100 flex items-center justify-center text-red-600 shrink-0">
                <XCircle size={24} />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-black text-slate-700 leading-tight">Delete Candidate</h3>
                <p className="text-xs font-medium text-slate-500">
                  This action is permanent and cannot be undone.
                </p>
              </div>
            </div>

            {/* Modal Content */}
            <p className="text-sm font-semibold text-slate-600 leading-relaxed">
              Are you sure you want to permanently delete <span className="font-black text-slate-700">{isDeleteOpen.user?.name}</span>'s profile?
            </p>

            {/* Modal Actions */}
            <div className="flex items-center gap-3 justify-end pt-2">
              <button
                type="button"
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-black uppercase tracking-wider text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors"
                onClick={() => setIsDeleteOpen(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-5 py-2.5 rounded-xl bg-red-600 text-xs font-black uppercase tracking-wider text-white hover:bg-red-700 hover:shadow-lg hover:shadow-red-500/20 active:scale-95 transition-all"
                onClick={() => handleDeleteCandidate(isDeleteOpen.id)}
              >
                Delete Profile
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Export Confirmation Modal */}
      {isExportModalOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setIsExportModalOpen(false)}
        >
          <div 
            className="w-full max-w-md bg-white rounded-2xl border border-slate-100 shadow-2xl p-6 md:p-8 space-y-6 animate-in zoom-in-95 duration-200"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                <Download size={24} />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-black text-primary leading-tight">Export Candidates</h3>
                <p className="text-xs font-medium text-slate-500">
                  Export your sourced candidates to CSV.
                </p>
              </div>
            </div>

            {/* Modal Content */}
            <div className="bg-blue-50 text-secondary border border-blue-100 rounded-2xl p-4">
               <p className="text-sm font-semibold leading-relaxed">
                 You are about to export <span className="font-black text-primary">{candidates.filter(c => c.is_employer_created).length}</span> candidates. 
               </p>
               <p className="text-xs mt-2 font-medium">
                 Note: Only candidates that you have explicitly created or imported will be exported. Organic applicants are protected by privacy rules and cannot be exported.
               </p>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center gap-3 justify-end pt-2">
              <button
                type="button"
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-black uppercase tracking-wider text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors"
                onClick={() => setIsExportModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-5 py-2.5 rounded-xl bg-blue-600 text-xs font-black uppercase tracking-wider text-white hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-500/20 active:scale-95 transition-all"
                onClick={handleConfirmExport}
              >
                Export CSV
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- Add Candidate Modal Component ---
function AddCandidateModal({ onClose, onSuccess, jobs }: { onClose: () => void, onSuccess: () => void, jobs: any[] }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    job_id: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.job_id) {
      toast.error('Please select a job');
      return;
    }
    setLoading(true);
    try {
      await employerApi.createCandidate(formData);
      toast.success('Candidate created successfully!');
      onSuccess();
    } catch (err: any) {
      toast.error(err.message || 'Failed to create candidate');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in">
      <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-100 shadow-2xl p-6 md:p-8 animate-in zoom-in-95">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-black text-primary">Add Candidate</h2>
          <button onClick={onClose} className="p-2 text-slate-400 hover:bg-slate-100 rounded-xl transition-colors">
            <X size={20} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">Assign to Job *</label>
            <select 
              required
              value={formData.job_id}
              onChange={e => setFormData({...formData, job_id: e.target.value})}
              className="w-full h-12 px-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm font-semibold transition-all"
            >
              <option value="">Select a job...</option>
              {jobs.map(j => <option key={j.id} value={j.id}>{j.title}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">Full Name *</label>
            <input 
              required type="text"
              value={formData.name}
              onChange={e => setFormData({...formData, name: e.target.value})}
              className="w-full h-12 px-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm font-semibold transition-all"
            />
          </div>
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">Email Address *</label>
            <input 
              required type="email"
              value={formData.email}
              onChange={e => setFormData({...formData, email: e.target.value})}
              className="w-full h-12 px-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm font-semibold transition-all"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">Set Default Password *</label>
            <input 
              required type="text" minLength={8}
              value={formData.password}
              onChange={e => setFormData({...formData, password: e.target.value})}
              className="w-full h-12 px-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm font-semibold transition-all"
            />
            <p className="text-[10px] text-slate-400 mt-1">Candidate will receive this via email and should change it on first login.</p>
          </div>
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">Phone (Optional)</label>
            <input 
              type="tel"
              value={formData.phone}
              onChange={e => setFormData({...formData, phone: e.target.value})}
              className="w-full h-12 px-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm font-semibold transition-all"
            />
          </div>
          </div>

          <div className="pt-4 flex gap-3 justify-end">
            <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors">Cancel</button>
            <button type="submit" disabled={loading} className="px-5 py-2.5 rounded-xl bg-blue-600 text-sm font-bold text-white hover:bg-blue-700 transition-colors disabled:opacity-50">
              {loading ? 'Creating...' : 'Create Candidate'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// --- Import Candidate Modal Component ---
// --- Import Candidate Modal Component ---
function ImportCandidateModal({ onClose, onSuccess, jobs }: { onClose: () => void, onSuccess: () => void, jobs: any[] }) {
  const [jobId, setJobId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [parsedRows, setParsedRows] = useState<any[]>([]);
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0] || null;
    setFile(selectedFile);
    if (!selectedFile) {
      setParsedRows([]);
      setIsPreviewMode(false);
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) {
        toast.error("CSV file appears to be empty.");
        return;
      }

      const parseCSVRow = (line: string) => {
        const result: string[] = [];
        let current = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          const char = line[i];
          if (char === '"') {
            inQuotes = !inQuotes;
          } else if (char === ',' && !inQuotes) {
            result.push(current.trim());
            current = '';
          } else {
            current += char;
          }
        }
        result.push(current.trim());
        return result;
      };

      const lines = text.split(/\r?\n/).filter(line => line.trim() !== '');
      if (lines.length < 2) {
        toast.error("CSV file appears to be empty or missing data rows.");
        return;
      }

      const rows = lines.map(parseCSVRow);
      const header = rows[0];

      if (header.length < 4 || header[1].toLowerCase().trim() !== 'email') {
        toast.error("Invalid CSV format. Please ensure Name, Email, Phone, Password headers.");
        return;
      }

      // Validate rows
      const parsed = rows.slice(1).map((row, index) => {
        if (row.length < 2 && !row[0]) return null; // skip completely empty rows
        const name = (row[0] || '').trim();
        const email = (row[1] || '').trim();
        const phone = (row[2] || '').trim();
        const password = (row[3] || '').trim();
        const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
        const isValid = name.length > 0 && isValidEmail;
        let error = '';
        if (!name) error = 'Missing Name';
        else if (!email) error = 'Missing Email';
        else if (!isValidEmail) error = 'Invalid Email';

        return { name, email, phone, password, isValid, error, rowNum: index + 1 };
      }).filter(Boolean);

      setParsedRows(parsed);
      setIsPreviewMode(true);
    };
    reader.readAsText(selectedFile);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobId || !file) {
      toast.error('Please select a job and a file.');
      return;
    }
    
    // Check if there are valid rows
    const validCount = parsedRows.filter(r => r.isValid).length;
    if (validCount === 0) {
      toast.error('No valid candidates found to import.');
      return;
    }

    setLoading(true);
    try {
      const validCandidates = parsedRows.filter(r => r.isValid).map(r => ({
        name: r.name,
        email: r.email,
        phone: r.phone,
        password: r.password
      }));

      const payload = {
        job_id: jobId,
        candidates: validCandidates
      };
      
      const res = await employerApi.importCandidates(payload);
      toast.success(res.message || 'Import process queued.');
      onSuccess();
    } catch (err: any) {
      toast.error(err.message || 'Failed to import candidates');
    } finally {
      setLoading(false);
    }
  };

  const validCount = parsedRows.filter(r => r?.isValid).length;
  const invalidCount = parsedRows.filter(r => !r?.isValid).length;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in">
      <div className="w-full max-w-2xl bg-white rounded-3xl border border-slate-100 shadow-2xl p-6 md:p-8 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-black text-primary">Import Candidates CSV</h2>
          <button onClick={onClose} className="p-2 text-slate-400 hover:bg-slate-100 rounded-xl transition-colors">
            <X size={20} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {!isPreviewMode ? (
            <>
              <div className="p-4 bg-blue-50 border border-blue-100 rounded-2xl flex items-start gap-3">
                <Download className="text-blue-600 shrink-0 mt-0.5" size={20} />
                <div>
                  <h4 className="text-sm font-bold text-blue-900">Need the template?</h4>
                  <p className="text-xs text-blue-700 mt-1 mb-2">Download our CSV template to ensure your data is formatted correctly.</p>
                  <a href="/api/backend/employer/candidates/template" download className="text-xs font-black uppercase tracking-wider text-blue-600 hover:text-blue-800 underline">Download Template</a>
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">Assign to Job *</label>
                <select 
                  required
                  value={jobId}
                  onChange={e => setJobId(e.target.value)}
                  className="w-full h-12 px-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm font-semibold transition-all"
                >
                  <option value="">Select a job...</option>
                  {jobs.map(j => <option key={j.id} value={j.id}>{j.title}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">Upload CSV *</label>
                <div className="relative border-2 border-dashed border-slate-200 rounded-2xl p-8 hover:bg-slate-50 hover:border-blue-400 transition-all group">
                  <input 
                    required type="file" accept=".csv"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <div className="flex flex-col items-center justify-center text-center pointer-events-none">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-3 transition-colors ${file ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-500'}`}>
                      {file ? <FileText size={24} /> : <Upload size={24} />}
                    </div>
                    <h4 className="text-sm font-black text-slate-700">
                      {file ? file.name : 'Click or drag CSV here'}
                    </h4>
                    <p className="text-xs font-semibold text-slate-400 mt-1">
                      {file ? `${(file.size / 1024).toFixed(1)} KB` : 'Maximum file size 5MB'}
                    </p>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Preview Mode */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-sm font-black text-slate-700">CSV Preview & Validation</h3>
                  <button 
                    type="button" 
                    onClick={() => { setFile(null); setIsPreviewMode(false); }}
                    className="text-xs font-bold text-blue-600 hover:text-blue-700"
                  >
                    Change File
                  </button>
                </div>
                
                <div className="flex gap-4 mb-4">
                  <div className="flex-1 bg-white p-3 rounded-xl border border-slate-200 text-center">
                    <div className="text-2xl font-black text-emerald-600">{validCount}</div>
                    <div className="text-[10px] font-black uppercase text-slate-400 mt-1">Valid Rows</div>
                  </div>
                  <div className="flex-1 bg-white p-3 rounded-xl border border-slate-200 text-center">
                    <div className="text-2xl font-black text-red-600">{invalidCount}</div>
                    <div className="text-[10px] font-black uppercase text-slate-400 mt-1">Invalid Rows</div>
                  </div>
                </div>

                <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-xl bg-white">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                      <tr>
                        <th className="px-4 py-2 font-bold text-slate-600">Row</th>
                        <th className="px-4 py-2 font-bold text-slate-600">Name</th>
                        <th className="px-4 py-2 font-bold text-slate-600">Email</th>
                        <th className="px-4 py-2 font-bold text-slate-600">Phone</th>
                        <th className="px-4 py-2 font-bold text-slate-600 flex justify-end">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parsedRows.slice(0, 50).map((r, i) => (
                        <tr key={i} className={r.isValid ? '' : 'bg-red-50/50'}>
                          <td className="px-4 py-2 text-slate-500">{r.rowNum}</td>
                          <td className="px-4 py-2 text-slate-700">{r.name || '-'}</td>
                          <td className="px-4 py-2 text-slate-700">{r.email || '-'}</td>
                          <td className="px-4 py-2 text-slate-700">{r.phone || '-'}</td>
                          <td className="px-4 py-2 flex items-center justify-end">
                            {r.isValid ? (
                              <span className="text-emerald-600 font-bold flex items-center gap-1 text-xs">
                                <CheckCircle2 size={14} />
                              </span>
                            ) : (
                              <span className="text-red-600 font-bold flex items-center gap-1 text-xs">
                                <AlertCircle size={14} /> {r.error}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                      {parsedRows.length > 50 && (
                        <tr>
                          <td colSpan={5} className="px-4 py-3 text-center text-xs text-slate-500 font-bold">
                            ... and {parsedRows.length - 50} more rows
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {invalidCount > 0 && (
                  <div className="mt-3 text-xs text-amber-600 font-semibold flex items-center gap-2">
                    <AlertCircle size={14} />
                    Invalid rows will be skipped during import.
                  </div>
                )}
              </div>
            </>
          )}

          <div className="pt-2 flex gap-3 justify-end">
            <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors">Cancel</button>
            <button 
              type="submit" 
              disabled={loading || (isPreviewMode && validCount === 0)} 
              className="px-5 py-2.5 rounded-xl bg-blue-600 text-sm font-bold text-white hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {loading ? 'Importing...' : isPreviewMode ? 'Confirm & Queue Import' : 'Continue'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// --- Resume Preview Modal Component ---
function ResumePreviewModal({ resume, onClose }: { resume: any; onClose: () => void }) {
  if (!resume) return null;

  // Safely parse JSON array attributes
  const parseJson = (val: any) => {
    if (!val) return [];
    if (typeof val === 'string') {
      try {
        return JSON.parse(val);
      } catch (e) {
        return [];
      }
    }
    return Array.isArray(val) ? val : [];
  };

  const experience = parseJson(resume.experience);
  const education = parseJson(resume.education);
  const skills = parseJson(resume.skills);
  const projects = parseJson(resume.projects);
  const certifications = parseJson(resume.certifications);
  const languages = parseJson(resume.languages);
  const socialLinks = parseJson(resume.social_links);

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 md:p-6 animate-in fade-in duration-200">
      <div className="w-full max-w-4xl bg-white rounded-3xl border border-slate-100 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header Section */}
        <div className="p-6 md:p-8 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-6 shrink-0 bg-slate-50/50">
          <div className="flex items-start gap-4 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-blue-600 flex items-center justify-center text-white font-black text-xl shadow-md shadow-blue-500/20 shrink-0">
              {resume.full_name?.charAt(0) || 'R'}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-black text-slate-700 leading-tight truncate">
                {resume.full_name}
              </h2>
              <p className="text-xs font-black uppercase tracking-wider text-blue-600 mt-1">
                {resume.job_title || 'Candidate'}
              </p>
              
              {/* Contact meta */}
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-500 font-bold uppercase tracking-wider">
                {resume.location && (
                  <span className="flex items-center gap-1 normal-case tracking-normal font-semibold">
                    <MapPin size={13} className="text-slate-400 shrink-0" />
                    {resume.location}
                  </span>
                )}
                {resume.email && (
                  <span className="flex items-center gap-1 lowercase tracking-normal font-semibold text-slate-500">
                    <Mail size={13} className="text-slate-400 shrink-0" />
                    <a href={`mailto:${resume.email}`} className="hover:text-blue-600 transition-colors truncate">{resume.email}</a>
                  </span>
                )}
                {resume.phone && (
                  <span className="flex items-center gap-1 normal-case tracking-normal font-semibold">
                    <Phone size={13} className="text-slate-400 shrink-0" />
                    {resume.phone}
                  </span>
                )}
                {resume.website && (
                  <span className="flex items-center gap-1 normal-case tracking-normal font-semibold">
                    <Globe size={13} className="text-slate-400 shrink-0" />
                    <a href={resume.website} target="_blank" rel="noopener noreferrer" className="hover:text-blue-600 transition-colors flex items-center gap-0.5">
                      Website <ExternalLink size={10} className="shrink-0" />
                    </a>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-3 self-end md:self-center shrink-0">
            <a
              href={`/api/backend/resume/${resume.id}/download`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all shadow-md shadow-blue-500/10 hover:shadow-lg active:scale-95 cursor-pointer"
            >
              <Download size={14} />
              Download PDF
            </a>
            <button
              onClick={onClose}
              className="p-2.5 border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-400 hover:text-slate-650 transition-all active:scale-95 cursor-pointer"
              title="Close modal"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable Content Workspace */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 md:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Left and Middle Content Columns (2/3 width) */}
            <div className="lg:col-span-2 space-y-8">
              
              {/* Summary Statement */}
              {resume.summary && (
                <div className="space-y-2">
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">Professional Summary</h3>
                  <p className="text-sm font-medium leading-relaxed text-slate-600 bg-slate-50/60 border border-slate-100 rounded-2xl p-4">
                    {resume.summary}
                  </p>
                </div>
              )}

              {/* Work Experience */}
              <div className="space-y-4">
                <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                  <Briefcase size={14} className="text-slate-400" />
                  Work Experience
                </h3>
                {experience.length === 0 ? (
                  <p className="text-xs font-bold text-slate-400 italic">No experience history listed.</p>
                ) : (
                  <div className="relative border-l border-slate-100 ml-3.5 pl-6 space-y-6">
                    {experience.map((exp: any, idx: number) => (
                      <div key={idx} className="relative group">
                        {/* Timeline point */}
                        <div className="absolute -left-[31px] top-1.5 w-3.5 h-3.5 rounded-full border-2 border-blue-500 bg-white group-hover:bg-blue-500 transition-colors shadow-sm" />
                        
                        <div className="space-y-1">
                          <div className="flex items-start justify-between flex-wrap gap-2">
                            <h4 className="text-sm font-black text-slate-700 leading-tight">
                              {exp.role || exp.job_title}
                            </h4>
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-md">
                              {exp.start_date} – {exp.end_date || 'Present'}
                            </span>
                          </div>
                          <p className="text-xs font-bold text-blue-600">
                            {exp.company} {exp.location ? `• ${exp.location}` : ''}
                          </p>
                          {exp.description && (
                            <p className="text-xs font-semibold text-slate-500 leading-relaxed mt-2 whitespace-pre-line">
                              {exp.description}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Education Section */}
              <div className="space-y-4">
                <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                  <User size={14} className="text-slate-400" />
                  Education
                </h3>
                {education.length === 0 ? (
                  <p className="text-xs font-bold text-slate-400 italic">No education history listed.</p>
                ) : (
                  <div className="relative border-l border-slate-100 ml-3.5 pl-6 space-y-6">
                    {education.map((edu: any, idx: number) => (
                      <div key={idx} className="relative group">
                        {/* Timeline point */}
                        <div className="absolute -left-[31px] top-1.5 w-3.5 h-3.5 rounded-full border-2 border-slate-300 bg-white group-hover:bg-slate-400 transition-colors shadow-sm" />
                        
                        <div className="space-y-1">
                          <div className="flex items-start justify-between flex-wrap gap-2">
                            <h4 className="text-sm font-black text-slate-700 leading-tight">
                              {edu.degree || edu.field_of_study}
                            </h4>
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-md">
                              {edu.start_date} – {edu.end_date || 'Present'}
                            </span>
                          </div>
                          <p className="text-xs font-bold text-slate-500">
                            {edu.school || edu.institution} {edu.location ? `• ${edu.location}` : ''}
                          </p>
                          {edu.description && (
                            <p className="text-xs font-semibold text-slate-550 leading-relaxed mt-2">
                              {edu.description}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Projects Section */}
              {projects.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                    <FileText size={14} className="text-slate-400" />
                    Projects
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {projects.map((proj: any, idx: number) => (
                      <div key={idx} className="p-4 bg-slate-50/50 border border-slate-100 rounded-2xl space-y-1.5 hover:shadow-md transition-all">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-black text-slate-700 truncate pr-2">{proj.name}</h4>
                          {proj.url && (
                            <a href={proj.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-700 text-[10px] font-black flex items-center gap-0.5 uppercase tracking-wider shrink-0">
                              Link <ExternalLink size={10} />
                            </a>
                          )}
                        </div>
                        {proj.description && (
                          <p className="text-[11px] font-semibold text-slate-500 leading-relaxed">
                            {proj.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar Columns (1/3 width) */}
            <div className="space-y-6 border-t lg:border-t-0 lg:border-l border-slate-100 pt-6 lg:pt-0 lg:pl-8">
              
              {/* Skills */}
              <div className="space-y-2">
                <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">Skills</h3>
                {skills.length === 0 ? (
                  <p className="text-xs font-bold text-slate-400 italic">No skills listed.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {skills.map((skill: any, idx: number) => {
                      const skillName = typeof skill === 'string' ? skill : skill.name;
                      return (
                        <span key={idx} className="px-2.5 py-1 bg-blue-50/70 border border-blue-100 text-blue-700 text-[10px] font-black uppercase tracking-wider rounded-lg shadow-sm">
                          {skillName}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Languages */}
              {languages.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">Languages</h3>
                  <div className="space-y-2">
                    {languages.map((lang: any, idx: number) => {
                      const langName = typeof lang === 'string' ? lang : (lang.language || lang.name || 'Unknown');
                      const langProficiency = typeof lang === 'string' ? 'Fluent' : (lang.proficiency || lang.level || 'Fluent');
                      return (
                        <div key={idx} className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-slate-700">{langName}</span>
                          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 bg-slate-50 px-2 py-0.5 rounded-md border border-slate-100">
                            {langProficiency}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Certifications */}
              {certifications.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">Certifications</h3>
                  <div className="space-y-2">
                    {certifications.map((cert: any, idx: number) => (
                      <div key={idx} className="p-3 bg-slate-50/40 border border-slate-100 rounded-xl space-y-1">
                        <h4 className="text-[11px] font-black text-slate-700 leading-tight">{cert.name}</h4>
                        <div className="flex justify-between items-center text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                          <span>{cert.issuer}</span>
                          <span>{cert.date}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Social Links */}
              {socialLinks.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">Social Connections</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {socialLinks.map((link: any, idx: number) => (
                      <a 
                        key={idx}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 border border-slate-200 rounded-xl flex items-center justify-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-slate-500 hover:text-blue-600 hover:bg-slate-50 transition-colors shadow-sm"
                      >
                        <Globe size={11} />
                        {link.platform || 'Profile'}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}

// --- Custom Select Component ---
function CustomSelect({ 
  value, 
  onChange, 
  options, 
  placeholder 
}: { 
  value: string, 
  onChange: (val: string) => void, 
  options: {id: string, label: string}[], 
  placeholder: string 
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOption = options.find(o => String(o.id) === String(value));

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full h-12 px-5 rounded-xl bg-white border focus:ring-4 focus:ring-blue-50 focus:border-blue-400 outline-none text-xs font-bold flex items-center justify-between transition-all group ${isOpen ? 'border-blue-400 ring-4 ring-blue-50 text-blue-700' : 'border-slate-200 text-slate-700 hover:border-blue-300'}`}
      >
        <span className="truncate pr-4">{selectedOption ? selectedOption.label : placeholder}</span>
        <ChevronDown className={`text-slate-400 group-hover:text-blue-500 transition-transform duration-200 ${isOpen ? 'rotate-180 text-blue-500' : ''}`} size={16} />
      </button>

      {isOpen && (
        <div className="absolute z-50 w-full mt-2 bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-slate-100 py-2 max-h-60 overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
          <button
            type="button"
            className={`w-full text-left px-5 py-3 text-xs font-bold transition-colors ${value === 'all' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50'}`}
            onClick={() => { onChange('all'); setIsOpen(false); }}
          >
            {placeholder}
          </button>
          {options.map(option => (
            <button
              key={option.id}
              type="button"
              className={`w-full text-left px-5 py-3 text-xs font-bold transition-colors ${String(value) === String(option.id) ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50'}`}
              onClick={() => { onChange(option.id); setIsOpen(false); }}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
