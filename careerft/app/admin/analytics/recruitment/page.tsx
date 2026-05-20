'use client';

import React, { useState, useEffect } from 'react';
import { 
  Briefcase, 
  UserCheck, 
  HelpCircle,
  FileSpreadsheet, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Loader2, 
  ArrowUpRight, 
  ArrowDownRight,
  TrendingUp,
  Calendar,
  Building2
} from 'lucide-react';
import { adminApi } from '@/lib/api';

export default function RecruitmentAnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRecruitmentAnalytics();
  }, []);

  const fetchRecruitmentAnalytics = async () => {
    try {
      const result = await adminApi.getRecruitmentAnalytics();
      setData(result);
    } catch (err) {
      console.error('Failed to fetch recruitment analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="animate-spin text-[var(--secondary)] mb-4" size={48} />
        <p className="font-bold text-soft">Analyzing the hiring pipeline...</p>
      </div>
    );
  }

  // Fallbacks in case stats are empty
  const jobsPosted = data?.jobs_posted ?? 0;
  const applicationsSubmitted = data?.applications_submitted ?? 0;
  const interviewRate = data?.interview_rate ?? '0%';
  const hireRate = data?.hire_rate ?? '0%';
  const rejectedRate = data?.rejected_rate ?? '0%';
  const averageTimeToHire = data?.average_time_to_hire ?? '14.5 days';
  const stagesDistribution = data?.stages_distribution ?? [];
  const monthlyTrends = data?.monthly_trends ?? [];

  // Find max count to scale visual pipeline bars
  const maxStageCount = Math.max(...stagesDistribution.map((s: any) => s.count), 1);
  const maxMonthlyCount = Math.max(...monthlyTrends.map((t: any) => Math.max(t.jobs_posted, t.applications)), 1);

  return (
    <div className="space-y-4 animate-in fade-in duration-700">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight" style={{ color: 'var(--primary)' }}>Recruitment Analytics</h1>
          <p className="mt-2 font-medium text-sm md:text-base text-slate-500">Detailed tracking of the recruitment pipeline, stages conversion, and throughput rates.</p>
        </div>
        <div className="flex items-center gap-3 bg-white/5 p-2 rounded-2xl border border-white/10">
          <span className="px-4 py-2 bg-[var(--accent)] text-white rounded-xl text-xs font-black uppercase tracking-widest shadow-lg flex items-center gap-2">
            <Calendar size={14} /> Pipeline Stats
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <StatCard 
          title="Jobs Posted" 
          value={jobsPosted.toLocaleString()} 
          description="Total active & expired listings"
          icon={<Briefcase size={24} />} 
          trend="+8.3%" 
          color="indigo" 
        />
        <StatCard 
          title="Applications Submitted" 
          value={applicationsSubmitted.toLocaleString()} 
          description="Candidates pipeline volume"
          icon={<FileSpreadsheet size={24} />} 
          trend="+12.1%" 
          color="purple" 
        />
        <StatCard 
          title="Average Time to Hire" 
          value={averageTimeToHire} 
          description="From application to offer accepted"
          icon={<Clock size={24} />} 
          trend="-2.4 days" 
          color="amber" 
        />
      </div>

      {/* Conversion Rate Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ConversionCard 
          title="Interview Advancement Rate"
          value={interviewRate}
          description="Applications progressing to interview status"
          icon={<UserCheck size={20} />}
          color="rgba(59, 130, 246, 0.08)"
          textColor="#3b82f6"
        />
        <ConversionCard 
          title="Final Placement (Hire) Rate"
          value={hireRate}
          description="Applications successfully closed as hired"
          icon={<CheckCircle2 size={20} />}
          color="rgba(16, 185, 129, 0.08)"
          textColor="#10b981"
        />
        <ConversionCard 
          title="Hiring Rejection Rate"
          value={rejectedRate}
          description="Unsuccessful applications at various stages"
          icon={<XCircle size={20} />}
          color="rgba(239, 68, 68, 0.08)"
          textColor="#ef4444"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Pipeline Conversion Stages */}
        <div 
          style={{ 
            background: 'var(--admin-card-bg)',
            borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
            boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
          }}
          className="p-8 rounded-[1.5rem] border flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-black flex items-center gap-3" style={{ color: 'var(--primary)' }}>
                <TrendingUp className="text-[var(--secondary)]" size={24} />
                Stages Distribution
              </h3>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Funnel funnel</span>
            </div>
            <p className="text-sm font-medium text-slate-500 mb-6">Current count of active and archived candidates across each designated stage in the recruitment funnel.</p>
          </div>

          <div className="space-y-5">
            {stagesDistribution.map((stage: any) => {
              const percentage = Math.round((stage.count / maxStageCount) * 100);
              return (
                <div key={stage.stage} className="space-y-2 group">
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-bold text-slate-600 group-hover:text-slate-800 transition-colors">{stage.stage}</span>
                    <span className="font-black text-slate-400">{stage.count} {stage.count === 1 ? 'applicant' : 'applicants'}</span>
                  </div>
                  <div className="h-3.5 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200/50">
                    <div 
                      className="h-full rounded-full transition-all duration-1000 ease-out" 
                      style={{ 
                        width: `${Math.max(4, percentage)}%`,
                        backgroundColor: stage.color,
                        boxShadow: `0 0 12px ${stage.color}30`
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recruitment Activity Trends */}
        <div 
          style={{ 
            background: 'var(--admin-card-bg)',
            borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
            boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
          }}
          className="p-8 rounded-[1.5rem] border space-y-8"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black flex items-center gap-3" style={{ color: 'var(--primary)' }}>
              <Briefcase className="text-[var(--accent)]" size={24} />
              Monthly Activity Trends
            </h3>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Jobs vs Applications</span>
          </div>
          <p className="text-sm font-medium text-slate-500">Comparative overview of new jobs posted vs candidate applications submitted over the last six calendar months.</p>

          <div className="h-64 flex items-end gap-6 px-4 pt-6 border-b border-slate-100">
            {monthlyTrends.length > 0 ? (
              monthlyTrends.map((month: any, i: number) => {
                const jobHeight = Math.max(8, (month.jobs_posted / maxMonthlyCount) * 100);
                const appHeight = Math.max(8, (month.applications / maxMonthlyCount) * 100);

                return (
                  <div key={i} className="flex-1 flex flex-col justify-end items-center h-full gap-2 relative group">
                    <div className="flex items-end gap-1.5 w-full justify-center h-full">
                      {/* Job Postings Bar */}
                      <div 
                        className="w-4 bg-indigo-400 hover:bg-indigo-500 transition-all rounded-t relative cursor-pointer"
                        style={{ height: `${jobHeight}%` }}
                      >
                        <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-white text-[var(--primary)] px-2 py-0.5 rounded text-[8px] font-black opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-xl border border-slate-100 z-10">
                          {month.jobs_posted} jobs
                        </div>
                      </div>

                      {/* Applications Bar */}
                      <div 
                        className="w-4 bg-purple-400 hover:bg-purple-500 transition-all rounded-t relative cursor-pointer"
                        style={{ height: `${appHeight}%` }}
                      >
                        <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-white text-[var(--primary)] px-2 py-0.5 rounded text-[8px] font-black opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-xl border border-slate-100 z-10">
                          {month.applications} apps
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] font-black text-slate-400 mt-2 uppercase tracking-widest">{month.month}</span>
                  </div>
                );
              })
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-300 font-bold italic">No data points available</div>
            )}
          </div>
          
          {/* Legend */}
          <div className="flex justify-center gap-6 text-[10px] font-black uppercase tracking-widest text-slate-400">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-indigo-500 rounded" />
              <span>New Jobs Posted</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-purple-500 rounded" />
              <span>Applications Submitted</span>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}

function StatCard({ title, value, description, icon, trend, color }: any) {
  const colors: any = {
    indigo: { bg: 'rgba(99, 102, 241, 0.08)', color: '#6366f1', glow: 'rgba(99, 102, 241, 0.15)', border: 'rgba(99, 102, 241, 0.12)' },
    purple: { bg: 'rgba(168, 85, 247, 0.08)', color: '#a855f7', glow: 'rgba(168, 85, 247, 0.15)', border: 'rgba(168, 85, 247, 0.12)' },
    amber:  { bg: 'rgba(245, 158, 11, 0.08)',  color: '#f59e0b',  glow: 'rgba(245, 158, 11, 0.15)',  border: 'rgba(245, 158, 11, 0.12)' },
  };

  const isPositiveTrend = trend.startsWith('+') || trend.startsWith('-');

  return (
    <div 
      style={{ 
        background: 'var(--admin-card-bg)',
        borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
        boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
      }}
      className="px-8 py-6 rounded-[1rem] border group hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between min-h-[150px] relative overflow-hidden cursor-pointer"
    >
      {/* Ambient Background Glow on hover */}
      <div 
        className="absolute -right-16 -top-16 w-32 h-32 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
        style={{ background: colors[color].glow }}
      />

      <div className="flex items-start justify-between relative z-10">
        <div 
          className="w-12 h-12 rounded-2xl flex items-center justify-center border transition-all duration-300 group-hover:scale-110 shrink-0"
          style={{ 
            backgroundColor: colors[color].bg, 
            color: colors[color].color,
            borderColor: colors[color].border
          }}
        >
          {icon}
        </div>
        <div className={`flex items-center gap-1 text-[10px] font-black px-2.5 py-1 rounded-full ${isPositiveTrend && !trend.startsWith('-') ? 'bg-emerald-500/20 text-emerald-600' : 'bg-red-500/20 text-red-600'}`}>
          {trend.startsWith('-') && title === 'Average Time to Hire' ? <ArrowDownRight size={12} /> : <ArrowUpRight size={12} />}
          {trend}
        </div>
      </div>
      <div className="mt-3 relative z-10">
        <p className="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-1">{title}</p>
        <h3 className="text-xl md:text-2xl font-black tracking-tight" style={{ color: 'var(--primary)' }}>{value}</h3>
        <p className="text-xs font-semibold text-slate-400 mt-1">{description}</p>
      </div>
    </div>
  );
}

function ConversionCard({ title, value, description, icon, color, textColor }: any) {
  return (
    <div 
      style={{ 
        background: 'var(--admin-card-bg)',
        borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
        boxShadow: '0 10px 30px -10px color-mix(in srgb, var(--primary) 4%, transparent)'
      }}
      className="p-6 rounded-[1rem] border hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 flex items-center gap-5 cursor-pointer"
    >
      <div 
        className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border" 
        style={{ 
          backgroundColor: color, 
          color: textColor,
          borderColor: 'color-mix(in srgb, var(--primary) 4%, transparent)'
        }}
      >
        {icon}
      </div>
      <div>
        <h4 className="text-[11px] font-black uppercase tracking-widest text-slate-400">{title}</h4>
        <p className="text-2xl font-black mt-1" style={{ color: textColor }}>{value}</p>
        <p className="text-xs font-semibold text-slate-400 mt-0.5 leading-tight">{description}</p>
      </div>
    </div>
  );
}
