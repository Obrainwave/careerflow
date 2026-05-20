'use client';

import React, { useState, useEffect } from 'react';
import { 
  TrendingUp,
  CreditCard, 
  Users,
  AlertTriangle,
  ArrowUpRight,
  TrendingDown,
  Building2,
  Calendar,
  Loader2,
  DollarSign
} from 'lucide-react';
import { adminApi } from '@/lib/api';

export default function RevenueAnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRevenueAnalytics();
  }, []);

  const fetchRevenueAnalytics = async () => {
    try {
      const result = await adminApi.getRevenueAnalytics();
      setData(result);
    } catch (err) {
      console.error('Failed to fetch revenue analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="animate-spin text-[var(--secondary)] mb-4" size={48} />
        <p className="font-bold text-slate-500">Compiling financial intelligence & ledger data...</p>
      </div>
    );
  }

  const mrr = data?.mrr ?? 0;
  const totalRevenue = data?.total_revenue ?? 0;
  const failedCount = data?.failed_payments_count ?? 0;
  const failedValue = data?.failed_payments_value ?? 0;
  const activeSubs = data?.active_subscriptions ?? 0;
  const churnRate = data?.churn_rate ?? 0;
  const topCompanies = data?.top_paying_companies ?? [];
  const monthlyTrends = data?.monthly_trends ?? [];

  // Find max value to scale trend chart properly
  const maxTrendValue = Math.max(...monthlyTrends.map((t: any) => t.revenue), 100);

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-black tracking-tight" style={{ color: 'var(--primary)' }}>Revenue & Subscription Analytics</h1>
        <p className="mt-2 font-medium text-sm md:text-base text-slate-500">Monitor Monthly Recurring Revenue (MRR), total sales performance, payment status, active cohorts, and churn.</p>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
        
        {/* MRR Card */}
        <StatCard 
          title="MRR" 
          value={`$${mrr.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} 
          description="Monthly Recurring Revenue" 
          trend="Active paid cohort"
          trendColor="text-violet-500"
          icon={TrendingUp}
          glow="rgba(139, 92, 246, 0.1)"
        />

        {/* Total Revenue Card */}
        <StatCard 
          title="Total Revenue" 
          value={`$${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} 
          description="Lifetime aggregate receipts" 
          trend="Successful settlements"
          trendColor="text-emerald-500"
          icon={DollarSign}
          glow="rgba(16, 185, 129, 0.1)"
        />

        {/* Active Subscriptions Card */}
        <StatCard 
          title="Active Subscriptions" 
          value={activeSubs.toLocaleString()} 
          description="Paid premium corporations" 
          trend="Recurring billing accounts"
          trendColor="text-blue-500"
          icon={Users}
          glow="rgba(59, 130, 246, 0.1)"
        />

        {/* Churn Rate Card */}
        <StatCard 
          title="Churn Rate" 
          value={`${churnRate}%`} 
          description="Subscribers lost (last 30d)" 
          trend={churnRate > 3 ? "Above threshold" : "Healthy retention"}
          trendColor={churnRate > 3 ? "text-rose-500" : "text-emerald-500"}
          icon={ArrowUpRight}
          glow="rgba(245, 158, 11, 0.1)"
        />

        {/* Failed Payments Card */}
        <StatCard 
          title="Failed Payments" 
          value={failedCount.toString()} 
          description={`Volume: $${failedValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} 
          trend="Declined checkout actions"
          trendColor="text-rose-500"
          icon={AlertTriangle}
          glow="rgba(244, 63, 94, 0.1)"
        />

      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* SVG Historical Chart */}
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
                <h3 className="text-base font-black tracking-tight" style={{ color: 'var(--primary)' }}>Revenue Performance History</h3>
                <p className="text-xs font-semibold text-slate-400 mt-1">Growth trends and volume metrics over the last 6 months</p>
              </div>
              <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-wider text-slate-400">
                <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-violet-500" /> Revenue (USD)</div>
              </div>
            </div>

            {/* Responsive SVG Micro-chart */}
            <div className="relative h-64 w-full flex items-end justify-between pt-6 px-4">
              {monthlyTrends.map((t: any) => {
                const heightPercentage = (t.revenue / maxTrendValue) * 100;

                return (
                  <div key={t.month} className="flex flex-col items-center flex-1 group">
                    <div className="w-full flex items-end justify-center h-44 relative">
                      {/* Tooltip */}
                      <div className="absolute -top-12 bg-slate-900 text-white text-[9px] font-bold py-1.5 px-2.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-20 shadow-xl whitespace-nowrap border border-white/10">
                        <div>Revenue: ${t.revenue.toLocaleString()}</div>
                        <div>Settled Tx: {t.transactions}</div>
                      </div>

                      {/* Bar Graphic */}
                      <div 
                        className="w-8 rounded-t-lg bg-gradient-to-t from-violet-600 to-indigo-500 opacity-80 group-hover:opacity-100 transition-all duration-300 shadow-[0_0_15px_rgba(139,92,246,0.15)] group-hover:shadow-[0_0_20px_rgba(139,92,246,0.3)]"
                        style={{ height: `${Math.max(heightPercentage, 6)}%` }}
                      />
                    </div>

                    <span className="text-[10px] font-bold text-slate-400 mt-4 uppercase tracking-widest">{t.month}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Top Paying Companies */}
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
              <Building2 size={18} />
              <span className="text-xs font-black uppercase tracking-widest">Enterprise</span>
            </div>
            <h3 className="text-base font-black tracking-tight" style={{ color: 'var(--primary)' }}>Top Paying Companies</h3>
            <p className="text-xs font-semibold text-slate-400 mt-1">High-value corporate clients based on accumulated spend.</p>

            <div className="mt-6 space-y-4">
              {topCompanies.length === 0 ? (
                <div className="h-44 flex flex-col items-center justify-center border border-dashed border-slate-200 dark:border-white/10 rounded-xl p-4">
                  <Building2 size={24} className="text-slate-300 dark:text-slate-700 mb-2" />
                  <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">No premium clients yet</span>
                </div>
              ) : (
                topCompanies.map((company: any, i: number) => (
                  <div 
                    key={company.name} 
                    className="flex items-center justify-between p-3 rounded-xl border border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/2 hover:scale-[1.02] transition-transform duration-300"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-violet-500/10 border border-violet-500/20 flex items-center justify-center font-bold text-xs text-violet-500 uppercase">
                        {company.name.charAt(0)}
                      </div>
                      <div>
                        <span className="block text-xs font-bold" style={{ color: 'var(--primary)' }}>{company.name}</span>
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Client rank #{i + 1}</span>
                      </div>
                    </div>
                    <span className="text-xs font-black text-emerald-500">
                      ${company.total_paid.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="border-t border-slate-100 dark:border-white/5 pt-4 mt-6 flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            <span>Aggregated metrics</span>
            <span className="text-emerald-500">USD Standardized</span>
          </div>
        </div>

      </div>

    </div>
  );
}

// Reusable Custom Stat Card Component
interface StatCardProps {
  title: string;
  value: string;
  description: string;
  trend: string;
  trendColor: string;
  icon: React.ComponentType<any>;
  glow: string;
}

function StatCard({ title, value, description, trend, trendColor, icon: Icon, glow }: StatCardProps) {
  return (
    <div 
      style={{
        background: 'var(--card-bg)',
        borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
        boxShadow: `0 15px 40px -15px ${glow}`
      }}
      className="px-4 py-3 rounded-[1rem] border flex flex-col justify-between relative overflow-hidden group hover:scale-[1.02] transition-all duration-300"
    >
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{title}</span>
          <div 
            className="p-2 rounded-xl border"
            style={{ 
              borderColor: 'color-mix(in srgb, var(--primary) 8%, transparent)',
              background: 'color-mix(in srgb, var(--primary) 2%, transparent)' 
            }}
          >
            <Icon size={16} className="text-slate-400 group-hover:text-slate-600 dark:group-hover:text-white transition-colors duration-300" />
          </div>
        </div>

        <h2 
          className="text-lg md:text-xl font-black tracking-tight leading-none"
          style={{ color: 'var(--primary)' }}
        >
          {value}
        </h2>
        <p className="text-[11px] font-semibold text-slate-400 mt-2">{description}</p>
      </div>

      <div className="border-t border-slate-100 dark:border-white/5 pt-2 my-1 flex items-center justify-between">
        <span className={`text-[10px] font-black uppercase tracking-wider ${trendColor}`}>{trend}</span>
      </div>
    </div>
  );
}
