'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { employerApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, ChevronLeft, FileText, CheckCircle, XCircle, Clock, ChevronDown, Calendar, Video, MapPin, Users, Plus, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';
import ScheduleInterviewDrawer from '../components/ScheduleInterviewDrawer';
import { formatDayMonthDate, formatTime } from '@/lib/formatDate';
import NotesTab from '@/app/components/shared/NotesTab';
import RatingsTab from '@/app/components/shared/RatingsTab';
import OfferTab from '@/app/components/company/OfferTab';
import CandidateTimeline from '@/components/employer/CandidateTimeline';
import type { TimelineEvent } from '@/components/employer/CandidateTimeline';

export default function CandidateDetailPage() {
  const params = useParams();
  const router = useRouter();
  const applicationId = Number(params.id);

  const [application, setApplication] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [gradingAnswerId, setGradingAnswerId] = useState<number | null>(null);
  const [scoreAwarded, setScoreAwarded] = useState<number | ''>('');

  const [activeTab, setActiveTab] = useState<'assessments' | 'interviews' | 'notes' | 'ratings' | 'offer' | 'timeline'>('assessments');
  const [interviews, setInterviews] = useState<any[]>([]);
  const [isScheduleDrawerOpen, setIsScheduleDrawerOpen] = useState(false);
  const [timelineEvents, setTimelineEvents] = useState<TimelineEvent[]>([]);
  const [timelineLoading, setTimelineLoading] = useState(false);

  useEffect(() => {
    fetchApplication();
  }, [applicationId]);

  const fetchApplication = async () => {
    try {
      setLoading(true);
      const app = await employerApi.getApplication(applicationId);
      setApplication(app);

      // Fetch attempt details if attempts exist
      if (app.all_attempts && app.all_attempts.length > 0) {
        const attemptsData = await Promise.all(
          app.all_attempts.map((att: any) => employerApi.getAttemptReview(att.id))
        );
        setAttempts(attemptsData);
      } else if (app.attempts && app.attempts.length > 0) {
        const attemptsData = await Promise.all(
          app.attempts.map((att: any) => employerApi.getAttemptReview(att.id))
        );
        setAttempts(attemptsData);
      }

      // Fetch interviews
      const interviewsData = await employerApi.getApplicationInterviews(app.job_posting_id, applicationId);
      setInterviews(interviewsData);

    } catch (error) {

      toast.error('Failed to load application');
    } finally {
      setLoading(false);
    }
  };

  const handleGrade = async (attemptId: number, answerId: number) => {
    if (scoreAwarded === '') return;
    try {
      await employerApi.gradeAttemptAnswer(attemptId, answerId, {
        is_correct: Number(scoreAwarded) > 0,
        score_awarded: Number(scoreAwarded)
      });
      toast.success('Answer graded successfully');
      setGradingAnswerId(null);
      setScoreAwarded('');
      fetchApplication(); // Refresh
    } catch (error) {
      toast.error('Failed to grade answer');
    }
  };

  const fetchTimeline = async () => {
    if (timelineLoading) return;
    setTimelineLoading(true);
    try {
      const events = await employerApi.getApplicationTimeline(applicationId);
      setTimelineEvents(events || []);
    } catch {
      // silently fail — timeline is non-critical
    } finally {
      setTimelineLoading(false);
    }
  };

  const handleTabChange = (tab: typeof activeTab) => {
    setActiveTab(tab);
    if (tab === 'timeline' && timelineEvents.length === 0) {
      fetchTimeline();
    }
  };

  if (loading) return <div className="flex justify-center items-center h-screen"><Loader2 className="animate-spin text-secondary" size={32} /></div>;
  if (!application) return <div className="text-center py-12">Application not found.</div>;

  return (
    <div className="max-w-5xl mx-auto pb-20 pt-0 px-4 animate-in fade-in duration-500">
      <div className="flex items-center gap-4 mb-4">
        <button
          onClick={() => router.back()}
          className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-primary transition-colors"
        >
          <ChevronLeft size={16} /> Back
        </button>
        <div className="h-4 w-px bg-slate-200"></div>
        <Link href="/company/candidates" className="text-sm font-bold text-slate-500 hover:text-primary transition-colors">
          Candidates
        </Link>
        <div className="h-4 w-px bg-slate-200"></div>
        <Link href="/company/jobs" className="text-sm font-bold text-slate-500 hover:text-primary transition-colors">
          Jobs
        </Link>
      </div>

      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-100 p-8 shadow-sm mb-4 flex items-start justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-primary">{application.user?.name}</h1>
          <p className="text-sm font-bold text-slate-400 mt-1 uppercase tracking-widest">{application.job_posting?.title}</p>
        </div>
        <div className="px-4 py-2 bg-secondary/10 border border-secondary/20 rounded-xl text-xs font-black uppercase tracking-widest text-secondary">
          Stage: {application.stage?.name || application.stage?.title || 'Applied'}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left Col: Profile & Resume */}
        <div className="lg:col-span-1 space-y-2">
          <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-600 mb-4">Contact Info</h3>
            <div className="space-y-3">
              <div>
                <p className="text-xs font-bold text-slate-500">Email</p>
                <p className="text-sm font-bold text-slate-700">{application.user?.email}</p>
              </div>
              {application.resume?.phone && (
                <div>
                  <p className="text-xs font-bold text-slate-500">Phone</p>
                  <p className="text-sm font-bold text-slate-700">{application.resume.phone}</p>
                </div>
              )}
            </div>
          </div>

          {(application.job_posting?.keyword_scoring_enabled || application.job_posting?.ai_scoring_enabled) && (
            <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
              <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-4">Application Scoring</h3>
              <div className="space-y-4">
                {application.job_posting?.keyword_scoring_enabled && (
                  <div>
                    <p className="text-xs font-bold text-slate-400 mb-1">Keyword Match Score</p>
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-xl font-black text-purple-600">
                        {application.keyword_score != null ? `${application.keyword_score}%` : 'Pending'}
                      </span>
                    </div>
                    {application.keyword_matched && application.keyword_matched.length > 0 && (
                      <div className="mb-2">
                        <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500 mb-1">Matched Keywords</p>
                        <div className="flex flex-wrap gap-1">
                          {application.keyword_matched.map((kw: string, i: number) => (
                            <span key={i} className="text-[10px] px-2 py-0.5 bg-emerald-50 text-emerald-600 font-bold rounded-md border border-emerald-100">{kw}</span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
                {application.job_posting?.ai_scoring_enabled && (
                  <div className={application.job_posting?.keyword_scoring_enabled ? "pt-4 border-t border-slate-100" : ""}>
                    <p className="text-xs font-bold text-slate-400 mb-1">AI Score</p>
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-xl font-black text-orange-600">
                        {application.ai_score != null ? `${application.ai_score}/100` : 'Pending'}
                      </span>
                      {application.ai_recommendation && (
                        <span className={`text-[10px] px-2 py-1 font-bold uppercase tracking-widest rounded-lg ${application.ai_recommendation === 'hire' || application.ai_recommendation === 'strong_hire' ? 'bg-emerald-100 text-emerald-700' :
                          application.ai_recommendation === 'reject' ? 'bg-rose-100 text-rose-700' : 'bg-orange-100 text-orange-700'
                          }`}>
                          {application.ai_recommendation.replace('_', ' ')}
                        </span>
                      )}
                    </div>
                    {application.ai_summary && (
                      <div className="mb-3">
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">AI Summary</p>
                        <p className="text-xs text-slate-600 font-medium leading-relaxed">{application.ai_summary}</p>
                      </div>
                    )}
                    {application.ai_strengths && application.ai_strengths.length > 0 && (
                      <div className="mb-3">
                        <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500 mb-1">Strengths</p>
                        <ul className="space-y-1">
                          {application.ai_strengths.map((strength: string, i: number) => (
                            <li key={i} className="text-xs text-slate-600 flex items-start gap-1.5 before:content-['✓'] before:text-emerald-500 before:font-bold">{strength}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {application.ai_concerns && application.ai_concerns.length > 0 && (
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-rose-500 mb-1">Concerns</p>
                        <ul className="space-y-1">
                          {application.ai_concerns.map((concern: string, i: number) => (
                            <li key={i} className="text-xs text-slate-600 flex items-start gap-1.5 before:content-['!'] before:text-rose-500 before:font-bold">{concern}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {application.resume && (
            <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
              <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-4">Resume</h3>
              <button
                onClick={async () => {
                  try {
                    const toastId = toast.loading('Downloading resume...');
                    const res = await fetch(`/api/backend/resume/${application.resume.id}/download`);
                    if (!res.ok) throw new Error('Failed to download');

                    let filename = `${application.user?.name?.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'candidate'}_resume.pdf`;
                    const disposition = res.headers.get('content-disposition');
                    if (disposition && disposition.indexOf('attachment') !== -1) {
                      const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
                      const matches = filenameRegex.exec(disposition);
                      if (matches != null && matches[1]) {
                        filename = matches[1].replace(/['"]/g, '');
                      }
                    }

                    const blob = await res.blob();
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.style.display = 'none';
                    a.href = url;
                    a.download = filename;
                    document.body.appendChild(a);
                    a.click();
                    window.URL.revokeObjectURL(url);
                    document.body.removeChild(a);

                    toast.success('Downloaded successfully', { id: toastId });
                  } catch (err) {
                    toast.error('Failed to download resume');
                  }
                }}
                className="w-full flex items-center justify-between px-4 py-3 bg-blue-50 border border-blue-100 rounded-xl text-blue-700 hover:bg-blue-100 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <FileText size={20} />
                  <span className="font-bold text-sm">Download PDF</span>
                </div>
              </button>
            </div>
          )}

          {application.other_applications && application.other_applications.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
              <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-4">Other Jobs Applied For</h3>
              <div className="space-y-3">
                {application.other_applications.map((otherApp: any) => (
                  <Link
                    key={otherApp.id}
                    href={`/company/applications/${otherApp.id}`}
                    className="block p-3 bg-slate-50 border border-slate-100 rounded-xl hover:bg-slate-100 transition-colors"
                  >
                    <p className="text-sm font-bold text-primary">{otherApp.job_posting?.title}</p>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                        {otherApp.stage?.title || otherApp.stage?.name || 'Applied'}
                      </span>
                      <span className="text-xs text-slate-400">
                        {new Date(otherApp.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Col: Assessments & Interviews */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex overflow-x-auto border-b border-slate-200 gap-6 md:gap-8 mb-4 custom-scrollbar">
            <button
              onClick={() => handleTabChange('assessments')}
              className={`whitespace-nowrap pb-3 font-black text-sm transition-colors border-b-2 flex items-center gap-2 shrink-0 ${activeTab === 'assessments' ? 'border-[var(--primary)] text-[var(--primary)]' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
            >
              Assessments
            </button>
            <button
              onClick={() => handleTabChange('interviews')}
              className={`whitespace-nowrap pb-3 font-black text-sm transition-colors border-b-2 flex items-center gap-2 shrink-0 ${activeTab === 'interviews' ? 'border-[var(--primary)] text-[var(--primary)]' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
            >
              Interviews
              {interviews.length > 0 && (
                <span className={`px-2 py-0.5 rounded-md text-xs ${activeTab === 'interviews' ? 'bg-[var(--primary)]/10 text-[var(--primary)]' : 'bg-slate-100 text-slate-500'}`}>
                  {interviews.length}
                </span>
              )}
            </button>
            <button
              onClick={() => handleTabChange('notes')}
              className={`whitespace-nowrap pb-3 font-black text-sm transition-colors border-b-2 flex items-center gap-2 shrink-0 ${activeTab === 'notes' ? 'border-[var(--primary)] text-[var(--primary)]' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
            >
              Notes
              {application?.notes?.length > 0 && (
                <span className={`px-2 py-0.5 rounded-md text-xs ${activeTab === 'notes' ? 'bg-[var(--primary)]/10 text-[var(--primary)]' : 'bg-slate-100 text-slate-500'}`}>
                  {application.notes.length}
                </span>
              )}
            </button>
            <button
              onClick={() => handleTabChange('ratings')}
              className={`whitespace-nowrap pb-3 font-black text-sm transition-colors border-b-2 flex items-center gap-2 shrink-0 ${activeTab === 'ratings' ? 'border-[var(--primary)] text-[var(--primary)]' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
            >
              Ratings
              {application?.ratings?.length > 0 && (
                <span className={`px-2 py-0.5 rounded-md text-xs ${activeTab === 'ratings' ? 'bg-[var(--primary)]/10 text-[var(--primary)]' : 'bg-slate-100 text-slate-500'}`}>
                  {application.ratings.length}
                </span>
              )}
            </button>
            <button
              onClick={() => handleTabChange('timeline')}
              id="application-timeline-tab"
              className={`whitespace-nowrap pb-3 font-black text-sm transition-colors border-b-2 flex items-center gap-2 shrink-0 ${activeTab === 'timeline' ? 'border-[var(--primary)] text-[var(--primary)]' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
            >
              Timeline
            </button>
            <button
              onClick={() => handleTabChange('offer')}
              className={`whitespace-nowrap pb-3 font-black text-sm transition-colors border-b-2 flex items-center gap-2 shrink-0 ${activeTab === 'offer' ? 'border-[var(--primary)] text-[var(--primary)]' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
            >
              Offer Letter
            </button>
          </div>

          {activeTab === 'assessments' && (
            <div className="space-y-4">
              {attempts.length === 0 ? (
                <div className="p-8 bg-slate-50 border border-slate-100 rounded-2xl text-center">
                  <p className="text-slate-500 font-medium">No assessment attempts recorded for this candidate.</p>
                </div>
              ) : (
                attempts.map((attempt) => (
                  <details key={attempt.id} className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm group">
                    <summary className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                      <div>
                        <h3 className="text-md font-black text-blue-700 flex items-center gap-2">
                          <ChevronDown size={20} className="text-slate-400 group-open:rotate-180 transition-transform" />
                          {attempt.assessment?.title}
                        </h3>
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1 ml-7">
                          Submitted on {new Date(attempt.completed_at || attempt.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <div className={`px-4 py-2 rounded-xl text-sm font-black flex items-center gap-2 ${attempt.passed ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                        }`}>
                        {attempt.passed ? <CheckCircle size={16} /> : <XCircle size={16} />}
                        {attempt.score}%
                      </div>
                    </summary>

                    <div className="p-6 space-y-8 animate-in slide-in-from-top-2 duration-300">
                      <div className="flex justify-end gap-2 items-center pb-4 border-b border-slate-100">
                        {attempt.assessment?.proctoring_mode && attempt.assessment.proctoring_mode !== 'disabled' && (
                          <Link
                            href={`/company/jobs/${application.job_posting_id}/proctoring/monitor/${attempt.id}`}
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-purple-50 text-purple-600 border border-purple-600 hover:bg-purple-100 rounded-xl text-xs font-bold transition-colors"
                          >
                            <Video size={16} />
                            View Proctoring Monitor
                          </Link>
                        )}
                        <Link
                          href={`/company/attempts/${attempt.id}`}
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-50 text-blue-600 border border-blue-600 hover:bg-blue-100 rounded-xl text-xs font-bold transition-colors"
                        >
                          <FileText size={16} />
                          Full Attempt Review
                        </Link>
                      </div>

                      {attempt.answers.map((answer: any, idx: number) => {
                        const isGraded = answer.is_correct !== null;
                        const needsGrading = !isGraded && (answer.question?.type === 'essay' || answer.question?.type === 'coding');

                        return (
                          <div key={answer.id} className="border border-slate-100 rounded-2xl p-6">
                            <div className="flex justify-between items-start mb-4">
                              <span className="inline-block px-2 py-1 bg-slate-100 text-slate-500 text-[10px] font-black uppercase tracking-widest rounded-lg">
                                Question {idx + 1} • {answer.question?.type}
                              </span>
                              {isGraded ? (
                                <span className={`px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${answer.is_correct ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                                  }`}>
                                  {answer.score} / {answer.question?.score} Pts
                                </span>
                              ) : (
                                <span className="px-2 py-1 bg-amber-100 text-amber-700 text-[10px] font-black uppercase tracking-widest rounded-lg flex items-center gap-1">
                                  <Clock size={12} /> Pending Grade
                                </span>
                              )}
                            </div>

                            <div className="prose prose-sm max-w-none text-slate-900 font-semibold prose-p:my-0 prose-pre:my-2 prose-pre:p-3 prose-pre:bg-slate-900 prose-pre:text-slate-50 prose-pre:rounded-lg overflow-x-auto mb-4">
                              <ReactMarkdown remarkPlugins={[remarkMath, remarkGfm]} rehypePlugins={[rehypeKatex]}>{answer.question?.prompt}</ReactMarkdown>
                            </div>

                            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 mb-4">
                              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Candidate's Answer</p>
                              {answer.question?.type === 'coding' ? (
                                <pre className="text-sm font-mono text-slate-800 whitespace-pre-wrap">{answer.answer}</pre>
                              ) : (
                                <div className="prose prose-sm max-w-none text-slate-700 prose-p:my-0 prose-pre:my-1 prose-pre:p-2 prose-pre:bg-slate-900 prose-pre:text-slate-50 prose-pre:rounded-lg overflow-x-auto">
                                  <ReactMarkdown remarkPlugins={[remarkMath, remarkGfm]} rehypePlugins={[rehypeKatex]}>
                                    {Array.isArray(answer.answer) ? answer.answer.join(', ') : answer.answer}
                                  </ReactMarkdown>
                                </div>
                              )}
                            </div>

                            {needsGrading && (
                              <div className="mt-4 pt-4 border-t border-slate-100">
                                {gradingAnswerId === answer.id ? (
                                  <div className="flex items-center gap-4">
                                    <input
                                      type="number"
                                      placeholder={`Points (Max ${answer.question?.score})`}
                                      value={scoreAwarded}
                                      onChange={e => setScoreAwarded(Number(e.target.value))}
                                      max={answer.question?.score}
                                      min={0}
                                      className="w-48 px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-purple-100 outline-none"
                                    />
                                    <button
                                      onClick={() => handleGrade(attempt.id, answer.id)}
                                      className="px-6 py-2 bg-purple-600 text-white font-bold rounded-xl hover:bg-purple-700 transition-colors"
                                    >
                                      Submit Grade
                                    </button>
                                    <button
                                      onClick={() => setGradingAnswerId(null)}
                                      className="text-sm text-slate-500 font-bold hover:text-slate-700"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    onClick={() => {
                                      setGradingAnswerId(answer.id);
                                      setScoreAwarded('');
                                    }}
                                    className="px-4 py-2 bg-white border-2 border-purple-100 text-purple-600 font-bold rounded-xl hover:bg-purple-50 transition-colors"
                                  >
                                    Grade this Answer
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </details>
                ))
              )}
            </div>
          )}

          {activeTab === 'interviews' && (
            <div className="space-y-4 animate-in fade-in duration-300">
              <div className="flex justify-end mb-4">
                <button
                  onClick={() => setIsScheduleDrawerOpen(true)}
                  className="h-11 px-5 rounded-xl font-bold text-sm bg-[var(--primary)] text-white hover:bg-[var(--secondary)] transition-colors flex items-center justify-center gap-2 shadow-lg shadow-[var(--primary)]/20"
                >
                  <Plus size={18} /> Schedule Interview
                </button>
              </div>

              {interviews.length === 0 ? (
                <div className="p-8 bg-slate-50 border border-slate-100 rounded-2xl text-center">
                  <div className="w-16 h-16 bg-white rounded-2xl border border-slate-200 flex items-center justify-center mx-auto mb-4 text-slate-400">
                    <Calendar size={32} />
                  </div>
                  <p className="text-slate-500 font-medium">No interviews scheduled yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {interviews.map(interview => (
                    <div key={interview.id} className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex flex-col md:flex-row justify-between gap-6">
                        <div className="shrink-0 md:w-48">
                          <div className="text-sm font-bold text-[var(--primary)] mb-1">
                            {interview.scheduled_date ? formatDayMonthDate(interview.scheduled_date + "T00:00:00") : "Unscheduled"}
                          </div>
                          {interview.scheduled_time && (
                            <div className="flex items-center gap-2 text-slate-900 font-black text-xl">
                              <Clock size={18} className="text-slate-400" />
                              {formatTime("1970-01-01T" + interview.scheduled_time)}
                            </div>
                          )}
                          {interview.duration_minutes && (
                            <div className="text-xs font-medium text-slate-500 mt-1 pl-6">
                              Duration: {interview.duration_minutes} mins
                            </div>
                          )}
                          <div className={`mt-2 inline-flex items-center px-2 py-1 rounded-md text-[10px] font-black uppercase tracking-widest ${interview.status === 'scheduled' ? 'bg-blue-50 text-blue-600' :
                            interview.status === 'completed' ? 'bg-green-50 text-green-600' :
                              'bg-slate-100 text-slate-600'
                            }`}>
                            {interview.status}
                          </div>
                        </div>

                        <div className="flex-1 space-y-4">
                          <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                            {interview.type === 'physical' ? (
                              <>
                                <div className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-1">
                                  <MapPin size={16} className="text-rose-500" /> Physical Location
                                </div>
                                <p className="text-xs text-slate-500 font-medium leading-relaxed">
                                  {interview.physical_address || 'Address not provided'}
                                </p>
                              </>
                            ) : interview.type === 'external' ? (
                              <>
                                <div className="flex items-center gap-2 text-sm font-bold text-blue-900 mb-2">
                                  <Video size={16} className="text-blue-500" /> Video Meeting
                                </div>
                                {interview.meeting_link ? (
                                  <a
                                    href={interview.meeting_link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700 bg-white px-3 py-1.5 rounded-lg shadow-sm"
                                  >
                                    Join Meeting <ExternalLink size={12} />
                                  </a>
                                ) : (
                                  <span className="text-xs text-blue-600/70 font-medium">Link to be provided</span>
                                )}
                              </>
                            ) : (
                              <>
                                <div className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-1">
                                  <Video size={16} className="text-slate-500" /> Offline Video
                                </div>
                                <p className="text-xs text-slate-500 font-medium">
                                  Asynchronous pre-recorded video submission
                                </p>
                              </>
                            )}
                          </div>

                          {interview.notes && (
                            <div>
                              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Notes</p>
                              <p className="text-sm font-medium text-slate-700">{interview.notes}</p>
                            </div>
                          )}

                          {interview.interviewers?.length > 0 && (
                            <div>
                              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Interviewers</p>
                              <div className="flex flex-wrap gap-2">
                                {interview.interviewers.map((inv: any) => (
                                  <div key={inv.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-bold text-slate-600">
                                    <div className="w-4 h-4 rounded-full bg-slate-300 flex items-center justify-center text-[8px] text-white">
                                      {inv.name?.charAt(0)}
                                    </div>
                                    {inv.name}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'notes' && (
            <NotesTab
              applicationId={application.id}
              notes={application.notes || []}
              onUpdate={fetchApplication}
              baseEndpoint="/employer/applications"
            />
          )}

          {activeTab === 'ratings' && (
            <RatingsTab
              applicationId={application.id}
              ratings={application.ratings || []}
              onUpdate={fetchApplication}
              baseEndpoint="/employer/applications"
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
          {activeTab === 'offer' && (
            <OfferTab
              applicationId={application.id}
              offer={application.offer}
              onUpdate={fetchApplication}
              candidateName={application.user?.name}
            />
          )}

        </div>
      </div>

      <ScheduleInterviewDrawer
        isOpen={isScheduleDrawerOpen}
        onClose={() => setIsScheduleDrawerOpen(false)}
        jobId={application.job_posting_id}
        applicationId={application.id}
        onSuccess={() => fetchApplication()}
      />
    </div>
  );
}
