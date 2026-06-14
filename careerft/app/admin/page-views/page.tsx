'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Activity, Users, Calendar, Clock,
  Globe, Smartphone, Monitor, Info, Loader2,
  ChevronLeft, ChevronRight, Bot
} from 'lucide-react';
import moment from 'moment';
import { adminApi } from '@/lib/api';

interface ViewSummary {
  total_views: number;
  unique_views: number;
  first_viewed: string;
  last_viewed: string;
}

interface PageView {
  id: number;
  device_info: string;
  device_type: string;
  ip_address: string;
  location: string;
  source: string;
  is_bot: boolean;
  created_at: string;
}

interface PaginationData {
  data: PageView[];
  current_page: number;
  last_page: number;
  total: number;
}

export default function PageViewsDetails() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const urlParam = searchParams.get('url');

  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<ViewSummary | null>(null);
  const [views, setViews] = useState<PaginationData | null>(null);
  const [page, setPage] = useState(1);
  const [decodedUrl, setDecodedUrl] = useState('');

  useEffect(() => {
    if (urlParam) {
      try {
        const decoded = atob(urlParam);
        setDecodedUrl(decoded);
      } catch (e) {
        setDecodedUrl('Invalid URL Parameter');
      }
    }
  }, [urlParam]);

  useEffect(() => {
    if (!urlParam) return;

    setLoading(true);
    adminApi.getPageViewsDetail(urlParam, page)
      .then(data => {
        if (data.success) {
          setSummary(data.summary);
          setViews(data.views);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to load details", err);
        setLoading(false);
      });
  }, [urlParam, page]);

  if (!urlParam) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-500">
        <Info size={48} className="mb-4 opacity-50" />
        <h3 className="text-xl font-bold">No URL specified</h3>
        <button
          onClick={() => router.back()}
          className="mt-4 text-secondary font-semibold hover:underline"
        >
          Go Back
        </button>
      </div>
    );
  }

  const getDeviceIcon = (type: string, isBot: boolean) => {
    if (isBot) return <Bot size={16} className="text-red-500" />;
    if (type === 'mobile') return <Smartphone size={16} className="text-blue-500" />;
    if (type === 'tablet') return <Smartphone size={16} className="text-indigo-500" />;
    return <Monitor size={16} className="text-emerald-500" />;
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
        <button
          onClick={() => router.back()}
          className="w-10 h-10 rounded-full flex items-center justify-center bg-white border border-slate-200 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 hover:border-indigo-100 transition-all shadow-sm shrink-0"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1 min-w-0">
          <h2 className="text-2xl md:text-3xl font-black tracking-tight truncate" style={{ color: 'var(--primary)' }}>
            Page View Analytics
          </h2>
          <p className="mt-1 font-medium text-sm text-slate-500 truncate" title={decodedUrl}>
            Detailed traffic analysis for: <span className="text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md font-mono text-xs">{decodedUrl}</span>
          </p>
        </div>
      </div>

      {loading && !summary ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="animate-spin text-secondary mb-4" size={32} />
          <p className="text-sm font-bold text-slate-400 uppercase tracking-widest animate-pulse">Loading Analytics...</p>
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          {summary && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { title: 'Total Views', value: summary.total_views.toLocaleString(), icon: Activity, color: '#3b82f6', bg: 'rgba(59,130,246,0.1)' },
                { title: 'Unique Sessions', value: summary.unique_views.toLocaleString(), icon: Users, color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)' },
                { title: 'First View', value: moment(summary.first_viewed).format('MMM D, YYYY'), icon: Calendar, color: '#10b981', bg: 'rgba(16,185,129,0.1)' },
                { title: 'Last View', value: moment(summary.last_viewed).fromNow(), icon: Clock, color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
              ].map((item, idx) => (
                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  key={idx}
                  className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex items-center gap-4"
                >
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: item.bg, color: item.color }}>
                    <item.icon size={20} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">{item.title}</p>
                    <h3 className="text-lg font-black text-slate-700">{item.value}</h3>
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {/* Data Table */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white rounded-[1.5rem] border border-slate-200/60 shadow-sm overflow-hidden"
          >
            <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-slate-800">Traffic Log</h3>
                <p className="text-xs font-medium text-slate-500 mt-1">Chronological list of all individual page views.</p>
              </div>
              {loading && <Loader2 className="animate-spin text-slate-400" size={18} />}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white border-b border-slate-200/60">
                    <th className="px-6 py-4 text-[11px] font-black uppercase tracking-wider text-slate-400">Date & Time</th>
                    <th className="px-6 py-4 text-[11px] font-black uppercase tracking-wider text-slate-400">Device Info</th>
                    <th className="px-6 py-4 text-[11px] font-black uppercase tracking-wider text-slate-400">IP Address</th>
                    <th className="px-6 py-4 text-[11px] font-black uppercase tracking-wider text-slate-400">Location</th>
                    <th className="px-6 py-4 text-[11px] font-black uppercase tracking-wider text-slate-400">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {views?.data.map((view) => (
                    <tr key={view.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="text-sm font-semibold text-slate-700">{moment(view.created_at).format('MMM D, YYYY')}</div>
                        <div className="text-xs text-slate-400">{moment(view.created_at).format('h:mm:ss A')}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                            {getDeviceIcon(view.device_type, view.is_bot)}
                          </div>
                          <div>
                            <div className="text-sm font-medium text-slate-700 flex items-center gap-1.5">
                              {view.device_info}
                              {view.is_bot && <span className="bg-red-100 text-red-600 text-[10px] px-1.5 py-0.5 rounded font-bold uppercase">Bot</span>}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2 py-1 rounded">
                          {view.ip_address}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 text-sm font-medium text-slate-600">
                          <Globe size={14} className="text-slate-400" />
                          {view.location}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${view.source === 'Direct' ? 'bg-slate-100 text-slate-600' : 'bg-blue-50 text-blue-600'
                          }`}>
                          {view.source}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {views?.data.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-slate-500 font-medium">
                        No traffic data found for this page.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {views && views.last_page > 1 && (
              <div className="p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
                <span className="text-xs font-medium text-slate-500">
                  Showing page <span className="font-bold text-slate-700">{views.current_page}</span> of <span className="font-bold text-slate-700">{views.last_page}</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={views.current_page === 1 || loading}
                    className="w-8 h-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 transition-colors"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    onClick={() => setPage(p => Math.min(views.last_page, p + 1))}
                    disabled={views.current_page === views.last_page || loading}
                    className="w-8 h-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 transition-colors"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </>
      )}
    </div>
  );
}
