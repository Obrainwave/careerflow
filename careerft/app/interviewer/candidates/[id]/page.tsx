'use client';

import React, { useState, useEffect } from 'react';
import { portalInterviewerApi, employerApi } from '@/lib/api';
import { User, Mail, Phone, Briefcase, Calendar, MapPin, Loader2, ArrowLeft, Trash2, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import NotesTab from '@/app/components/shared/NotesTab';
import RatingsTab from '@/app/components/shared/RatingsTab';
import CandidateTimeline from '@/components/employer/CandidateTimeline';
import type { TimelineEvent } from '@/components/employer/CandidateTimeline';

export default function InterviewerCandidateDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [candidate, setCandidate] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updatingStage, setUpdatingStage] = useState(false);
  const [activeTab, setActiveTab] = useState<'notes' | 'ratings' | 'timeline'>('notes');
  const [timelineEvents, setTimelineEvents] = useState<TimelineEvent[]>([]);
  const [timelineLoading, setTimelineLoading] = useState(false);

  useEffect(() => {
    fetchCandidate();
  }, [id]);

  const fetchCandidate = async () => {
    try {
      const res = await portalInterviewerApi.getCandidate(Number(id));
      setCandidate(res);
    } catch (err: any) {
      toast.error('Failed to load candidate details');
      router.push('/interviewer/candidates');
    } finally {
      setLoading(false);
    }
  };

  const handleStageChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newStageId = Number(e.target.value);
    setUpdatingStage(true);
    try {
      await portalInterviewerApi.updateCandidateStage(Number(id), newStageId);
      toast.success('Stage updated successfully');
      fetchCandidate();
    } catch (err: any) {
      toast.error('Failed to update stage');
    } finally {
      setUpdatingStage(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this application?')) return;
    try {
      await portalInterviewerApi.deleteCandidate(Number(id));
      toast.success('Application deleted');
      router.push('/interviewer/candidates');
    } catch (err: any) {
      toast.error('Failed to delete application');
    }
  };

  const fetchTimeline = async (appId: number) => {
    if (timelineLoading) return;
    setTimelineLoading(true);
    try {
      const events = await employerApi.getApplicationTimeline(appId);
      setTimelineEvents(events || []);
    } catch {
      // silently fail
    } finally {
      setTimelineLoading(false);
    }
  };

  const handleTabChange = (tab: typeof activeTab) => {
    setActiveTab(tab);
    if (tab === 'timeline' && timelineEvents.length === 0 && candidate) {
      fetchTimeline(candidate.id);
    }
  };

  if (loading) {
    return (
      <div className="h-96 flex flex-col items-center justify-center gap-4">
        <Loader2 className="animate-spin text-[var(--primary)]" size={40} />
      </div>
    );
  }

  if (!candidate) return null;

  const user = candidate.user;
  const job = candidate.job_posting;
  const stages = job?.pipeline?.stages || [];
  const currentStageId = candidate.pipeline_stage_id || candidate.stage?.id;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link href="/interviewer/candidates" className="inline-flex items-center text-sm font-bold text-slate-500 hover:text-[var(--primary)] transition-colors">
        <ArrowLeft size={16} className="mr-2" /> Back to Candidates
      </Link>

      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        {/* Header Section */}
        <div className="p-6 md:p-8 border-b border-slate-50 flex flex-col md:flex-row gap-6 items-start justify-between">
          <div className="flex gap-4 items-center">
            <div className="w-16 h-16 rounded-2xl bg-[var(--primary)]/10 flex items-center justify-center text-[var(--primary)] font-black text-2xl uppercase shrink-0">
              {user?.name?.charAt(0) || 'U'}
            </div>
            <div>
              <h1 className="text-2xl font-black text-primary">{user?.name}</h1>
              <div className="flex flex-wrap gap-4 mt-2">
                <span className="flex items-center text-sm font-medium text-slate-500">
                  <Mail size={14} className="mr-1.5" /> {user?.email}
                </span>
                {user?.phone && (
                  <span className="flex items-center text-sm font-medium text-slate-500">
                    <Phone size={14} className="mr-1.5" /> {user?.phone}
                  </span>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={handleDelete}
            className="px-4 py-2 bg-red-50 text-red-600 rounded-xl text-sm font-bold hover:bg-red-100 transition-colors flex items-center gap-2 shrink-0"
          >
            <Trash2 size={16} /> Delete Application
          </button>
        </div>

        {/* Application Details */}
        <div className="p-6 md:p-8 bg-slate-50/50">
          <h3 className="text-sm font-black uppercase tracking-wider text-slate-400 mb-4">Application Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-5 rounded-2xl border border-slate-100">
              <div className="flex items-center gap-2 mb-3">
                <Briefcase size={18} className="text-[var(--primary)]" />
                <span className="font-bold text-primary">Job Posting</span>
              </div>
              <p className="text-sm font-medium text-slate-600">{job?.title}</p>
              <div className="flex items-center gap-2 mt-2 text-xs font-medium text-slate-400">
                <MapPin size={14} /> {job?.location || 'Remote'}
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-100">
              <div className="flex items-center gap-2 mb-3">
                <Calendar size={18} className="text-[var(--secondary)]" />
                <span className="font-bold text-primary">Applied On</span>
              </div>
              <p className="text-sm font-medium text-slate-600">
                {new Date(candidate.created_at).toLocaleDateString(undefined, {
                  weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
                })}
              </p>
            </div>
          </div>

          {/* Application Scoring */}
          {(job?.keyword_scoring_enabled || job?.ai_scoring_enabled) && (
            <div className="flex-1 bg-white p-5 rounded-2xl border border-slate-100 flex flex-col justify-center">
              <h4 className="text-sm font-black text-primary mb-3">Application Scoring</h4>
              <div className="space-y-4 w-full">
                {job?.keyword_scoring_enabled && (
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <p className="text-xs font-bold text-slate-500">Keyword Match</p>
                      <p className="text-sm font-black text-purple-600">{candidate.keyword_score != null ? `${candidate.keyword_score}%` : 'Pending'}</p>
                    </div>
                    {candidate.keyword_matched && candidate.keyword_matched.length > 0 && (
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500 mb-1">Matched Keywords</p>
                        <div className="flex flex-wrap gap-1">
                          {candidate.keyword_matched.map((kw: string, i: number) => (
                            <span key={i} className="text-[10px] px-2 py-0.5 bg-emerald-50 text-emerald-600 font-bold rounded-md border border-emerald-100">{kw}</span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
                {job?.ai_scoring_enabled && (
                  <div className={job?.keyword_scoring_enabled ? "pt-4 border-t border-slate-100" : ""}>
                    <div className="flex justify-between items-center mb-2">
                      <p className="text-xs font-bold text-slate-500">AI Score</p>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-orange-600">{candidate.ai_score != null ? `${candidate.ai_score}/100` : 'Pending'}</span>
                        {candidate.ai_recommendation && (
                          <span className={`text-[9px] px-1.5 py-0.5 font-bold uppercase tracking-widest rounded text-white ${candidate.ai_recommendation === 'hire' || candidate.ai_recommendation === 'strong_hire' ? 'bg-emerald-500' :
                            candidate.ai_recommendation === 'reject' ? 'bg-rose-500' : 'bg-orange-500'
                            }`}>
                            {candidate.ai_recommendation.replace('_', ' ')}
                          </span>
                        )}
                      </div>
                    </div>
                    {candidate.ai_summary && (
                      <div className="mb-4">
                        <p className="text-[10px] font-black uppercase tracking-widest text-secondary mb-1">Summary</p>
                        <p className="text-[11px] text-slate-600 font-medium leading-snug">{candidate.ai_summary}</p>
                      </div>
                    )}
                    {candidate.ai_strengths && candidate.ai_strengths.length > 0 && (
                      <div className="mb-4">
                        <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500 mb-1">Strengths</p>
                        <ul className="space-y-0.5">
                          {candidate.ai_strengths.map((strength: string, i: number) => (
                            <li key={i} className="text-[11px] text-slate-600 flex items-start gap-1 before:content-['✓'] before:text-emerald-500 before:font-bold">{strength}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {candidate.ai_concerns && candidate.ai_concerns.length > 0 && (
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-rose-500 mb-1">Concerns</p>
                        <ul className="space-y-0.5">
                          {candidate.ai_concerns.map((concern: string, i: number) => (
                            <li key={i} className="text-[11px] text-slate-600 flex items-start gap-1 before:content-['!'] before:text-rose-500 before:font-bold">{concern}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
          <div className="mt-6 flex flex-col md:flex-row gap-6">
            {/* Pipeline Stage Update */}
            <div className="flex-1 bg-white p-5 rounded-2xl border border-slate-100">
              <label className="block text-sm font-black text-primary mb-3">Update Pipeline Stage</label>
              <select
                value={currentStageId || ''}
                onChange={handleStageChange}
                disabled={updatingStage || stages.length === 0}
                className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-[var(--primary)] text-sm font-bold transition-all disabled:opacity-50"
              >
                {stages.length === 0 && <option value="">No pipeline stages configured</option>}
                {stages.map((s: any) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            {/* Resume Access */}
            <div className="flex-1 bg-white p-5 rounded-2xl border border-slate-100 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-black text-primary mb-1">Candidate Resume</h4>
                <p className="text-xs font-medium text-slate-500">View or download resume.</p>
              </div>
              {(candidate.resume || candidate.resume_id) ? (
                <button
                  onClick={() => window.open(`/api/backend/resume/${candidate.resume_id}/download`, '_blank')}
                  className="p-3 bg-[var(--primary)]/10 text-[var(--primary)] hover:bg-[var(--primary)] hover:text-white rounded-xl transition-colors"
                  title="Download Resume"
                >
                  <FileText size={20} />
                </button>
              ) : (
                <span className="text-xs font-bold text-slate-400">No Resume</span>
              )}
            </div>

          </div>
        </div>

        {/* Collaboration Tabs */}
        <div className="border-t border-slate-100 bg-white">
          <div className="flex overflow-x-auto border-b border-slate-200 gap-6 md:gap-8 px-6 md:px-8 pt-6 custom-scrollbar">
            <button
              onClick={() => handleTabChange('notes')}
              className={`whitespace-nowrap pb-3 font-black text-sm md:text-lg transition-colors border-b-2 flex items-center gap-2 shrink-0 ${activeTab === 'notes' ? 'border-[var(--primary)] text-[var(--primary)]' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
            >
              Notes
              {candidate?.notes?.length > 0 && (
                <span className={`px-2 py-0.5 rounded-md text-xs ${activeTab === 'notes' ? 'bg-[var(--primary)]/10 text-[var(--primary)]' : 'bg-slate-100 text-slate-500'}`}>
                  {candidate.notes.length}
                </span>
              )}
            </button>
            <button
              onClick={() => handleTabChange('ratings')}
              className={`whitespace-nowrap pb-3 font-black text-sm md:text-lg transition-colors border-b-2 flex items-center gap-2 shrink-0 ${activeTab === 'ratings' ? 'border-[var(--primary)] text-[var(--primary)]' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
            >
              Ratings
              {candidate?.ratings?.length > 0 && (
                <span className={`px-2 py-0.5 rounded-md text-xs ${activeTab === 'ratings' ? 'bg-[var(--primary)]/10 text-[var(--primary)]' : 'bg-slate-100 text-slate-500'}`}>
                  {candidate.ratings.length}
                </span>
              )}
            </button>
            <button
              onClick={() => handleTabChange('timeline')}
              id="interviewer-application-timeline-tab"
              className={`whitespace-nowrap pb-3 font-black text-sm md:text-lg transition-colors border-b-2 flex items-center gap-2 shrink-0 ${activeTab === 'timeline' ? 'border-[var(--primary)] text-[var(--primary)]' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
            >
              Timeline
            </button>
          </div>

          <div className="p-6 md:p-8">
            {activeTab === 'notes' && (
              <NotesTab
                applicationId={candidate.id}
                notes={candidate.notes || []}
                onUpdate={fetchCandidate}
                baseEndpoint="/interviewer/candidates"
              />
            )}

            {activeTab === 'ratings' && (
              <RatingsTab
                applicationId={candidate.id}
                ratings={candidate.ratings || []}
                onUpdate={fetchCandidate}
                baseEndpoint="/interviewer/candidates"
              />
            )}

            {activeTab === 'timeline' && (
              <div className="animate-in fade-in duration-300">
                {timelineLoading ? (
                  <div className="flex justify-center py-12">
                    <Loader2 className="animate-spin text-[var(--secondary)]" size={32} />
                  </div>
                ) : (
                  <CandidateTimeline events={timelineEvents} />
                )}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
