'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { portalInterviewerApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { ChevronLeft, Loader2, Calendar, Clock, MapPin, Video, User, Briefcase, FileText, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import { formatFullDate, formatTime } from '@/lib/formatDate';

export default function InterviewDetailPage() {
  const params = useParams();
  const router = useRouter();
  const interviewId = Number(params.id);

  const [interview, setInterview] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);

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

  return (
    <div className="max-w-4xl mx-auto pb-20 animate-in fade-in duration-500 space-y-6">
      
      {/* Back Nav */}
      <div>
        <button 
          onClick={() => router.push('/interviewer')}
          className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-slate-900 transition-colors"
        >
          <ChevronLeft size={16} /> Back to Dashboard
        </button>
      </div>

      {/* Header Card */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div>
            <div className="inline-flex items-center px-3 py-1 rounded-lg text-xs font-black uppercase tracking-widest mb-4 bg-slate-100 text-slate-600">
              {interview.status}
            </div>
            <h1 className="text-3xl font-black text-slate-900 mb-2">
              {interview.application?.candidate?.user?.name || 'Unknown Candidate'}
            </h1>
            <div className="flex items-center gap-2 text-sm font-bold text-slate-500">
              <Briefcase size={16} /> {interview.application?.job_posting?.title}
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

      {/* Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Logistics */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8 space-y-6">
          <h2 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-6">Logistics</h2>
          
          <div className="flex gap-4">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Calendar size={18} />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Date</p>
              <p className="font-bold text-slate-800">{formatFullDate(interview.scheduled_at)}</p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Clock size={18} />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Time</p>
              <p className="font-bold text-slate-800">
                {formatTime(interview.scheduled_at)} 
                {interview.duration_minutes && <span className="text-slate-400 font-medium ml-2">({interview.duration_minutes} mins)</span>}
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
              {interview.type === 'physical' ? <MapPin size={18} /> : <Video size={18} />}
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Location</p>
              {interview.type === 'physical' ? (
                <p className="font-bold text-slate-800 leading-relaxed">{interview.physical_address}</p>
              ) : interview.type === 'external' ? (
                <div>
                  <p className="font-bold text-slate-800 mb-2">Video Conference</p>
                  {interview.meeting_link ? (
                    <a href={interview.meeting_link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg text-sm font-bold hover:bg-blue-100 transition-colors">
                      <Video size={16} /> Join Meeting
                    </a>
                  ) : (
                    <p className="text-sm font-medium text-slate-500">Link not provided</p>
                  )}
                </div>
              ) : (
                <p className="font-bold text-slate-800">Offline Video Submission</p>
              )}
            </div>
          </div>
        </div>

        {/* Candidate & Notes */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8">
            <h2 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-6">Candidate Resume</h2>
            {interview.application?.resume ? (
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center">
                    <FileText size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">{interview.application?.candidate?.user?.name} Resume</p>
                    <p className="text-xs text-slate-500">PDF Document</p>
                  </div>
                </div>
                <button 
                  onClick={() => {
                    window.open(`/api/backend/resume/${interview.application.resume.id}/download`, '_blank');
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

          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8">
            <h2 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-6">Preparation Notes</h2>
            {interview.notes ? (
              <p className="text-sm text-slate-700 font-medium leading-relaxed whitespace-pre-wrap">{interview.notes}</p>
            ) : (
              <p className="text-sm text-slate-500 font-medium italic">No specific notes provided for this interview.</p>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
