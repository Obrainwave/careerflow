'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { FileText, ArrowRight, Eye, Calendar, Clock, CheckCircle2, XCircle } from 'lucide-react';
import { authorPortalApi } from '@/lib/api';

export default function AuthorSubmissionsPage() {
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadSubmissions() {
      try {
        const res = await authorPortalApi.getSubmissions();
        if (res && res.data) {
          setSubmissions(res.data);
        } else if (Array.isArray(res)) {
          setSubmissions(res);
        }
      } catch (err) {
        console.error('Failed to load author submissions:', err);
      } finally {
        setLoading(false);
      }
    }

    loadSubmissions();
  }, []);

  if (loading) {
    return <div className="p-8 text-center text-slate-500 font-medium">Loading your submissions list...</div>;
  }

  return (
    <div className="space-y-3">

      {/* Header */}
      <div className="bg-white rounded-[24px] p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">My Submissions</h1>
          <p className="text-xs text-slate-500 mt-1">Track the review status of your submitted articles and view feedback.</p>
        </div>
        <Link
          href="/author/submit"
          className="bg-[#061276] hover:bg-[#081896] text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow-sm flex items-center gap-1.5"
        >
          <span>Submit New Article</span>
        </Link>
      </div>

      {/* Submissions Table / Cards */}
      <div className="bg-white rounded-[24px] border border-slate-200/80 shadow-sm overflow-hidden">
        {submissions.length === 0 ? (
          <div className="p-8 text-center text-slate-400">
            <FileText className="w-12 h-12 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">No submissions found</p>
            <p className="text-xs text-slate-400 mt-1">You haven't submitted any articles yet.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {submissions.map((sub: any) => (
              <Link
                key={sub.id}
                href={sub.status === 'draft' ? `/author/submit` : `/author/submissions/${sub.id}`}
                className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50 transition-colors group"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold flex items-center justify-center text-sm shrink-0 shadow-sm">
                    {sub.topic?.category?.name?.charAt(0) || 'A'}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
                      {sub.title}
                    </h3>
                    <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
                      <span>Topic: {sub.topic?.topic || sub.topic?.title || 'Custom'}</span>
                      <span>•</span>
                      <span>Word count: {sub.word_count || 0} words</span>
                      <span>•</span>
                      <span>Date: {sub.created_at ? new Date(sub.created_at).toLocaleDateString() : 'N/A'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <span
                    className={`text-xs font-bold px-3 py-1.5 rounded-full uppercase tracking-wider ${
                      sub.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : sub.status === 'rejected'
                        ? 'bg-rose-100 text-rose-800'
                        : sub.status === 'draft'
                        ? 'bg-slate-100 text-slate-700 border border-slate-200'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {sub.status}
                  </span>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
