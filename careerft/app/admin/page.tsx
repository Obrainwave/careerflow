'use client';

import React from 'react';
import {
  MousePointerClick, Activity,
  Users,
  Building2,
  Briefcase,
  FileSpreadsheet,
  DollarSign,
  TrendingUp,
  ArrowUpRight,
  Loader2,
  Plus
} from 'lucide-react';
import { motion } from 'framer-motion';
import { adminApi } from '@/lib/api';
import { useRouter } from 'next/navigation';

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [showComposeOptions, setShowComposeOptions] = React.useState(false);
  const [onlineUsers, setOnlineUsers] = React.useState<number>(0);
  const [pageViews, setPageViews] = React.useState<{ total: number; unique: number }>({ total: 0, unique: 0 });

  React.useEffect(() => {
    fetch('/api/backend/admin/analytics/stats')
      .then(res => res.json())
      .then(data => {
        setPageViews({ total: data.total_page_views, unique: data.unique_page_views });
      })
      .catch(err => console.error("Failed to load stats", err));

        // Get initial state
    if (typeof window !== 'undefined') {
      setOnlineUsers((window as any).currentOnlineUsers || 0);
      
      const listener = (e: any) => {
        setOnlineUsers(e.detail);
      };
      
      window.addEventListener('onlineUsersChanged', listener);
      return () => window.removeEventListener('onlineUsersChanged', listener);
    }
  }, []);

  React.useEffect(() => {
    adminApi.getAnalytics()
      .then((res: any) => {
        if (res && res.stats) {
          setStats(res.stats);
        }
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="animate-spin text-secondary" size={40} />
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest animate-pulse">Loading Analytics...</p>
      </div>
    );
  }

  const statItems = [
    {
      title: 'Current Users Online',
      value: onlineUsers.toLocaleString(),
      description: 'Active Users Online',
      icon: Users,
      color: '#10b981',
      bg: 'rgba(16, 185, 129, 0.08)',
      glow: 'rgba(16, 185, 129, 0.15)',
      trend: 'Real-time Users',
      trendColor: 'text-emerald-600',
    },
    {
      title: 'Total Page Views',
      value: pageViews.total.toLocaleString(),
      description: 'Total Page Views',
      icon: Activity,
      color: '#f59e0b',
      bg: 'rgba(245, 158, 11, 0.08)',
      glow: 'rgba(245, 158, 11, 0.15)',
      trend: 'Page Views Overtime',
      trendColor: 'text-amber-600',
    },
    {
      title: 'Unique User Sessions',
      value: pageViews.unique.toLocaleString(),
      description: 'Distinct User Sessions',
      icon: MousePointerClick,
      color: '#ec4899',
      bg: 'rgba(236, 72, 153, 0.08)',
      glow: 'rgba(236, 72, 153, 0.15)',
      trend: 'All time',
      trendColor: 'text-pink-600',
    },
    {
      title: 'Total Users',
      value: stats?.total_users !== undefined ? Number(stats.total_users).toLocaleString() : '0',
      description: 'Registered Users',
      icon: Users,
      color: '#1a45d0',
      bg: 'rgba(26, 69, 208, 0.08)',
      glow: 'rgba(26, 69, 208, 0.15)',
      trend: '+4.8% this week',
      trendColor: 'text-green-600',
    },
    {
      title: 'Active Companies',
      value: stats?.active_companies !== undefined ? Number(stats.active_companies).toLocaleString() : '0',
      description: 'Hiring Corporates',
      icon: Building2,
      color: '#8b5cf6',
      bg: 'rgba(139, 92, 246, 0.08)',
      glow: 'rgba(139, 92, 246, 0.15)',
      trend: stats?.registered_companies !== undefined ? `${Number(stats.registered_companies).toLocaleString()} signed up` : '0 signed up',
      trendColor: 'text-indigo-700',
    },
    {
      title: 'Active Jobs',
      value: stats?.active_jobs !== undefined ? Number(stats.active_jobs).toLocaleString() : '0',
      description: 'Approved Jobs',
      icon: Briefcase,
      color: '#3b82f6',
      bg: 'rgba(59, 130, 246, 0.08)',
      glow: 'rgba(59, 130, 246, 0.15)',
      trend: 'Recruiting now',
      trendColor: 'text-blue-600',
    },

  ];

  return (
    <div className="space-y-10">
      {/* Dynamic Header */}
      <div>
        <h2 className="text-2xl md:text-3xl font-black tracking-tight" style={{ color: 'var(--primary)' }}>
          Platform Overview
        </h2>
        <p className="mt-2 font-medium text-sm md:text-base text-slate-500">
          Global analytics, metrics, growth statistics and revenue indicators.
        </p>
      </div>

      {/* Top Row: Stat Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
        {statItems.map((item, idx) => (
          <motion.div
            key={item.title}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.08 }}
            className="relative overflow-hidden rounded-[1rem] px-6 py-4 md:px-8 md:py-6 border transition-all duration-300 hover:shadow-2xl hover:shadow-slate-200/40 hover:-translate-y-1.5 group cursor-pointer"
            style={{
              background: 'var(--admin-card-bg)',
              borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
              boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
            }}
          >
            {/* Ambient Background Glow on hover */}
            <div
              className="absolute -right-16 -top-16 w-32 h-32 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
              style={{ background: item.glow }}
            />

            <div className="flex justify-between items-start gap-3">
              <div className="space-y-2">
                <p className="text-[11px] font-black uppercase tracking-widest text-slate-400">
                  {item.title}
                </p>
                <h3 className="text-2xl md:text-3xl font-black tracking-tight" style={{ color: 'var(--primary)' }}>
                  {item.value}
                </h3>
              </div>
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 shrink-0 border"
                style={{
                  backgroundColor: item.bg,
                  color: item.color,
                  borderColor: 'color-mix(in srgb, var(--primary) 4%, transparent)'
                }}
              >
                <item.icon size={22} />
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-100/60 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">
                {item.description}
              </span>
              <span className={`text-xs font-bold flex items-center gap-0.5 ${item.trendColor}`}>
                <ArrowUpRight size={13} />
                {item.trend}
              </span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Compose New and Action Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="lg:col-span-1 rounded-[1.5rem] border-2 border-dashed flex flex-col justify-center gap-4 transition-all cursor-pointer group p-6 md:p-8 min-h-[220px] relative overflow-hidden"
          style={{ background: 'var(--admin-card-bg)', borderColor: 'color-mix(in srgb, var(--secondary) 25%, transparent)' }}
          onClick={() => { if (!showComposeOptions) setShowComposeOptions(true); }}
        >
          {showComposeOptions ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full h-full flex flex-col justify-between gap-3 relative z-10"
            >
              <div className="flex items-center justify-between border-b pb-2 mb-1" style={{ borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)' }}>
                <span className="text-xs font-black uppercase tracking-widest text-slate-400">Compose Option</span>
                <button
                  onClick={(e) => { e.stopPropagation(); setShowComposeOptions(false); }}
                  className="text-xs font-bold text-slate-400 hover:text-red-500 hover:bg-red-50/50 px-2 py-0.5 rounded-lg transition-colors border border-slate-100"
                >
                  ✕ Close
                </button>
              </div>
              <div className="flex flex-col gap-2">
                {[
                  { label: 'Create Job', path: '/admin/jobs?new=true' },
                  { label: 'Create Post', path: '/admin/blogs?new=true' },
                  { label: 'Create Travel', path: '/admin/travel?new=true' },
                  { label: 'Create Resume template', path: '/admin/resume-templates?new=true' },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    onClick={(e) => {
                      e.stopPropagation();
                      router.push(opt.path);
                    }}
                    className="w-full text-left text-xs font-bold px-3.5 py-2.5 rounded-xl border bg-slate-50 hover:bg-indigo-50 hover:text-[#7C3AED] hover:border-indigo-100 transition-all active:scale-98 flex items-center justify-between"
                  >
                    <span>{opt.label}</span>
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity">→</span>
                  </button>
                ))}
              </div>
            </motion.div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-4 w-full h-full">
              <div className="w-14 h-14 rounded-full flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform" style={{ background: 'var(--secondary)', boxShadow: '0 4px 14px color-mix(in srgb, var(--secondary) 30%, transparent)' }}>
                <Plus size={32} />
              </div>
              <span className="font-semibold text-sm tracking-wider uppercase" style={{ color: 'color-mix(in srgb, var(--primary) 70%, transparent)' }}>Compose Content</span>
            </div>
          )}
        </motion.div>

        {/* Quick Tips or shortcut links card */}
        <div
          className="lg:col-span-2 rounded-[1.5rem] p-8 border space-y-4"
          style={{
            background: 'var(--admin-card-bg)',
            borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
            boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
          }}
        >
          <h3 className="text-lg font-black tracking-tight" style={{ color: 'var(--primary)' }}>
            System Settings & Shortcuts
          </h3>
          <p className="text-sm font-medium text-slate-500 leading-relaxed">
            As an administrator, you have complete oversight of scraping sessions, user moderations, active payment gateway configurations, email marketing campaigns, and subscription plans.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            {[
              { label: 'Jobs Management', path: '/admin/jobs' },
              { label: 'User Accounts', path: '/admin/users' },
              { label: 'Scraping Sessions', path: '/admin/scraping-sources' },
              { label: 'Pricing Plans', path: '/admin/pricing' },
            ].map((btn) => (
              <button
                key={btn.label}
                onClick={() => router.push(btn.path)}
                className="text-xs font-bold px-3 py-1.5 rounded-xl border bg-slate-50 text-slate-600 hover:bg-indigo-50 hover:text-[#7C3AED] hover:border-indigo-100 cursor-pointer transition-all active:scale-95"
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
