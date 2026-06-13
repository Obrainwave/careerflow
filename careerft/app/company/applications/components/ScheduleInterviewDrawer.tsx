'use client';

import React, { useState, useEffect } from 'react';
import { employerApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { X, Calendar, Clock, Video, MapPin, Users, Loader2 } from 'lucide-react';

export default function ScheduleInterviewDrawer({ 
  isOpen, 
  onClose, 
  jobId, 
  applicationId,
  onSuccess 
}: { 
  isOpen: boolean;
  onClose: () => void;
  jobId: number;
  applicationId: number;
  onSuccess: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [interviewers, setInterviewers] = useState<any[]>([]);
  
  const [formData, setFormData] = useState({
    scheduled_date: '',
    scheduled_time: '',
    duration_minutes: 60,
    type: 'external',
    meeting_link: '',
    physical_address: '',
    notes: '',
    interviewer_ids: [] as number[],
  });

  useEffect(() => {
    if (isOpen) {
      fetchInterviewers();
    }
  }, [isOpen]);

  const fetchInterviewers = async () => {
    try {
      const data = await employerApi.getInterviewers();
      setInterviewers(data);
    } catch (err) {
      console.error('Failed to load interviewers');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await employerApi.scheduleInterview(jobId, applicationId, formData);
      toast.success('Interview scheduled successfully');
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err?.error || 'Failed to schedule interview');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] transition-opacity" onClick={onClose} />
      <div className="fixed inset-y-0 right-0 w-full max-w-md bg-white shadow-2xl z-[101] flex flex-col transform transition-transform animate-in slide-in-from-right duration-300">
        
        <div className="p-6 border-b border-slate-100 flex items-center justify-between shrink-0">
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Calendar size={20} className="text-[var(--primary)]" />
            Schedule Interview
          </h2>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <form id="schedule-form" onSubmit={handleSubmit} className="space-y-6">
            
            {/* Date & Time */}
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-1">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Date</label>
                <div className="relative">
                  <Calendar size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="date"
                    required
                    value={formData.scheduled_date}
                    onChange={e => setFormData({ ...formData, scheduled_date: e.target.value })}
                    className="w-full h-11 pl-11 pr-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-[var(--primary)] transition-all font-medium text-sm"
                  />
                </div>
              </div>

              <div className="col-span-1">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Time</label>
                <div className="relative">
                  <Clock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="time"
                    required
                    value={formData.scheduled_time}
                    onChange={e => setFormData({ ...formData, scheduled_time: e.target.value })}
                    className="w-full h-11 pl-11 pr-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-[var(--primary)] transition-all font-medium text-sm"
                  />
                </div>
              </div>
              
              <div className="col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Duration (Minutes)</label>
                <input
                  type="number"
                  min="15"
                  step="15"
                  required
                  value={formData.duration_minutes}
                  onChange={e => setFormData({ ...formData, duration_minutes: Number(e.target.value) })}
                  className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-[var(--primary)] transition-all font-medium text-sm"
                />
              </div>
            </div>

            <div className="h-px bg-slate-100 my-2" />

            {/* Type */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">Interview Type</label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'external', label: 'Video', icon: Video },
                  { id: 'physical', label: 'In-Person', icon: MapPin },
                  { id: 'offline_video', label: 'Offline', icon: Video },
                ].map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setFormData({ ...formData, type: type.id })}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all ${
                      formData.type === type.id 
                        ? 'border-[var(--primary)] bg-[var(--primary)]/5 text-[var(--primary)]' 
                        : 'border-slate-100 bg-white text-slate-400 hover:border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <type.icon size={20} className="mb-2" />
                    <span className="text-[10px] font-black uppercase tracking-wider">{type.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Conditional Fields */}
            {formData.type === 'external' && (
              <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Meeting Link (Zoom, Meet, etc)</label>
                <input
                  type="url"
                  value={formData.meeting_link}
                  onChange={e => setFormData({ ...formData, meeting_link: e.target.value })}
                  placeholder="https://"
                  className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-[var(--primary)] transition-all font-medium text-sm"
                />
              </div>
            )}

            {formData.type === 'physical' && (
              <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Physical Address</label>
                <textarea
                  rows={2}
                  value={formData.physical_address}
                  onChange={e => setFormData({ ...formData, physical_address: e.target.value })}
                  placeholder="Office location..."
                  className="w-full p-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-[var(--primary)] transition-all font-medium text-sm resize-none custom-scrollbar"
                />
              </div>
            )}

            <div className="h-px bg-slate-100 my-2" />

            {/* Interviewers */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Users size={14} /> Assign Interviewers
              </label>
              <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar p-1">
                {interviewers.length === 0 ? (
                  <div className="text-xs text-slate-500 font-medium italic p-2">
                    No interviewers found. Add them in the Interviewers page.
                  </div>
                ) : (
                  interviewers.map(inv => (
                    <label key={inv.id} className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors">
                      <input
                        type="checkbox"
                        checked={formData.interviewer_ids.includes(inv.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setFormData({ ...formData, interviewer_ids: [...formData.interviewer_ids, inv.id] });
                          } else {
                            setFormData({ ...formData, interviewer_ids: formData.interviewer_ids.filter(id => id !== inv.id) });
                          }
                        }}
                        className="w-4 h-4 rounded text-[var(--primary)] focus:ring-[var(--primary)]"
                      />
                      <div>
                        <div className="text-sm font-bold text-slate-800">{inv.name}</div>
                        <div className="text-[10px] text-slate-500 font-medium">{inv.email}</div>
                      </div>
                    </label>
                  ))
                )}
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Notes for Candidate</label>
              <textarea
                rows={3}
                value={formData.notes}
                onChange={e => setFormData({ ...formData, notes: e.target.value })}
                placeholder="What should they prepare?"
                className="w-full p-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-[var(--primary)] transition-all font-medium text-sm resize-none custom-scrollbar"
              />
            </div>

          </form>
        </div>

        <div className="p-6 border-t border-slate-100 bg-slate-50/50 shrink-0">
          <button
            type="submit"
            form="schedule-form"
            disabled={loading}
            className="w-full h-12 rounded-xl font-bold text-sm bg-[var(--primary)] text-white hover:bg-[var(--secondary)] transition-colors flex items-center justify-center gap-2 shadow-lg shadow-[var(--primary)]/20"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Calendar size={18} />}
            Confirm Schedule
          </button>
        </div>
      </div>
    </>
  );
}
