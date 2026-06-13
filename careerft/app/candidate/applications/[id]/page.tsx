'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { candidateApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, ChevronLeft, Building2, Clock, MapPin, ExternalLink, Calendar, MessageSquare, PlayCircle, Star, ThumbsUp, Briefcase } from 'lucide-react';
import Link from 'next/link';
import CandidateTimeline from '@/components/employer/CandidateTimeline';
import type { TimelineEvent } from '@/components/employer/CandidateTimeline';
import { getImageUrl } from '@/lib/util';

export default function CandidateApplicationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const applicationId = Number(params.id);

  const [application, setApplication] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  const [activeTab, setActiveTab] = useState<'timeline' | 'details' | 'assessments'>('timeline');
  const [timelineEvents, setTimelineEvents] = useState<TimelineEvent[]>([]);
  const [timelineLoading, setTimelineLoading] = useState(false);

  useEffect(() => {
    fetchApplication();
    fetchTimeline();
  }, [applicationId]);

  const fetchApplication = async () => {
    try {
      setLoading(true);
      const app = await candidateApi.getApplication(applicationId);
      setApplication(app);
    } catch (error) {
      toast.error('Failed to load application');
    } finally {
      setLoading(false);
    }
  };

  const fetchTimeline = async () => {
    if (timelineLoading) return;
    setTimelineLoading(true);
    try {
      const events = await candidateApi.getApplicationTimeline(applicationId);
      setTimelineEvents(events || []);
    } catch {
      // silently fail — timeline is non-critical
    } finally {
      setTimelineLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <Loader2 className="w-8 h-8 text-[var(--secondary)] animate-spin mb-4" />
        <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Loading Details...</p>
      </div>
    );
  }

  if (!application) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <div className="text-slate-400 font-medium">Application not found</div>
        <button onClick={() => router.back()} className="mt-4 text-blue-600 hover:underline">Go Back</button>
      </div>
    );
  }

  const job = application.job_posting;
  const company = job?.company;
  const stage = application.stage;

  return (
    <div className="space-y-3 max-w-5xl mx-auto animate-in fade-in duration-500 pb-20">
      <button 
        onClick={() => router.push('/candidate/applications')}
        className="flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-slate-600 uppercase tracking-widest transition-colors group"
      >
        <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center group-hover:bg-slate-200 transition-colors">
          <ChevronLeft size={14} />
        </div>
        Back to Applications
      </button>

      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-8 shadow-sm relative overflow-hidden">
        {/* Decorative background blob */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 bg-gradient-to-br from-[var(--secondary)]/5 to-[var(--primary)]/5 rounded-full blur-3xl opacity-50 pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-6">
          <div className="w-24 h-24 rounded-3xl bg-slate-50 border-2 border-white shadow-lg shadow-slate-200/50 flex items-center justify-center overflow-hidden shrink-0">
            {company?.logo ? (
              <img src={getImageUrl(company.logo)} alt={company.name} className="w-full h-full object-contain p-2 bg-white" />
            ) : (
              <Briefcase size={32} className="text-slate-300" />
            )}
          </div>
          
          <div className="flex-1 space-y-4 w-full">
            <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-4">
              <div className="flex flex-col items-center md:items-start">
                <h1 className="text-2xl md:text-3xl font-black text-primary tracking-tight text-center md:text-start">{job?.title}</h1>
                <Link href={`/companies/${company?.slug}`} className="text-lg font-bold text-slate-500 hover:text-secondary flex items-center gap-2 mt-1 w-max transition-colors">
                  <Building2 size={18} />
                  {company?.name}
                </Link>
              </div>

              <div className="flex flex-col items-center md:items-end gap-2 shrink-0">
                <div className="px-4 py-1.5 rounded-full text-[9px] md:text-xs font-black uppercase tracking-widest bg-blue-50 text-blue-600 border border-blue-100 shadow-sm">
                  Stage: {stage?.name || 'Applied'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-slate-400">
              <div className="flex items-center gap-1.5 capitalize">
                <MapPin size={14} />
                {job?.location || 'Remote'}
              </div>
              <div className="flex items-center gap-1.5">
                <Clock size={14} />
                Applied {new Date(application.created_at).toLocaleDateString()}
              </div>
              <Link href={`/jobs/${job?.slug}`} target="_blank" className="flex items-center gap-1.5 hover:text-blue-600 transition-colors">
                <ExternalLink size={14} />
                View Job Details
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 px-4 scrollbar-hide">
        {[
          { id: 'timeline', label: 'Timeline & Progress', icon: <Clock size={16} /> },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id as any)}
            className={`
              flex items-center gap-2 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all shrink-0
              ${activeTab === t.id 
                ? 'bg-[var(--primary)] text-white shadow-lg shadow-slate-900/10 scale-105' 
                : 'bg-white text-slate-400 hover:bg-slate-50 border border-slate-100'}
            `}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {activeTab === 'timeline' && (
            <div className="bg-white rounded-3xl border border-slate-100 p-8 shadow-sm">
              <h2 className="text-xl font-black text-primary mb-6 flex items-center gap-2">
                <Clock className="text-secondary" />
                Application Journey
              </h2>
              {timelineLoading ? (
                <div className="flex justify-center p-8">
                  <Loader2 className="w-6 h-6 animate-spin text-slate-300" />
                </div>
              ) : (
                <CandidateTimeline events={timelineEvents} isCandidateView={true} />
              )}
            </div>
          )}
        </div>

        {/* Right Sidebar - Action Context */}
        <div className="space-y-6">
          {/* Quick Actions Card */}
          <div className="bg-primary rounded-2xl p-6 text-white shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl pointer-events-none" />
            <h3 className="text-sm font-black uppercase tracking-widest text-white mb-4">Required Actions</h3>
            
            <div className="space-y-3">
              {(stage?.type === 'quiz' || stage?.type === 'coding') ? (
                <Link
                  href={`/candidate/applications/${application.id}/assessment`}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[var(--accent)] hover:bg-[var(--accent)]/90 text-white rounded-xl font-bold transition-all text-sm shadow-lg shadow-purple-500/20"
                >
                  <PlayCircle size={16} />
                  Take Assessment
                </Link>
              ) : (
                <div className="text-center py-6 border-2 border-dashed border-white/10 rounded-2xl">
                  <p className="text-xs font-bold text-slate-400">No actions required right now</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
