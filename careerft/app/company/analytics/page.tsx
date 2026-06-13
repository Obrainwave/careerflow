'use client';

import React, { useState, useEffect } from 'react';
import { employerApi } from '@/lib/api';
import { Loader2, TrendingUp, Users, Clock, Award, Briefcase, BarChart3, CheckCircle } from 'lucide-react';
import LockedFeature from '@/components/employer/LockedFeature';

interface AnalyticsData {
  summary: {
    total_applications: number;
    total_offers: number;
    accepted_offers: number;
    apps_with_interview: number;
    total_attempts: number;
    completed_attempts: number;
  };
  applications_per_job: { job: string; count: number }[];
  assessment_completion_rate: number;
  assessment_avg_score: number | null;
  interview_conversion_rate: number;
  avg_time_to_hire_days: number | null;
  offer_acceptance_rate: number;
  monthly_application_trend: { month: string; applications: number }[];
}

function StatCard({ icon, label, value, sub, color }: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  sub?: string;
  color: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 px-6 py-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-2">
        <p className="text-3xl font-black text-[var(--primary)] tracking-tight">{value}</p>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
          {icon}
        </div>
      </div>
      <p className="text-sm font-bold text-slate-500">{label}</p>
      {sub && <p className="text-xs text-slate-400 font-medium mt-0.5">{sub}</p>}
    </div>
  );
}

function RingGauge({ value, label, color }: { value: number; label: string; color: string }) {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const dash = (value / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-3">
      <svg width={100} height={100} viewBox="0 0 100 100" className="-rotate-90">
        <circle cx={50} cy={50} r={radius} fill="none" stroke="#f1f5f9" strokeWidth={12} />
        <circle
          cx={50} cy={50} r={radius} fill="none"
          stroke={color} strokeWidth={12}
          strokeDasharray={`${dash} ${circumference}`}
          strokeLinecap="round"
          className="transition-all duration-700"
        />
      </svg>
      <div className="text-center -mt-2">
        <p className="text-2xl font-black text-[var(--primary)]">{value}%</p>
        <p className="text-xs font-bold text-slate-500">{label}</p>
      </div>
    </div>
  );
}

function BarRow({ label, count, max }: { label: string; count: number; max: number }) {
  const pct = max > 0 ? (count / max) * 100 : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-700 truncate max-w-[200px]" title={label}>{label}</span>
        <span className="text-sm font-black text-[var(--primary)]">{count}</span>
      </div>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-[var(--secondary)] rounded-full transition-all duration-700"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default function EmployerAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await employerApi.getAnalytics();
      setData(res);
    } catch (err: any) {
      if (err?.message?.includes('403') || err?.message?.toLowerCase().includes('plan')) {
        setLocked(true);
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="animate-spin text-[var(--secondary)]" size={40} />
      </div>
    );
  }

  if (locked) {
    return (
      <div className="max-w-3xl mx-auto py-16">
        <LockedFeature
          featureName="Advanced Analytics"
          description="Upgrade to access ATS analytics including interview conversion rates, time-to-hire, offer acceptance rates, and assessment performance metrics."
        />
      </div>
    );
  }

  if (!data) return null;

  const maxJobApps = data.applications_per_job.length > 0
    ? Math.max(...data.applications_per_job.map(j => j.count))
    : 1;

  const trendMax = data.monthly_application_trend.length > 0
    ? Math.max(...data.monthly_application_trend.map(m => m.applications), 1)
    : 1;

  return (
    <div className="space-y-4 animate-in fade-in duration-500">

      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-black tracking-tight text-[var(--primary)]">ATS Analytics</h1>
        <p className="text-sm text-slate-500 font-medium mt-1">Hiring performance metrics for your company</p>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Users className="text-blue-600" size={22} />}
          label="Total Applications"
          value={data.summary.total_applications}
          color="bg-blue-50"
        />
        <StatCard
          icon={<Briefcase className="text-purple-600" size={22} />}
          label="Interviews Arranged"
          value={data.summary.apps_with_interview}
          sub={`of ${data.summary.total_applications} applicants`}
          color="bg-purple-50"
        />
        <StatCard
          icon={<Award className="text-amber-600" size={22} />}
          label="Offers Extended"
          value={data.summary.total_offers}
          sub={`${data.summary.accepted_offers} accepted`}
          color="bg-amber-50"
        />
        <StatCard
          icon={<Clock className="text-emerald-600" size={22} />}
          label="Avg. Time to Hire"
          value={data.avg_time_to_hire_days != null ? `${data.avg_time_to_hire_days}d` : 'N/A'}
          sub="from apply → offer accepted"
          color="bg-emerald-50"
        />
      </div>

      {/* Gauge Row */}
      <div className="bg-white rounded-2xl border border-slate-100 p-8 shadow-sm">
        <h2 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-8">Conversion Rates</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 justify-items-center">
          <RingGauge
            value={data.assessment_completion_rate}
            label="Assessment Completion"
            color="#7c3aed"
          />
          <RingGauge
            value={data.interview_conversion_rate}
            label="Interview Conversion"
            color="#0ea5e9"
          />
          <RingGauge
            value={data.offer_acceptance_rate}
            label="Offer Acceptance"
            color="#10b981"
          />
        </div>
        {data.assessment_avg_score != null && (
          <div className="mt-8 pt-6 border-t border-slate-100 flex items-center gap-3">
            <CheckCircle className="text-violet-500" size={20} />
            <p className="text-sm font-medium text-slate-600">
              Average assessment score: <span className="font-black text-[var(--primary)]">{data.assessment_avg_score}%</span>
              <span className="text-slate-400 ml-2">({data.summary.completed_attempts} completed out of {data.summary.total_attempts})</span>
            </p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">

        {/* Applications per Job */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-6">
            <BarChart3 className="text-[var(--secondary)]" size={20} />
            <h2 className="text-sm font-black uppercase tracking-widest text-slate-400">Applications per Job</h2>
          </div>
          {data.applications_per_job.length === 0 ? (
            <p className="text-sm text-slate-400 font-medium text-center py-8">No job data yet</p>
          ) : (
            <div className="space-y-4">
              {data.applications_per_job.map((j) => (
                <BarRow key={j.job} label={j.job} count={j.count} max={maxJobApps} />
              ))}
            </div>
          )}
        </div>

        {/* Monthly Trend */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-6">
            <TrendingUp className="text-[var(--secondary)]" size={20} />
            <h2 className="text-sm font-black uppercase tracking-widest text-slate-400">Application Trend (6mo)</h2>
          </div>
          <div className="flex items-end gap-2 h-40 justify-around">
            {data.monthly_application_trend.map((m) => {
              const heightPct = (m.applications / trendMax) * 100;
              return (
                <div key={m.month} className="flex flex-col items-center gap-2 flex-1">
                  <span className="text-[10px] font-black text-[var(--primary)]">
                    {m.applications > 0 ? m.applications : ''}
                  </span>
                  <div
                    className="w-full rounded-t-lg bg-[var(--secondary)]/80 hover:bg-[var(--secondary)] transition-colors min-h-[4px]"
                    style={{ height: `${Math.max(heightPct, 4)}%` }}
                    title={`${m.month}: ${m.applications}`}
                  />
                  <span className="text-[9px] font-bold text-slate-400 text-center leading-tight">
                    {m.month.split(' ')[0]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
