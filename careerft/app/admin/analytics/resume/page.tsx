'use client';

import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Download, 
  Activity, 
  CheckCircle, 
  TrendingUp, 
  Layers, 
  ArrowUpRight, 
  Award,
  Loader2,
  Sliders,
  Sparkles,
  BarChart3,
  Bookmark
} from 'lucide-react';
import { adminApi } from '@/lib/api';

export default function ResumeAnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'templates' | 'activity' | 'completion'>('overview');

  useEffect(() => {
    fetchResumeAnalytics();
  }, []);

  const fetchResumeAnalytics = async () => {
    try {
      const result = await adminApi.getResumeAnalytics();
      setData(result);
    } catch (err) {
      console.error('Failed to fetch resume analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="animate-spin text-[var(--secondary)] mb-4" size={48} />
        <p className="font-bold text-slate-500">Compiling resume intelligence & template usage stats...</p>
      </div>
    );
  }

  const summary = data?.summary ?? {
    total_resumes_created: 0,
    total_pdf_downloads: 0,
    average_completion_rate: 0,
  };

  const trends = data?.trends ?? [];
  const templates = data?.templates ?? [];

  // Calculate dynamic maximums for SVG scales to prevent bounds overflow
  const maxResumesCreated = trends.length > 0
    ? Math.max(...trends.map((t: any) => t.resumes_created), 10)
    : 10;

  const maxPdfDownloads = trends.length > 0
    ? Math.max(...trends.map((t: any) => t.pdf_downloads), 10)
    : 10;

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight" style={{ color: 'var(--primary)' }}>
            Resume Builder Analytics
          </h1>
          <p className="mt-2 font-medium text-sm md:text-base text-slate-500">
            Track user CV generation metrics, template preferences, PDF exports, and profile completion health scores.
          </p>
        </div>
        
        {/* Navigation Tabs */}
        <div className="flex bg-slate-100 dark:bg-white/5 p-1 rounded-xl border border-slate-200/50 dark:border-white/5 shrink-0 self-start lg:self-center">
          {(['overview', 'templates', 'activity', 'completion'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-xs font-black uppercase tracking-wider rounded-lg transition-all ${
                activeTab === tab 
                  ? 'bg-white dark:bg-slate-900 text-[var(--secondary)] shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Total Resumes Created */}
        <div 
          style={{
            background: 'var(--card-bg)',
            borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
            boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
          }}
          className="p-6 rounded-[1rem] border relative overflow-hidden group hover:scale-[1.01] transition-transform duration-300"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-2xl group-hover:bg-blue-500/10 transition-colors" />
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center text-blue-500 group-hover:scale-110 transition-transform">
              <FileText size={22} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Resumes Created</p>
              <h2 className="text-3xl font-black mt-1" style={{ color: 'var(--primary)' }}>
                {summary.total_resumes_created.toLocaleString()}
              </h2>
            </div>
          </div>
        </div>

        {/* Total PDF Downloads */}
        <div 
          style={{
            background: 'var(--card-bg)',
            borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
            boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
          }}
          className="p-6 rounded-[1rem] border relative overflow-hidden group hover:scale-[1.01] transition-transform duration-300"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition-colors" />
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center text-emerald-500 group-hover:scale-110 transition-transform">
              <Download size={22} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">PDF Downloads</p>
              <h2 className="text-3xl font-black mt-1" style={{ color: 'var(--primary)' }}>
                {summary.total_pdf_downloads.toLocaleString()}
              </h2>
            </div>
          </div>
        </div>

        {/* Resume Completion Rate */}
        <div 
          style={{
            background: 'var(--card-bg)',
            borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
            boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
          }}
          className="p-6 rounded-[1rem] border relative overflow-hidden group hover:scale-[1.01] transition-transform duration-300"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-violet-500/5 rounded-full blur-2xl group-hover:bg-violet-500/10 transition-colors" />
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-violet-50 dark:bg-violet-500/10 flex items-center justify-center text-violet-500 group-hover:scale-110 transition-transform">
              <CheckCircle size={22} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Avg. Completion Rate</p>
              <h2 className="text-3xl font-black mt-1" style={{ color: 'var(--primary)' }}>
                {summary.average_completion_rate}%
              </h2>
            </div>
          </div>
        </div>

      </div>

      {/* Tab Contents */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          
          {/* Monthly Activity Dual Bar Chart */}
          <div 
            style={{
              background: 'var(--card-bg)',
              borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
              boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
            }}
            className="xl:col-span-2 p-6 rounded-[1rem] border flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="text-base font-black tracking-tight" style={{ color: 'var(--primary)' }}>CV Generation & Downloads</h3>
                  <p className="text-xs font-semibold text-slate-400 mt-1">Comparing CV creations and PDF exports month-over-month.</p>
                </div>
                <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-wider text-slate-400">
                  <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Created</div>
                  <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Downloads</div>
                </div>
              </div>

              {/* Dynamic Side-by-Side SVG Bar Chart */}
              <div className="relative h-64 w-full flex items-end justify-between pt-6 px-4">
                {trends.map((t: any) => {
                  const createdPercentage = Math.min((t.resumes_created / maxResumesCreated) * 80, 80);
                  const downloadPercentage = Math.min((t.pdf_downloads / maxPdfDownloads) * 80, 80);

                  return (
                    <div key={t.month} className="flex flex-col items-center flex-1 group">
                      <div className="w-full flex items-end justify-center h-44 relative gap-1">
                        {/* Tooltip */}
                        <div className="absolute -top-12 bg-slate-900 text-white text-[9px] font-bold py-1.5 px-2.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-20 shadow-xl whitespace-nowrap border border-white/10">
                          <div>Resumes Created: {t.resumes_created}</div>
                          <div>PDF Downloads: {t.pdf_downloads}</div>
                          <div>Completion Rate: {t.completion_rate}%</div>
                        </div>

                        {/* Created Bar */}
                        <div 
                          className="w-5 rounded-t-lg bg-gradient-to-t from-blue-600 to-cyan-400 opacity-80 group-hover:opacity-100 transition-all duration-300 shadow-[0_0_15px_rgba(59,130,246,0.15)] group-hover:shadow-[0_0_20px_rgba(59,130,246,0.3)]"
                          style={{ height: `${Math.max(createdPercentage, 8)}%` }}
                        />

                        {/* Downloads Bar */}
                        <div 
                          className="w-5 rounded-t-lg bg-gradient-to-t from-emerald-600 to-teal-400 opacity-80 group-hover:opacity-100 transition-all duration-300 shadow-[0_0_15px_rgba(16,185,129,0.15)] group-hover:shadow-[0_0_20px_rgba(16,185,129,0.3)]"
                          style={{ height: `${Math.max(downloadPercentage, 8)}%` }}
                        />
                      </div>

                      <span className="text-[10px] font-bold text-slate-400 mt-4 uppercase tracking-widest">{t.month}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Template Popularity Column */}
          <div 
            style={{
              background: 'var(--card-bg)',
              borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
              boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
            }}
            className="p-6 rounded-[1rem] border flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-2 text-violet-500 mb-2">
                <Sliders size={18} />
                <span className="text-xs font-black uppercase tracking-widest">Designs</span>
              </div>
              <h3 className="text-base font-black tracking-tight" style={{ color: 'var(--primary)' }}>Most used templates</h3>
              <p className="text-xs font-semibold text-slate-400 mt-1">Ranking of resume designs in active user setups.</p>

              <div className="mt-6 space-y-4">
                {templates.slice(0, 4).map((t: any, index: number) => (
                  <div 
                    key={t.id} 
                    className="p-3 rounded-xl border border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/2 hover:scale-[1.02] transition-transform duration-300"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-md bg-slate-100 dark:bg-white/10 flex items-center justify-center text-[10px] font-black text-slate-500">
                          #{index + 1}
                        </span>
                        <span className="text-xs font-bold truncate max-w-[150px]" style={{ color: 'var(--primary)' }}>
                          {t.name}
                        </span>
                      </div>
                      <span className="text-xs font-black text-blue-500">{t.in_use_count} Uses</span>
                    </div>
                    {/* Progress Bar */}
                    <div className="h-1.5 w-full bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden mt-2">
                      <div 
                        className="h-full rounded-full bg-blue-500" 
                        style={{ width: `${t.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      )}

      {activeTab === 'templates' && (
        <div 
          style={{
            background: 'var(--card-bg)',
            borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
            boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
          }}
          className="p-6 rounded-[1.5rem] border"
        >
          <div className="flex items-center gap-2 text-violet-500 mb-2">
            <Layers size={18} />
            <span className="text-xs font-black uppercase tracking-widest font-sans">Template Evaluation</span>
          </div>
          <h3 className="text-base font-black tracking-tight" style={{ color: 'var(--primary)' }}>Resume template statistics</h3>
          <p className="text-xs font-semibold text-slate-400 mt-1">Full ranking of standard active resume template layouts.</p>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            {templates.map((t: any) => (
              <div 
                key={t.id} 
                className="p-4 rounded-[1.2rem] border border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/2 flex items-center gap-4 hover:scale-[1.01] transition-transform duration-300"
              >
                {t.thumbnail ? (
                  <img src={t.thumbnail} alt={t.name} className="w-16 h-20 rounded-lg object-cover border border-slate-200" />
                ) : (
                  <div className="w-16 h-20 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center">
                    <FileText size={24} />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-bold truncate" style={{ color: 'var(--primary)' }}>{t.name}</h4>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">{t.description}</p>
                  
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">{t.in_use_count} active resumes</span>
                    <span className="text-xs font-black text-blue-500">{t.percentage}% share</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'activity' && (
        <div 
          style={{
            background: 'var(--card-bg)',
            borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
            boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
          }}
          className="p-6 rounded-[1.5rem] border"
        >
          <div className="flex items-center gap-2 text-emerald-500 mb-2">
            <TrendingUp size={18} />
            <span className="text-xs font-black uppercase tracking-widest">Growth</span>
          </div>
          <h3 className="text-base font-black tracking-tight" style={{ color: 'var(--primary)' }}>Monthly activity logs</h3>
          <p className="text-xs font-semibold text-slate-400 mt-1">Detailed month-by-month record of creation events and PDF exports.</p>

          <div className="mt-8 overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-white/5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-left">
                  <th className="pb-4">Month</th>
                  <th className="pb-4">Resumes Created</th>
                  <th className="pb-4">PDF Downloads</th>
                  <th className="pb-4">Completion Health</th>
                </tr>
              </thead>
              <tbody>
                {trends.map((t: any) => (
                  <tr key={t.month} className="border-b border-slate-100 dark:border-white/5 last:border-none text-xs font-semibold" style={{ color: 'var(--primary)' }}>
                    <td className="py-4 font-black uppercase tracking-widest text-slate-400">{t.month}</td>
                    <td className="py-4">{t.resumes_created}</td>
                    <td className="py-4">{t.pdf_downloads}</td>
                    <td className="py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        t.completion_rate > 70 
                          ? 'bg-emerald-50 text-emerald-500' 
                          : t.completion_rate > 50 
                          ? 'bg-amber-50 text-amber-500' 
                          : 'bg-rose-50 text-rose-500'
                      }`}>
                        {t.completion_rate}% Health
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'completion' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Health Index description */}
          <div 
            style={{
              background: 'var(--card-bg)',
              borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
              boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
            }}
            className="lg:col-span-2 p-6 rounded-[1.5rem] border"
          >
            <div className="flex items-center gap-2 text-violet-500 mb-2">
              <Award size={18} />
              <span className="text-xs font-black uppercase tracking-widest">Quality Control</span>
            </div>
            <h3 className="text-base font-black tracking-tight" style={{ color: 'var(--primary)' }}>Resume completeness index</h3>
            <p className="text-xs font-semibold text-slate-400 mt-1">Calculating profile health based on crucial data section fills.</p>

            <div className="mt-8 space-y-6">
              {/* Checklist */}
              {[
                { name: 'Full Name & Basic Contact Details', weight: '10%' },
                { name: 'Primary Email Address', weight: '10%' },
                { name: 'Telephone Number', weight: '10%' },
                { name: 'Geographical Location', weight: '10%' },
                { name: 'Job Title Headline', weight: '10%' },
                { name: 'Professional Summary Statement', weight: '10%' },
                { name: 'Professional Experience Section', weight: '10%' },
                { name: 'Academic Education Section', weight: '10%' },
                { name: 'Key Core Skills Section', weight: '10%' },
                { name: 'Project Highlights Section', weight: '10%' },
              ].map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-3.5 rounded-xl border border-slate-50 dark:border-white/5 bg-slate-50/30">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="text-emerald-500 shrink-0" size={16} />
                    <span className="text-xs font-bold" style={{ color: 'var(--primary)' }}>{item.name}</span>
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">{item.weight} Score</span>
                </div>
              ))}
            </div>
          </div>

          {/* Aggregate health index */}
          <div 
            style={{
              background: 'var(--card-bg)',
              borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
              boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
            }}
            className="p-6 rounded-[1.5rem] border flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-2 text-rose-500 mb-2">
                <Activity size={18} />
                <span className="text-xs font-black uppercase tracking-widest">Analytics Benchmark</span>
              </div>
              <h3 className="text-base font-black tracking-tight" style={{ color: 'var(--primary)' }}>Profile Health</h3>
              <p className="text-xs font-semibold text-slate-400 mt-1">Average completeness levels compared across active profiles.</p>

              <div className="mt-8 flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-100 rounded-[2rem]">
                <div className="w-32 h-32 rounded-full border-4 border-violet-500 flex items-center justify-center relative">
                  <span className="text-3xl font-black text-violet-500">{summary.average_completion_rate}%</span>
                </div>
                <h4 className="font-bold text-sm mt-4 text-center" style={{ color: 'var(--primary)' }}>Average CV Completion Index</h4>
                <p className="text-xs text-slate-400 text-center mt-1">Healthy rating benchmark for premium job application matches.</p>
              </div>
            </div>

            <div className="border-t border-slate-100 dark:border-white/5 pt-4 mt-6 flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              <span>Benchmark Quality</span>
              <span className="text-emerald-500 font-black">Healthy CV Quality</span>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
