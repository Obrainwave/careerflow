'use client';

import React, { useEffect, useState } from 'react';
import { candidateApi } from '@/lib/api';
import { 
  FileText, 
  Plus, 
  Download, 
  MoreVertical, 
  Loader2, 
  Trash2,
  ExternalLink,
  RefreshCw,
  User
} from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import ResumeMiniPreview from '../components/ResumeMiniPreview';

import { useRouter } from 'next/navigation';

export default function ResumesPage() {
  const router = useRouter();
  const [resumes, setResumes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    // Bust Next.js router cache so we always get fresh data
    router.refresh();
    fetchResumes();

    // Re-fetch when the tab becomes visible again (e.g. returning from builder)
    const onVisible = () => {
      if (document.visibilityState === 'visible') fetchResumes();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  const fetchResumes = async () => {
    try {
      setLoading(true);
      const data = await candidateApi.getMyResumes();
      const list = data.data || data;
      setResumes(Array.isArray(list) ? list : []);
    } catch (err) {
      toast.error('Failed to load resumes');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (resume: any) => {
    try {
      // Prepare data for the builder
      const draft = {
        full_name: resume.full_name,
        email: resume.email,
        phone: resume.phone,
        location: resume.location,
        website: resume.website,
        job_title: resume.job_title,
        summary: resume.summary,
        experience: resume.experience || [],
        education: resume.education || [],
        skills: resume.skills || [],
        projects: resume.projects || [],
        certifications: resume.certifications || [],
        languages: resume.languages || [],
        references: resume.references || [],
        social_links: resume.social_links || [],
        hobbies: resume.hobbies || [],
      };
      
      localStorage.setItem('resume_builder_draft', JSON.stringify(draft));
      localStorage.setItem('resume_builder_id', resume.id.toString());
      if (resume.template_id) {
        localStorage.setItem('resume_builder_template_id', resume.template_id.toString());
      }
      
      router.push('/resume-builder');
    } catch (err) {
      toast.error('Failed to prepare resume for editing');
    }
  };

  const handleDownload = async (resume: any) => {
    if (resume.status === 'ready' && resume.pdf_path) {
      window.open(`/api/backend/resume/${resume.id}/download`, '_blank');
      return;
    }
    
    // Not ready, need to generate
    const toastId = toast.loading('Generating your PDF, please wait...');
    try {
      // 1. Trigger generation by saving without auto_save
      const res = await fetch('/api/backend/resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...resume,
          resume_id: resume.id
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to start generation');
      }

      // Update local state to show it's processing
      setResumes(prev => prev.map(r => r.id === resume.id ? { ...r, status: 'processing' } : r));

      // 2. Poll for status
      let attempts = 0;
      const maxAttempts = 30; // 1 minute
      
      const poll = async () => {
        if (attempts >= maxAttempts) {
          toast.error('Generation timed out.', { id: toastId });
          setResumes(prev => prev.map(r => r.id === resume.id ? { ...r, status: 'failed' } : r));
          return;
        }
        
        try {
          const statusData = await candidateApi.getResumeStatus(resume.id);
          
          if (statusData.status === 'ready') {
            toast.success('Resume is ready!', { id: toastId });
            window.open(`/api/backend/resume/${resume.id}/download`, '_blank');
            setResumes(prev => prev.map(r => r.id === resume.id ? { ...r, status: 'ready', pdf_path: 'generated' } : r));
          } else if (statusData.status === 'failed') {
            toast.error('Generation failed.', { id: toastId });
            setResumes(prev => prev.map(r => r.id === resume.id ? { ...r, status: 'failed' } : r));
          } else {
            attempts++;
            setTimeout(poll, 2000);
          }
        } catch (e) {
          attempts++;
          setTimeout(poll, 2000);
        }
      };
      
      setTimeout(poll, 2000);
    } catch (error: any) {
      toast.error(error.message, { id: toastId });
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    
    try {
      setIsDeleting(true);
      await candidateApi.deleteResume(deleteId);
      setResumes(prev => prev.filter(r => r.id !== deleteId));
      toast.success('Resume deleted successfully');
    } catch (err) {
      toast.error('Failed to delete resume');
    } finally {
      setIsDeleting(false);
      setDeleteId(null);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-[#071275]">My Resumes</h1>
          <p className="text-slate-500 font-medium mt-1">Manage, preview, and download your professional resumes.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/candidate/profile?tab=resume"
            className="flex items-center justify-center gap-2 px-5 py-3 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl font-black uppercase tracking-widest text-[11px] hover:bg-blue-100 transition-all active:scale-95"
          >
            <User size={18} />
            <span>Update Profile & Resume</span>
          </Link>
          <Link 
            href="/resume-builder"
            onClick={() => {
              localStorage.removeItem('resume_builder_id');
              localStorage.removeItem('resume_builder_draft');
              localStorage.removeItem('resume_builder_template_id');
            }}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-secondary text-white rounded-xl font-black uppercase tracking-widest text-[11px] hover:scale-105 transition-all shadow-xl shadow-blue-500/20 active:scale-95"
          >
            <Plus size={18} strokeWidth={3} />
            <span>Create New Resume</span>
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="flex overflow-x-auto snap-x scrollbar-hide md:grid md:grid-cols-2 xl:grid-cols-3 gap-8 -mx-4 px-4 md:mx-0 md:px-0">
           {[1,2,3].map(i => (
             <div key={i} className="flex-none w-[85vw] md:w-auto snap-start aspect-[210/297] bg-slate-100 rounded-[2.5rem] animate-pulse border-4 border-white shadow-sm" />
           ))}
        </div>
      ) : resumes.length === 0 ? (
        <div className="bg-white rounded-[2rem] p-8 text-center border-2 border-dashed border-slate-200 shadow-sm">
           <div className="w-24 h-24 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-8">
              <FileText size={48} className="text-blue-500" />
           </div>
           <h2 className="text-xl text-2xl font-black text-[#071275]">No Resumes Found</h2>
           <p className="text-slate-500 mt-3 max-w-sm mx-auto font-medium text-[12px] md:text-sm">You haven't created any professional resumes yet. Use our builder to stand out from the crowd.</p>
           <Link 
             href="/resume-builder"
             className="w-full flex justify-center items-center mt-5 px-8 py-4 bg-primary text-white rounded-xl font-black tracking-widest text-xs hover:scale-105 transition-all shadow-xl"
           >
             Start Building Now
           </Link>
        </div>
      ) : (
        <div className="flex overflow-x-auto snap-x scrollbar-hide md:grid md:grid-cols-2 xl:grid-cols-3 gap-8 pb-12 -mx-4 px-4 md:mx-0 md:px-0">
          {resumes.map(r => (
            <div key={r.id} className="flex-none w-[85vw] md:w-auto snap-start group animate-in zoom-in-95 duration-500">
               {/* Preview Card */}
               <div className="aspect-[210/297] bg-white rounded-[2.5rem] border-4 border-white shadow-xl overflow-hidden relative transition-all group-hover:scale-[1.03] group-hover:shadow-2xl">
                  <div className="w-full h-full opacity-90 group-hover:opacity-100 transition-opacity">
                    <ResumeMiniPreview resume={r} />
                  </div>
                  
                  {/* Hover Overlay Actions */}
                  <div className="absolute inset-0 bg-[#071275]/60 opacity-0 group-hover:opacity-100 transition-all duration-300 flex flex-col items-center justify-center gap-4 backdrop-blur-[2px]">
                    <button 
                      onClick={() => handleDownload(r)}
                      className="w-14 h-14 bg-white rounded-full flex items-center justify-center text-blue-600 shadow-2xl hover:scale-110 active:scale-90 transition-all"
                      title="Download PDF"
                    >
                      <Download size={28} />
                    </button>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => handleEdit(r)}
                        className="w-10 h-10 bg-white/20 hover:bg-white/40 rounded-full flex items-center justify-center text-white backdrop-blur-md transition-all"
                        title="Edit Resume"
                      >
                        <RefreshCw size={18} />
                      </button>
                      <button 
                        onClick={() => setDeleteId(r.id)}
                        className="w-10 h-10 bg-red-500/20 hover:bg-red-500/80 rounded-full flex items-center justify-center text-white backdrop-blur-md transition-all"
                        title="Delete"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div className="absolute top-8 left-8">
                    <span className={`text-[10px] font-black uppercase px-4 py-2 rounded-2xl backdrop-blur-md shadow-lg flex items-center gap-2 ${
                      r.status === 'ready' ? 'bg-emerald-500/90 text-white' : 'bg-amber-500/90 text-white'
                    }`}>
                      {r.status === 'processing' && <Loader2 size={12} className="animate-spin" />}
                      {r.status}
                    </span>
                  </div>
               </div>

               {/* Info Section */}
               <div className="mt-6 px-4 flex items-start justify-between">
                 <div className="flex-1 min-w-0">
                    <h3 className="font-black text-[#071275] truncate text-lg">
                      {r.title || r.job_title || `${r.full_name}'s Resume`}
                    </h3>
                    <div className="flex items-center gap-3 mt-1">
                      <p className="text-[9px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        {new Date(r.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                      <div className="w-1 h-1 rounded-full bg-slate-300" />
                      <p className="text-[9px] md:text-[10px] font-black text-blue-600 uppercase tracking-widest">
                        {r.template?.name || 'Standard'} Template
                      </p>
                    </div>
                 </div>
                 <div className="relative group/menu">
                    <button className="p-2 text-slate-300 hover:text-blue-600 transition-colors">
                        <MoreVertical size={20} />
                    </button>
                 </div>
               </div>
            </div>
          ))}

          {/* New Resume Placeholder Card */}
          <Link 
            href="/resume-builder"
            onClick={() => {
              localStorage.removeItem('resume_builder_id');
              localStorage.removeItem('resume_builder_draft');
              localStorage.removeItem('resume_builder_template_id');
            }}
            className="flex-none w-[85vw] md:w-auto snap-start group animate-in zoom-in-95 duration-500 delay-150"
          >
             <div className="aspect-[210/297] bg-slate-50 rounded-[2.5rem] border-4 border-dashed border-slate-200 flex flex-col items-center justify-center gap-6 group-hover:border-blue-300 group-hover:bg-blue-50/30 transition-all text-slate-300 group-hover:text-blue-600">
                <div className="w-20 h-20 rounded-full bg-white border border-slate-100 flex items-center justify-center group-hover:shadow-xl transition-all group-hover:scale-110">
                   <Plus size={32} strokeWidth={3} />
                </div>
                <div className="text-center">
                  <p className="text-[11px] font-black uppercase tracking-[0.2em]">Build New</p>
                  <p className="text-[10px] font-bold opacity-60 mt-1">Stand out from the crowd</p>
                </div>
             </div>
          </Link>
        </div>
      )}
      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setDeleteId(null)} />
          <div className="relative bg-white rounded-[1rem] px-8 py-6 max-w-sm w-full shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 bg-red-50 rounded-xl flex items-center justify-center mb-3">
              <Trash2 size={20} className="text-red-500" />
            </div>
            <h3 className="text-lg font-black text-[#071275]">Delete Resume?</h3>
            <p className="text-slate-500 text-sm mt-1">
              Are you sure you want to delete this resume? This action cannot be undone and will remove the PDF file.
            </p>
            <div className="grid grid-cols-2 gap-4 mt-4">
              <button 
                onClick={() => setDeleteId(null)}
                className="py-2 px-6 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all"
              >
                Cancel
              </button>
              <button 
                onClick={confirmDelete}
                disabled={isDeleting}
                className="py-2 px-6 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isDeleting ? <Loader2 size={18} className="animate-spin" /> : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
