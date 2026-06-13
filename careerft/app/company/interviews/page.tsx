"use client";

import React, { useState, useEffect } from "react";
import { employerApi } from "@/lib/api";
import toast from "react-hot-toast";
import Link from 'next/link';
import { Calendar, Loader2, Video, MapPin, ExternalLink, Search, Clock, Users, Briefcase, MoreVertical, Edit2, Send, X, FileText } from "lucide-react";
import { formatDayMonthDate, formatTime } from "@/lib/formatDate";

export default function InterviewsPage() {
  const [interviews, setInterviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  
  const [activeDropdown, setActiveDropdown] = useState<number | null>(null);
  const [editingInterview, setEditingInterview] = useState<any | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resendPromptInterview, setResendPromptInterview] = useState<any | null>(null);

  useEffect(() => {
    fetchInterviews();
  }, []);

  const fetchInterviews = async () => {
    try {
      const data = await employerApi.getInterviews();
      setInterviews(data);
    } catch (err) {
      toast.error("Failed to load interviews");
    } finally {
      setLoading(false);
    }
  };

  const handleResendReminder = async (interview: any) => {
    setResendPromptInterview(null);
    try {
      await employerApi.resendInterviewReminder(interview.application.job_posting_id, interview.application_id, interview.id);
      toast.success("Reminder sent successfully");
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Failed to send reminder");
    }
  };

  const handleSaveInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload = {
        type: editingInterview.type,
        scheduled_date: editingInterview.date || null,
        scheduled_time: editingInterview.time || null,
        duration_minutes: editingInterview.duration_minutes,
        meeting_link: editingInterview.meeting_link,
        physical_address: editingInterview.physical_address,
        notes: editingInterview.notes,
      };
      
      await employerApi.updateInterview(editingInterview.application.job_posting_id, editingInterview.application_id, editingInterview.id, payload);
      toast.success("Interview updated successfully");
      setEditingInterview(null);
      fetchInterviews();
    } catch (err) {
      toast.error("Failed to update interview");
    } finally {
      setIsSubmitting(false);
    }
  };

  const filtered = interviews.filter(i => {
    const candidateName = i.application?.user?.name || "";
    const jobTitle = i.application?.job_posting?.title || "";
    const term = searchQuery.toLowerCase();
    return candidateName.toLowerCase().includes(term) || jobTitle.toLowerCase().includes(term);
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-primary tracking-tight">Interviews</h1>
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
              <div key={interview.id} className="p-6 hover:bg-slate-50/50 transition-colors flex flex-col md:flex-row md:items-center gap-6 relative">
                
                {/* Date & Time Column */}
                <div className="shrink-0 md:w-48">
                  <div className="text-sm font-bold text-[var(--primary)] mb-1">
                    {interview.scheduled_date ? formatDayMonthDate(interview.scheduled_date + "T00:00:00") : "Unscheduled"}
                  </div>
                  {interview.scheduled_time && (
                    <div className="flex items-center gap-2 text-slate-700 font-black text-xl">
                      <Clock size={18} className="text-slate-400" />
                      {formatTime("1970-01-01T" + interview.scheduled_time)}
                    </div>
                  )}
                  {interview.duration_minutes && (
                    <div className="text-xs font-medium text-slate-500 mt-1 pl-6">
                      Duration: {interview.duration_minutes} mins
                    </div>
                  )}
                  <div className={`mt-2 inline-flex items-center px-2 py-1 rounded-md text-[10px] font-black uppercase tracking-widest ${
                    interview.status === "scheduled" ? "bg-blue-50 text-blue-600" :
                    interview.status === "completed" ? "bg-green-50 text-green-600" :
                    interview.status === "pending" ? "bg-amber-50 text-amber-600" :
                    "bg-slate-100 text-slate-600"
                  }`}>
                    {interview.status}
                  </div>
                </div>

                {/* Candidate & Job Info */}
                <div className="flex-1">
                  <h4 className="text-lg font-black text-primary mb-1 flex items-center gap-2">
                    <Users size={18} className="text-slate-400" />
                    {interview.application?.user?.name}
                  </h4>
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-500 mb-3">
                    <Briefcase size={16} />
                    {interview.application?.job_posting?.title || "Unknown Job"}
                  </div>

                  {/* Interviewers */}
                  {interview.interviewers?.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {interview.interviewers.map((inv: any) => (
                        <div key={inv.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-accent/20 text-xs font-bold text-accent">
                          <div className="w-4 h-4 rounded-full bg-slate-300 flex items-center justify-center text-[9px] text-white">
                            {inv.name?.charAt(0)}
                          </div>
                          {inv.name}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Location / Meeting Link */}
                <div className="shrink-0 md:w-64 pr-2">
                  {interview.type === "physical" ? (
                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                      <div className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-1">
                        <MapPin size={16} className="text-rose-500" /> Physical Location
                      </div>
                      <p className="text-xs text-slate-500 font-medium leading-relaxed">
                        {interview.physical_address || "Address not provided"}
                      </p>
                    </div>
                  ) : interview.type === "external" ? (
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
                
                {/* Actions */}
                <div className="ml-auto shrink-0 self-start md:self-center relative">
                  <div>
                    <button 
                      onClick={() => setActiveDropdown(activeDropdown === interview.id ? null : interview.id)}
                      className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600 flex items-center justify-center"
                    >
                      <MoreVertical size={20} />
                    </button>
                    
                    {activeDropdown === interview.id && (
                      <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-xl shadow-lg border border-slate-100 py-1 z-50">
                        <Link
                          href={`/company/interviews/${interview.id}`}
                          className="w-full px-4 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-primary flex items-center gap-2"
                        >
                          <FileText size={16} /> View Details
                        </Link>
                        <button 
                          onClick={() => { 
                            setActiveDropdown(null); 
                            setEditingInterview({
                              ...interview, 
                              date: interview.scheduled_date ? interview.scheduled_date.substring(0, 10) : "",
                              time: interview.scheduled_time ? interview.scheduled_time.slice(0, 5) : ""
                            }); 
                          }}
                          className="w-full px-4 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-primary flex items-center gap-2"
                        >
                          <Edit2 size={16} /> Edit Details
                        </button>
                        {interview.scheduled_date && (
                          <button 
                            onClick={() => { setActiveDropdown(null); setResendPromptInterview(interview); }}
                            className="w-full px-4 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-primary flex items-center gap-2"
                          >
                            <Send size={16} /> Resend Reminder
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editingInterview && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-xl overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div>
                <h3 className="text-xl font-black text-slate-800">Edit Interview</h3>
                <p className="text-sm text-slate-500 font-medium mt-1">Update details for {editingInterview.application?.user?.name}</p>
              </div>
              <button 
                onClick={() => setEditingInterview(null)}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-white border border-slate-200 text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-colors"
              >
                <X size={16} />
              </button>
            </div>
            
            <form onSubmit={handleSaveInterview} className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">Interview Type</label>
                <select 
                  value={editingInterview.type}
                  onChange={e => setEditingInterview({...editingInterview, type: e.target.value})}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm font-medium"
                >
                  <option value="external">Video Meeting (External)</option>
                  <option value="physical">In-Person (Physical)</option>
                  <option value="video_offline">Offline Video</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">Date</label>
                  <input 
                    type="date" 
                    value={editingInterview.date || ""}
                    onChange={e => setEditingInterview({...editingInterview, date: e.target.value})}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">Time</label>
                  <input 
                    type="time" 
                    value={editingInterview.time || ""}
                    onChange={e => setEditingInterview({...editingInterview, time: e.target.value})}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">Duration (mins)</label>
                  <input 
                    type="number" 
                    min="1"
                    value={editingInterview.duration_minutes || ""}
                    onChange={e => setEditingInterview({...editingInterview, duration_minutes: e.target.value})}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm font-medium"
                    placeholder="60"
                  />
                </div>
              </div>

              {editingInterview.type === "external" && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">Meeting Link</label>
                  <input 
                    type="url" 
                    value={editingInterview.meeting_link || ""}
                    onChange={e => setEditingInterview({...editingInterview, meeting_link: e.target.value})}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm font-medium"
                    placeholder="https://zoom.us/j/..."
                  />
                </div>
              )}

              {editingInterview.type === "physical" && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">Physical Address</label>
                  <input 
                    type="text" 
                    value={editingInterview.physical_address || ""}
                    onChange={e => setEditingInterview({...editingInterview, physical_address: e.target.value})}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm font-medium"
                    placeholder="123 Office St..."
                  />
                </div>
              )}

              <div className="pt-4 flex justify-end gap-3">
                <button 
                  type="button"
                  onClick={() => setEditingInterview(null)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition-colors text-sm"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold shadow-sm shadow-primary/30 transition-colors text-sm disabled:opacity-70 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {isSubmitting ? (
                    <><Loader2 size={16} className="animate-spin" /> Saving...</>
                  ) : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Resend Reminder Modal */}
      {resendPromptInterview && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-xl p-6 text-center">
            <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4 text-blue-500">
              <Send size={24} />
            </div>
            <h3 className="text-xl font-black text-slate-800 mb-2">Resend Reminder</h3>
            <p className="text-sm text-slate-500 font-medium mb-6">
              Are you sure you want to resend the interview reminder email to <strong>{resendPromptInterview.application?.user?.name}</strong> and all interviewers?
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setResendPromptInterview(null)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition-colors text-sm"
              >
                Cancel
              </button>
              <button 
                onClick={() => handleResendReminder(resendPromptInterview)}
                className="flex-1 px-4 py-2.5 rounded-xl bg-primary text-white font-bold hover:bg-primary/90 transition-colors text-sm"
              >
                Yes, Resend
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
