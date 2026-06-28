'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { candidateApi } from '@/lib/api';
import toast from 'react-hot-toast';
import {
  Loader2, Award, CheckCircle2, XCircle, ArrowLeft, RotateCcw,
  FileText, Check, X, HelpCircle, ShieldCheck, ChevronDown, ChevronUp
} from 'lucide-react';
import MarkdownRenderer from '@/app/components/MarkdownRenderer';

export default function CandidatePrepAttemptResultsPage() {
  const params = useParams();
  const router = useRouter();
  const attemptId = params.attemptId as string;

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [expandedQuestions, setExpandedQuestions] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (attemptId) fetchResults();
  }, [attemptId]);

  const fetchResults = async () => {
    try {
      setLoading(true);
      const res = await candidateApi.getPrepAttempt(parseInt(attemptId));
      setData(res);
    } catch (error) {
      toast.error('Failed to load assessment results');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[70vh]">
        <Loader2 className="animate-spin text-secondary" size={44} />
      </div>
    );
  }

  if (!data || !data.summary_metrics) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-800">Results Unavailable</h2>
        <Link href="/candidate/interview-prep" className="inline-block text-secondary font-bold hover:underline">
          &larr; Return to Interview Prep Hub
        </Link>
      </div>
    );
  }

  const { summary_metrics, answers, assessment } = data;
  const isPassed = summary_metrics.passed;

  return (
    <div className="max-w-7xl mx-auto px-0 md:px-4 py-0 md:py-2 space-y-5 sm:space-y-6">
      {/* Navigation */}
      <Link href="/candidate/interview-prep" className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-secondary transition-colors">
        <ArrowLeft size={16} /> Back to Interview Prep Hub
      </Link>

      {/* Main Score & Pass/Fail Header Card */}
      <div className={`rounded-2xl md:rounded-3xl border px-4 sm:px-6 md:px-8 py-6 sm:py-8 shadow-xl text-center space-y-4 sm:space-y-6 relative overflow-hidden ${isPassed ? 'bg-gradient-to-br from-emerald-900 via-teal-900 to-blue-600 text-white border-emerald-500/30' : 'bg-gradient-to-br from-rose-950 via-primary to-blue-600 text-white border-rose-500/30'}`}>
        <div className="inline-flex items-center gap-2 px-3.5 py-1 sm:px-4 sm:py-1.5 rounded-full bg-white/10 backdrop-blur-md text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-white/90 border border-white/20">
          Assessment Completed
        </div>

        <div className="space-y-2">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/15 backdrop-blur-md flex items-center justify-center mx-auto text-white shadow-inner">
            {isPassed ? <CheckCircle2 className="w-9 h-9 sm:w-12 sm:h-12 text-emerald-400" /> : <XCircle className="w-9 h-9 sm:w-12 sm:h-12 text-rose-400" />}
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight">
            {Math.round(summary_metrics.score)}%
          </h1>
          <p className="text-base sm:text-lg font-extrabold tracking-wide uppercase">
            {isPassed ? <span className="text-emerald-400">Passed Assessment</span> : <span className="text-rose-400">Needs Practice (Failed)</span>}
          </p>
        </div>

        <p className="text-[11px] sm:text-xs text-white/70 max-w-md mx-auto leading-relaxed">
          Passing threshold: {summary_metrics.pass_score}%. Re-attempt practice assessments anytime to refine your mastery.
        </p>
      </div>

      {/* Required Summary Metrics Grid */}
      <div className="space-y-3 sm:space-y-4">
        <h3 className="text-sm sm:text-base font-black text-primary px-1">Performance Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-4">
          {/* Metric 1: Attempted & Unattempted */}
          <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-100 shadow-xs space-y-1 min-w-0">
            <span className="text-[9px] sm:text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block truncate">Attempted / Unattempted</span>
            <div className="text-base sm:text-lg font-black text-slate-900 truncate">
              <span className="text-indigo-600">{summary_metrics.attempted_questions}</span> / <span className="text-slate-400">{summary_metrics.unattempted_questions}</span>
            </div>
            <span className="text-[10px] sm:text-[11px] text-slate-500 font-medium block truncate">Out of {summary_metrics.total_questions} Questions</span>
          </div>

          {/* Metric 2: Correct & Incorrect */}
          <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-100 shadow-xs space-y-1 min-w-0">
            <span className="text-[9px] sm:text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block truncate">Correct / Incorrect</span>
            <div className="text-base sm:text-lg font-black text-slate-900 truncate">
              <span className="text-emerald-600">{summary_metrics.correct_questions}</span> / <span className="text-rose-500">{summary_metrics.incorrect_questions}</span>
            </div>
            <span className="text-[10px] sm:text-[11px] text-slate-500 font-medium block truncate">Graded Answers</span>
          </div>

          {/* Metric 3: Attempts Used */}
          <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-100 shadow-xs space-y-1 min-w-0">
            <span className="text-[9px] sm:text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block truncate">Attempts Used</span>
            <div className="text-base sm:text-lg font-black text-purple-600 truncate">
              {summary_metrics.attempts_used}
            </div>
            <span className="text-[10px] sm:text-[11px] text-slate-500 font-medium block truncate">Total attempts logged</span>
          </div>

          {/* Metric 4: Remaining Attempts */}
          <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-100 shadow-xs space-y-1 min-w-0">
            <span className="text-[9px] sm:text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block truncate">Remaining Attempts</span>
            <div className="text-base sm:text-lg font-black text-slate-900 truncate">
              {summary_metrics.remaining_attempts}
            </div>
            <span className="text-[10px] sm:text-[11px] text-slate-500 font-medium block truncate">Allowed by admin</span>
          </div>
        </div>
      </div>

      {/* Question-Level Review (If Enabled by Admin) */}
      {summary_metrics.show_detailed_results ? (
        <div className="space-y-4 pt-2 sm:pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-black text-primary">Question Review & Explanations</h3>
              <span className="text-[10px] sm:text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full border border-emerald-100">Detailed Feedback Active</span>
            </div>
            {answers && answers.length > 0 && (
              <div className="flex items-center gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    const allMap: Record<number, boolean> = {};
                    answers.forEach((rec: any) => { allMap[rec.id] = true; });
                    setExpandedQuestions(allMap);
                  }}
                  className="text-secondary hover:underline cursor-pointer"
                >
                  Expand All
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => setExpandedQuestions({})}
                  className="text-slate-500 hover:underline cursor-pointer"
                >
                  Collapse All
                </button>
              </div>
            )}
          </div>

          <div className="space-y-1">
            {answers.map((record: any, idx: number) => {
              const q = record.question;
              const isCorrect = record.is_correct;
              const isOpen = !!expandedQuestions[record.id];

              return (
                <div key={record.id} className="bg-white rounded-xl md:rounded-2xl border border-slate-100 shadow-xs overflow-hidden transition-all">
                  {/* Accordion Header */}
                  <button
                    type="button"
                    onClick={() => setExpandedQuestions(prev => ({ ...prev, [record.id]: !prev[record.id] }))}
                    className="w-full text-left p-4 sm:p-5 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 sm:gap-3 flex-wrap min-w-0 flex-1">
                      <span className="text-xs font-black uppercase text-primary shrink-0">Question {idx + 1}</span>
                      <span className="text-[9px] sm:text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200/60 shrink-0">
                        Score: {q?.score ?? 1} {q?.score === 1 ? 'pt' : 'pts'}
                      </span>
                      <span className={`inline-flex items-center gap-1 text-[10px] sm:text-xs font-bold px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full shrink-0 ${isCorrect ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                        {isCorrect ? <Check size={13} /> : <X size={13} />}
                        {isCorrect ? `Correct (+${q?.score ?? 1} pts)` : `Incorrect (0 pts)`}
                      </span>
                    </div>
                    <div className="p-1 rounded-lg text-slate-400 hover:text-slate-600 shrink-0">
                      {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </div>
                  </button>

                  {/* Accordion Body */}
                  {isOpen && (
                    <div className="p-4 sm:p-6 pt-0 space-y-3 sm:space-y-4 border-t border-slate-100/80 mt-1 animate-in fade-in duration-200">
                      <div className="text-xs sm:text-sm font-bold text-slate-900 leading-relaxed pt-3">
                        <MarkdownRenderer content={q?.prompt || q?.question_text || q?.title || ''} className="!text-xs sm:!text-sm !font-bold" />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3 pt-1 text-xs">
                        <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                          <span className="font-extrabold text-slate-500 block uppercase text-[9px] sm:text-[10px]">Your Answer</span>
                          <div className="font-bold text-slate-800 break-words">
                            <MarkdownRenderer
                              content={
                                record.answer === null || record.answer === undefined || record.answer === ''
                                  ? '(No Answer)'
                                  : Array.isArray(record.answer)
                                    ? record.answer.join(', ')
                                    : String(record.answer)
                              }
                              className="!text-xs !font-bold"
                            />
                          </div>
                        </div>

                        <div className="p-3 bg-indigo-50/60 rounded-xl space-y-1">
                          <span className="font-extrabold text-indigo-600 block uppercase text-[9px] sm:text-[10px]">Correct Answer</span>
                          <div className="font-bold text-indigo-950 break-words">
                            <MarkdownRenderer
                              content={
                                q?.correct_answer === null || q?.correct_answer === undefined || q?.correct_answer === ''
                                  ? 'N/A'
                                  : Array.isArray(q?.correct_answer)
                                    ? q?.correct_answer.join(', ')
                                    : String(q?.correct_answer)
                              }
                              className="!text-xs !font-bold !text-indigo-950"
                            />
                          </div>
                        </div>
                      </div>

                      {q?.explanation && (
                        <div className="p-3.5 sm:p-4 bg-amber-50/70 rounded-xl border border-amber-200/60 text-xs text-amber-950 space-y-1">
                          <strong className="font-black block text-amber-900 text-[11px] sm:text-xs">Explanation:</strong>
                          <MarkdownRenderer content={q.explanation} className="!text-xs leading-relaxed break-words" />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Detailed Results Disabled Notice */
        <div className="p-5 sm:p-6 bg-slate-100 rounded-2xl sm:rounded-3xl border border-slate-200 text-center space-y-2">
          <ShieldCheck size={28} className="mx-auto text-slate-400" />
          <h4 className="text-xs sm:text-sm font-bold text-slate-800">Question Review Disabled</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Question-level answer review and explanations are disabled by the administrator to protect assessment integrity.
          </p>
        </div>
      )}

      {/* Action Navigation Footer */}
      <div className="pt-4 sm:pt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 border-t border-slate-100">
        <Link
          href={`/candidate/interview-prep/${assessment.id}`}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs rounded-xl transition-all w-full sm:w-auto"
        >
          <RotateCcw size={14} /> Practice Again
        </Link>
        <Link
          href="/candidate/interview-prep"
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl transition-all shadow-md w-full sm:w-auto"
        >
          Return to Prep Hub &rarr;
        </Link>
      </div>
    </div>
  );
}
