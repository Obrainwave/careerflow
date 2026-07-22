'use client';

import React, { useState, useEffect } from 'react';
import { Eye, DollarSign, BarChart3, TrendingUp, Award } from 'lucide-react';
import { authorPortalApi } from '@/lib/api';

export default function AuthorAnalyticsPage() {
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAnalytics() {
      try {
        const res = await authorPortalApi.getAnalytics();
        if (res && res.data) {
          setAnalytics(res.data);
        } else if (res) {
          setAnalytics(res);
        }
      } catch (err) {
        console.error('Failed to load author analytics:', err);
      } finally {
        setLoading(false);
      }
    }

    loadAnalytics();
  }, []);

  if (loading) {
    return <div className="p-8 text-center text-slate-500 font-medium">Loading engagement analytics...</div>;
  }

  const posts = analytics?.posts || [];
  const totalViews = analytics?.total_qualified_views || 0;
  const totalEstimatedEarnings = analytics?.total_estimated_earnings || 0;

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white rounded-[24px] p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Article Engagement Analytics</h1>
          <p className="text-xs text-slate-500 mt-1">Real-time performance tracking for qualified reader views and view-based earnings.</p>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-[24px] p-6 border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">Total Approved Articles</span>
            <span className="text-2xl font-extrabold text-slate-900 mt-1 block">{posts.length}</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-[24px] p-6 border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">Total Qualified Views</span>
            <span className="text-2xl font-extrabold text-slate-900 mt-1 block">{Number(totalViews).toLocaleString()}</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Eye className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-[24px] p-6 border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">Est. View Earnings</span>
            <span className="text-2xl font-extrabold text-emerald-600 mt-1 block">
              ${Number(totalEstimatedEarnings).toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Performance Table */}
      <div className="bg-white rounded-[24px] border border-slate-200/80 shadow-sm overflow-hidden p-6">
        <h3 className="text-base font-bold text-slate-900 mb-4">Post Performance Breakdown</h3>
        {posts.length === 0 ? (
          <div className="p-8 text-center text-slate-400">
            <BarChart3 className="w-12 h-12 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">No approved posts yet</p>
            <p className="text-xs text-slate-400 mt-1">Analytics will appear here once your articles are approved and published.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-400 pb-3">
                  <th className="pb-3">Article Title</th>
                  <th className="pb-3 text-center">Qualified Views</th>
                  <th className="pb-3 text-right">Est. View Earnings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-800">
                {posts.map((post: any, idx: number) => (
                  <tr key={idx} className="hover:bg-slate-50 transition-colors">
                    <td className="py-4 font-bold text-slate-900 max-w-xs md:max-w-md truncate">
                      {post.title}
                    </td>
                    <td className="py-4 text-center font-bold text-indigo-900">
                      {Number(post.qualified_views || 0).toLocaleString()}
                    </td>
                    <td className="py-4 text-right font-extrabold text-emerald-600">
                      ${Number(post.estimated_earnings || 0).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
