'use client';

import React, { useEffect, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, BarChart, Bar, LineChart, Line } from 'recharts';
import { Loader2 } from 'lucide-react';
import { adminApi } from '@/lib/api';

const COLORS = ['#8b5cf6', '#ef4444', '#f59e0b', '#3b82f6', '#10b981', '#64748b'];
const VISIT_COLORS = ['#f74b4bff', '#1d6ae6ff'];

export default function DashboardCharts() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.getAudienceMetrics()
      .then((json: any) => {
        setData(json);
        setLoading(false);
      })
      .catch((err: any) => {
        console.error('Failed to load audience metrics', err);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="w-full flex items-center justify-center p-10 border rounded-[1.5rem]" style={{ background: 'var(--admin-card-bg)', borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)' }}>
        <Loader2 className="animate-spin text-slate-400" size={32} />
      </div>
    );
  }

  if (!data || !data.network_activities) {
    return null;
  }

  return (
    <div className="space-y-8">
      {/* Network Activities - Area Chart */}
      <div className="rounded-[1.5rem] p-6 border" style={{ background: 'var(--admin-card-bg)', borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)' }}>
        <div className="mb-6">
          <h3 className="text-xl font-black tracking-tight" style={{ color: 'var(--primary)' }}>Network Activities</h3>
          <p className="text-sm font-medium text-slate-500">Daily unique user sessions</p>
        </div>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.network_activities} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorSessions" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="color-mix(in srgb, var(--primary) 10%, transparent)" />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
              <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)' }} />
              <Area type="monotone" dataKey="sessions" stroke="var(--primary)" strokeWidth={3} fillOpacity={1} fill="url(#colorSessions)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Side-by-Side Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">

        {/* Traffic Source - Pie Chart */}
        <div className="lg:col-span-1 rounded-[1.5rem] p-6 border flex flex-col" style={{ background: 'var(--admin-card-bg)', borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)' }}>
          <div className="mb-2">
            <h3 className="text-lg font-black tracking-tight text-center" style={{ color: 'var(--primary)' }}>Traffic Source</h3>
          </div>
          <div className="h-[250px] w-full flex-grow">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.traffic_sources}
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  dataKey="value"
                  stroke="none"
                >
                  {data.traffic_sources?.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', fontWeight: 'bold' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Website Audience Metrics - Stacked Bar Chart */}
        <div className="lg:col-span-2 rounded-[1.5rem] p-6 border" style={{ background: 'var(--admin-card-bg)', borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)' }}>
          <div className="mb-6">
            <h3 className="text-lg font-black tracking-tight" style={{ color: 'var(--primary)' }}>Website Audience Metrics</h3>
            <p className="text-xs font-medium text-slate-500">Monthly sessions, new users, and page views</p>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.audience_metrics} margin={{ top: 0, right: 0, left: -20, bottom: 0 }} barSize={20}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="color-mix(in srgb, var(--primary) 10%, transparent)" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <Tooltip cursor={{ fill: 'color-mix(in srgb, var(--primary) 5%, transparent)' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', fontWeight: 'bold', paddingTop: '10px' }} />
                <Bar dataKey="new_users" name="New Users" stackId="a" fill="#0d0d0eff" radius={[2, 2, 0, 0]} />
                <Bar dataKey="sessions" name="Sessions" stackId="a" fill="#da0c84ff" />
                <Bar dataKey="page_views" name="Page Views" stackId="a" fill="#0764ceff" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Daily Website Audience Metrics - Grouped Bar Chart */}
      <div className="rounded-[1.5rem] p-6 border" style={{ background: 'var(--admin-card-bg)', borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)' }}>
        <div className="mb-6">
          <h3 className="text-lg font-black tracking-tight" style={{ color: 'var(--primary)' }}>Daily Website Audience Metrics</h3>
          <p className="text-xs font-medium text-slate-500">Daily sessions, new users, and page views for the current month</p>
        </div>
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.daily_audience_metrics} margin={{ top: 0, right: 0, left: -20, bottom: 0 }} barCategoryGap="10%" barGap={1}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="color-mix(in srgb, var(--primary) 10%, transparent)" />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
              <Tooltip cursor={{ fill: 'color-mix(in srgb, var(--primary) 5%, transparent)' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)' }} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', fontWeight: 'bold', paddingTop: '10px' }} />
              <Bar dataKey="new_users" name="New Users" fill="#811ae2ff" radius={[2, 2, 0, 0]} />
              <Bar dataKey="sessions" name="Sessions" fill="#105bd3ff" radius={[2, 2, 0, 0]} />
              <Bar dataKey="page_views" name="Page Views" fill="#f17c1cff" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Returning Visitors & Visit Ratio Grid */}
      {data.returning_visitors && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {/* Returning Visitors - Line Chart */}
          <div className="lg:col-span-2 rounded-[1.5rem] p-6 border flex flex-col justify-between" style={{ background: 'var(--admin-card-bg)', borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)' }}>
            <div className="mb-6">
              <h3 className="text-lg font-black tracking-tight" style={{ color: 'var(--primary)' }}>Returning Visitors</h3>
              <p className="text-xs font-medium text-slate-500">Number of sessions by visit frequency — how often users come back</p>
            </div>
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.returning_visitors} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="color-mix(in srgb, var(--primary) 10%, transparent)" />
                  <XAxis
                    dataKey="visits"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: '#94a3b8' }}
                    dy={10}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: '#94a3b8' }}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)' }}
                    formatter={(value: any) => [value.toLocaleString(), 'Sessions']}
                    labelFormatter={(label) => `Visited ${label}`}
                  />
                  <Line
                    type="monotone"
                    dataKey="count"
                    name="Sessions"
                    stroke="#10b981"
                    strokeWidth={3}
                    dot={{ r: 5, fill: '#10b981', stroke: '#fff', strokeWidth: 2 }}
                    activeDot={{ r: 7, fill: '#10b981', stroke: '#fff', strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* First visits & Returning Visits - Pie Chart */}
          <div className="lg:col-span-1 rounded-[1.5rem] p-6 border flex flex-col" style={{ background: 'var(--admin-card-bg)', borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)' }}>
            <div className="mb-2">
              <h3 className="text-lg font-black tracking-tight text-center" style={{ color: 'var(--primary)' }}>First Visits Vs. Returning Visits</h3>
              <p className="text-xs font-medium text-slate-500 text-center">First time visitors & Returning visitors</p>
            </div>
            <div className="h-[250px] w-full flex-grow">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.visit_types || [
                      { name: 'First Visits', value: 0 },
                      { name: 'Returning Visits', value: data.returning_visitors.reduce((acc: number, item: any) => acc + (item.count || 0), 0) }
                    ]}
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    dataKey="value"
                    stroke="none"
                  >
                    {(data.visit_types || [1, 2]).map((entry: any, index: number) => (
                      <Cell key={`visit-cell-${index}`} fill={VISIT_COLORS[index % VISIT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}
                    formatter={(value: any) => [value.toLocaleString(), 'Sessions']}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', fontWeight: 'bold' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
