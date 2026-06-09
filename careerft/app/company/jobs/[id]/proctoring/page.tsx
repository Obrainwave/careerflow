'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { employerApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, Users, Video, AlertCircle, ArrowLeft, CheckCircle2, Play, Flag, FileWarning } from 'lucide-react';
import Link from 'next/link';
import MarkdownRenderer from '@/app/components/MarkdownRenderer';

export default function ProctoringDashboardPage() {
  const params = useParams();
  const router = useRouter();
  const jobId = Number(params.id);

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ online: 0, submitted: 0, not_started: 0 });
  const [attempts, setAttempts] = useState<any[]>([]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 15000); // Poll every 15s
    return () => clearInterval(interval);
  }, [jobId]);

  const fetchData = async () => {
    try {
      const data = await employerApi.getProctoringStats(jobId);
      setStats(data.stats);
      setAttempts(data.attempts);
    } catch (err) {
      toast.error('Failed to load proctoring data');
    } finally {
      setLoading(false);
    }
  };

  const forceSubmit = async (attemptId: number) => {
    if (!confirm('Are you sure you want to force submit this candidate\'s attempt?')) return;
    try {
      await employerApi.forceSubmitAttempt(attemptId);
      toast.success('Attempt force submitted');
      fetchData();
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit attempt');
    }
  };

  const toggleFlag = async (attemptId: number) => {
    try {
      await employerApi.flagAttempt(attemptId);
      toast.success('Candidate flag status updated');
      fetchData();
    } catch (err: any) {
      toast.error(err.message || 'Failed to flag candidate');
    }
  };

  if (loading && attempts.length === 0) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="animate-spin text-secondary" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-[1440px] mx-auto">
      <div className="flex items-center gap-4">
        <Link href="/company/jobs" className="p-2 bg-white rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors">
          <ArrowLeft size={20} className="text-slate-500" />
        </Link>
        <div>
          <h1 className="text-2xl font-black text-primary">Proctoring Dashboard</h1>
          <p className="text-sm text-slate-500 font-medium">Monitor active candidates and review proctoring logs.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center relative">
            <Video size={24} />
            <span className="w-3 h-3 bg-emerald-500 rounded-full absolute -top-1 -right-1 border-2 border-white animate-pulse" />
          </div>
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-slate-400">Online Now</p>
            <p className="text-3xl font-black text-slate-800">{stats.online}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
            <CheckCircle2 size={24} />
          </div>
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-slate-400">Submitted</p>
            <p className="text-3xl font-black text-slate-800">{stats.submitted}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="w-12 h-12 bg-slate-50 text-slate-600 rounded-xl flex items-center justify-center">
            <Users size={24} />
          </div>
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-slate-400">Not Started</p>
            <p className="text-3xl font-black text-slate-800">{stats.not_started}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50/50">
          <h2 className="text-lg font-black text-slate-800">Candidate Sessions</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Candidate</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Status</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Score</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Flags</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {attempts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500 font-medium italic">
                    No candidates found.
                  </td>
                </tr>
              ) : (
                attempts.map((attempt) => {
                  const isFlagged = attempt.grading_metadata?.is_flagged;
                  return (
                    <tr key={attempt.id} className={`hover:bg-slate-50/50 transition-colors ${isFlagged ? 'bg-red-50/30' : ''}`}>
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-800">{attempt.application?.user?.name || 'Unknown Candidate'}</span>
                          <span className="text-xs font-medium text-slate-500">{attempt.application?.user?.email}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                          attempt.status === 'in_progress' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :
                          attempt.status === 'submitted' || attempt.status === 'graded' ? 'bg-blue-50 text-blue-600 border border-blue-100' :
                          'bg-slate-50 text-slate-600 border border-slate-200'
                        }`}>
                          {attempt.status === 'in_progress' && <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />}
                          {attempt.status === 'in_progress' ? 'Online' : attempt.status === 'pending' ? 'Not Started' : 'Completed'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className="font-black text-slate-700">
                          {attempt.score !== null ? `${Number(attempt.score).toFixed(1)}%` : '—'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        {isFlagged ? (
                          <span className="inline-flex items-center justify-center p-1.5 bg-red-100 text-red-600 rounded-lg" title="Flagged">
                            <AlertCircle size={16} />
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => toggleFlag(attempt.id)}
                            className={`p-2 rounded-lg border transition-colors ${isFlagged ? 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100' : 'bg-white text-slate-400 border-slate-200 hover:text-red-500 hover:border-red-200 hover:bg-red-50'}`}
                            title={isFlagged ? "Unflag" : "Flag"}
                          >
                            <Flag size={16} />
                          </button>

                          {attempt.status === 'in_progress' && (
                            <button
                              onClick={() => forceSubmit(attempt.id)}
                              className="px-3 py-1.5 bg-amber-50 text-amber-600 border border-amber-200 rounded-lg text-xs font-bold hover:bg-amber-100 transition-colors"
                            >
                              Force Submit
                            </button>
                          )}

                          {(attempt.status === 'in_progress' || attempt.status === 'submitted' || attempt.status === 'graded') && (
                            <Link
                              href={`/company/jobs/${jobId}/proctoring/monitor/${attempt.id}`}
                              className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-lg hover:bg-blue-100 transition-colors flex items-center gap-1.5"
                            >
                              <Play size={16} />
                              <span className="text-xs font-bold">Monitor</span>
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
