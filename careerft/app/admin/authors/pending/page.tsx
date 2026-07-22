'use client';

import React, { useState, useEffect } from 'react';
import { adminApi } from '@/lib/api';
import { CheckCircle2, UserCheck, Loader2, FileText } from 'lucide-react';
import toast from 'react-hot-toast';

export default function PendingAuthorsPage() {
  const [pendingAuthors, setPendingAuthors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPending = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getPendingAuthors();
      setPendingAuthors(res.data?.data || res.data || res || []);
    } catch (err) {
      toast.error('Failed to fetch pending author applications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPending();
  }, []);

  const handleApprove = async (id: number) => {
    try {
      await adminApi.approveAuthor(id);
      toast.success('Author approved!');
      fetchPending();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to approve author');
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl md:text-3xl font-black tracking-tight text-primary">Pending Author Applications</h1>
        <p className="text-sm mt-1 text-slate-500">
          Review writing samples and approve new author registrations.
        </p>
      </div>

      <div className="rounded-3xl border border-gray-200 shadow-sm overflow-hidden bg-white">
        {loading ? (
          <div className="p-20 text-center">
            <Loader2 size={32} className="animate-spin mx-auto mb-4 text-blue-600" />
            <span className="text-sm font-medium text-slate-400">Loading pending applications...</span>
          </div>
        ) : pendingAuthors.length === 0 ? (
          <div className="p-20 text-center">
            <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 size={24} />
            </div>
            <h3 className="text-sm font-bold text-slate-900">All Applications Processed</h3>
            <p className="text-xs mt-1 text-slate-500">There are currently no pending author registration applications.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {pendingAuthors.map((author) => (
              <div key={author.id} className="p-6 space-y-4 hover:bg-slate-50 transition-colors">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-extrabold flex items-center justify-center text-base">
                      {author.user?.name?.[0] || 'A'}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{author.user?.name || author.name}</h3>
                      <p className="text-xs text-slate-500">{author.user?.email}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleApprove(author.id)}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center gap-2 shrink-0"
                  >
                    <UserCheck size={16} />
                    <span>Approve Author</span>
                  </button>
                </div>

                {/* Application Essay / Writing Skill */}
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs font-medium text-slate-700">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                    Writing Experience Essay:
                  </span>
                  <p className="leading-relaxed italic whitespace-pre-wrap">
                    "{author.writing_skill || 'No essay snippet provided.'}"
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
