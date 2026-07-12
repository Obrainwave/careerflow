'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { employerApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, ChevronLeft, CheckCircle2, XCircle, Clock, Save, User, Settings, ShieldAlert, FileText } from 'lucide-react';
import MarkdownRenderer from '@/app/components/MarkdownRenderer';
import Link from 'next/link';

export default function AttemptDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const attemptId = Number(params.id);

  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState<any>(null);
  const [gradingState, setGradingState] = useState<Record<number, { score: number; is_correct: boolean; saving: boolean }>>({});

  useEffect(() => {
    fetchAttempt();
  }, [attemptId]);

  const fetchAttempt = async () => {
    setLoading(true);
    try {
      const res = await employerApi.getAttemptReview(attemptId);
      const data = res.data || res;
      setAttempt(data);

      // Initialize grading state for answers that need manual grading or have been graded manually
      const initialGradingState: Record<number, any> = {};
      data.answers?.forEach((ans: any) => {
        if (['essay', 'coding'].includes(ans.question.type)) {
          initialGradingState[ans.id] = {
            score: ans.score || 0,
            is_correct: ans.is_correct === true,
            saving: false
          };
        }
      });
      setGradingState(initialGradingState);
    } catch (error: any) {
      toast.error('Failed to load attempt details');
    } finally {
      setLoading(false);
    }
  };

  const handleGradeUpdate = async (answerId: number) => {
    const gradeData = gradingState[answerId];
    if (!gradeData) return;

    setGradingState(prev => ({ ...prev, [answerId]: { ...prev[answerId], saving: true } }));

    try {
      const res = await employerApi.gradeAttemptAnswer(attemptId, answerId, {
        is_correct: gradeData.is_correct,
        score_awarded: Number(gradeData.score)
      });
      toast.success('Answer graded successfully');
      setAttempt(res.data || res); // Attempt is returned with updated scores
    } catch (error: any) {
      toast.error(error.message || 'Failed to grade answer');
    } finally {
      setGradingState(prev => ({ ...prev, [answerId]: { ...prev[answerId], saving: false } }));
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin text-blue-600" size={32} /></div>;
  }

  if (!attempt) {
    return <div className="text-center py-12 text-slate-500 font-bold">Attempt not found.</div>;
  }

  const candidate = attempt.application?.user;
  const job = attempt.application?.job_posting || attempt.application?.job; // It was eager loaded as `application.job` in one method, `application.jobPosting` in another. Let's safely access.
  const assessment = attempt.assessment;
  const needsGrading = attempt.grading_metadata?.requires_manual_grading && attempt.status === 'submitted';
  const passMark = assessment?.pass_score || 50;
  const hasPassed = Number(attempt.score || 0) >= passMark;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div>
        <button onClick={() => router.back()} className="flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-slate-900 mb-6 transition-colors">
          <ChevronLeft size={16} /> Back to Results
        </button>
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-primary">Assessment Review</h1>
            <div className="flex flex-col gap-2 mt-2">
              <div className="flex flex-start items-center gap-2 text-slate-600 font-semibold">
                <User size={16} />
                <span>{candidate?.name || 'Unknown Candidate'}</span>
              </div>
              <div className='flex flex-start items-center gap-2'>
                {job?.pipeline_id && assessment?.pipeline_stage_id && (
                  <Link
                    href={`/company/pipelines/${job.pipeline_id}/assessments/${assessment.pipeline_stage_id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 border border-blue-600 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg text-xs font-bold transition-colors"
                  >
                    <Settings size={14} />
                    Configure Assessment
                  </Link>
                )}
                {job?.id && attempt?.assessment?.proctoring_mode && attempt.assessment.proctoring_mode !== 'disabled' && (
                  <Link
                    href={`/company/jobs/${job.id}/proctoring/monitor/${attemptId}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 border border-purple-600 bg-purple-50 text-purple-600 hover:bg-purple-100 rounded-lg text-xs font-bold transition-colors"
                  >
                    <ShieldAlert size={14} />
                    Proctoring Monitor
                  </Link>
                )}
                {attempt?.application_id && (
                  <Link
                    href={`/company/applications/${attempt.application_id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 border border-emerald-600 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-lg text-xs font-bold transition-colors"
                  >
                    <FileText size={14} />
                    Candidate Details
                  </Link>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white px-6 py-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-6">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total Score</p>
              <p className="text-2xl font-black text-slate-800">{Number(attempt.score || 0).toFixed(1)}%</p>
            </div>
            <div className="w-px h-10 bg-slate-100" />
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Status</p>
              {needsGrading ? (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-600 border border-amber-100 text-xs font-bold">
                  <Clock size={14} /> Needs Grading
                </div>
              ) : hasPassed ? (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100 text-xs font-bold">
                  <CheckCircle2 size={14} /> Passed
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 border border-rose-100 text-xs font-bold">
                  <XCircle size={14} /> Failed
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {attempt.answers?.map((ans: any, idx: number) => {
          const q = ans.question;
          const isManualGrading = ['essay', 'coding'].includes(q.type);

          return (
            <div key={ans.id} className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-50 bg-slate-50/50 flex justify-between items-start gap-4">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 block">
                    Question {idx + 1} • {q.type.replace('_', ' ')}
                  </span>
                  <div className="font-bold text-slate-800">
                    <MarkdownRenderer content={q.prompt || q.question || ''} />
                  </div>
                </div>
                <div className="text-right whitespace-nowrap">
                  <div className="text-sm font-black text-slate-800">{ans.score} / {q.score} pts</div>
                  {!isManualGrading && (
                    <div className="mt-1">
                      {ans.is_correct ? (
                        <span className="text-xs font-bold text-emerald-600 flex items-center justify-end gap-1"><CheckCircle2 size={12} /> Correct</span>
                      ) : (
                        <span className="text-xs font-bold text-rose-600 flex items-center justify-end gap-1"><XCircle size={12} /> Incorrect</span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-2">Candidate's Answer</h4>
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-sm font-medium text-slate-700 whitespace-pre-wrap font-mono">
                    {ans.answer === null || ans.answer === undefined || ans.answer === '' ? (
                      <span className="text-slate-400 italic">No answer provided</span>
                    ) : Array.isArray(ans.answer) ? (
                      ans.answer.join(', ')
                    ) : (
                      String(ans.answer)
                    )}
                  </div>
                </div>

                {!isManualGrading && q.correct_answer && (
                  <div>
                    <h4 className="text-xs font-black text-emerald-600 uppercase tracking-widest mb-2">Correct Answer</h4>
                    <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-100 text-sm font-medium text-emerald-800 whitespace-pre-wrap font-mono">
                      {Array.isArray(q.correct_answer) ? q.correct_answer.join(', ') : String(q.correct_answer)}
                    </div>
                  </div>
                )}

                {isManualGrading && gradingState[ans.id] && (
                  <div className="pt-4 border-t border-slate-100">
                    <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest mb-4">Manual Grading</h4>
                    <div className="flex flex-col sm:flex-row gap-4 items-end">
                      <div className="flex-1">
                        <label className="text-xs font-bold text-slate-500 mb-1 block">Score Awarded (Max: {q.score})</label>
                        <input
                          type="number"
                          min="0"
                          max={q.score}
                          step="0.5"
                          value={gradingState[ans.id].score}
                          onChange={(e) => setGradingState(prev => ({
                            ...prev,
                            [ans.id]: { ...prev[ans.id], score: Number(e.target.value) }
                          }))}
                          className="w-full h-11 px-4 rounded-xl border-2 border-slate-200 outline-none focus:border-blue-600 bg-white font-bold text-sm"
                        />
                      </div>
                      <div className="flex-1">
                        <label className="text-xs font-bold text-slate-500 mb-1 block">Mark as</label>
                        <select
                          value={gradingState[ans.id].is_correct ? 'true' : 'false'}
                          onChange={(e) => setGradingState(prev => ({
                            ...prev,
                            [ans.id]: { ...prev[ans.id], is_correct: e.target.value === 'true' }
                          }))}
                          className="w-full h-11 px-4 rounded-xl border-2 border-slate-200 outline-none focus:border-blue-600 bg-white font-bold text-sm"
                        >
                          <option value="true">Correct / Passed</option>
                          <option value="false">Incorrect / Failed</option>
                        </select>
                      </div>
                      <button
                        onClick={() => handleGradeUpdate(ans.id)}
                        disabled={gradingState[ans.id].saving}
                        className="h-11 px-4 bg-primary hover:bg-secondary text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50 w-full sm:w-auto"
                      >
                        {gradingState[ans.id].saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                        Save Grade
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
