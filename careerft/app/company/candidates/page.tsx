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
  Sparkles, 
  Clock, 
  XCircle, 
  Loader2,
  ChevronDown
} from 'lucide-react';
import { employerApi, authApi } from '@/lib/api';
import toast from 'react-hot-toast';
import ChatDrawer from '@/app/components/ChatDrawer';
import Link from 'next/link';

const STAGES = [
  { id: 'applied', title: 'Applied', color: 'bg-blue-500', text: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100' },
  { id: 'shortlisted', title: 'Shortlisted', color: 'bg-purple-500', text: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-100' },
  { id: 'interview', title: 'Interview', color: 'bg-amber-500', text: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100' },
  { id: 'offer', title: 'Offer', color: 'bg-emerald-500', text: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' },
  { id: 'hired', title: 'Hired', color: 'bg-green-600', text: 'text-green-600', bg: 'bg-green-50', border: 'border-green-100' },
  { id: 'rejected', title: 'Rejected', color: 'bg-red-500', text: 'text-red-600', bg: 'bg-red-50', border: 'border-red-100' },
];

export default function CandidatesDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  
  // Search & filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedJobId, setSelectedJobId] = useState<string>('all');
  const [selectedStage, setSelectedStage] = useState<string>('all');

  // Interactive drawers/modals state
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [activeChatApp, setActiveChatApp] = useState<any>(null);
  const [activeResume, setActiveResume] = useState<any>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState<any>(null); // app object

  useEffect(() => {
    fetchInitialData();
    authApi.me().then(user => {
      if (user) setCurrentUser(user);
    });
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      // 1. Fetch first page of jobs
      const jobsRes = await employerApi.getJobs({ page: 1 });
      let allJobs = [...(jobsRes.data || [])];
      
      // Fetch rest of job pages if they exist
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

      // 2. Fetch applications for each job in parallel
      const appsPromises = allJobs.map(job => 
        employerApi.getJobApplications(job.id)
          .then(apps => apps.map((app: any) => ({ ...app, job })))
          .catch(err => {
            console.error(`Failed to load applications for job ${job.id}`, err);
            return [];
          })
      );
      
      const appsResults = await Promise.all(appsPromises);
      setApplications(appsResults.flat());
    } catch (err) {
      toast.error('Failed to load candidates data');
    } finally {
      setLoading(false);
    }
  };

  const handleStageChange = async (appId: number, newStage: string) => {
    // Optimistic Update
    setApplications(prev => prev.map(a => a.id === appId ? { ...a, stage: newStage } : a));
    
    try {
      await employerApi.updateApplication(appId, { stage: newStage });
      toast.success(`Candidate status updated to ${newStage}`);
    } catch (err) {
      toast.error('Failed to update stage');
      fetchInitialData(); // Revert
    }
  };

  const handleDeleteApplication = async (appId: number) => {
    // Optimistic Update
    setApplications(prev => prev.filter(a => a.id !== appId));
    
    try {
      await employerApi.deleteApplication(appId);
      toast.success('Application deleted successfully');
      setIsDeleteOpen(null);
    } catch (err) {
      toast.error('Failed to delete application');
      fetchInitialData(); // Revert
    }
  };

  // Filtering Logic
  const filteredApps = applications.filter(app => {
    const name = app.user?.name?.toLowerCase() || '';
    const email = app.user?.email?.toLowerCase() || '';
    const jobTitle = app.job?.title?.toLowerCase() || '';
    const q = searchQuery.toLowerCase();
    
    const matchesSearch = name.includes(q) || email.includes(q) || jobTitle.includes(q);
    const matchesJob = selectedJobId === 'all' || String(app.job?.id) === selectedJobId;
    const matchesStage = selectedStage === 'all' || app.stage === selectedStage;

    return matchesSearch && matchesJob && matchesStage;
  });

  // Calculate high-level stats for candidates dashboard
  const totalCount = filteredApps.length;
  const newCount = filteredApps.filter(a => a.stage === 'applied').length;
  const shortlistCount = filteredApps.filter(a => a.stage === 'shortlisted').length;
  const interviewCount = filteredApps.filter(a => a.stage === 'interview').length;
  const hireCount = filteredApps.filter(a => a.stage === 'hired' || a.stage === 'offer').length;

  if (loading) {
    return (
      <div className="h-96 flex flex-col items-center justify-center gap-4">
        <Loader2 className="animate-spin text-blue-600" size={40} />
        <p className="text-xs font-black uppercase tracking-widest text-slate-400">Assembling pipeline...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-primary">Candidates</h1>
          <p className="text-sm md:text-base mt-1 text-slate-400 font-bold">
            Manage all active applicants, screen resumes, and move them through your hiring stages.
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: 'Total Candidates', value: totalCount, icon: Users, bg: 'bg-slate-50/50', border: 'border-slate-200/60', text: 'text-slate-600' },
          { label: 'New Applied', value: newCount, icon: Clock, bg: 'bg-blue-50/40', border: 'border-blue-100', text: 'text-blue-600' },
          { label: 'Shortlisted', value: shortlistCount, icon: Sparkles, bg: 'bg-purple-50/40', border: 'border-purple-100', text: 'text-purple-600' },
          { label: 'Interviews', value: interviewCount, icon: Calendar, bg: 'bg-amber-50/40', border: 'border-amber-100', text: 'text-amber-600' },
          { label: 'Offers & Hires', value: hireCount, icon: CheckCircle2, bg: 'bg-emerald-50/40', border: 'border-emerald-100', text: 'text-emerald-600' }
        ].map((stat, idx) => (
          <div 
            key={idx}
            className={`p-4 md:p-5 rounded-2xl border ${stat.border} ${stat.bg} flex items-center justify-between shadow-sm hover:shadow-md transition-all hover:scale-[1.02] duration-300`}
          >
            <div className="space-y-1 overflow-hidden min-w-0">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest truncate">{stat.label}</p>
              <p className="text-2xl font-black text-slate-700">{stat.value}</p>
            </div>
            <div className={`w-10 h-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center shadow-sm shrink-0 ml-2 ${stat.text}`}>
              <stat.icon size={18} />
            </div>
          </div>
        ))}
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-3xl border border-slate-100 shadow-sm overflow-hidden bg-white">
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
                className="w-full h-12 pl-12 pr-6 rounded-2xl bg-white border border-slate-200 focus:ring-4 focus:ring-blue-50 focus:border-blue-400 outline-none text-xs font-bold text-slate-700 transition-all placeholder:text-slate-400"
              />
            </div>

            {/* Filter by Job posting */}
            <div className="relative">
              <select 
                value={selectedJobId}
                onChange={e => setSelectedJobId(e.target.value)}
                className="w-full h-12 px-5 rounded-2xl bg-white border border-slate-200 focus:ring-4 focus:ring-blue-50 focus:border-blue-400 outline-none text-xs font-bold text-slate-750 appearance-none cursor-pointer"
              >
                <option value="all">All Job Postings</option>
                {jobs.map(job => (
                  <option key={job.id} value={job.id}>{job.title}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
            </div>

            {/* Filter by Stage */}
            <div className="relative">
              <select 
                value={selectedStage}
                onChange={e => setSelectedStage(e.target.value)}
                className="w-full h-12 px-5 rounded-2xl bg-white border border-slate-200 focus:ring-4 focus:ring-blue-50 focus:border-blue-400 outline-none text-xs font-bold text-slate-750 appearance-none cursor-pointer"
              >
                <option value="all">All Stages</option>
                {STAGES.map(stage => (
                  <option key={stage.id} value={stage.id}>{stage.title}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
            </div>

          </div>
        </div>

        {/* Candidates Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/20 border-b border-slate-50">
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Candidate</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Applied For</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Status</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Applied Date</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredApps.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center">
                    <div className="w-16 h-16 bg-slate-50 rounded-3xl flex items-center justify-center mx-auto mb-4">
                      <Users size={24} className="text-slate-300" />
                    </div>
                    <p className="text-slate-400 font-bold italic">No candidates matching the criteria.</p>
                  </td>
                </tr>
              ) : (
                filteredApps.map((app) => {
                  const currentStageObj = STAGES.find(s => s.id === app.stage) || STAGES[0];
                  return (
                    <tr key={app.id} className="group hover:bg-slate-50/30 transition-colors">
                      {/* Candidate Avatar, Name, Email */}
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 font-black text-sm uppercase shrink-0">
                            {app.user?.name?.charAt(0) || <User size={18} />}
                          </div>
                          <div>
                            <h4 className="font-black text-slate-700 text-sm">{app.user?.name}</h4>
                            <p className="text-[10px] font-medium text-slate-400 lowercase">{app.user?.email}</p>
                          </div>
                        </div>
                      </td>

                      {/* Applied Job Info */}
                      <td className="px-8 py-5">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-700 text-sm line-clamp-1">{app.job?.title}</span>
                            <Link href={`/jobs/${app.job?.slug}`} target="_blank" title="View Job Page">
                              <ExternalLink size={13} className="text-slate-350 hover:text-blue-600 transition-colors" />
                            </Link>
                          </div>
                          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">
                            {app.job?.category?.name}
                          </p>
                        </div>
                      </td>

                      {/* Hiring Stage / Status Dropdown */}
                      <td className="px-8 py-5">
                        <div className="relative inline-block group/stage">
                          <select 
                            value={app.stage}
                            onChange={e => handleStageChange(app.id, e.target.value)}
                            className={`pl-3 pr-8 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border appearance-none cursor-pointer outline-none transition-all ${currentStageObj.bg} ${currentStageObj.text} ${currentStageObj.border} hover:shadow-sm`}
                          >
                            {STAGES.map(stage => (
                              <option key={stage.id} value={stage.id} className="bg-white text-slate-700 uppercase font-black tracking-widest text-[10px]">
                                {stage.title}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className={`absolute right-2.5 top-1/2 -translate-y-1/2 ${currentStageObj.text} pointer-events-none`} size={11} />
                        </div>
                      </td>

                      {/* Applied Date */}
                      <td className="px-8 py-5">
                        <span className="text-xs font-bold text-slate-500">
                          {new Date(app.created_at).toLocaleDateString(undefined, { 
                            year: 'numeric', 
                            month: 'short', 
                            day: 'numeric' 
                          })}
                        </span>
                      </td>

                      {/* Action buttons */}
                      <td className="px-8 py-5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          
                          {/* Messages */}
                          <button 
                            onClick={() => setActiveChatApp(app)}
                            className="p-2 rounded-xl border border-slate-100 text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-all"
                            title="Chat Candidate"
                          >
                            <MessageSquare size={15} />
                          </button>

                          {/* View Resume */}
                          {(app.resume || app.resume_id) && (
                            <button 
                              onClick={() => {
                                if (app.resume) {
                                  setActiveResume(app.resume);
                                } else {
                                  window.open(`/api/backend/resume/${app.resume_id}/download`, '_blank');
                                }
                              }}
                              className="p-2 rounded-xl border border-slate-100 text-slate-400 hover:text-purple-600 hover:bg-purple-50 transition-all"
                              title="View Resume"
                            >
                              <FileText size={15} />
                            </button>
                          )}

                          {/* Delete Application */}
                          <button 
                            onClick={() => setIsDeleteOpen(app)}
                            className="p-2 rounded-xl border border-slate-100 text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all"
                            title="Delete candidate"
                          >
                            <Trash2 size={15} />
                          </button>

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

      {/* Realtime Chat Drawer Integration */}
      {activeChatApp && currentUser && (
        <ChatDrawer
          isOpen={!!activeChatApp}
          onClose={() => setActiveChatApp(null)}
          jobId={Number(activeChatApp.job?.id)}
          jobTitle={activeChatApp.job?.title}
          partnerId={activeChatApp.user?.id}
          partnerName={activeChatApp.user?.name}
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
                <h3 className="text-lg font-black text-slate-700 leading-tight">Delete Candidate Application</h3>
                <p className="text-xs font-medium text-slate-500">
                  This action is permanent and cannot be undone.
                </p>
              </div>
            </div>

            {/* Modal Content */}
            <p className="text-sm font-semibold text-slate-600 leading-relaxed">
              Are you sure you want to permanently delete the application from <span className="font-black text-slate-700">{isDeleteOpen.user?.name}</span> for the <span className="font-black text-slate-700">{isDeleteOpen.job?.title}</span> position?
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
                onClick={() => handleDeleteApplication(isDeleteOpen.id)}
              >
                Delete Profile
              </button>
            </div>
          </div>
        </div>
      )}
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
