'use client';

import React, { useState, useEffect } from 'react';
import { adminApi } from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';
import { ChevronLeft, Loader2, Users, Search, AlertCircle, CheckCircle2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { getImageUrl } from '@/lib/util';

export default function AdminInterviewPrepAttemptsPage() {
  const params = useParams();
  const router = useRouter();
  const id = Number(params.id);

  const [assessment, setAssessment] = useState<any>(null);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchData();
    }
  }, [id]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [assessmentRes, attemptsRes] = await Promise.all([
        adminApi.getPrepAssessment(id),
        adminApi.getPrepAssessmentAttempts(id, { per_page: 100 })
      ]);
      setAssessment(assessmentRes.data || assessmentRes);
      setAttempts(attemptsRes.data?.data || attemptsRes.data || []);
    } catch (error) {
      toast.error('Failed to load attempts data');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '-';
    return new Intl.DateTimeFormat('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: 'numeric', minute: 'numeric'
    }).format(new Date(dateString));
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-6 space-y-6">
      <button
        onClick={() => router.push('/admin/interview-prep')}
        className="flex items-center gap-2 text-slate-500 hover:text-primary transition-colors text-sm font-bold"
      >
        <ChevronLeft size={16} /> Back to Hub
      </button>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <Loader2 className="animate-spin text-blue-600" size={32} />
          <p className="text-slate-500 font-medium">Loading attempts data...</p>
        </div>
      ) : (
        <>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/80 backdrop-blur-md p-6 rounded-3xl border border-slate-100 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-blue-600/10 text-blue-600 flex items-center justify-center font-bold">
                <Users size={28} />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-black text-primary tracking-tight">Attempts List</h1>
                <p className="text-sm font-medium text-slate-500 mt-0.5">
                  Showing attempts for <strong className="text-slate-700">{assessment?.title}</strong>
                </p>
              </div>
            </div>
            <div className="bg-blue-50 text-blue-700 px-4 py-2 rounded-xl font-bold text-sm">
              Total Attempts: {attempts.length}
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
            {attempts.length === 0 ? (
              <div className="text-center py-20 px-4">
                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto text-slate-400 mb-4">
                  <AlertCircle size={32} />
                </div>
                <h3 className="text-lg font-bold text-slate-800">No attempts yet</h3>
                <p className="text-sm text-slate-500 mt-1">Candidates haven't submitted any practice assessments yet.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-100">
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Candidate</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Attempt #</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Score</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Submitted</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {attempts.map((attempt) => (
                      <tr key={attempt.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            {attempt.user?.avatar ? (
                              <img src={getImageUrl(attempt.user.avatar)} alt={attempt.user.name || 'User'} className="w-10 h-10 rounded-full object-cover shrink-0" />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-sm shrink-0">
                                {attempt.user?.name?.charAt(0) || 'U'}
                              </div>
                            )}
                            <div>
                              <div className="text-sm font-bold text-primary">{attempt.user?.name || 'Unknown User'}</div>
                              <div className="text-xs text-slate-500">{attempt.user?.email || 'N/A'}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm font-semibold text-slate-700">#{attempt.attempt_number}</span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-full max-w-[100px] h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${attempt.passed ? 'bg-emerald-500' : 'bg-rose-500'}`}
                                style={{ width: `${Math.min(attempt.score || 0, 100)}%` }}
                              />
                            </div>
                            <span className="text-sm font-bold text-slate-700">{parseFloat(attempt.score) || 0}%</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold ${attempt.status === 'completed'
                              ? attempt.passed
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-700'
                            }`}>
                            {attempt.status === 'completed' ? (
                              attempt.passed ? <><CheckCircle2 size={14} /> Passed</> : <><XCircle size={14} /> Failed</>
                            ) : (
                              <><Loader2 size={14} className="animate-spin" /> In Progress</>
                            )}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-slate-600 font-medium">
                            {formatDate(attempt.submitted_at)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
