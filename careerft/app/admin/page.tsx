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
import DashboardCharts from './components/DashboardCharts';
import TopPagesBySourceTable from './components/TopPagesBySourceTable';
import RecentlyViewedPagesTable from './components/RecentlyViewedPagesTable';
import TopPagesTable from './components/TopPagesTable';

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [showComposeOptions, setShowComposeOptions] = React.useState(false);
  const [onlineUsers, setOnlineUsers] = React.useState<{ total: number; real: number; bot: number }>({
    total: 0,
    real: 0,
    bot: 0,
  });
  const [pageViews, setPageViews] = React.useState<{ total: number; unique: number }>({ total: 0, unique: 0 });

  React.useEffect(() => {
    const syncFromWindow = () => {
      const data = (window as any).currentOnlineUsersData;
      if (data && typeof data === 'object' && typeof data.total === 'number') {
        setOnlineUsers({ total: data.total, real: data.real ?? data.total, bot: data.bot ?? 0 });
      } else {
        const n = Number((window as any).currentOnlineUsers || 0);
        if (n > 0) setOnlineUsers({ total: n, real: n, bot: 0 });
      }
    };

    // Read immediately on mount (AnalyticsTracker may have already set this)
    syncFromWindow();

    // Poll the window variable every 5s to catch any missed WebSocket events
    const poll = setInterval(syncFromWindow, 5000);

    // Also listen for live dispatched events (instant updates for joining/leaving)
    const listener = (e: any) => {
      if (e.detail && typeof e.detail === 'object') {
        setOnlineUsers({
          total: e.detail.total ?? 0,
          real: e.detail.real ?? 0,
          bot: e.detail.bot ?? 0,
        });
      } else if (typeof e.detail === 'number') {
        setOnlineUsers({ total: e.detail, real: e.detail, bot: 0 });
      }
    };

    window.addEventListener('onlineUsersChanged', listener);

    return () => {
      clearInterval(poll);
      window.removeEventListener('onlineUsersChanged', listener);
    };
  }, []);

  React.useEffect(() => {
    adminApi.getStats()
      .then((data: any) => {
        setPageViews({ total: data.total_page_views ?? 0, unique: data.unique_page_views ?? 0 });
      })
      .catch((err: any) => console.error('Failed to load stats', err));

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
      value: onlineUsers.total.toLocaleString(),
      description: `${onlineUsers.real.toLocaleString()} Real`,
      icon: Users,
      color: '#10b981',
      bg: 'rgba(16, 185, 129, 0.08)',
      glow: 'rgba(16, 185, 129, 0.15)',
      trend: `${onlineUsers.bot.toLocaleString()} Bot${onlineUsers.bot !== 1 ? 's' : ''}`,
      trendColor: 'text-amber-600',
    },
    {
      title: 'Total Page Views',
      value: pageViews.total.toLocaleString(),
      description: 'Total Page Views',
      icon: Activity,
      color: '#f59e0b',
      bg: 'rgba(245, 158, 11, 0.08)',
      glow: 'rgba(245, 158, 11, 0.15)',
      trend: 'Page Views',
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
      description: `${stats?.auto_generated_users !== undefined ? Number(stats.auto_generated_users).toLocaleString() : '0'} Auto Generated`,
      icon: Users,
      color: '#1a45d0',
      bg: 'rgba(26, 69, 208, 0.08)',
      glow: 'rgba(26, 69, 208, 0.15)',
      trend: stats?.monthly_growth !== undefined
        ? `${stats.monthly_growth >= 0 ? '+' : ''}${Number(stats.monthly_growth).toFixed(1)}% this mo`
        : '—',
      trendColor: stats?.monthly_growth > 0 ? 'text-green-600' : stats?.monthly_growth < 0 ? 'text-red-500' : 'text-slate-400',
    },
  ];

  return (
    <div className="space-y-6">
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-1 md:gap-2.5">
        {statItems.map((item, idx) => (
          <motion.div
            key={item.title}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.08 }}
            className="relative overflow-hidden rounded-[1rem] px-4 py-4 md:pt-5 md:pb-3 border transition-all duration-300 hover:shadow-2xl hover:shadow-slate-200/40 hover:-translate-y-1.5 group cursor-pointer"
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
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                  {item.title}
                </p>
                <h3 className="text-xl md:text-2xl font-black tracking-tight" style={{ color: 'var(--primary)' }}>
                  {item.value}
                </h3>
              </div>
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 shrink-0 border"
                style={{
                  backgroundColor: item.bg,
                  color: item.color,
                  borderColor: 'color-mix(in srgb, var(--primary) 4%, transparent)'
                }}
              >
                <item.icon size={18} />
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

      {/* Dashboard Analytics Charts */}
      <DashboardCharts />

      {/* Top Performing Pages by Traffic Source */}
      <TopPagesBySourceTable />

      {/* 20 Recently Viewed Pages Table */}
      <RecentlyViewedPagesTable />

      {/* Top 50 Viewed Pages Table */}
      <TopPagesTable />
    </div>
  );
}
