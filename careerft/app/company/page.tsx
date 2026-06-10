import React from 'react';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { getCurrentUser } from '../../lib/auth';
import { Briefcase, Users, MessageSquare, Eye } from 'lucide-react';
import RecentApplicants from './components/RecentApplicants';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8300/api';

async function getDashboardData(token: string) {
  try {
    const res = await fetch(`${API_BASE}/employer/jobs/stats`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
      },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export default async function CompanyDashboardPage() {
  const user = await getCurrentUser();
  const cookieStore = await cookies();
  const token = cookieStore.get('cf_token')?.value;

  let stats = {
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    closed: 0,
    total_applicants: 0,
    unread_messages: 0,
    profile_views: 0
  };
  let recentApplicants: any[] = [];
  let companySlug: string | null = null;

  if (token) {
    const data = await getDashboardData(token);
    if (data) {
      stats = data.stats || stats;
      recentApplicants = data.recent_applicants || [];
      companySlug = data.company_slug || null;
    }
  }

  const statsItems = [
    { 
      label: 'Active Jobs', 
      value: stats.approved, 
      trend: 'Live & recruiting', 
      icon: Briefcase,
      color: 'var(--secondary)', 
      bg: 'color-mix(in srgb, var(--secondary) 8%, transparent)',
      glow: 'color-mix(in srgb, var(--secondary) 15%, transparent)',
      trendColor: 'text-green-700'
    },
    { 
      label: 'Total Applicants', 
      value: stats.total_applicants, 
      trend: 'Across all listings', 
      icon: Users,
      color: '#3b82f6', 
      bg: 'rgba(59, 130, 246, 0.08)',
      glow: 'rgba(59, 130, 246, 0.15)',
      trendColor: 'text-yellow-600'
    },
    { 
      label: 'Inbox Messages', 
      value: stats.unread_messages, 
      trend: 'Unread candidates chats', 
      icon: MessageSquare,
      color: '#10b981', 
      bg: 'rgba(16, 185, 129, 0.08)',
      glow: 'rgba(16, 185, 129, 0.15)',
      trendColor: 'text-red-600'
    },
    { 
      label: 'Profile Views', 
      value: stats.profile_views, 
      trend: '+12% this week', 
      icon: Eye,
      color: '#8b5cf6', 
      bg: 'rgba(139, 92, 246, 0.08)',
      glow: 'rgba(139, 92, 246, 0.15)',
      trendColor: 'text-blue-700',

    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-black tracking-tight" style={{ color: 'var(--primary)' }}>
            Welcome back, {user?.name.split(' ')[0]}!
          </h2>
          <p className="mt-2 font-medium text-sm md:text-base" style={{ color: 'color-mix(in srgb, var(--primary) 50%, transparent)' }}>
            Here's what's happening with your job postings today.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {companySlug && (
            <Link 
              href={`/companies/${companySlug}`}
              target="_blank"
              className="px-5 py-3 rounded-xl font-bold text-sm border shadow-sm transition-all hover:bg-slate-50/50 inline-block text-center"
              style={{ 
                color: 'var(--primary)',
                borderColor: 'color-mix(in srgb, var(--primary) 10%, transparent)',
                background: 'var(--admin-card-bg)',
              }}
            >
              View Public Page
            </Link>
          )}
          <Link 
            href="/company/jobs/create" 
            className="px-6 py-3 rounded-xl font-bold text-sm text-white shadow-lg transition-all hover:scale-105 inline-block text-center"
            style={{ 
              background: 'var(--secondary)',
              boxShadow: '0 4px 14px color-mix(in srgb, var(--secondary) 30%, transparent)'
            }}
          >
            Post a New Job
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {statsItems.map((stat) => (
          <div
            key={stat.label}
            className={`relative overflow-hidden rounded-2xl bg-white border border-slate-100 shadow-sm p-5 flex flex-col gap-3 group hover:shadow-md transition-all duration-300`}
          >
            {/* Gradient accent bar */}
            <div className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl" style={{ background: `linear-gradient(90deg, ${stat.color}, ${stat.glow || stat.color})` }} />

            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-widest text-slate-400">
                {stat.label}
              </span>
              <span className="p-2 rounded-xl border transition-transform group-hover:scale-110" style={{ background: stat.bg, color: stat.color, borderColor: 'rgba(0,0,0,0.03)' }}>
                <stat.icon size={18} />
              </span>
            </div>

            <div>
              <div className="text-2xl md:text-3xl font-black text-slate-900 tabular-nums">
                {stat.value}
              </div>
              <div className="text-xs font-medium text-slate-400 mt-0.5">{stat.trend}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl md:rounded-[1.5rem] p-6 md:p-8 border" style={{ background: 'var(--admin-card-bg)', borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)' }}>
        <h3 className="text-lg md:text-xl font-bold mb-4 md:mb-6" style={{ color: 'var(--primary)' }}>Recent Applicants</h3>
        <RecentApplicants applicants={recentApplicants} />
      </div>
    </div>
  );
}
