'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { candidateApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, ChevronRight, ChevronLeft, Clock, Save, User, Check, Volume2, ShieldAlert, CheckCircle, CircleCheck, AlertTriangle, LayoutGrid, X } from 'lucide-react';
import Link from 'next/link';
import MarkdownRenderer from '@/app/components/MarkdownRenderer';
import { DraggableCalculator } from '@/app/candidate/components/DraggableCalculator';
import { DraggableDictionary } from '@/app/candidate/components/DraggableDictionary';
import { DraggableReportError } from '@/app/candidate/components/DraggableReportError';

export default function CandidatePrepAttemptPlayerPage() {
  const params = useParams();
  const router = useRouter();
  const attemptId = Number(params.attemptId);

  const [attempt, setAttempt] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [answers, setAnswers] = useState<Record<number, any>>({});
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [user, setUser] = useState<any>(null);

  const [showCalculator, setShowCalculator] = useState(false);
  const [showDictionary, setShowDictionary] = useState(false);
  const [showReportError, setShowReportError] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showQuestionMapDrawer, setShowQuestionMapDrawer] = useState(false);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  useEffect(() => {
    if (attemptId) fetchAttempt();
  }, [attemptId]);

  const fetchAttempt = async () => {
    try {
      setLoading(true);
      const res = await candidateApi.getPrepAttempt(attemptId);

      if (res.status !== 'in_progress') {
        router.replace(`/candidate/interview-prep/attempt/${attemptId}/results`);
        return;
      }

      setAttempt(res);

      // Map existing answers
      const initialMap: Record<number, any> = {};
      if (res.answers) {
        res.answers.forEach((ans: any) => {
          initialMap[ans.question_id] = ans.answer;
        });
      }
      setAnswers(initialMap);

      // Timer calculation
      if (res.expires_at) {
        const diff = Math.floor((new Date(res.expires_at).getTime() - new Date().getTime()) / 1000);
        setTimeLeft(diff > 0 ? diff : 0);
      }
    } catch (error) {
      toast.error('Failed to load practice attempt');
    } finally {
      setLoading(false);
    }
  };

  // Timer Countdown
  useEffect(() => {
    if (timeLeft === null || timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev !== null && prev <= 1) {
          clearInterval(timer);
          handleAutoSubmit();
          return 0;
        }
        return prev !== null ? prev - 1 : 0;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  const handleAutoSubmit = () => {
    toast.error('Time limit reached! Submitting answers...');
    executeSubmit();
  };

  const handleAnswerChange = async (questionId: number, value: any) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    try {
      await candidateApi.savePrepAnswer(attemptId, questionId, value);
    } catch (e) {
      // silent fail auto-save retry
    }
  };

  const toggleMultiSelect = (questionId: number, option: string) => {
    const currentArr: string[] = Array.isArray(answers[questionId]) ? answers[questionId] : [];
    const updated = currentArr.includes(option)
      ? currentArr.filter((item) => item !== option)
      : [...currentArr, option];
    handleAnswerChange(questionId, updated);
  };

  const executeSubmit = async () => {
    try {
      setSubmitting(true);
      await candidateApi.submitPrepAttempt(attemptId, answers);
      toast.success('Practice assessment submitted!');
      router.replace(`/candidate/interview-prep/attempt/${attemptId}/results`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to submit practice assessment');
      setSubmitting(false);
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (loading) {
    return (
      <div className="h-screen bg-[#F8FAFC] flex flex-col items-center justify-center">
        <Loader2 className="animate-spin text-secondary mb-4" size={40} />
        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest animate-pulse">Loading practice attempt...</p>
      </div>
    );
  }

  if (!attempt || !attempt.answers || attempt.answers.length === 0) {
    return (
      <div className="h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white p-8 rounded-3xl shadow-sm text-center border border-slate-100 space-y-4">
          <h2 className="text-xl font-black text-slate-800">Attempt Data Unavailable</h2>
          <p className="text-slate-500 text-sm font-medium">We could not retrieve the question data for this practice attempt.</p>
          <button onClick={() => router.push('/candidate/interview-prep')} className="px-6 py-2.5 bg-secondary text-white rounded-xl font-bold text-xs hover:bg-secondary/90 transition-all w-full">
            Return to Prep Hub
          </button>
        </div>
      </div>
    );
  }

  const questions = attempt.answers.map((a: any) => a.question);
  const currentQ = questions[currentQuestionIdx];
  const isLast = currentQuestionIdx === questions.length - 1;

  const attemptedCount = Object.keys(answers).filter((k) => {
    const val = answers[Number(k)];
    return val !== null && val !== undefined && val !== '' && (!Array.isArray(val) || val.length > 0);
  }).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] animate-in fade-in duration-500">
      {/* Custom Header matching application assessment design */}
      <div className="h-16 bg-primary flex items-center justify-between px-4 md:px-8 text-white shrink-0 shadow-md sticky top-0 z-50">
        <div className="hidden md:flex items-center gap-4 text-sm font-medium text-[#b5a6c9]">
          <button onClick={() => router.push('/candidate/interview-prep')} className="hover:text-white transition-colors tracking-wide cursor-pointer">Exit Practice</button>
          <span className="text-[#6c5196]">|</span>
          {attempt?.assessment?.allow_calculator && (
            <>
              <button onClick={() => setShowCalculator(true)} className="hover:text-white transition-colors tracking-wide cursor-pointer">Calculator</button>
              <span className="text-[#6c5196]">|</span>
            </>
          )}
          <button onClick={() => setShowReportError(true)} className="hover:text-white transition-colors tracking-wide cursor-pointer">Report Error</button>
          {attempt?.assessment?.allow_dictionary && (
            <>
              <span className="text-[#6c5196]">|</span>
              <button onClick={() => setShowDictionary(true)} className="hover:text-white transition-colors tracking-wide cursor-pointer">Dictionary</button>
            </>
          )}
        </div>
        <div className="flex md:hidden items-center text-sm font-medium text-[#b5a6c9]">
          <button onClick={() => router.push('/candidate/interview-prep')} className="hover:text-white transition-colors cursor-pointer">Exit</button>
        </div>

        <div className="flex items-center gap-4 md:gap-6">
          <div className="hidden md:flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-sm">
              {user?.name?.charAt(0) || <User size={16} />}
            </div>
            <span className="text-sm font-medium text-white">{user?.name || 'Candidate'}</span>
          </div>

          <button
            onClick={() => setShowSubmitModal(true)}
            disabled={submitting}
            className="flex items-center justify-center gap-2 px-4 py-1.5 bg-white text-accent font-bold rounded-lg hover:bg-slate-50 transition-colors text-sm min-w-[100px]"
          >
            {submitting ? <Loader2 size={16} className="animate-spin text-accent" /> : <Check size={16} strokeWidth={3} className="text-accent" />}
            Submit
          </button>

          {timeLeft !== null && (
            <div className={`flex items-center justify-center w-12 h-12 rounded-full border-[3px] font-black text-sm tracking-tighter ${timeLeft < 300 ? 'border-red-500 text-red-100 bg-red-500/20 animate-pulse' : 'border-white text-white'}`}>
              {formatTime(timeLeft)}
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto p-4 md:px-8 md:py-4 flex flex-col md:flex-row gap-6 md:gap-8">
        {/* Left Sidebar: Question Map (Desktop) */}
        <div className="hidden md:block w-[360px] max-h-[600px] overflow-auto shrink-0 bg-white rounded-xl border border-slate-200 shadow-sm p-6 h-fit order-1">
          <div className="text-sm font-medium text-slate-600 mb-6 tracking-wide">
            Attempted {attemptedCount}/{questions.length}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {questions.map((q: any, idx: number) => {
              const isCurrent = currentQuestionIdx === idx;
              const val = answers[q.id];
              const isAnswered = val !== null && val !== undefined && val !== '' && (!Array.isArray(val) || val.length > 0);

              let bgClass = 'bg-slate-100 text-slate-600 hover:bg-slate-200';
              if (isCurrent) {
                bgClass = 'bg-secondary text-white shadow-md border border-secondary';
              } else if (isAnswered) {
                bgClass = 'bg-accent/10 text-accent border border-accent';
              }

              return (
                <button
                  key={q.id}
                  onClick={() => setCurrentQuestionIdx(idx)}
                  className={`w-10 h-10 aspect-square rounded flex items-center justify-center text-sm font-bold transition-all ${bgClass}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Content: Active Question */}
        <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col order-1 md:order-2 max-h-[600px]">
          {/* Mobile Tools Bar */}
          <div className="flex md:hidden items-center justify-between px-3 sm:px-4 py-2.5 border-b border-slate-100 bg-slate-50 text-[11px] sm:text-[12px] font-bold text-slate-500 rounded-t-xl uppercase tracking-wider gap-2">
            <button
              onClick={() => setShowQuestionMapDrawer(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-primary font-extrabold text-xs capitalize tracking-normal shadow-xs cursor-pointer shrink-0"
            >
              <LayoutGrid size={14} className="text-secondary" /> Attempted ({attemptedCount}/{questions.length})
            </button>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {attempt?.assessment?.allow_calculator && (
                <>
                  <button onClick={() => setShowCalculator(true)} className="text-primary hover:text-slate-800 transition-colors cursor-pointer">Calc</button>
                  <span>|</span>
                </>
              )}
              {attempt?.assessment?.allow_dictionary && (
                <>
                  <button onClick={() => setShowDictionary(true)} className="text-secondary hover:text-slate-800 transition-colors cursor-pointer">Dict</button>
                  <span>|</span>
                </>
              )}
              <button onClick={() => setShowReportError(true)} className="text-red-500 hover:text-red-700 transition-colors cursor-pointer">Report</button>
            </div>
          </div>

          {/* Card Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <h2 className="text-sm font-medium text-slate-500 tracking-wide">
              Question {currentQuestionIdx + 1}/{questions.length}
            </h2>
            <button className="text-slate-400 hover:text-slate-600 transition-colors">
              <Volume2 size={20} className="fill-slate-500 text-slate-500" />
            </button>
          </div>

          {/* Card Body */}
          <div className="flex-1 p-6 md:p-8 max-h-[400px] overflow-auto">
            <MarkdownRenderer content={currentQ?.prompt || currentQ?.question_text || currentQ?.title || ''} className="!text-lg !font-medium !text-slate-800 mb-6" />

            <div className="space-y-3">
              {(currentQ?.type === 'mcq' || currentQ?.type === 'multiple_choice') && (currentQ?.options || []).map((opt: string, i: number) => {
                const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
                const isChecked = answers[currentQ.id] === opt;
                return (
                  <label
                    key={i}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-all ${isChecked
                      ? 'border-slate-300 bg-slate-50/50'
                      : 'border-slate-200 hover:border-slate-300'
                      }`}
                  >
                    <input
                      type="radio"
                      name={`q-${currentQ.id}`}
                      checked={isChecked}
                      onChange={() => handleAnswerChange(currentQ.id, opt)}
                      className="w-4 h-4 accent-secondary"
                    />
                    <div className="flex items-center">
                      <span className="font-medium text-slate-700 mr-3">{letters[i] || ''}.</span>
                      <MarkdownRenderer content={opt} className="!text-sm !text-slate-700" />
                    </div>
                  </label>
                );
              })}

              {(currentQ?.type === 'multiselect' || currentQ?.type === 'multiple_select') && (currentQ?.options || []).map((opt: string, i: number) => {
                const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
                const isChecked = Array.isArray(answers[currentQ.id]) && answers[currentQ.id].includes(opt);
                return (
                  <label
                    key={i}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-all ${isChecked
                      ? 'border-slate-300 bg-slate-50/50'
                      : 'border-slate-200 hover:border-slate-300'
                      }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleMultiSelect(currentQ.id, opt)}
                      className="w-4 h-4 accent-secondary rounded"
                    />
                    <div className="flex items-center">
                      <span className="font-medium text-slate-700 mr-3">{letters[i] || ''}.</span>
                      <MarkdownRenderer content={opt} className="!text-sm !text-slate-700" />
                    </div>
                  </label>
                );
              })}

              {currentQ?.type === 'true_false' && ['True', 'False'].map((opt) => (
                <label
                  key={opt}
                  className={`flex items-center gap-4 p-4 rounded-xl border cursor-pointer transition-all ${answers[currentQ.id] === opt
                    ? 'border-slate-300 bg-slate-50/50'
                    : 'border-slate-200 hover:border-slate-300'
                    }`}
                >
                  <input
                    type="radio"
                    name={`q-${currentQ.id}`}
                    checked={answers[currentQ.id] === opt}
                    onChange={() => handleAnswerChange(currentQ.id, opt)}
                    className="w-4 h-4 accent-secondary"
                  />
                  <span className="font-medium text-slate-700 capitalize">{opt}</span>
                </label>
              ))}

              {currentQ?.type === 'essay' && (
                <textarea
                  value={answers[currentQ.id] || ''}
                  onChange={(e) => handleAnswerChange(currentQ.id, e.target.value)}
                  placeholder="Type your practice response here..."
                  className="w-full p-4 rounded-xl border border-slate-200 focus:border-slate-400 focus:ring-1 focus:ring-slate-400 outline-none min-h-[200px] text-slate-700 resize-y transition-all"
                />
              )}
            </div>
          </div>

          {/* Card Footer Navigation */}
          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 rounded-b-xl flex items-center justify-between">
            <button
              onClick={() => setCurrentQuestionIdx((prev) => Math.max(0, prev - 1))}
              disabled={currentQuestionIdx === 0}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-xs"
            >
              <ChevronLeft size={16} /> Previous
            </button>

            {isLast ? (
              <button
                onClick={() => setShowSubmitModal(true)}
                className="flex items-center gap-2 px-6 py-2 bg-secondary text-white rounded-lg text-sm font-medium hover:bg-secondary/90 transition-colors shadow-xs"
              >
                Submit <Check size={16} />
              </button>
            ) : (
              <button
                onClick={() => setCurrentQuestionIdx((prev) => Math.min(questions.length - 1, prev + 1))}
                className="flex items-center gap-2 px-6 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors shadow-xs"
              >
                Next <ChevronRight size={16} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tools Modals */}
      <DraggableCalculator isOpen={showCalculator} onClose={() => setShowCalculator(false)} />
      <DraggableDictionary isOpen={showDictionary} onClose={() => setShowDictionary(false)} />
      {attempt && currentQ && (
        <DraggableReportError
          isOpen={showReportError}
          onClose={() => setShowReportError(false)}
          assessmentId={attempt.assessment_id}
          currentQuestionId={currentQ.id}
          questionNumber={currentQuestionIdx + 1}
        />
      )}

      {/* Submit Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 md:p-8 space-y-3 shadow-2xl border border-slate-100 text-center">
            <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto">
              <AlertTriangle size={32} />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-black text-primary">Submit Practice Assessment?</h3>
              <p className="text-xs text-slate-500">
                Are you sure you want to submit your answers? You will immediately receive your summary score and detailed performance metrics.
              </p>
            </div>
            <div className="flex flex-col md:flex-row items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setShowSubmitModal(false)}
                className="w-full px-5 py-2.5 rounded-xl font-bold text-xs text-green-600 bg-green-100 hover:bg-green-200"
              >
                Continue Answering
              </button>
              <button
                onClick={executeSubmit}
                disabled={submitting}
                className="w-full px-6 py-2.5 bg-secondary hover:bg-primary text-white rounded-xl font-bold text-xs shadow-md flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="animate-spin" size={16} />} Yes, Submit Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Question Map Drawer */}
      {showQuestionMapDrawer && (
        <div className="fixed inset-0 z-50 md:hidden flex flex-col justify-end bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="fixed inset-0" onClick={() => setShowQuestionMapDrawer(false)} />
          <div className="relative bg-white rounded-t-3xl p-6 shadow-2xl max-h-[80vh] overflow-y-auto z-10 space-y-4">
            <div className="w-12 h-1 bg-slate-200 rounded-full mx-auto mb-2" />
            <div className="flex items-center justify-between mb-4">
              <div className="text-base font-bold text-primary">
                Attempted ({attemptedCount}/{questions.length})
              </div>
              <button
                onClick={() => setShowQuestionMapDrawer(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>
            <div className="grid grid-cols-5 gap-2.5 pt-2">
              {questions.map((q: any, idx: number) => {
                const isCurrent = currentQuestionIdx === idx;
                const val = answers[q.id];
                const isAnswered = val !== null && val !== undefined && val !== '' && (!Array.isArray(val) || val.length > 0);

                let bgClass = 'bg-slate-100 text-slate-600 hover:bg-slate-200';
                if (isCurrent) {
                  bgClass = 'bg-secondary text-white shadow-md border border-secondary';
                } else if (isAnswered) {
                  bgClass = 'bg-accent/10 text-accent border border-accent';
                }

                return (
                  <button
                    key={q.id}
                    onClick={() => {
                      setCurrentQuestionIdx(idx);
                      setShowQuestionMapDrawer(false);
                    }}
                    className={`h-11 aspect-square rounded-xl flex items-center justify-center text-sm font-bold transition-all ${bgClass}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
