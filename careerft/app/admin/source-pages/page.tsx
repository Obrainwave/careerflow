'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Activity, Users, Clock,
  Link2, Loader2, ChevronLeft, ChevronRight, ExternalLink
} from 'lucide-react';
import moment from 'moment';
import Link from 'next/link';
import { adminApi } from '@/lib/api';

interface SourcePage {
  url: string;
  total_views: number;
  unique_views: number;
  last_viewed: string;
}

interface PaginationData {
  data: SourcePage[];
  current_page: number;
  last_page: number;
  total: number;
}

function SourcePagesContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const source = searchParams.get('source') || 'Google';

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<PaginationData | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setLoading(true);
    adminApi.getPagesBySource(source, page)
      .then(res => {
        if (res.success) {
          setData(res);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to load source pages", err);
        setLoading(false);
      });
  }, [source, page]);

  const truncateUrl = (url: string) => {
    if (!url) return '';
    if (url.length <= 40) return url;
    return url.substring(0, 40) + '...';
  };

  const getSourceIconColor = (src: string) => {
    switch (src.toLowerCase()) {
      case 'google': return 'bg-red-50 text-red-600 border-red-100';
      case 'facebook': return 'bg-blue-50 text-blue-600 border-blue-100';
      case 'linkedin': return 'bg-sky-50 text-sky-700 border-sky-100';
      case 'twitter': return 'bg-slate-100 text-slate-800 border-slate-200';
      default: return 'bg-emerald-50 text-emerald-600 border-emerald-100';
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
        <button
          onClick={() => router.push('/admin')}
          className="w-10 h-10 rounded-full flex items-center justify-center bg-white border border-slate-200 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 hover:border-indigo-100 transition-all shadow-sm shrink-0"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1 min-w-0">
          <h2 className="text-2xl md:text-3xl font-black tracking-tight truncate" style={{ color: 'var(--primary)' }}>
            Traffic Source Analytics
          </h2>
          <p className="mt-1 font-medium text-sm text-slate-500 flex items-center gap-2">
            Viewing pages receiving traffic from:
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${getSourceIconColor(source)}`}>
              {source}
            </span>
          </p>
        </div>
      </div>

      {loading && !data ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="animate-spin text-secondary mb-4" size={32} />
          <p className="text-sm font-bold text-slate-400 uppercase tracking-widest animate-pulse">Loading Pages...</p>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-[1.5rem] border border-slate-200/60 shadow-sm overflow-hidden"
        >
          <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-black text-slate-800">Pages List</h3>
              <p className="text-xs font-medium text-slate-500 mt-1">All destination pages registered from this source, ordered by volume.</p>
            </div>
            {loading && <Loader2 className="animate-spin text-slate-400" size={18} />}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white border-b border-slate-200/60">
                  <th className="px-6 py-4 text-[11px] font-black uppercase tracking-wider text-slate-400">Page URL</th>
                  <th className="px-6 py-4 text-[11px] font-black uppercase tracking-wider text-slate-400">Total Views</th>
                  <th className="px-6 py-4 text-[11px] font-black uppercase tracking-wider text-slate-400">Unique Users</th>
                  <th className="px-6 py-4 text-[11px] font-black uppercase tracking-wider text-slate-400">Last Viewed</th>
                  <th className="px-6 py-4 text-[11px] font-black uppercase tracking-wider text-slate-400 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.data.map((pageItem, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 shrink-0">
                          <Link2 size={13} />
                        </div>
                        <Link className="text-sm font-semibold text-secondary hover:underline truncate" href={pageItem.url} target="_blank">
                          {truncateUrl(pageItem.url)}
                        </Link>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 text-sm font-bold text-slate-700">
                        <Activity size={14} className="text-slate-400" />
                        {pageItem.total_views.toLocaleString()}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-600">
                        <Users size={14} className="text-slate-400" />
                        {pageItem.unique_views.toLocaleString()}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                        <Clock size={13} className="text-slate-400" />
                        {moment(pageItem.last_viewed).fromNow()}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => {
                          const b64Url = Buffer.from(pageItem.url).toString('base64');
                          router.push(`/admin/page-views?url=${b64Url}`);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-lg border hover:border-slate-200 hover:bg-white hover:text-slate-600 bg-indigo-50 text-indigo-600 border-indigo-200 transition-all active:scale-95 shadow-sm"
                      >
                        View Details
                        <ExternalLink size={12} />
                      </button>
                    </td>
                  </tr>
                ))}
                {data?.data.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-slate-500 font-medium">
                      No traffic data found for this source.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {data && data.last_page > 1 && (
            <div className="p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
              <span className="text-xs font-medium text-slate-500">
                Showing page <span className="font-bold text-slate-700">{data.current_page}</span> of <span className="font-bold text-slate-700">{data.last_page}</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={data.current_page === 1 || loading}
                  className="w-8 h-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 transition-colors"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  onClick={() => setPage(p => Math.min(data.last_page, p + 1))}
                  disabled={data.current_page === data.last_page || loading}
                  className="w-8 h-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 transition-colors"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}

export default function SourcePagesPage() {
  return (
    <Suspense fallback={
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="animate-spin text-secondary mb-4" size={32} />
        <p className="text-sm font-bold text-slate-400 uppercase tracking-widest animate-pulse">Loading Analytics...</p>
      </div>
    }>
      <SourcePagesContent />
    </Suspense>
  );
}
