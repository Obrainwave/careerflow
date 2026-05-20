'use client';

import React, { useState, useEffect } from 'react';
import { X, FileText, Send, Loader2, CheckCircle2, Check, Plus } from 'lucide-react';
import Mustache from 'mustache';
import { candidateApi, authApi } from '@/lib/api';
import toast from 'react-hot-toast';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  job: {
    id: number;
    title: string;
    resume_required?: boolean;
    company: { name: string } | null;
  };
  onSuccess?: () => void;
}

import ResumeMiniPreview from '@/app/candidate/components/ResumeMiniPreview';

export default function ApplicationDrawer({ isOpen, onClose, job, onSuccess }: Props) {
  const [resumes, setResumes] = useState<any[]>([]);
  const [selectedResume, setSelectedResume] = useState<number | null>(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetchingResumes, setFetchingResumes] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchUserAndResumes();
      setSubmitted(false);
    }
  }, [isOpen]);

  const fetchUserAndResumes = async () => {
    setFetchingResumes(true);
    try {
      const me = await authApi.me();
      setUser(me);
      
      if (me && me.role === 'user') {
        const data = await candidateApi.getMyResumes();
        const resumeList = data.data || data;
        setResumes(Array.isArray(resumeList) ? resumeList : []);
        if (Array.isArray(resumeList) && resumeList.length > 0) {
          setSelectedResume(resumeList[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to fetch user/resumes:', err);
    } finally {
      setFetchingResumes(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (job.resume_required && !selectedResume) {
      toast.error('Please select a resume to apply.');
      return;
    }

    setLoading(true);
    try {
      await candidateApi.submitApplication({
        job_posting_id: job.id,
        resume_id: selectedResume,
        cover_letter: coverLetter,
      });
      setSubmitted(true);
      toast.success('Application submitted successfully!');
      if (onSuccess) {
        onSuccess();
      }
      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit application');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity animate-in fade-in duration-300"
        onClick={onClose}
      />
      
      <div className="absolute inset-y-0 right-0 w-full max-w-xl bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-500">
        {/* Header */}
        <div className="px-8 py-4 border-b border-gray-200 flex items-center justify-between bg-slate-50/50">
          <div>
            <h2 className="text-xl font-black text-primary">Apply for Position</h2>
            <p className="text-xs font-bold text-slate-500 mt-0.5">{job.title} — {job.company?.name}</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-white rounded-xl transition-all border border-transparent hover:border-slate-200"
          >
            <X size={20} className="text-slate-400" />
          </button>
        </div>

        {submitted ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
            <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center animate-bounce">
              <CheckCircle2 size={40} className="text-emerald-500" />
            </div>
            <h3 className="text-2xl font-black text-slate-900">Success!</h3>
            <p className="text-slate-500 max-w-xs">Your application has been sent to {job.company?.name}. You'll be notified of any updates.</p>
          </div>
        ) : !user ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-6">
            <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Loader2 size={24} className="text-blue-500 animate-spin" />
            </div>
            <p className="text-slate-500 font-bold italic">Checking your account...</p>
          </div>
        ) : user.role !== 'user' ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-6">
            <div className="w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <FileText size={24} className="text-amber-500" />
            </div>
            <p className="text-slate-900 font-bold">Only Job Seeker accounts can apply for jobs.</p>
            <p className="text-slate-500 text-sm">Please log in with a Job Seeker account to continue.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-8">
            {/* Resume Selection */}
            <div className="space-y-4">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                <FileText size={14} />
                Select Your Resume {job.resume_required && <span className="text-red-500">*</span>}
              </label>
              
              {fetchingResumes ? (
                <div className="h-24 rounded-2xl bg-slate-50 animate-pulse flex items-center justify-center">
                   <Loader2 size={18} className="text-slate-300 animate-spin" />
                </div>
              ) : resumes.length === 0 ? (
                <div className="p-6 rounded-2xl border-2 border-dashed border-slate-200 text-center space-y-3">
                  <p className="text-sm font-bold text-slate-400">No resumes found in your profile.</p>
                  <a 
                    href="/resume-builder" 
                    className="inline-block text-xs font-black text-blue-600 hover:underline"
                  >
                    + Create a Resume Now
                  </a>
                </div>
              ) : (
                <div className="flex gap-4 overflow-x-auto pb-4 px-1 -mx-1 snap-x scrollbar-hide">
                  {resumes.map(r => (
                    <div 
                      key={r.id}
                      onClick={() => setSelectedResume(r.id)}
                      className={`flex-none w-48 snap-start group cursor-pointer transition-all ${
                        selectedResume === r.id ? 'scale-[1.02]' : 'hover:scale-[1.01]'
                      }`}
                    >
                      <div className={`
                        aspect-[210/297] rounded-2xl border-4 overflow-hidden mb-3 transition-all relative
                        ${selectedResume === r.id ? 'border-blue-600 shadow-xl' : 'border-white shadow-md hover:border-slate-200'}
                      `}>
                        <div className="w-full h-full relative">
                          {r.template?.html_content ? (
                            <ResumeMiniPreview resume={r} />
                          ) : r.template?.thumbnail ? (
                            <img 
                              src={r.template.thumbnail.startsWith('http') ? r.template.thumbnail : `${process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:8300'}/storage/${r.template.thumbnail}`} 
                              alt={r.job_title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-slate-50 flex items-center justify-center">
                              <FileText size={48} className="text-slate-200" />
                            </div>
                          )}
                        </div>
                        
                        {/* Status Badge */}
                        <div className="absolute top-3 left-3">
                           <span className={`text-[9px] font-black uppercase px-2 py-1 rounded-lg backdrop-blur-md ${
                             r.status === 'ready' ? 'bg-emerald-500/80 text-white' : 'bg-amber-500/80 text-white'
                           }`}>
                             {r.status}
                           </span>
                        </div>

                        {/* Selected Indicator */}
                        {selectedResume === r.id && (
                          <div className="absolute inset-0 bg-blue-600/10 flex items-center justify-center">
                            <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-lg">
                              <Check size={20} strokeWidth={3} />
                            </div>
                          </div>
                        )}
                      </div>
                      
                      <div className="px-1">
                        <h4 className={`text-sm font-bold truncate ${selectedResume === r.id ? 'text-blue-600' : 'text-slate-900'}`}>
                          {r.title || r.job_title || `${r.full_name}'s Resume`}
                        </h4>
                        <p className="text-[10px] font-bold text-slate-400 mt-0.5 uppercase tracking-wider">
                          {new Date(r.updated_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                  
                  {/* Create New Shortcut */}
                  <a 
                    href="/resume-builder"
                    className="flex-none w-48 snap-start group"
                  >
                    <div className="aspect-[210/297] rounded-2xl border-4 border-dashed border-slate-200 flex flex-col items-center justify-center gap-3 hover:border-blue-300 hover:bg-blue-50/30 transition-all text-slate-400 hover:text-blue-600">
                      <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-white group-hover:shadow-md transition-all">
                        <Plus size={24} />
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-widest">Create New</span>
                    </div>
                  </a>
                </div>
              )}
            </div>

            {/* Cover Letter */}
            <div className="space-y-4">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Cover Letter / Personal Note (Optional)
              </label>
              <textarea 
                className="w-full h-48 p-5 rounded-2xl bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none text-sm leading-relaxed transition-all resize-none"
                placeholder="Briefly explain why you're a good fit for this role..."
                value={coverLetter}
                onChange={e => setCoverLetter(e.target.value)}
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || (job.resume_required && !selectedResume)}
              className="w-full py-4 bg-[var(--secondary)] text-white rounded-2xl font-black shadow-lg shadow-blue-200 flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:scale-100"
            >
              {loading ? (
                <Loader2 className="animate-spin" size={20} />
              ) : (
                <>
                  <Send size={18} />
                  <span>Submit Application</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
