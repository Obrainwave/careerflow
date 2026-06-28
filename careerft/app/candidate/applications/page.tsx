'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Briefcase, Clock, ChevronRight, MapPin, ExternalLink, Trash2, Loader2, Search, Filter, AlertTriangle, MessageSquare, Eye } from 'lucide-react';
import { candidateApi, authApi } from '@/lib/api';
import Link from 'next/link';
import toast from 'react-hot-toast';
import ChatDrawer from '@/app/components/ChatDrawer';
import { getImageUrl } from '@/lib/util';

export default function CandidateApplicationsPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center"><Loader2 className="animate-spin text-blue-600 mx-auto" size={32} /></div>}>
      <CandidateApplicationsContent />
    </Suspense>
  );
}

function CandidateApplicationsContent() {
  const searchParams = useSearchParams();
  const stageFilter = searchParams.get('stage') || undefined;

  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<any>(null);
  const [withdrawId, setWithdrawId] = useState<number | null>(null);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [activeChatApp, setActiveChatApp] = useState<any>(null);

  useEffect(() => {
    fetchApplications();
  }, [page, stageFilter]);

  useEffect(() => {
    authApi.me().then(user => {
      if (user) {
        setCurrentUser(user);
      }
    });
  }, []);

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const data = await candidateApi.getApplications(page, stageFilter);
      setApplications(data.data);
      setMeta(data);
    } catch (err) {
      console.error('Failed to fetch applications:', err);
      toast.error('Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = (id: number) => {
    setWithdrawId(id);
  };

  const confirmWithdraw = async () => {
    if (!withdrawId) return;

    setIsWithdrawing(true);
    try {
      await candidateApi.withdrawApplication(withdrawId);
      toast.success('Application withdrawn');
      setWithdrawId(null);
      fetchApplications();
    } catch (err: any) {
      toast.error(err.message || 'Failed to withdraw application');
    } finally {
      setIsWithdrawing(false);
    }
  };

  const getStageColor = (stageObj: any) => {
    const type = typeof stageObj === 'string' ? stageObj : stageObj?.type;
    switch (type?.toLowerCase()) {
      case 'applied':
      case 'screening': return 'bg-blue-50 text-blue-600 border-blue-100';
      case 'assessment':
      case 'shortlisted': return 'bg-purple-50 text-purple-600 border-purple-100';
      case 'interview': return 'bg-amber-50 text-amber-600 border-amber-100';
      case 'offer': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case 'hired': return 'bg-emerald-600 text-white border-emerald-600';
      case 'rejected': return 'bg-red-50 text-red-600 border-red-100';
      default: return 'bg-slate-50 text-slate-600 border-slate-100';
    }
  };

  const getStageName = (stageObj: any) => {
    if (!stageObj) return 'Applied';
    if (typeof stageObj === 'string') return stageObj;
    return stageObj.name || stageObj.type || 'Applied';
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-primary">My Applications</h1>
          <p className="text-xs mt-1 text-slate-500 font-bold tracking-wider">Track your journey with top companies</p>
        </div>
        <Link
          href="/jobs"
          className="flex w-full md:w-auto items-center justify-center gap-2 px-8 py-2.5 md:py-3 bg-[var(--secondary)] text-white font-bold rounded-xl hover:scale-105 active:scale-95 transition-all shadow-lg"
        >
          <Search size={16} />
          Browse Jobs
        </Link>
      </div>
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-48 bg-white rounded-3xl border border-slate-100 animate-pulse" />
          ))}
        </div>
      ) : applications.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-100 p-20 text-center space-y-6 shadow-sm">
          <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <Briefcase size={32} className="text-slate-200" />
          </div>
          <div>
            <h3 className="text-xl font-black text-slate-900">No applications yet</h3>
            <p className="text-slate-400 mt-2 text-sm font-medium">Start your career journey by applying to jobs that match your skills.</p>
          </div>
          <Link
            href="/jobs"
            className="inline-flex items-center gap-2 px-8 py-2.5 md:py-3 bg-[var(--secondary)] text-white font-bold rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-lg"
          >
            Browse Jobs
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {applications.map((app) => (
            <div
              key={app.id}
              className="group bg-white rounded-3xl border border-slate-100 px-6 pt-6 pb-4 shadow-sm hover:shadow-xl hover:scale-[1.02] transition-all relative overflow-hidden"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center overflow-hidden shrink-0">
                  {app.job_posting?.company?.logo ? (
                    <img src={getImageUrl(app.job_posting.company.logo)} alt={app.job_posting.company.name} className="w-full h-full object-contain" />
                  ) : (
                    <Briefcase className="text-slate-300" size={20} />
                  )}
                </div>
                <div className={`px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest border ${getStageColor(app.stage)}`}>
                  {getStageName(app.stage)}
                </div>
              </div>

              <div className="space-y-1">
                <h3 className="font-black text-primary group-hover:text-secondary transition-colors">{app.job_posting?.title}</h3>
                <p className="text-xs font-bold text-slate-400">{app.job_posting?.company?.name}</p>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <Clock size={12} />
                  {new Date(app.created_at).toLocaleDateString()}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleWithdraw(app.id)}
                    className="p-2 rounded-xl text-slate-300 hover:text-red-500 hover:bg-red-50 transition-all"
                    title="Withdraw Application"
                  >
                    <Trash2 size={16} />
                  </button>
                  <button
                    onClick={() => setActiveChatApp(app)}
                    className="p-2 rounded-xl text-slate-300 hover:text-blue-600 hover:bg-blue-50 transition-all"
                    title="Chat with Employer"
                  >
                    <MessageSquare size={16} />
                  </button>
                  <Link
                    href={`/candidate/applications/${app.id}`}
                    className="p-2 rounded-xl text-slate-300 hover:text-indigo-600 hover:bg-indigo-50 transition-all"
                    title="View Timeline & Details"
                  >
                    <Eye size={16} />
                  </Link>
                  <Link
                    href={`/jobs/${app.job_posting?.slug}`}
                    className="p-2 rounded-xl text-slate-300 hover:text-blue-600 hover:bg-blue-50 transition-all"
                    title="View Job Posting"
                  >
                    <ExternalLink size={16} />
                  </Link>
                </div>
              </div>
              {(app.stage?.type === 'quiz' || app.stage?.type === 'coding') && (
                <Link
                  href={`/candidate/applications/${app.id}/assessment`}
                  className="flex items-center justify-center px-2 py-3 mt-3 rounded-xl bg-accent text-white text-xs font-black uppercase tracking-widest hover:bg-accent/80 shadow-md shadow-purple-200 transition-all"
                >
                  Take Assessment
                </Link>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Withdraw Confirmation Modal */}
      {withdrawId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 py-2">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setWithdrawId(null)} />
          <div className="relative bg-white rounded-3xl px-8 py-6 max-w-sm w-full shadow-2xl animate-in zoom-in-95 duration-200 border border-slate-100">
            <div className="w-12 h-12 bg-red-50 rounded-xl flex items-center justify-center mb-3">
              <AlertTriangle size={20} className="text-red-500" />
            </div>
            <h3 className="text-xl font-black text-slate-900 tracking-tight">Withdraw Application?</h3>
            <p className="text-slate-500 text-sm mt-2 leading-relaxed font-medium">
              Are you sure you want to withdraw your application? This action <span className="font-bold text-slate-900">cannot be undone</span> and the employer will no longer see your profile.
            </p>
            <div className="grid grid-cols-2 gap-4 mt-5">
              <button
                onClick={() => setWithdrawId(null)}
                className="py-3 px-6 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all text-xs uppercase tracking-widest"
              >
                Cancel
              </button>
              <button
                onClick={confirmWithdraw}
                disabled={isWithdrawing}
                className="py-3 px-6 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-500/20 disabled:opacity-50 flex items-center justify-center gap-2 text-xs uppercase tracking-widest"
              >
                {isWithdrawing ? 'Withdrawing...' : 'Withdraw'}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeChatApp && currentUser && (
        <ChatDrawer
          isOpen={!!activeChatApp}
          onClose={() => setActiveChatApp(null)}
          jobId={Number(activeChatApp.job_posting?.id || activeChatApp.jobPosting?.id || activeChatApp.job_posting_id)}
          jobTitle={activeChatApp.job_posting?.title || activeChatApp.jobPosting?.title || "Job Application"}
          partnerId={Number(activeChatApp.job_posting?.company?.user_id || activeChatApp.jobPosting?.company?.user_id || activeChatApp.job_posting?.company?.user?.id || activeChatApp.jobPosting?.company?.user?.id || activeChatApp.company?.user_id || activeChatApp.company?.user?.id || activeChatApp.company_user_id || activeChatApp.employer_user_id || activeChatApp.employer_id)}
          partnerName={activeChatApp.job_posting?.company?.name || activeChatApp.jobPosting?.company?.name || activeChatApp.company?.name || "Employer"}
          currentUser={currentUser}
        />
      )}
    </div>
  );
}
