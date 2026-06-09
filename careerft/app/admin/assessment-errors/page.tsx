'use client';

import React, { useState, useEffect } from 'react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, CheckCircle, Search, Clock, AlertTriangle } from 'lucide-react';

export default function AssessmentErrorsPage() {
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchReports();
  }, [page, statusFilter]);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getAssessmentErrors(page, statusFilter);
      setReports(res.data || []);
      setTotalPages(res.last_page || 1);
    } catch (e: any) {
      toast.error('Failed to load error reports');
    } finally {
      setLoading(false);
    }
  };

  const handleResolve = async (id: number) => {
    try {
      await adminApi.updateAssessmentErrorStatus(id, 'resolved');
      toast.success('Report marked as resolved');
      fetchReports();
    } catch (e: any) {
      toast.error('Failed to resolve report');
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Assessment Error Reports</h1>
          <p className="text-slate-500 mt-1">Review and manage candidate-reported errors during assessments.</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
          <div className="flex gap-2">
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="h-10 px-3 rounded-lg border border-slate-200 text-sm font-semibold outline-none focus:border-blue-500"
            >
              <option value="">All Statuses</option>
              <option value="open">Open</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-12 flex justify-center"><Loader2 size={32} className="animate-spin text-blue-600" /></div>
        ) : reports.length === 0 ? (
          <div className="p-12 text-center text-slate-500">No reports found matching your criteria.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50/50">
                <tr>
                  <th className="px-6 py-4 text-[11px] font-black uppercase tracking-widest text-slate-500">Candidate</th>
                  <th className="px-6 py-4 text-[11px] font-black uppercase tracking-widest text-slate-500">Assessment / Question</th>
                  <th className="px-6 py-4 text-[11px] font-black uppercase tracking-widest text-slate-500">Message</th>
                  <th className="px-6 py-4 text-[11px] font-black uppercase tracking-widest text-slate-500">Status</th>
                  <th className="px-6 py-4 text-[11px] font-black uppercase tracking-widest text-slate-500 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reports.map((report) => (
                  <tr key={report.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="text-sm font-bold text-slate-900">{report.user?.name}</div>
                      <div className="text-xs text-slate-500">{report.user?.email}</div>
                      <div className="text-[10px] text-slate-400 mt-1">{new Date(report.created_at).toLocaleString()}</div>
                    </td>
                    <td className="px-6 py-4 max-w-[200px]">
                      <div className="text-sm font-bold text-slate-800 truncate" title={report.assessment?.title}>
                        {report.assessment?.title || 'Unknown Assessment'}
                      </div>
                      {report.question && (
                        <div className="text-xs text-slate-500 mt-1 line-clamp-2" title={report.question.prompt}>
                          Q: {report.question.prompt}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 max-w-[300px]">
                      <p className="text-sm text-slate-700 font-medium whitespace-pre-wrap">{report.message}</p>
                    </td>
                    <td className="px-6 py-4">
                      {report.status === 'open' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-600 border border-amber-200/50">
                          <AlertTriangle size={12} /> Open
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-green-50 text-green-600 border border-green-200/50">
                          <CheckCircle size={12} /> Resolved
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {report.status === 'open' && (
                        <button
                          onClick={() => handleResolve(report.id)}
                          className="px-3 py-1.5 bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-lg text-xs font-bold transition-colors"
                        >
                          Resolve
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 flex justify-between items-center bg-slate-50">
            <button 
              disabled={page === 1} 
              onClick={() => setPage(p => p - 1)}
              className="px-4 py-2 text-sm font-semibold text-slate-600 disabled:opacity-50"
            >
              Previous
            </button>
            <span className="text-sm font-semibold text-slate-500">Page {page} of {totalPages}</span>
            <button 
              disabled={page === totalPages} 
              onClick={() => setPage(p => p + 1)}
              className="px-4 py-2 text-sm font-semibold text-slate-600 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
