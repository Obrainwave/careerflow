'use client';

import React, { useState, useEffect } from 'react';
import { portalInterviewerApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Calendar, Clock, Video, MapPin, Loader2, ArrowRight, CheckCircle2, Clock3, ChevronLeft, ChevronRight, Briefcase, Users } from 'lucide-react';
import { formatDate, formatTime } from '@/lib/formatDate';
import Link from 'next/link';

export default function InterviewerDashboard() {
  const [interviews, setInterviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      setUser(JSON.parse(userStr));
    }
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const data = await portalInterviewerApi.getDashboard();
      setDashboardData(data);
      setInterviews(Array.isArray(data) ? data : data.interviews || []);
    } catch (err) {
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="animate-spin text-[var(--primary)]" size={32} />
      </div>
    );
  }

  const upcoming = interviews.filter(i => i.status === 'scheduled');
  const pending = interviews.filter(i => i.status === 'pending');
  const completed = interviews.filter(i => i.status === 'completed');

  const statsItems = [
    { 
      label: 'My Jobs', 
      value: dashboardData?.total_assigned_jobs || 0, 
      sub: 'Active Jobs', 
      icon: <Briefcase size={20} />,
      gradient: 'from-violet-500 to-fuchsia-600',
      bg: 'bg-violet-50',
      text: 'text-violet-600',
      border: 'border-violet-100',
    },
    { 
      label: 'Applications', 
      value: dashboardData?.total_applications || 0, 
      sub: 'Across your jobs', 
      icon: <Users size={20} />,
      gradient: 'from-pink-500 to-rose-600',
      bg: 'bg-pink-50',
      text: 'text-pink-600',
      border: 'border-pink-100',
    },
    { 
      label: 'Upcoming', 
      value: upcoming.length, 
      sub: 'Scheduled Interviews', 
      icon: <Calendar size={20} />,
      gradient: 'from-blue-500 to-indigo-600',
      bg: 'bg-blue-50',
      text: 'text-blue-600',
      border: 'border-blue-100',
    },
    { 
      label: 'Pending', 
      value: pending.length, 
      sub: 'Awaiting Action', 
      icon: <Clock3 size={20} />,
      gradient: 'from-amber-400 to-orange-500',
      bg: 'bg-amber-50',
      text: 'text-amber-600',
      border: 'border-amber-100',
    },
    { 
      label: 'Completed', 
      value: completed.length, 
      sub: 'Finished Interviews', 
      icon: <CheckCircle2 size={20} />,
      gradient: 'from-emerald-500 to-teal-600',
      bg: 'bg-emerald-50',
      text: 'text-emerald-600',
      border: 'border-emerald-100',
    }
  ];

  const getDaysInMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const getFirstDayOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1).getDay();

  const prevMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  const nextMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const renderCalendar = () => {
    const daysInMonth = getDaysInMonth(currentMonth);
    const firstDay = getFirstDayOfMonth(currentMonth);
    const blanks = Array(firstDay).fill(null);
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

    return (
      <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h4 className="text-xl font-black text-slate-800">
            {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
          </h4>
          <div className="flex items-center gap-2">
            <button onClick={prevMonth} className="p-2 rounded-xl hover:bg-slate-50 transition-colors text-slate-500">
              <ChevronLeft size={20} />
            </button>
            <button onClick={nextMonth} className="p-2 rounded-xl hover:bg-slate-50 transition-colors text-slate-500">
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
        
        <div className="grid grid-cols-7 gap-2 mb-2">
          {dayNames.map(day => (
            <div key={day} className="text-center text-[10px] font-black uppercase tracking-widest text-slate-400 py-2">
              {day}
            </div>
          ))}
        </div>
        
        <div className="grid grid-cols-7 gap-2">
          {blanks.map((_, i) => <div key={`blank-${i}`} className="h-24 rounded-xl bg-slate-50/30 border border-dashed border-slate-100" />)}
          {days.map(day => {
            const dateStr = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const dayInterviews = upcoming.filter(i => i.scheduled_date && i.scheduled_date === dateStr);
            const isToday = new Date().toDateString() === new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day).toDateString();
            
            return (
              <div 
                key={day} 
                className={`h-24 rounded-xl border p-2 flex flex-col gap-1 transition-all ${
                  isToday 
                    ? 'border-blue-200 bg-blue-50/50 shadow-sm' 
                    : dayInterviews.length > 0 
                      ? 'border-emerald-200 bg-emerald-50/30 hover:border-emerald-300' 
                      : 'border-slate-100 bg-white hover:border-slate-200'
                }`}
              >
                <div className={`text-xs font-black w-6 h-6 flex items-center justify-center rounded-full ${isToday ? 'bg-blue-600 text-white' : 'text-slate-600'}`}>
                  {day}
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col gap-1">
                  {dayInterviews.map((interview, idx) => (
                    <Link 
                      key={idx}
                      href={`/interviewer/interviews/${interview.id}`}
                      className="text-[9px] font-bold px-1.5 py-1 rounded bg-emerald-100 text-emerald-800 leading-tight block truncate hover:bg-emerald-200 transition-colors"
                      title={`${formatTime("1970-01-01T" + interview.scheduled_time)} - ${interview.application?.candidate?.user?.name || 'Interview'}`}
                    >
                      {interview.scheduled_time ? formatTime("1970-01-01T" + interview.scheduled_time) : "TBD"}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto">
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-black tracking-tight" style={{ color: 'var(--primary)' }}>
            Welcome back, {user?.name ? user.name.split(' ')[0] : 'Interviewer'}!
          </h2>
          <p className="mt-2 font-medium text-sm md:text-base" style={{ color: 'color-mix(in srgb, var(--primary) 50%, transparent)' }}>
            Here's what's happening with your interview schedule today.
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 md:gap-6">
        {statsItems.map((card) => (
          <div
            key={card.label}
            className={`relative overflow-hidden rounded-2xl bg-white border ${card.border} shadow-sm p-5 flex flex-col gap-3 group hover:shadow-md transition-all duration-300`}
          >
            {/* Gradient accent bar */}
            <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${card.gradient} rounded-t-2xl`} />

            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-widest text-slate-400">
                {card.label}
              </span>
              <span className={`${card.bg} ${card.text} ${card.border} border p-2 rounded-xl group-hover:scale-110 transition-transform`}>
                {card.icon}
              </span>
            </div>

            <div>
              <div className="text-3xl font-black text-primary tabular-nums">
                {card.value}
              </div>
              <div className="text-xs font-medium text-slate-400 mt-0.5">{card.sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Upcoming Interviews Calendar Block */}
      <div className="rounded-2xl md:rounded-[1.5rem] p-6 md:p-8 border relative overflow-hidden" style={{ background: 'var(--admin-card-bg)', borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)' }}>
        <div className="flex items-center justify-between mb-6 md:mb-8">
          <h3 className="text-xl md:text-2xl font-black tracking-tight" style={{ color: 'var(--primary)' }}>
            Schedule Calendar
          </h3>
        </div>
        
        {renderCalendar()}
        
        {upcoming.length > 0 && (
          <div className="mt-8">
            <h4 className="text-lg font-black text-primary mb-4 tracking-tight">Upcoming Details</h4>
            <div className="grid grid-cols-1 gap-4">
              {upcoming.map(interview => (
                <div key={interview.id} className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm hover:shadow-lg hover:shadow-blue-500/5 transition-all flex flex-col md:flex-row gap-6 md:items-center relative overflow-hidden group">
                  
                  {/* Decorative left border */}
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-[var(--primary)] to-[var(--secondary)] opacity-0 group-hover:opacity-100 transition-opacity" />

                  {/* Date & Time block */}
                  <div className="shrink-0 md:w-48 bg-slate-50/50 p-4 rounded-xl text-center border border-slate-100">
                    <div className="text-sm font-bold text-[var(--primary)] mb-1">
                      {interview.scheduled_date ? formatDate(interview.scheduled_date + "T00:00:00") : "Unscheduled"}
                    </div>
                    {interview.scheduled_time && (
                      <div className="flex items-center justify-center gap-1.5 text-orange-500 font-black text-xl">
                        <Clock size={16} className="text-slate-400" />
                        {formatTime("1970-01-01T" + interview.scheduled_time)}
                      </div>
                    )}
                    {interview.duration_minutes && (
                      <div className="text-xs font-bold text-slate-400 mt-1 uppercase tracking-widest">
                        {interview.duration_minutes} MIN
                      </div>
                    )}
                  </div>

                  {/* Details */}
                  <div className="flex-1">
                    <h3 className="text-xl font-black text-primary mb-1 tracking-tight">
                      {interview.application?.user?.name || 'Unknown Candidate'}
                    </h3>
                    <p className="text-sm font-bold text-slate-500 mb-4">
                      {interview.application?.job_posting?.title || 'Unknown Role'}
                    </p>

                    <div className="flex flex-wrap items-center gap-3">
                      {interview.type === 'external' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-black uppercase tracking-widest border border-blue-100">
                          <Video size={14} /> Video Call
                        </span>
                      ) : interview.type === 'physical' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-black uppercase tracking-widest border border-rose-100">
                          <MapPin size={14} /> In-Person
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 text-slate-600 text-xs font-black uppercase tracking-widest border border-slate-200">
                          <Video size={14} /> Offline
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-black uppercase tracking-widest border border-emerald-100">
                        Scheduled
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="shrink-0 flex items-center justify-end">
                    <Link 
                      href={`/interviewer/interviews/${interview.id}`}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-white text-sm font-black tracking-widest uppercase hover:scale-105 transition-all shadow-lg"
                      style={{ background: 'var(--primary)', boxShadow: '0 4px 14px color-mix(in srgb, var(--primary) 30%, transparent)' }}
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
