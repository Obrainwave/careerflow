'use client';

import React, { useState, useEffect } from 'react';
import { 
  Users,
  UserCheck, 
  FileText,
  Briefcase, 
  CreditCard,
  Building2,
  MapPin,
  Calendar,
  Loader2, 
  ArrowUpRight, 
  TrendingUp,
  Globe,
  Sparkles
} from 'lucide-react';
import { adminApi } from '@/lib/api';

export default function UserAnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'candidates' | 'companies'>('candidates');

  useEffect(() => {
    fetchUserAnalytics();
  }, []);

  const fetchUserAnalytics = async () => {
    try {
      const result = await adminApi.getUserAnalytics();
      setData(result);
    } catch (err) {
      console.error('Failed to fetch user analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="animate-spin text-[var(--secondary)] mb-4" size={48} />
        <p className="font-bold text-slate-500">Analyzing community growth & behaviors...</p>
      </div>
    );
  }

  // --- Candidates Tab Stats ---
  const candidatesTotalReg = data?.candidates?.total_registrations ?? 0;
  const candidatesNewReg = data?.candidates?.registrations_30_days ?? 0;
  const resumesTotal = data?.candidates?.total_resumes ?? 0;
  const resumesNew = data?.candidates?.resumes_30_days ?? 0;
  const applicationsTotal = data?.candidates?.total_applications ?? 0;
  const applicationsNew = data?.candidates?.applications_30_days ?? 0;
  const activeLocations = data?.candidates?.most_active_locations ?? [];
  const candidateTrend = data?.candidates?.trend ?? [];

  // --- Companies Tab Stats ---
  const companiesTotal = data?.companies?.total_organizations ?? 0;
  const companiesNew = data?.companies?.organizations_30_days ?? 0;
  const recruitersTotal = data?.companies?.total_recruiters ?? 0;
  const recruitersActive = data?.companies?.active_recruiters ?? 0;
  const jobsTotal = data?.companies?.total_jobs_posted ?? 0;
  const jobsNew = data?.companies?.jobs_posted_30_days ?? 0;
  const conversionsTotal = data?.companies?.total_subscription_conversions ?? 0;
  const conversionsNew = data?.companies?.conversions_30_days ?? 0;
  const companyTrend = data?.companies?.trend ?? [];

  // Find max values to scale SVG bars properly
  const maxCandidateValue = Math.max(
    ...candidateTrend.map((t: any) => Math.max(t.registrations, t.resumes_created, t.applications)), 
    1
  );
  const maxCompanyValue = Math.max(
    ...companyTrend.map((t: any) => Math.max(t.organizations, t.jobs_posted, t.conversions)), 
    1
  );

  return (
    <div className="space-y-4 animate-in fade-in duration-700">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight" style={{ color: 'var(--primary)' }}>User & Company Analytics</h1>
          <p className="mt-2 font-medium text-sm md:text-base text-slate-500">Track registrations, community activity, resume building, job postings, and premium conversions.</p>
        </div>
        
        {/* Modern Tab Selector */}
        <div className="flex bg-slate-100 dark:bg-white/5 p-1 rounded-2xl border border-slate-200 dark:border-white/10 shrink-0">
          <button
            onClick={() => setActiveTab('candidates')}
            className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-2
              ${activeTab === 'candidates' 
                ? 'bg-white dark:bg-white/10 text-[var(--accent)] dark:text-white shadow-md' 
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
              }
            `}
          >
            <Users size={14} /> Candidates
          </button>
          <button
            onClick={() => setActiveTab('companies')}
            className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-2
              ${activeTab === 'companies' 
                ? 'bg-white dark:bg-white/10 text-[var(--accent)] dark:text-white shadow-md' 
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
              }
            `}
          >
            <Building2 size={14} /> Companies
          </button>
        </div>
      </div>

      {activeTab === 'candidates' ? (
        <div className="space-y-6 animate-in fade-in duration-500">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <StatCard 
              title="New Registrations" 
              value={candidatesNewReg.toLocaleString()} 
              description="Candidates signed up (last 30d)" 
              trend={`${candidatesTotalReg.toLocaleString()} total`}
              trendColor="text-[var(--accent)]"
              icon={UserCheck}
              glow="rgba(59, 130, 246, 0.1)"
            />
            <StatCard 
              title="Resume Creations" 
              value={resumesNew.toLocaleString()} 
              description="Resumes compiled (last 30d)" 
              trend={`${resumesTotal.toLocaleString()} total`}
              trendColor="text-violet-500"
              icon={FileText}
              glow="rgba(139, 92, 246, 0.1)"
            />
            <StatCard 
              title="Job Applications" 
              value={applicationsNew.toLocaleString()} 
              description="Applications submitted (last 30d)" 
              trend={`${applicationsTotal.toLocaleString()} total`}
              trendColor="text-emerald-500"
              icon={Briefcase}
              glow="rgba(16, 185, 129, 0.1)"
            />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            {/* Chart Block */}
            <div 
              style={{
                background: 'var(--card-bg)',
                borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
                boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
              }}
              className="xl:col-span-2 p-6 rounded-[1rem] border"
            >
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="text-base font-black tracking-tight" style={{ color: 'var(--primary)' }}>Registration & Engagement Volume</h3>
                  <p className="text-xs font-semibold text-slate-400 mt-1">Growth trends over the last 6 months</p>
                </div>
                <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-wider">
                  <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Signups</div>
                  <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-violet-500" /> Resumes</div>
                  <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Applications</div>
                </div>
              </div>

              {/* Responsive SVG Micro-chart */}
              <div className="relative h-64 w-full flex items-end justify-between pt-6 px-4">
                {candidateTrend.map((t: any, index: number) => {
                  const regHeight = (t.registrations / maxCandidateValue) * 100;
                  const resHeight = (t.resumes_created / maxCandidateValue) * 100;
                  const appHeight = (t.applications / maxCandidateValue) * 100;

                  return (
                    <div key={t.month} className="flex flex-col items-center flex-1 group">
                      <div className="w-full flex items-end justify-center gap-1 h-44 relative">
                        {/* Hover values tooltip */}
                        <div className="absolute -top-12 bg-slate-900 text-white text-[9px] font-bold py-1.5 px-2.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-20 shadow-xl whitespace-nowrap flex flex-col gap-0.5 border border-white/10">
                          <div>Signups: {t.registrations}</div>
                          <div>Resumes: {t.resumes_created}</div>
                          <div>Apps: {t.applications}</div>
                        </div>

                        {/* Signups bar */}
                        <div 
                          className="w-3 rounded-t-sm bg-blue-500/80 group-hover:bg-blue-500 transition-all duration-300"
                          style={{ height: `${Math.max(regHeight, 4)}%` }}
                        />
                        {/* Resumes bar */}
                        <div 
                          className="w-3 rounded-t-sm bg-violet-500/80 group-hover:bg-violet-500 transition-all duration-300"
                          style={{ height: `${Math.max(resHeight, 4)}%` }}
                        />
                        {/* Applications bar */}
                        <div 
                          className="w-3 rounded-t-sm bg-emerald-500/80 group-hover:bg-emerald-500 transition-all duration-300"
                          style={{ height: `${Math.max(appHeight, 4)}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-4">{t.month}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Locations Block */}
            <div 
              style={{
                background: 'var(--card-bg)',
                borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
                boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
              }}
              className="p-6 rounded-[1rem] border flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-2 text-rose-500 mb-2">
                  <MapPin size={18} />
                  <span className="text-xs font-black uppercase tracking-widest">Geography</span>
                </div>
                <h3 className="text-base font-black tracking-tight" style={{ color: 'var(--primary)' }}>Most Active Locations</h3>
                <p className="text-xs font-semibold text-slate-400 mt-1">Geographic distribution of candidate users.</p>

                <div className="mt-6 space-y-4">
                  {activeLocations.length > 0 ? (
                    activeLocations.map((loc: any, idx: number) => {
                      const totalCount = activeLocations.reduce((sum: number, curr: any) => sum + curr.count, 0);
                      const percentage = Math.round((loc.count / (totalCount || 1)) * 100);

                      return (
                        <div key={loc.location} className="space-y-1">
                          <div className="flex justify-between items-center text-xs font-bold">
                            <span className="text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                              {loc.location}
                            </span>
                            <span className="text-slate-500">{loc.count} candidates</span>
                          </div>
                          <div className="w-full h-2 bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-rose-500/80 rounded-full transition-all duration-500" 
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="h-44 flex flex-col items-center justify-center text-slate-400 text-xs gap-2">
                      <Globe size={24} className="opacity-40 animate-pulse" />
                      <span>No active locations reported yet.</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 dark:border-white/5 flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-slate-400">
                <span>Verified profiles</span>
                <span className="text-rose-500 flex items-center gap-1"><Sparkles size={10} /> Active</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6 animate-in fade-in duration-500">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <StatCard 
              title="New Organizations" 
              value={companiesNew.toLocaleString()} 
              description="New corporate profiles (last 30d)" 
              trend={`${companiesTotal.toLocaleString()} total`}
              trendColor="text-blue-500"
              icon={Building2}
              glow="rgba(59, 130, 246, 0.1)"
            />
            <StatCard 
              title="Active Recruiters" 
              value={recruitersActive.toLocaleString()} 
              description="Profiles with posted jobs" 
              trend={`${recruitersTotal.toLocaleString()} registered`}
              trendColor="text-indigo-500"
              icon={UserCheck}
              glow="rgba(99, 102, 241, 0.1)"
            />
            <StatCard 
              title="Jobs Posted" 
              value={jobsNew.toLocaleString()} 
              description="Listings created (last 30d)" 
              trend={`${jobsTotal.toLocaleString()} total`}
              trendColor="text-amber-500"
              icon={Briefcase}
              glow="rgba(245, 158, 11, 0.1)"
            />
            <StatCard 
              title="Subscription Conversions" 
              value={conversionsNew.toLocaleString()} 
              description="Paid conversions (last 30d)" 
              trend={`${conversionsTotal.toLocaleString()} premium`}
              trendColor="text-emerald-500"
              icon={CreditCard}
              glow="rgba(16, 185, 129, 0.1)"
            />
          </div>

          {/* Chart Block */}
          <div 
            style={{
              background: 'var(--card-bg)',
              borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
              boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
            }}
            className="p-6 rounded-[1rem] border"
          >
            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="text-base font-black tracking-tight" style={{ color: 'var(--primary)' }}>Corporate Growth & Activity</h3>
                <p className="text-xs font-semibold text-slate-400 mt-1">Growth trends over the last 6 months</p>
              </div>
              <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-wider">
                <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Companies</div>
                <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Jobs Posted</div>
                <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Subscriptions</div>
              </div>
            </div>

            {/* Responsive SVG Micro-chart */}
            <div className="relative h-64 w-full flex items-end justify-between pt-6 px-4">
              {companyTrend.map((t: any, index: number) => {
                const orgHeight = (t.organizations / maxCompanyValue) * 100;
                const jobHeight = (t.jobs_posted / maxCompanyValue) * 100;
                const subHeight = (t.conversions / maxCompanyValue) * 100;

                return (
                  <div key={t.month} className="flex flex-col items-center flex-1 group">
                    <div className="w-full flex items-end justify-center gap-1 h-44 relative">
                      {/* Hover values tooltip */}
                      <div className="absolute -top-12 bg-slate-900 text-white text-[9px] font-bold py-1.5 px-2.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-20 shadow-xl whitespace-nowrap flex flex-col gap-0.5 border border-white/10">
                        <div>Companies: {t.organizations}</div>
                        <div>Jobs: {t.jobs_posted}</div>
                        <div>Premium: {t.conversions}</div>
                      </div>

                      {/* Companies bar */}
                      <div 
                        className="w-3 rounded-t-sm bg-blue-500/80 group-hover:bg-blue-500 transition-all duration-300"
                        style={{ height: `${Math.max(orgHeight, 4)}%` }}
                      />
                      {/* Jobs bar */}
                      <div 
                        className="w-3 rounded-t-sm bg-amber-500/80 group-hover:bg-amber-500 transition-all duration-300"
                        style={{ height: `${Math.max(jobHeight, 4)}%` }}
                      />
                      {/* Subscriptions bar */}
                      <div 
                        className="w-3 rounded-t-sm bg-emerald-500/80 group-hover:bg-emerald-500 transition-all duration-300"
                        style={{ height: `${Math.max(subHeight, 4)}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-4">{t.month}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* Reusable Glassmorphic StatCard */
function StatCard({ title, value, description, trend, trendColor, icon: Icon, glow }: any) {
  return (
    <div 
      style={{
        background: 'var(--card-bg)',
        borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
        boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
      }}
      className="px-8 py-6 rounded-[1rem] border group hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between min-h-[150px] relative overflow-hidden cursor-pointer"
    >
      <div 
        className="absolute -right-4 -top-4 w-24 h-24 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-all duration-500"
        style={{ background: glow }}
      />
      <div className="flex justify-between items-start relative z-10">
        <div className="p-3 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-100 dark:border-white/5 flex items-center justify-center shrink-0">
          <Icon className="text-slate-600 dark:text-slate-300" size={18} />
        </div>
        <div className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-1.5 bg-slate-100 dark:bg-white/5 rounded-xl flex items-center gap-1.5 ${trendColor}`}>
          <TrendingUp size={10} />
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
