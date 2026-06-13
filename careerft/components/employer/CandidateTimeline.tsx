'use client';

import React from 'react';
import {
  UserCheck, MoveRight, ClipboardList, PlayCircle, CheckSquare,
  Star, Calendar, XCircle, Gift, ThumbsUp, ThumbsDown,
  UserX, Clock, HelpCircle,
} from 'lucide-react';

export interface TimelineEvent {
  id: number;
  event_type: string;
  metadata: Record<string, any> | null;
  performed_by: number | null;
  created_at: string;
  user?: { id: number; name: string };
}

interface EventConfig {
  icon: React.ReactNode;
  label: string;
  dotColor: string;  // Tailwind background for dot
  textColor: string; // Tailwind text colour
}

const EVENT_CONFIG: Record<string, EventConfig> = {
  applied:               { icon: <UserCheck size={13} />,     label: 'Applied',                dotColor: 'bg-blue-100',    textColor: 'text-blue-600' },
  stage_moved:           { icon: <MoveRight size={13} />,     label: 'Stage Changed',          dotColor: 'bg-purple-100',  textColor: 'text-purple-600' },
  assessment_assigned:   { icon: <ClipboardList size={13} />, label: 'Assessment Assigned',    dotColor: 'bg-indigo-100',  textColor: 'text-indigo-600' },
  assessment_started:    { icon: <PlayCircle size={13} />,    label: 'Assessment Started',     dotColor: 'bg-sky-100',     textColor: 'text-sky-600' },
  assessment_submitted:  { icon: <CheckSquare size={13} />,   label: 'Assessment Submitted',   dotColor: 'bg-teal-100',    textColor: 'text-teal-600' },
  assessment_graded:     { icon: <Star size={13} />,          label: 'Assessment Graded',      dotColor: 'bg-yellow-100',  textColor: 'text-yellow-600' },
  interview_scheduled:   { icon: <Calendar size={13} />,      label: 'Interview Scheduled',    dotColor: 'bg-orange-100',  textColor: 'text-orange-600' },
  interview_completed:   { icon: <CheckSquare size={13} />,   label: 'Interview Completed',    dotColor: 'bg-green-100',   textColor: 'text-green-600' },
  interview_cancelled:   { icon: <XCircle size={13} />,       label: 'Interview Cancelled',    dotColor: 'bg-red-100',     textColor: 'text-red-500' },
  offer_issued:          { icon: <Gift size={13} />,           label: 'Offer Issued',           dotColor: 'bg-emerald-100', textColor: 'text-emerald-600' },
  offer_accepted:        { icon: <ThumbsUp size={13} />,      label: 'Offer Accepted',         dotColor: 'bg-green-100',   textColor: 'text-green-700' },
  offer_rejected:        { icon: <ThumbsDown size={13} />,    label: 'Offer Declined',         dotColor: 'bg-red-100',     textColor: 'text-red-600' },
  offer_revoked:         { icon: <XCircle size={13} />,       label: 'Offer Revoked',          dotColor: 'bg-red-100',     textColor: 'text-red-600' },
  rejected:              { icon: <UserX size={13} />,          label: 'Rejected',               dotColor: 'bg-slate-100',   textColor: 'text-slate-500' },
};

function formatRelativeTime(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = Math.floor((now - then) / 1000);

  if (diff < 60)   return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;

  return new Date(dateStr).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

function getMetaSummary(event: TimelineEvent, isCandidateView?: boolean): React.ReactNode | null {
  const m = event.metadata;
  if (!m || Object.keys(m).length === 0) return null;

  switch (event.event_type) {
    case 'stage_moved':
      return (
        <span className="flex items-center gap-1.5 flex-wrap">
          {m.from_stage ? (
            <>
              <span className="text-slate-400 line-through">{m.from_stage}</span>
              <span className="text-slate-300">→</span>
              <span className="text-slate-700 font-bold">{m.to_stage}</span>
            </>
          ) : (
            <span className="text-slate-700 font-bold">Moved to {m.to_stage}</span>
          )}
        </span>
      );
    case 'assessment_submitted':
    case 'assessment_graded':
      if (m.score != null) {
        const passed = m.passed;
        return (
          <div className="flex flex-col gap-1 mt-1">
            <span className="flex items-center gap-2">
              <span className="text-slate-600">Score: <strong className="text-slate-800">{m.score}%</strong></span>
              {passed !== undefined && (
                passed 
                  ? <span className="bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded text-[10px] font-bold">Passed ✓</span> 
                  : <span className="bg-red-50 text-red-600 px-2 py-0.5 rounded text-[10px] font-bold">Failed ✗</span>
              )}
            </span>
            {m.feedback && <span className="text-slate-500 italic mt-0.5 leading-snug">"{m.feedback}"</span>}
          </div>
        );
      }
      return null;
    case 'interview_scheduled':
      return (
        <div className="flex flex-col gap-1 mt-1 text-slate-600">
           {m.scheduled_date && (
             <span>
               Date: <strong className="text-slate-800">{m.scheduled_date}</strong> 
               {m.scheduled_time && <span> at <strong className="text-slate-800">{m.scheduled_time}</strong></span>}
             </span>
           )}
           {m.duration && <span>Duration: <strong className="text-slate-800">{m.duration} mins</strong></span>}
           {!isCandidateView && m.interviewer_name && <span>With: <strong className="text-slate-800">{m.interviewer_name}</strong></span>}
           {m.meeting_link && (
             <a href={m.meeting_link} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline mt-0.5 inline-block">
               Join Meeting
             </a>
           )}
        </div>
      );
    case 'assessment_assigned':
      return m.assessment_title ? <span className="text-slate-700">Assessment: <strong>{m.assessment_title}</strong></span> : null;
    case 'offer_issued':
      return (
        <div className="flex flex-col gap-0.5 mt-1 text-slate-600">
          {m.salary && <span>Salary: <strong className="text-slate-800">{m.salary}</strong></span>}
          {m.start_date && <span>Start Date: <strong className="text-slate-800">{m.start_date}</strong></span>}
        </div>
      );
    case 'rejected':
      return m.reason ? (
        <div className="mt-1">
          <span className="text-slate-600">Reason: </span>
          <span className="text-slate-700 italic">{m.reason}</span>
        </div>
      ) : null;
    default:
      // Provide a generic fallback for unknown metadata keys to make it descriptive
      const entries = Object.entries(m).filter(([k, v]) => {
        if (v === null || v === '') return false;
        if (k === 'id' || k.endsWith('_id')) return false;
        return true;
      });
      if (entries.length === 0) return null;
      return (
        <ul className="mt-1 space-y-0.5">
          {entries.map(([key, value]) => (
            <li key={key} className="text-slate-600">
              <span className="capitalize">{key.replace(/_/g, ' ')}:</span> <strong className="text-slate-800">{String(value)}</strong>
            </li>
          ))}
        </ul>
      );
  }
}

const DEFAULT_CONFIG: EventConfig = {
  icon: <HelpCircle size={13} />,
  label: 'Event',
  dotColor: 'bg-slate-100',
  textColor: 'text-slate-500',
};

export default function CandidateTimeline({ events, isCandidateView }: { events: TimelineEvent[], isCandidateView?: boolean }) {
  if (!events || events.length === 0) {
    return (
      <div className="flex flex-col items-center py-16 text-center gap-3">
        <div className="w-14 h-14 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center">
          <Clock className="text-slate-300" size={28} />
        </div>
        <p className="text-sm font-medium text-slate-400">No timeline events recorded yet.</p>
      </div>
    );
  }

  return (
    <ol className="relative border-l-2 border-slate-100 ml-3 space-y-4 pb-2">
      {events.map((event) => {
        const cfg = EVENT_CONFIG[event.event_type] ?? DEFAULT_CONFIG;
        const meta = getMetaSummary(event, isCandidateView);

        return (
          <li key={event.id} className="ml-6">
            {/* Dot */}
            <span className={`absolute -left-[13px] flex items-center justify-center w-6 h-6 rounded-full ring-2 ring-white ${cfg.dotColor} ${cfg.textColor}`}>
              {cfg.icon}
            </span>

            <div className="bg-white border border-slate-100 rounded-xl px-4 py-3 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between gap-2">
                <span className={`text-xs font-black ${cfg.textColor}`}>{cfg.label}</span>
                <time className="text-[10px] text-slate-400 font-medium shrink-0">
                  {formatRelativeTime(event.created_at)}
                </time>
              </div>
              {meta && (
                <div className="text-[11px] font-medium mt-2 leading-relaxed">{meta}</div>
              )}
              {!isCandidateView && event.user && (
                <p className="text-[10px] text-slate-400 mt-0.5">by {event.user.name}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
