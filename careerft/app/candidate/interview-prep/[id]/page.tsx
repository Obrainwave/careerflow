'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { candidateApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, ArrowLeft, Clock, Award, FileText, ShieldCheck, Play, History, CheckCircle2 } from 'lucide-react';
import MarkdownRenderer from '@/app/components/MarkdownRenderer';

export default function PrepAssessmentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (id) fetchDetail();
  }, [id]);

  const fetchDetail = async () => {
    try {
      setLoading(true);
      const res = await candidateApi.getPrepAssessment(parseInt(id));
      setData(res);
    } catch (error) {
      toast.error('Failed to load assessment details');
    } finally {
      setLoading(false);
    }
  };

  const handleStartAttempt = async () => {
    try {
      setStarting(true);
      const attempt = await candidateApi.startPrepAttempt(parseInt(id));
      toast.success('Practice attempt initialized');
      router.push(`/candidate/interview-prep/attempt/${attempt.id}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to start practice attempt');
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Loader2 className="animate-spin text-indigo-600" size={40} />
      </div>
    );
  }

  if (!data || !data.assessment) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-800">Assessment Not Found</h2>
        <Link href="/candidate/interview-prep" className="inline-block text-indigo-600 font-bold hover:underline">
          &larr; Back to Interview Prep Hub
        </Link>
      </div>
    );
  }

  const { assessment, attempts_used, remaining_attempts, history } = data;
  const isLimitReached = typeof remaining_attempts === 'number' && remaining_attempts <= 0;

  return (
    <div className="max-w-4xl mx-auto px-0 md:px-4 py-1 sm:py-6 space-y-5 sm:space-y-6">
      {/* Back Link */}
      <Link href="/candidate/interview-prep" className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-secondary transition-colors">
        <ArrowLeft size={16} /> Back to Interview Prep Hub
      </Link>

      {/* Main Overview Card */}
      <div className="bg-white rounded-2xl border border-slate-100 px-4 sm:px-6 md:px-8 py-5 sm:py-6 shadow-lg space-y-4 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-secondary to-blue-700" />

        <div className="space-y-2.5 sm:space-y-3">
          <span className="px-3 py-1 bg-indigo-50 text-indigo-600 text-[9px] sm:text-[10px] font-extrabold uppercase rounded-full tracking-wider inline-block">
            Practice Assessment
          </span>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-primary leading-tight">{assessment.title}</h1>
          <div className="text-slate-600 text-xs sm:text-sm leading-relaxed">
            <MarkdownRenderer content={assessment.description || 'Practice your skills and test your domain knowledge before real interviews.'} className="!text-xs sm:!text-sm" />
          </div>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4 p-3.5 sm:p-5 bg-slate-50 rounded-2xl border border-slate-100">
          <div className="space-y-1 min-w-0">
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Duration</span>
            <div className="flex items-center gap-1.5 sm:gap-2 font-black text-slate-900 text-xs sm:text-sm md:text-base">
              <Clock className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-indigo-600 shrink-0" />
              <span className="truncate">{assessment.time_limit_minutes ? `${assessment.time_limit_minutes} Mins` : 'Untimed'}</span>
            </div>
          </div>
          <div className="space-y-1 min-w-0">
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Pass Score</span>
            <div className="flex items-center gap-1.5 sm:gap-2 font-black text-slate-900 text-xs sm:text-sm md:text-base">
              <Award className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-amber-500 shrink-0" />
              <span className="truncate">{assessment.pass_score ? `${assessment.pass_score}%` : '50%'}</span>
            </div>
          </div>
          <div className="space-y-1 min-w-0">
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Questions</span>
            <div className="flex items-center gap-1.5 sm:gap-2 font-black text-slate-900 text-xs sm:text-sm md:text-base">
              <FileText className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-blue-600 shrink-0" />
              <span className="truncate">{assessment.question_count || 10} Qs</span>
            </div>
          </div>
          <div className="space-y-1 min-w-0">
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Attempts</span>
            <div className="flex items-center gap-1.5 sm:gap-2 font-black text-slate-900 text-xs sm:text-sm md:text-base">
              <History className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-purple-600 shrink-0" />
              <span className="truncate">{attempts_used} Used ({remaining_attempts})</span>
            </div>
          </div>
        </div>

        {/* Instructions */}
        {assessment.instructions && (
          <div className="space-y-2 pt-1 sm:pt-2">
            <h3 className="text-xs sm:text-sm font-extrabold text-slate-900">Instructions</h3>
            <div className="p-3.5 sm:p-4 bg-indigo-50/50 rounded-xl border border-indigo-100 text-xs text-slate-700 leading-relaxed">
              <MarkdownRenderer content={assessment.instructions} className="!text-xs leading-relaxed" />
            </div>
          </div>
        )}

        {/* Action Button */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
          <div className="text-xs text-slate-500 text-center sm:text-left">
            {isLimitReached ? (
              <span className="text-rose-600 font-bold">Maximum attempts reached for this assessment.</span>
            ) : (
              <span>Ready to begin? Your timer will start once launched.</span>
            )}
          </div>
          <button
            onClick={handleStartAttempt}
            disabled={starting || isLimitReached}
            className="w-full sm:w-auto px-6 sm:px-8 py-3 bg-secondary hover:bg-primary disabled:opacity-50 text-white rounded-xl font-extrabold text-xs sm:text-sm transition-all shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 shrink-0"
          >
            {starting ? <Loader2 className="animate-spin" size={18} /> : <Play size={18} />}
            Start Practice Attempt
          </button>
        </div>
      </div>

      {/* History Table */}
      {history && history.length > 0 && (
        <div className="space-y-3 sm:space-y-4">
          <h3 className="text-base sm:text-lg font-black text-primary px-1">Your Previous Attempts</h3>
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-100 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[500px]">
                <thead>
                  <tr className="bg-slate-50 text-[10px] sm:text-[11px] font-extrabold uppercase text-slate-500 border-b border-slate-100">
                    <th className="py-3 px-4 sm:py-3.5 sm:px-6">Attempt #</th>
                    <th className="py-3 px-4 sm:py-3.5 sm:px-6">Date</th>
                    <th className="py-3 px-4 sm:py-3.5 sm:px-6">Score</th>
                    <th className="py-3 px-4 sm:py-3.5 sm:px-6">Result</th>
                    <th className="py-3 px-4 sm:py-3.5 sm:px-6 text-right">View</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
                  {history.map((h: any) => (
                    <tr key={h.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3 px-4 sm:py-4 sm:px-6 font-bold whitespace-nowrap">#{h.attempt_number}</td>
                      <td className="py-3 px-4 sm:py-4 sm:px-6 text-slate-500 whitespace-nowrap">{new Date(h.created_at).toLocaleDateString()}</td>
                      <td className="py-3 px-4 sm:py-4 sm:px-6 font-extrabold text-indigo-600 whitespace-nowrap">{h.score !== null ? `${Math.round(h.score)}%` : 'In Progress'}</td>
                      <td className="py-3 px-4 sm:py-4 sm:px-6 whitespace-nowrap">
                        {h.status === 'in_progress' ? (
                          <span className="px-2.5 py-1 bg-amber-50 text-amber-600 rounded-md text-[10px] sm:text-[11px]">In Progress</span>
                        ) : h.passed ? (
                          <span className="px-2.5 py-1 bg-emerald-50 text-emerald-600 rounded-md text-[10px] sm:text-[11px] font-bold">Passed</span>
                        ) : (
                          <span className="px-2.5 py-1 bg-rose-50 text-rose-600 rounded-md text-[10px] sm:text-[11px] font-bold">Failed</span>
                        )}
                      </td>
                      <td className="py-3 px-4 sm:py-4 sm:px-6 text-right whitespace-nowrap">
                        <Link
                          href={h.status === 'in_progress' ? `/candidate/interview-prep/attempt/${h.id}` : `/candidate/interview-prep/attempt/${h.id}/results`}
                          className="text-indigo-600 font-extrabold hover:underline"
                        >
                          {h.status === 'in_progress' ? 'Resume' : 'Results'} &rarr;
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
