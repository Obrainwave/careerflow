'use client';

import React from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

interface CompanyDashboardChartsProps {
  stats: {
    approved: number;
    total_applicants: number;
    followers_count: number;
    ai_credits_used: number;
    profile_views: number;
  };
  monthlyMetrics?: Array<{
    month: string;
    jobs: number;
    applications: number;
    hired: number;
  }>;
}

export default function CompanyDashboardCharts({ stats, monthlyMetrics = [] }: CompanyDashboardChartsProps) {
  // Prepare 5 stats cards data for Donut/Pie Chart
  const pieData = [
    { name: 'Active Jobs', value: stats.approved || 0, color: '#f85329' },
    { name: 'Applicants', value: stats.total_applicants || 0, color: '#3b82f6' },
    { name: 'Followers', value: stats.followers_count || 0, color: '#ec4899' },
    { name: 'AI Credits', value: stats.ai_credits_used || 0, color: '#10b981' },
    { name: 'Profile Views', value: stats.profile_views || 0, color: '#8b5cf6' },
  ];

  const hasPieValues = pieData.some((item) => item.value > 0);
  const displayPieData = hasPieValues
    ? pieData
    : [
      { name: 'Active Jobs', value: 1, color: '#f85329' },
      { name: 'Applicants', value: 1, color: '#3b82f6' },
      { name: 'Followers', value: 1, color: '#ec4899' },
      { name: 'AI Credits', value: 1, color: '#10b981' },
      { name: 'Profile Views', value: 1, color: '#8b5cf6' },
    ];

  // Prepare fallback monthly metrics if empty
  const barData = monthlyMetrics.length > 0 ? monthlyMetrics : [
    { month: 'Jan', jobs: 0, applications: 0, hired: 0 },
    { month: 'Feb', jobs: 0, applications: 0, hired: 0 },
    { month: 'Mar', jobs: 0, applications: 0, hired: 0 },
    { month: 'Apr', jobs: 0, applications: 0, hired: 0 },
    { month: 'May', jobs: 0, applications: 0, hired: 0 },
    { month: 'Jun', jobs: 0, applications: 0, hired: 0 },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* 1. Overview Distribution (Pie / Donut Chart) */}
      <div
        className="lg:col-span-1 rounded-[1.5rem] p-6 border flex flex-col justify-between shadow-sm"
        style={{
          background: 'var(--admin-card-bg)',
          borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
        }}
      >
        <div>
          <h3 className="text-xl font-black text-center text-primary tracking-tight">
            Activity Distribution
          </h3>
          <p className="text-xs font-medium text-slate-400 text-center mt-1">
            Overview across key platform metrics
          </p>
        </div>

        <div className="h-[230px] w-full my-4 relative flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={displayPieData}
                cx="50%"
                cy="50%"
                innerRadius={65}
                outerRadius={95}
                paddingAngle={4}
                dataKey="value"
                stroke="none"
              >
                {displayPieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  borderRadius: '12px',
                  border: 'none',
                  boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
                  fontWeight: 'bold',
                  fontSize: '12px',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Legend matching reference aesthetic */}
        <div className="grid grid-cols-2 gap-x-2 gap-y-2 pt-2 border-t border-slate-100 text-xs font-bold text-slate-700">
          {pieData.map((item) => (
            <div key={item.name} className="flex items-center gap-1.5 overflow-hidden">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <span className="truncate text-[11px]">{item.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Monthly Recruitment Metrics (Side-by-side 3 Bar Chart) */}
      <div
        className="lg:col-span-2 rounded-[1.5rem] p-6 border flex flex-col justify-between shadow-sm"
        style={{
          background: 'var(--admin-card-bg)',
          borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
        }}
      >
        <div className="mb-4">
          <h3 className="text-xl font-black text-primary tracking-tight">
            Recruitment Trends
          </h3>
          <p className="text-xs font-medium text-slate-400 mt-0.5">
            Monthly jobs posted, applications, and offered/hired candidates (last 6 months)
          </p>
        </div>

        <div className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={barData}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              barGap={4}
              barCategoryGap="20%"
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="rgba(0,0,0,0.05)"
              />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: '#94a3b8', fontWeight: 600 }}
                dy={10}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: '#94a3b8', fontWeight: 600 }}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: '12px',
                  border: 'none',
                  boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
                  fontWeight: 'bold',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="jobs" name="Jobs Posted" fill="#273e75ff" radius={[6, 6, 0, 0]} />
              <Bar dataKey="applications" name="Applications" fill="#2563eb" radius={[6, 6, 0, 0]} />
              <Bar dataKey="hired" name="Offered / Hired" fill="#db2777" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Legend matching reference aesthetic */}
        <div className="flex items-center justify-center gap-6 pt-4 border-t border-slate-100 text-xs font-bold text-slate-700">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#273e75ff]" />
            <span>Jobs Posted</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-blue-600" />
            <span>Applications</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-pink-600" />
            <span>Offered / Hired</span>
          </div>
        </div>
      </div>
    </div>
  );
}
