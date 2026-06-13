'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { portalInterviewerApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { 
  ChevronLeft, Loader2, Calendar, Clock, MapPin, Video, 
  User, Briefcase, FileText, CheckCircle, Activity, BookOpen 
} from 'lucide-react';
import Link from 'next/link';
import { formatDayMonthDate, formatTime } from '@/lib/formatDate';

export default function InterviewDetailPage() {
  const params = useParams();
  const router = useRouter();
  const interviewId = Number(params.id);

  const [interview, setInterview] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetchInterview();
  }, [interviewId]);

  const fetchInterview = async () => {
    try {
      const data = await portalInterviewerApi.getInterview(interviewId);
      setInterview(data);
    } catch (err) {
      toast.error('Failed to load interview details');
      router.push('/interviewer');
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async () => {
    setCompleting(true);
    try {
      await portalInterviewerApi.completeInterview(interviewId);
      toast.success('Interview marked as completed');
      fetchInterview();
    } catch (err) {
      toast.error('Failed to complete interview');
    } finally {
      setCompleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="animate-spin text-[var(--primary)]" size={32} />
      </div>
    );
  }

  if (!interview) return null;

  const app = interview.application;

  return (
    <div className="max-w-5xl mx-auto pb-20 animate-in fade-in duration-500 space-y-6">
      
      {/* Back Nav */}
      <div>
        <button 
          onClick={() => router.push('/interviewer')}
          className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-primary transition-colors"
        >
          <ChevronLeft size={16} /> Back to Dashboard
        </button>
      </div>

      {/* Header Card */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div>
            <div className={`inline-flex items-center px-3 py-1 rounded-lg text-xs font-black uppercase tracking-widest mb-4 ${
              interview.status === 'completed' ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'
            }`}>
              {interview.status}
            </div>
            <h1 className="text-3xl font-black text-primary mb-2 flex items-center gap-3">
              <User size={28} className="text-slate-400" />
              {app?.user?.name || 'Unknown Candidate'}
            </h1>
            <div className="flex items-center gap-2 text-sm font-bold text-slate-500">
              <Briefcase size={16} /> {app?.job_posting?.title}
            </div>
          </div>

          <div className="shrink-0 flex gap-3">
            {interview.status === 'scheduled' && (
              <button
                onClick={handleComplete}
                disabled={completing}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm transition-colors shadow-lg shadow-emerald-500/20"
              >
                {completing ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} />}
                Mark as Completed
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {['overview', 'timeline', 'notes', 'assessments'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-5 py-2.5 rounded-xl text-sm font-bold capitalize transition-colors whitespace-nowrap ${
              activeTab === tab 
                ? 'bg-primary text-white' 
                : 'bg-white text-slate-500 hover:bg-slate-50 hover:text-secondary border border-slate-100'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8">
        
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-4">Interview Details</h3>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                      <Calendar size={20} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-500">Date</p>
                      <p className="text-sm font-bold text-primary">
                        {interview.scheduled_date ? formatDayMonthDate(interview.scheduled_date) : 'Not set'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
                      <Clock size={20} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-500">Time</p>
                      <p className="text-sm font-bold text-primary">
                        {interview.scheduled_time ? formatTime("1970-01-01T" + interview.scheduled_time) : 'Not set'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
                      <Clock size={20} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-500">Duration</p>
                      <p className="text-sm font-bold text-primary">
                        {interview.duration_minutes ? `${interview.duration_minutes} minutes` : 'Not set'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-4">Candidate Resume</h3>
                {app?.resume ? (
                  <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center">
                        <FileText size={18} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-800">{app?.user?.name} Resume</p>
                        <p className="text-xs text-slate-500">PDF Document</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => {
                        window.open(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3300'}/api/backend/resume/${app.resume.id}/download`, '_blank');
                      }}
                      className="px-4 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-bold rounded-lg hover:bg-slate-50 transition-colors"
                    >
                      Download
                    </button>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500 font-medium italic">No resume attached to this application.</p>
                )}
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-4">Location / Link</h3>
                <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
                  {interview.type === "physical" ? (
                    <>
                      <div className="flex items-center gap-2 text-sm font-bold text-primary mb-2">
                        <MapPin size={18} className="text-rose-500" /> Physical Location
                      </div>
                      <p className="text-sm text-slate-600 font-medium">
                        {interview.physical_address || "Address not provided"}
                      </p>
                    </>
                  ) : interview.type === "external" ? (
                    <>
                      <div className="flex items-center gap-2 text-sm font-bold text-blue-900 mb-3">
                        <Video size={18} className="text-blue-500" /> Video Meeting
                      </div>
                      {interview.meeting_link ? (
                        <a 
                          href={interview.meeting_link} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-xl transition-colors"
                        >
                          Join Meeting
                        </a>
                      ) : (
                        <span className="text-sm text-slate-500 font-medium">Link to be provided</span>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 text-sm font-bold text-primary mb-2">
                        <Video size={18} className="text-slate-500" /> Offline Video
                      </div>
                      <p className="text-sm text-slate-600 font-medium">
                        Asynchronous pre-recorded video submission
                      </p>
                    </>
                  )}
                </div>
              </div>

              {interview.notes && (
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-4">Preparation Notes</h3>
                  <div className="bg-yellow-50/50 rounded-2xl p-5 border border-yellow-100">
                    <p className="text-sm text-slate-700 font-medium whitespace-pre-wrap">{interview.notes}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'timeline' && (
          <div className="space-y-6">
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-6 flex items-center gap-2">
              <Activity size={16} /> Candidate Journey
            </h3>
            <div className="space-y-0 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-200 before:to-transparent">
              {app?.timeline_events?.length > 0 ? (
                app.timeline_events.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).map((event: any, index: number) => (
                  <div key={event.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active py-4">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-slate-200 text-slate-500 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                      <Activity size={16} />
                    </div>
                    <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <div className="flex flex-col gap-1">
                        <span className="text-sm font-bold text-primary capitalize">{event.event_type.replace(/_/g, ' ')}</span>
                        <span className="text-xs font-medium text-slate-500">
                          {formatDayMonthDate(event.created_at)} at {formatTime(event.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500 font-medium">No timeline events recorded.</p>
              )}
            </div>
          </div>
        )}

        {activeTab === 'notes' && (
          <div className="space-y-6">
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-6 flex items-center gap-2">
              <FileText size={16} /> Team Notes
            </h3>
            {app?.notes?.length > 0 ? (
              <div className="space-y-4">
                {app.notes.map((note: any) => (
                  <div key={note.id} className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                        {note.author?.name?.charAt(0) || '?'}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-primary">{note.author?.name || 'Unknown'}</p>
                        <p className="text-xs font-medium text-slate-500">{formatDayMonthDate(note.created_at)}</p>
                      </div>
                    </div>
                    <p className="text-sm text-slate-700 font-medium whitespace-pre-wrap">{note.body}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500 font-medium">No notes available for this candidate.</p>
            )}
          </div>
        )}

        {activeTab === 'assessments' && (
          <div className="space-y-6">
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-6 flex items-center gap-2">
              <BookOpen size={16} /> Quizzes & Assessments
            </h3>
            {app?.attempts?.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {app.attempts.map((attempt: any) => (
                  <div key={attempt.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                    <div className="flex justify-between items-start mb-4">
                      <h4 className="text-sm font-bold text-primary">
                        {attempt.assessment?.title || 'Unknown Assessment'}
                      </h4>
                      <div className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${
                        attempt.status === 'graded' ? 'bg-emerald-50 text-emerald-600' :
                        attempt.status === 'submitted' ? 'bg-blue-50 text-blue-600' :
                        'bg-slate-100 text-slate-600'
                      }`}>
                        {attempt.status}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Score</p>
                        <p className="text-lg font-black text-primary">
                          {attempt.score !== null ? `${attempt.score}%` : '--'}
                        </p>
                      </div>
                      <div className="flex-1">
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full ${attempt.score >= 70 ? 'bg-emerald-500' : attempt.score >= 50 ? 'bg-amber-500' : 'bg-rose-500'}`}
                            style={{ width: `${attempt.score || 0}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500 font-medium">Candidate has not taken any assessments.</p>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
