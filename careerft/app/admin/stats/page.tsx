'use client';

import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  Briefcase, 
  DollarSign, 
  Search, 
  Target, 
  ArrowUpRight, 
  ArrowDownRight,
  Loader2,
  Calendar
} from 'lucide-react';
import { adminApi } from '@/lib/api';

export default function AdminStatsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const result = await adminApi.getAnalytics();
      setData(result);
    } catch (err) {
      console.error('Failed to fetch analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="animate-spin text-[var(--secondary)] mb-4" size={48} />
        <p className="font-bold text-soft">Crunching the numbers...</p>
      </div>
    );
  }

  const stats = data?.stats || {};
  const charts = data?.charts || {};

  return (
    <div className="space-y-10 animate-in fade-in duration-700">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black tracking-tight text-white">Platform Analytics</h1>
          <p className="text-white/60 mt-2 font-medium">Real-time overview of platform health, growth, and revenue.</p>
        </div>
        <div className="flex items-center gap-3 bg-white/5 p-2 rounded-2xl border border-white/10">
          <button className="px-4 py-2 bg-[var(--accent)] text-white rounded-xl text-xs font-black uppercase tracking-widest shadow-lg">Last 30 Days</button>
          <button className="px-4 py-2 text-white/40 hover:text-white rounded-xl text-xs font-black uppercase tracking-widest transition-colors">Quarterly</button>
          <button className="px-4 py-2 text-white/40 hover:text-white rounded-xl text-xs font-black uppercase tracking-widest transition-colors">Yearly</button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <StatCard 
          title="Total Revenue" 
          value={`$${parseFloat(stats.total_revenue || 0).toLocaleString()}`} 
          icon={<DollarSign size={24} />} 
          trend="+12.5%" 
          color="emerald" 
        />
        <StatCard 
          title="Active Users" 
          value={stats.total_users?.toLocaleString() || '0'} 
          icon={<Users size={24} />} 
          trend="+5.2%" 
          color="blue" 
        />
        <StatCard 
          title="Job Listings" 
          value={stats.total_jobs?.toLocaleString() || '0'} 
          icon={<Briefcase size={24} />} 
          trend="+18.3%" 
          color="purple" 
        />
        <StatCard 
          title="Conversion Rate" 
          value={`${stats.conversion_rate || 0}%`} 
          icon={<Target size={24} />} 
          trend="+2.1%" 
          color="amber" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Growth Chart (Simplified Visual) */}
        <div className="p-8 bg-white/5 rounded-[3rem] border border-white/10 space-y-8">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black text-white flex items-center gap-3">
              <TrendingUp className="text-[var(--accent)]" size={24} />
              Revenue Growth
            </h3>
            <span className="text-[10px] font-black uppercase tracking-widest text-white/40">Daily Cumulative</span>
          </div>
          
          <div className="h-64 flex items-end gap-2 px-2">
            {charts.revenue_growth?.length > 0 ? (
              charts.revenue_growth.map((day: any, i: number) => (
                <div 
                  key={i} 
                  className="flex-1 bg-[var(--accent)]/20 hover:bg-[var(--accent)] transition-all rounded-t-lg group relative"
                  style={{ height: `${Math.max(10, (day.total / Math.max(...charts.revenue_growth.map((d:any) => d.total))) * 100)}%` }}
                >
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-white text-[var(--primary)] px-2 py-1 rounded text-[10px] font-black opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-xl z-10">
                    ${parseFloat(day.total).toFixed(0)}
                  </div>
                </div>
              ))
            ) : (
              <div className="w-full h-full flex items-center justify-center text-white/20 font-bold italic">No data points available</div>
            )}
          </div>
          <div className="flex justify-between text-[10px] font-black text-white/40 uppercase tracking-widest px-2">
            <span>30 days ago</span>
            <span>Today</span>
          </div>
        </div>

        {/* Search Activity */}
        <div className="p-8 bg-white/5 rounded-[3rem] border border-white/10 space-y-8">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black text-white flex items-center gap-3">
              <Search className="text-blue-400" size={24} />
              Platform Activity
            </h3>
            <span className="text-[10px] font-black uppercase tracking-widest text-white/40">Daily Searches</span>
          </div>

          <div className="h-64 flex items-end gap-2 px-2">
             {charts.job_growth?.length > 0 ? (
              charts.job_growth.map((day: any, i: number) => (
                <div 
                  key={i} 
                  className="flex-1 bg-blue-500/20 hover:bg-blue-400 transition-all rounded-t-lg group relative"
                  style={{ height: `${Math.max(10, (day.count / Math.max(...charts.job_growth.map((d:any) => d.count))) * 100)}%` }}
                >
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-white text-[var(--primary)] px-2 py-1 rounded text-[10px] font-black opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-xl z-10">
                    {day.count} jobs
                  </div>
                </div>
              ))
            ) : (
              <div className="w-full h-full flex items-center justify-center text-white/20 font-bold italic">No data points available</div>
            )}
          </div>
          <div className="flex justify-between text-[10px] font-black text-white/40 uppercase tracking-widest px-2">
            <span>30 days ago</span>
            <span>Today</span>
          </div>
        </div>
      </div>

    </div>
  );
}

function StatCard({ title, value, icon, trend, color }: any) {
  const colors: any = {
    emerald: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    blue: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    purple: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    amber: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  };

  return (
    <div className="p-8 bg-white/5 rounded-[3rem] border border-white/10 group hover:border-white/30 transition-all">
      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-6 border transition-transform group-hover:scale-110 ${colors[color]}`}>
        {icon}
      </div>
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-1">{title}</p>
          <p className="text-3xl font-black text-white">{value}</p>
        </div>
        <div className={`flex items-center gap-1 text-[10px] font-black px-2 py-1 rounded-full ${trend.startsWith('+') ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
          {trend.startsWith('+') ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
          {trend}
        </div>
      </div>
    </div>
  );
}
