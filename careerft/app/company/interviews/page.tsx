'use client';

import React, { useState, useEffect } from 'react';
import { employerApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Calendar, Loader2, Video, MapPin, ExternalLink, Search, Clock, Users, Briefcase } from 'lucide-react';
import { formatDayMonthDate, formatTime } from '@/lib/formatDate';

export default function InterviewsPage() {
  const [interviews, setInterviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchInterviews();
  }, []);

  const fetchInterviews = async () => {
    try {
      const data = await employerApi.getInterviews();
      setInterviews(data);
    } catch (err) {
      toast.error('Failed to load interviews');
    } finally {
      setLoading(false);
    }
  };

  const filtered = interviews.filter(i => {
    const candidateName = i.application?.candidate?.user?.name || '';
    const jobTitle = i.application?.job_posting?.title || '';
    const term = searchQuery.toLowerCase();
    return candidateName.toLowerCase().includes(term) || jobTitle.toLowerCase().includes(term);
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Interviews</h1>
          <p className="text-slate-500 mt-2 font-medium">Overview of all scheduled interviews across your active job postings.</p>
        </div>
      </div>

      <div className="bg-white border border-slate-100 rounded-3xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-50 flex items-center bg-slate-50/50">
          <div className="relative flex-1 max-w-md">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by candidate or job title..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full h-11 pl-11 pr-4 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary)]/10 transition-all font-medium text-sm"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-20 flex justify-center">
            <Loader2 size={32} className="animate-spin text-slate-300" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-20 text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-slate-400">
              <Calendar size={32} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">No Interviews Scheduled</h3>
            <p className="text-slate-500 text-sm max-w-sm mx-auto">
              You haven't scheduled any interviews yet, or none match your search. You can schedule interviews from the candidate pipeline.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {filtered.map(interview => (
              <div key={interview.id} className="p-6 hover:bg-slate-50/50 transition-colors flex flex-col md:flex-row md:items-center gap-6">
                
                {/* Date & Time Column */}
                <div className="shrink-0 md:w-48">
                  <div className="text-sm font-bold text-[var(--primary)] mb-1">
                    {formatDayMonthDate(interview.scheduled_at)}
                  </div>
                  <div className="flex items-center gap-2 text-slate-900 font-black text-xl">
                    <Clock size={18} className="text-slate-400" />
                    {formatTime(interview.scheduled_at)}
                  </div>
                  {interview.duration_minutes && (
                    <div className="text-xs font-medium text-slate-500 mt-1 pl-6">
                      Duration: {interview.duration_minutes} mins
                    </div>
                  )}
                  <div className={`mt-2 inline-flex items-center px-2 py-1 rounded-md text-[10px] font-black uppercase tracking-widest ${
                    interview.status === 'scheduled' ? 'bg-blue-50 text-blue-600' :
                    interview.status === 'completed' ? 'bg-green-50 text-green-600' :
                    'bg-slate-100 text-slate-600'
                  }`}>
                    {interview.status}
                  </div>
                </div>

                {/* Candidate & Job Info */}
                <div className="flex-1">
                  <h4 className="text-lg font-black text-slate-900 mb-1 flex items-center gap-2">
                    <Users size={18} className="text-slate-400" />
                    {interview.application?.candidate?.user?.name || 'Unknown Candidate'}
                  </h4>
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-500 mb-3">
                    <Briefcase size={16} />
                    {interview.application?.job_posting?.title || 'Unknown Job'}
                  </div>

                  {/* Interviewers */}
                  {interview.interviewers?.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {interview.interviewers.map((inv: any) => (
                        <div key={inv.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-bold text-slate-600">
                          <div className="w-4 h-4 rounded-full bg-slate-300 flex items-center justify-center text-[8px] text-white">
                            {inv.name?.charAt(0)}
                          </div>
                          {inv.name}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Location / Meeting Link */}
                <div className="shrink-0 md:w-64">
                  {interview.type === 'physical' ? (
                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                      <div className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-1">
                        <MapPin size={16} className="text-rose-500" /> Physical Location
                      </div>
                      <p className="text-xs text-slate-500 font-medium leading-relaxed">
                        {interview.physical_address || 'Address not provided'}
                      </p>
                    </div>
                  ) : interview.type === 'external' ? (
                    <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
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
                    </div>
                  ) : (
                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                      <div className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-1">
                        <Video size={16} className="text-slate-500" /> Offline Video
                      </div>
                      <p className="text-xs text-slate-500 font-medium">
                        Asynchronous pre-recorded video submission
                      </p>
                    </div>
                  )}
                </div>

              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
