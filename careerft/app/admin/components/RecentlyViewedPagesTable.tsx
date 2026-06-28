'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ExternalLink, Loader2, Link2, History, Users, Clock } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import moment from 'moment';
import { adminApi } from '@/lib/api';

interface PageItem {
  url: string;
  total_views: number;
  unique_views: number;
  last_viewed: string;
}

export default function RecentlyViewedPagesTable() {
  const router = useRouter();
  const [pages, setPages] = useState<PageItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.getRecentlyViewedPages()
      .then(data => {
        if (data && data.success) {
          setPages(data.data);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to fetch recently viewed pages", err);
        setLoading(false);
      });
  }, []);

  const truncateUrl = (url: string) => {
    if (url.length <= 40) return url;
    return url.substring(0, 40) + '...';
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-10">
        <Loader2 className="animate-spin text-secondary" size={24} />
      </div>
    );
  }

  if (pages.length === 0) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
      className="rounded-[1.5rem] border border-slate-200/60 overflow-hidden mt-8 bg-white shadow-sm"
    >
      <div className="p-6 md:p-8 border-b border-slate-100 bg-white">
        <h3 className="text-xl font-black tracking-tight flex items-center gap-2 text-primary">
          <History size={20} className="text-secondary" />
          20 Recently Viewed Pages
        </h3>
        <p className="text-sm font-medium text-slate-500 mt-1">
          Real-time record of pages visited most recently across your platform.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80">
              <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200/60">Page URL</th>
              <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200/60">Total Views</th>
              <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200/60">Unique Users</th>
              <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200/60">Last Viewed</th>
              <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200/60 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pages.map((page, idx) => (
              <motion.tr
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 + (idx * 0.03) }}
                key={idx}
                className="hover:bg-slate-50/50 transition-colors group"
              >
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-slate-100 text-slate-500 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                      <Link2 size={14} />
                    </div>
                    <Link className="text-sm font-semibold text-secondary" href={page.url} target="_blank">
                      {truncateUrl(page.url)}
                    </Link>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-slate-700">
                    {page.total_views.toLocaleString()}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-600">
                    <Users size={14} className="text-slate-400" />
                    {page.unique_views.toLocaleString()}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Clock size={13} className="text-slate-400" />
                    {moment(page.last_viewed).fromNow()}
                  </div>
                </td>
                <td className="px-6 py-4 text-right">
                  <button
                    onClick={() => {
                      const b64Url = Buffer.from(page.url).toString('base64');
                      router.push(`/admin/page-views?url=${b64Url}`);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-lg border hover:border-slate-200 hover:bg-white hover:text-slate-600 bg-indigo-50 text-indigo-600 border-indigo-200 transition-all active:scale-95 shadow-sm"
                  >
                    View Details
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
