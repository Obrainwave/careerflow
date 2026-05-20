'use client';

import React, { useState, useEffect } from 'react';
import { 
  Globe, 
  Users, 
  Briefcase, 
  FileSpreadsheet, 
  MapPin, 
  TrendingUp, 
  Compass, 
  Loader2,
  ArrowUpRight,
  Activity
} from 'lucide-react';
import { adminApi } from '@/lib/api';

export default function GeographicAnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'jobs' | 'applications'>('overview');

  useEffect(() => {
    fetchGeoAnalytics();
  }, []);

  const fetchGeoAnalytics = async () => {
    try {
      const result = await adminApi.getGeoAnalytics();
      setData(result);
    } catch (err) {
      console.error('Failed to fetch geographic analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="animate-spin text-[var(--secondary)] mb-4" size={48} />
        <p className="font-bold text-slate-500">Compiling international telemetry & spatial distributions...</p>
      </div>
    );
  }

  const summary = data?.summary ?? {
    total_countries: 0,
    total_geo_users: 0,
    total_geo_jobs: 0,
    total_geo_apps: 0,
  };

  const usersByCountry = data?.users_by_country ?? [];
  const jobsByCountry = data?.jobs_by_country ?? [];
  const applicationsByCountry = data?.applications_by_country ?? [];

  // Find max values for percentage calculations
  const maxUserCount = usersByCountry.length > 0 ? Math.max(...usersByCountry.map((c: any) => c.count)) : 1;
  const maxJobCount = jobsByCountry.length > 0 ? Math.max(...jobsByCountry.map((c: any) => c.count)) : 1;
  const maxAppCount = applicationsByCountry.length > 0 ? Math.max(...applicationsByCountry.map((c: any) => c.count)) : 1;

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight" style={{ color: 'var(--primary)' }}>
            Geographic Analytics
          </h1>
          <p className="mt-2 font-medium text-sm md:text-base text-slate-500">
            Monitor spatial distribution of registered candidates, active job listings, and application submission locations.
          </p>
        </div>
        
        {/* Navigation Tabs */}
        <div className="flex bg-slate-100 dark:bg-white/5 p-1 rounded-xl border border-slate-200/50 dark:border-white/5 shrink-0 self-start lg:self-center">
          {(['overview', 'users', 'jobs', 'applications'] as const).map((tab) => (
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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Total Countries */}
        <div 
          style={{
            background: 'var(--card-bg)',
            borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
            boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
          }}
          className="p-6 rounded-[1rem] border relative overflow-hidden group hover:scale-[1.01] transition-transform duration-300"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-teal-500/5 rounded-full blur-2xl group-hover:bg-teal-500/10 transition-colors" />
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-500/10 flex items-center justify-center text-teal-500 group-hover:scale-110 transition-transform">
              <Globe size={22} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Active Countries</p>
              <h2 className="text-3xl font-black mt-1" style={{ color: 'var(--primary)' }}>
                {summary.total_countries}
              </h2>
            </div>
          </div>
        </div>

        {/* Located Candidates */}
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
              <Users size={22} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Located Users</p>
              <h2 className="text-3xl font-black mt-1" style={{ color: 'var(--primary)' }}>
                {summary.total_geo_users.toLocaleString()}
              </h2>
            </div>
          </div>
        </div>

        {/* Located Jobs */}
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
              <Briefcase size={22} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Located Jobs</p>
              <h2 className="text-3xl font-black mt-1" style={{ color: 'var(--primary)' }}>
                {summary.total_geo_jobs.toLocaleString()}
              </h2>
            </div>
          </div>
        </div>

        {/* Located Applications */}
        <div 
          style={{
            background: 'var(--card-bg)',
            borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
            boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
          }}
          className="p-6 rounded-[1rem] border relative overflow-hidden group hover:scale-[1.01] transition-transform duration-300"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/5 rounded-full blur-2xl group-hover:bg-rose-500/10 transition-colors" />
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-500/10 flex items-center justify-center text-rose-500 group-hover:scale-110 transition-transform">
              <FileSpreadsheet size={22} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Located Apps</p>
              <h2 className="text-3xl font-black mt-1" style={{ color: 'var(--primary)' }}>
                {summary.total_geo_apps.toLocaleString()}
              </h2>
            </div>
          </div>
        </div>

      </div>

      {/* Tab Contents */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Stunning Regional Map Hotspot Visualizer */}
          <div 
            style={{
              background: 'var(--card-bg)',
              borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
              boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
            }}
            className="lg:col-span-2 p-6 rounded-[1rem] border flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="text-base font-black tracking-tight" style={{ color: 'var(--primary)' }}>Global Regional Hotspots</h3>
                  <p className="text-xs font-semibold text-slate-400 mt-1">Vibrancy scale of relative candidate concentrations.</p>
                </div>
                <Compass className="text-teal-500 animate-spin" style={{ animationDuration: '20s' }} size={20} />
              </div>

              {/* Stylized SVG Map Visualizer Dashboard */}
              <div className="h-64 w-full bg-slate-50/50 dark:bg-white/2 rounded-[1rem] border border-slate-100 dark:border-white/5 relative flex items-center justify-center overflow-hidden">
                <div className="absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_center,var(--secondary)_0%,transparent_70%)]" />
                
                {/* Visualizer Art Board */}
                <svg className="w-full h-full p-4" viewBox="0 0 800 400" fill="none">
                  {/* Stylized dotted grid representing the global map */}
                  <g className="opacity-20 text-slate-400">
                    {Array.from({ length: 15 }).map((_, i) => (
                      <line key={`v-${i}`} x1={i * 55 + 20} y1="0" x2={i * 55 + 20} y2="400" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" />
                    ))}
                    {Array.from({ length: 8 }).map((_, i) => (
                      <line key={`h-${i}`} x1="0" y1={i * 50 + 25} x2="800" y2={i * 50 + 25} stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" />
                    ))}
                  </g>

                  {/* Hotspots Connector Lines */}
                  <path d="M 180 180 Q 320 120 460 220 T 640 140" stroke="var(--secondary)" strokeWidth="1.5" strokeDasharray="3 3" className="opacity-30" />

                  {/* Dynamic Hotspots */}
                  {/* United States */}
                  <circle cx="180" cy="180" r="16" fill="rgba(59, 130, 246, 0.15)" />
                  <circle cx="180" cy="180" r="6" fill="#3b82f6" className="animate-pulse" />
                  <text x="180" y="210" textAnchor="middle" className="text-[10px] font-black fill-slate-500 dark:fill-slate-400 uppercase tracking-widest font-sans">Americas</text>

                  {/* Europe / UK */}
                  <circle cx="460" cy="130" r="14" fill="rgba(139, 92, 246, 0.15)" />
                  <circle cx="460" cy="130" r="5" fill="#8b5cf6" />
                  <text x="460" y="110" textAnchor="middle" className="text-[10px] font-black fill-slate-500 dark:fill-slate-400 uppercase tracking-widest font-sans">Europe</text>

                  {/* West Africa / Nigeria */}
                  <circle cx="460" cy="220" r="22" fill="rgba(16, 185, 129, 0.15)" />
                  <circle cx="460" cy="220" r="8" fill="#10b981" />
                  <text x="460" y="255" textAnchor="middle" className="text-[10px] font-black fill-slate-500 dark:fill-slate-400 uppercase tracking-widest font-sans">West Africa</text>

                  {/* Asia / remote nodes */}
                  <circle cx="640" cy="140" r="12" fill="rgba(244, 63, 94, 0.15)" />
                  <circle cx="640" cy="140" r="4" fill="#f43f5e" />
                  <text x="640" y="170" textAnchor="middle" className="text-[10px] font-black fill-slate-500 dark:fill-slate-400 uppercase tracking-widest font-sans">Asia-Pac</text>
                </svg>
              </div>
            </div>
          </div>

          {/* Hot countries scoreboard */}
          <div 
            style={{
              background: 'var(--card-bg)',
              borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
              boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
            }}
            className="p-6 rounded-[1rem] border flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-2 text-blue-500 mb-2">
                <MapPin size={18} />
                <span className="text-xs font-black uppercase tracking-widest">Hotspots</span>
              </div>
              <h3 className="text-base font-black tracking-tight" style={{ color: 'var(--primary)' }}>Top talent hubs</h3>
              <p className="text-xs font-semibold text-slate-400 mt-1">Primary national regions for candidate pools.</p>

              <div className="mt-6 space-y-4">
                {usersByCountry.slice(0, 4).map((c: any, index: number) => {
                  const percentage = ((c.count / summary.total_geo_users) * 100) || 0;
                  return (
                    <div 
                      key={c.country} 
                      className="p-3 rounded-xl border border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/2 hover:scale-[1.02] transition-transform duration-300"
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-md bg-slate-100 dark:bg-white/10 flex items-center justify-center text-[10px] font-black text-slate-500">
                            #{index + 1}
                          </span>
                          <span className="text-xs font-bold truncate max-w-[150px]" style={{ color: 'var(--primary)' }}>
                            {c.country}
                          </span>
                        </div>
                        <span className="text-xs font-black text-blue-500">{c.count} Users</span>
                      </div>
                      {/* Progress bar */}
                      <div className="h-1.5 w-full bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden mt-2">
                        <div 
                          className="h-full rounded-full bg-blue-500" 
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

        </div>
      )}

      {/* Users by Country Tab */}
      {activeTab === 'users' && (
        <div 
          style={{
            background: 'var(--card-bg)',
            borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
            boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
          }}
          className="p-6 rounded-[1rem] border"
        >
          <div className="flex items-center gap-2 text-blue-500 mb-2">
            <Users size={18} />
            <span className="text-xs font-black uppercase tracking-widest">Candidate distribution</span>
          </div>
          <h3 className="text-base font-black tracking-tight" style={{ color: 'var(--primary)' }}>Users by country</h3>
          <p className="text-xs font-semibold text-slate-400 mt-1">Full regional breakdown of registered talent demographics.</p>

          <div className="mt-8 space-y-6">
            {usersByCountry.length > 0 ? (
              usersByCountry.map((c: any) => {
                const percentage = Math.round((c.count / summary.total_geo_users) * 100) || 0;
                return (
                  <div key={c.country} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span style={{ color: 'var(--primary)' }}>{c.country}</span>
                      <span className="text-slate-400 font-medium">{c.count} Candidates ({percentage}%)</span>
                    </div>
                    {/* Graphical bar wrapper */}
                    <div className="h-3 w-full bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-blue-600 to-cyan-500 rounded-full" 
                        style={{ width: `${Math.min((c.count / maxUserCount) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-slate-400 font-bold py-6 text-center">No localized candidate information in active profile records.</p>
            )}
          </div>
        </div>
      )}

      {/* Jobs by Country Tab */}
      {activeTab === 'jobs' && (
        <div 
          style={{
            background: 'var(--card-bg)',
            borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
            boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
          }}
          className="p-6 rounded-[1rem] border"
        >
          <div className="flex items-center gap-2 text-violet-500 mb-2">
            <Briefcase size={18} />
            <span className="text-xs font-black uppercase tracking-widest">Market openings</span>
          </div>
          <h3 className="text-base font-black tracking-tight" style={{ color: 'var(--primary)' }}>Active jobs by country</h3>
          <p className="text-xs font-semibold text-slate-400 mt-1">Evaluation of available open employment offers indexed by nation.</p>

          <div className="mt-8 space-y-6">
            {jobsByCountry.length > 0 ? (
              jobsByCountry.map((c: any) => {
                const percentage = Math.round((c.count / summary.total_geo_jobs) * 100) || 0;
                return (
                  <div key={c.country} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span style={{ color: 'var(--primary)' }}>{c.country}</span>
                      <span className="text-slate-400 font-medium">{c.count} Postings ({percentage}%)</span>
                    </div>
                    <div className="h-3 w-full bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-violet-600 to-indigo-500 rounded-full" 
                        style={{ width: `${Math.min((c.count / maxJobCount) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-slate-400 font-bold py-6 text-center">No active localized job listings are registered currently.</p>
            )}
          </div>
        </div>
      )}

      {/* Applications by Country Tab */}
      {activeTab === 'applications' && (
        <div 
          style={{
            background: 'var(--card-bg)',
            borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
            boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
          }}
          className="p-6 rounded-[1rem] border"
        >
          <div className="flex items-center gap-2 text-rose-500 mb-2">
            <FileSpreadsheet size={18} />
            <span className="text-xs font-black uppercase tracking-widest">Activity volumes</span>
          </div>
          <h3 className="text-base font-black tracking-tight" style={{ color: 'var(--primary)' }}>Applications by country</h3>
          <p className="text-xs font-semibold text-slate-400 mt-1">Analysis of submission telemetry origin locations and volumes.</p>

          <div className="mt-8 space-y-6">
            {applicationsByCountry.length > 0 ? (
              applicationsByCountry.map((c: any) => {
                const percentage = Math.round((c.count / summary.total_geo_apps) * 100) || 0;
                return (
                  <div key={c.country} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span style={{ color: 'var(--primary)' }}>{c.country}</span>
                      <span className="text-slate-400 font-medium">{c.count} Submissions ({percentage}%)</span>
                    </div>
                    <div className="h-3 w-full bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-rose-600 to-pink-500 rounded-full" 
                        style={{ width: `${Math.min((c.count / maxAppCount) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-slate-400 font-bold py-6 text-center">No telemetry IP/country records captured for any applications.</p>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
