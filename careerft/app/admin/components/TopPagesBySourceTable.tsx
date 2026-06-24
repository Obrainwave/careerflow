'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ExternalLink, Loader2, Link2, Compass, Eye, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { adminApi } from '@/lib/api';

interface SourceTopPage {
  source: string;
  url: string;
  total_views: number;
  unique_views: number;
}

export default function TopPagesBySourceTable() {
  const router = useRouter();
  const [sources, setSources] = useState<SourceTopPage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.getTopPagesBySource()
      .then(res => {
        if (res && res.success) {
          setSources(res.data);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to fetch top pages by source", err);
        setLoading(false);
      });
  }, []);

  const truncateUrl = (url: string) => {
    if (!url || url === 'N/A') return 'N/A';
    if (url.length <= 40) return url;
    return url.substring(0, 40) + '...';
  };

  const getSourceIconColor = (source: string) => {
    switch (source.toLowerCase()) {
      case 'google': return 'bg-red-50 text-red-600 border-red-100';
      case 'facebook': return 'bg-blue-50 text-blue-600 border-blue-100';
      case 'linkedin': return 'bg-sky-50 text-sky-700 border-sky-100';
      case 'twitter': return 'bg-slate-100 text-slate-800 border-slate-200';
      default: return 'bg-emerald-50 text-emerald-600 border-emerald-100';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-10">
        <Loader2 className="animate-spin text-secondary" size={24} />
      </div>
    );
  }

  if (sources.length === 0) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.55 }}
      className="rounded-[1.5rem] border border-slate-200/60 overflow-hidden mt-8 bg-white shadow-sm"
    >
      <div className="p-6 md:p-8 border-b border-slate-100 bg-white">
        <h3 className="text-xl font-black tracking-tight flex items-center gap-2 text-primary">
          <Compass size={20} className="text-secondary" />
          Top Performing Pages by Traffic Source
        </h3>
        <p className="text-sm font-medium text-slate-500 mt-1">
          The highest-traffic target destination page for each digital marketing acquisition channel.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80">
              <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200/60">Traffic Source</th>
              <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200/60">Top Target Page</th>
              <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200/60">Total Views</th>
              <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200/60">Unique Users</th>
              <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200/60 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sources.map((src, idx) => (
              <motion.tr
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + (idx * 0.05) }}
                key={idx}
                className="hover:bg-slate-50/50 transition-colors group"
              >
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${getSourceIconColor(src.source)}`}>
                    {src.source}
                  </span>
                </td>
                <td className="px-6 py-4">
                  {src.url && src.url !== 'N/A' ? (
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-slate-100 text-slate-500 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors shrink-0">
                        <Link2 size={14} />
                      </div>
                      <Link className="text-sm font-semibold text-secondary hover:underline truncate" href={src.url} target="_blank">
                        {truncateUrl(src.url)}
                      </Link>
                    </div>
                  ) : (
                    <span className="text-sm font-semibold text-slate-400">No Traffic Recorded</span>
                  )}
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-slate-700">
                    <Eye size={14} className="text-slate-400" />
                    {src.total_views.toLocaleString()}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-600">
                    <Users size={14} className="text-slate-400" />
                    {src.unique_views.toLocaleString()}
                  </div>
                </td>
                <td className="px-6 py-4 text-right">
                  <button
                    onClick={() => {
                      router.push(`/admin/source-pages?source=${encodeURIComponent(src.source)}`);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-lg border hover:border-slate-200 hover:bg-white hover:text-slate-600 bg-indigo-50 text-indigo-600 border-indigo-200 transition-all active:scale-95 shadow-sm"
                  >
                    View Source Pages
                    <ExternalLink size={12} />
                  </button>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}
