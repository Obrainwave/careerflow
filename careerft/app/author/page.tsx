'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Eye,
  ThumbsUp,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  PenSquare,
  DollarSign,
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  Calendar as CalendarIcon,
  Sparkles,
  TrendingUp,
  ArrowUpRight
} from 'lucide-react';
import { authorPortalApi } from '@/lib/api';

export default function AuthorDashboardPage() {
  const router = useRouter();
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState('January');
  const [activeDate, setActiveDate] = useState(11);
  const [dismissPaymentBanner, setDismissPaymentBanner] = useState(false);

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const res = await authorPortalApi.getDashboard();
        if (res && res.data) {
          setDashboardData(res.data);
        } else if (res) {
          setDashboardData(res);
        }
      } catch (err: any) {
        console.error('Failed to load dashboard metrics:', err);
        setError('Unable to load dashboard data right now.');
      } finally {
        setLoading(false);
      }
    }

    fetchDashboard();
  }, []);

  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    async function fetchUser() {
      try {
        const { authApi } = await import('@/lib/api');
        const currentUser = await authApi.me();
        setUser(currentUser);
      } catch (e) {
        console.error(e);
      }
    }
    fetchUser();
  }, []);

  const stats = {
    wallet_balance: dashboardData?.wallet?.balance || 0,
    total_earned: dashboardData?.wallet?.total_earned || 0,
    total_paid: dashboardData?.wallet?.total_paid || 0,
    total_approved_posts: dashboardData?.submission_stats?.approved || 0,
    total_qualified_views: dashboardData?.total_qualified_views || 0,
    pending_submissions: dashboardData?.submission_stats?.pending || 0,
    rejected_submissions: dashboardData?.submission_stats?.rejected || 0,
  };

  const recentSubmissions = dashboardData?.recent_submissions || [];

  const isApproved = dashboardData?.is_approved ?? false;
  const isPaymentInfoComplete = dashboardData?.payment_info_complete ?? false;

  return (
    <div className="space-[#1e293b] space-y-6">

      {/* Payment Info Warning Banner */}
      {!isPaymentInfoComplete && !dismissPaymentBanner && (
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white px-5 py-3.5 rounded-2xl shadow-sm flex items-center justify-between gap-4 animate-in fade-in duration-200">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
              <DollarSign className="w-4 h-4 text-amber-300" />
            </div>
            <div>
              <p className="text-sm font-semibold">Missing Payment Information</p>
              <p className="text-xs text-blue-100">Please add your bank or PayPal details so you can receive view earnings seamlessly.</p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/author/wallet"
              className="text-xs bg-white text-blue-900 font-bold px-3.5 py-1.5 rounded-xl hover:bg-blue-50 transition-colors shadow-sm"
            >
              Add Payment Info
            </Link>
            <button
              onClick={() => setDismissPaymentBanner(true)}
              className="text-xs text-blue-200 hover:text-white underline px-1"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Top Welcome Hero Banner (Matching Gold/Yellow Card in Image) */}
      <div className="relative bg-gradient-to-r from-amber-400 via-amber-400 to-amber-500 rounded-[24px] p-6 md:p-8 text-[#061276] overflow-hidden shadow-md">
        <div className="relative z-10 max-w-xl">
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-2">
            Hello {user?.name?.split(' ')[0] || 'Author'}!
          </h1>
          <p className="text-sm md:text-base font-medium opacity-90 leading-relaxed mb-6">
            Welcome to your author hub. Select high-yield topics, publish engaging tech content, and start earning from qualified reader views.
          </p>
          <Link
            href="/author/submit"
            className="inline-flex items-center gap-2 bg-[#061276] hover:bg-[#081896] text-white font-bold text-sm px-6 py-3 rounded-xl transition-all shadow-md hover:shadow-lg active:scale-95"
          >
            <PenSquare className="w-4 h-4" />
            <span>Write new post</span>
          </Link>
        </div>

        {/* Right Illustration Graphic */}
        <div className="absolute right-4 bottom-0 hidden lg:block opacity-90 transform translate-y-2 pointer-events-none">
          <div className="w-64 h-48 relative flex items-center justify-center">
            {/* SVG Desk Illustration */}
            <svg viewBox="0 0 200 150" className="w-full h-full text-[#061276]/20 fill-current">
              <path d="M20,120 L180,120 L170,125 L30,125 Z" />
              <rect x="70" y="50" width="60" height="40" rx="4" className="text-[#061276] fill-current" />
              <rect x="74" y="54" width="52" height="32" rx="2" className="text-amber-200 fill-current" />
              <circle cx="150" cy="70" r="15" className="text-[#061276] fill-current" />
            </svg>
            <Sparkles className="absolute top-6 right-10 w-8 h-8 text-[#061276] animate-pulse" />
          </div>
        </div>
      </div>

      {/* Main Grid Section (2 Columns) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Left Column — Top Articles / Submissions (7 or 8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white rounded-[24px] p-6 border border-slate-200/80 shadow-sm">
            {/* Section Header */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">Top articles</h2>
              <div className="relative">
                <button
                  type="button"
                  className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 px-3.5 py-1.5 rounded-full transition-colors"
                >
                  <CalendarIcon className="w-3.5 h-3.5 text-slate-500" />
                  <span>{selectedMonth}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>
              </div>
            </div>

            {/* Articles List */}
            <div className="space-y-4">
              {recentSubmissions.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-sm text-slate-500 font-medium">No articles published yet.</p>
                </div>
              )}
              {recentSubmissions.map((article: any, index: number) => (
                <div
                  key={article.id || index}
                  className="flex items-center justify-between gap-4 p-3.5 rounded-2xl hover:bg-slate-50 border border-transparent hover:border-slate-100 transition-all group"
                >
                  {/* Left Info */}
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="text-sm font-bold text-slate-300 group-hover:text-slate-500 w-6 text-center shrink-0">
                      {String(index + 1).padStart(2, '0')}
                    </span>

                    {/* Logo / Topic Thumbnail */}
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold flex items-center justify-center text-sm shrink-0 shadow-sm overflow-hidden">
                      {article.category?.name?.charAt(0) || article.topic?.name?.charAt(0) || 'T'}
                    </div>

                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-slate-800 group-hover:text-blue-600 transition-colors truncate">
                        {article.title}
                      </h3>
                      <p className="text-xs text-slate-400 font-medium mt-0.5">
                        {article.created_at ? new Date(article.created_at).toLocaleDateString() : ''}
                      </p>
                    </div>
                  </div>

                  {/* Right Metrics */}
                  <div className="flex items-center gap-4 sm:gap-6 shrink-0">
                    <div className="flex items-center gap-1 text-xs font-semibold text-slate-600">
                      <Eye className="w-3.5 h-3.5 text-slate-400" />
                      <span>{article.views_count || 0}</span>
                    </div>

                    <div className="flex items-center gap-1 text-xs font-semibold text-slate-600 hidden sm:flex">
                      <ThumbsUp className="w-3.5 h-3.5 text-slate-400" />
                      <span>{article.likes_count || 0}</span>
                    </div>

                    <div className="flex items-center gap-1 text-xs font-semibold text-slate-600 hidden sm:flex">
                      <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                      <span>{article.comments_count || 0}</span>
                    </div>

                    <span
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${article.status === 'approved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : article.status === 'rejected'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                    >
                      {article.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* View All Button */}
            {recentSubmissions.length > 0 && (
              <div className="mt-6 pt-4 border-t border-slate-100 flex justify-center">
                <Link
                  href="/author/submissions"
                  className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 group"
                >
                  <span>View all submissions</span>
                  <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Right Column — Stat Cards & Schedule Widget (4 cols) */}
        <div className="lg:col-span-4 space-y-6">

          {/* 3 Vertically Stacked Stat Cards */}
          <div className="space-y-4">

            {/* Stat Card 1: Total Earning */}
            <div className="bg-[#E6F4F1] border border-teal-100 rounded-[20px] p-4.5 flex items-center justify-between shadow-sm transition-transform hover:-translate-y-0.5">
              <div>
                <span className="text-2xl font-extrabold text-teal-950 block tracking-tight">
                  ${Number(stats.total_earned || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
                <span className="text-xs font-medium text-teal-700 mt-0.5 block">
                  Total earning
                </span>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-teal-900/10 text-teal-900 flex items-center justify-center shrink-0">
                <DollarSign className="w-5 h-5" />
              </div>
            </div>

            {/* Stat Card 2: Articles Request / Topics Selected */}
            <div className="bg-[#EAE8F8] border border-indigo-100 rounded-[20px] p-4.5 flex items-center justify-between shadow-sm transition-transform hover:-translate-y-0.5">
              <div>
                <span className="text-2xl font-extrabold text-indigo-950 block tracking-tight">
                  {stats.total_approved_posts || 0}
                </span>
                <span className="text-xs font-medium text-indigo-700 mt-0.5 block">
                  Approved articles
                </span>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-indigo-900/10 text-indigo-900 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
            </div>

            {/* Stat Card 3: Pending Articles */}
            <div className="bg-[#FCE8EC] border border-rose-100 rounded-[20px] p-4.5 flex items-center justify-between shadow-sm transition-transform hover:-translate-y-0.5">
              <div>
                <span className="text-2xl font-extrabold text-rose-950 block tracking-tight">
                  {String(stats.pending_submissions || 0).padStart(2, '0')}
                </span>
                <span className="text-xs font-medium text-rose-700 mt-0.5 block">
                  Pending articles
                </span>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-rose-900/10 text-rose-900 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
            </div>

          </div>

          {/* Today's Article Schedule Widget */}
          <div className="bg-white rounded-[24px] p-5 border border-slate-200/80 shadow-sm">
            {/* Widget Header */}
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-900">Today's article</h3>
              <div className="flex items-center gap-1 bg-amber-100/70 text-amber-900 text-xs font-bold px-2.5 py-1 rounded-full">
                <span>{selectedMonth}</span>
                <ChevronDown className="w-3 h-3 text-amber-700" />
              </div>
            </div>

            {/* Mini Calendar Row */}
            <div className="flex items-center justify-between bg-slate-50 p-2 rounded-2xl mb-4 text-xs font-semibold text-slate-500">
              <ChevronLeft className="w-3.5 h-3.5 text-slate-400 cursor-pointer hover:text-slate-700" />
              <span className="px-1.5 py-1 rounded-lg hover:bg-slate-200 cursor-pointer">{activeDate - 5}</span>
              <span className="px-1.5 py-1 rounded-lg hover:bg-slate-200 cursor-pointer">{activeDate - 4}</span>
              <span className="px-1.5 py-1 rounded-lg hover:bg-slate-200 cursor-pointer">{activeDate - 1}</span>
              <span className="w-7 h-7 rounded-full bg-[#061276] text-white flex items-center justify-center font-bold shadow-sm">
                {activeDate}
              </span>
              <span className="px-1.5 py-1 rounded-lg hover:bg-slate-200 cursor-pointer">{activeDate + 1}</span>
              <span className="px-1.5 py-1 rounded-lg hover:bg-slate-200 cursor-pointer">{activeDate + 2}</span>
              <span className="px-1.5 py-1 rounded-lg hover:bg-slate-200 cursor-pointer">{activeDate + 3}</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 cursor-pointer hover:text-slate-700" />
            </div>

            {/* Timeline Schedule Items */}
            <div className="space-y-3.5 text-center py-6 text-slate-400 text-sm">
              <p>No articles scheduled for today.</p>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
