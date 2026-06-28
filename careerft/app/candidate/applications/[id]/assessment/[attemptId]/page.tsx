'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { candidateApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, ChevronRight, ChevronLeft, Clock, Save, Code as CodeIcon, User, Check, Volume2, ShieldAlert, CheckCircle, CircleCheck } from 'lucide-react';
import Link from 'next/link';
import MarkdownRenderer from '@/app/components/MarkdownRenderer';
import { DraggableCalculator } from '@/app/candidate/components/DraggableCalculator';
import { DraggableDictionary } from '@/app/candidate/components/DraggableDictionary';
import { DraggableReportError } from '@/app/candidate/components/DraggableReportError';
import { useProctoring } from '@/app/candidate/components/useProctoring';
import Editor from '@monaco-editor/react';

export default function CandidateQuizPage() {
  const params = useParams();
  const router = useRouter();
  const applicationId = Number(params.id);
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
  const [isAutoSubmit, setIsAutoSubmit] = useState(false);

  // Coding challenge states
  const [isRunningCode, setIsRunningCode] = useState(false);
  const [runOutput, setRunOutput] = useState<any>(null);
  const [selectedTestCaseId, setSelectedTestCaseId] = useState<number | null>(null);
  const [customInput, setCustomInput] = useState('');
  const [showOutputConsole, setShowOutputConsole] = useState(false);

  // Debounce timers for auto-saving individual answers
  const saveTimersRef = useRef<Record<number, NodeJS.Timeout>>({});

  const { permissionsGranted, proctoringActive, isCameraCovered, stopProctoring } = useProctoring(applicationId, attemptId, attempt);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    fetchAttempt();
  }, [attemptId]);

  useEffect(() => {
    if (timeLeft === null || timeLeft <= 0) return;
    
    const interval = setInterval(() => {
      setTimeLeft(prev => {
          if (prev && prev <= 1) {
          clearInterval(interval);
          handleOpenSubmitModal(true); // auto submit
          return 0;
        }
        return prev ? prev - 1 : 0;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timeLeft]);

  const fetchAttempt = async () => {
    try {
      setLoading(true);
      const data = await candidateApi.getAttempt(attemptId);
      setAttempt(data);
      
      // Initialize answers
      const initialAnswers: Record<number, any> = {};
      data.answers.forEach((ans: any) => {
        if (ans.answer !== null) {
           initialAnswers[ans.question_id] = ans.answer;
        }
      });
      setAnswers(initialAnswers);

      // Set timer
      if (data.expires_at && data.status === 'in_progress') {
        const expires = new Date(data.expires_at).getTime();
        const now = new Date().getTime();
        const remaining = Math.floor((expires - now) / 1000);
        if (remaining > 0) {
          setTimeLeft(remaining);
        } else {
          handleOpenSubmitModal(true); // already expired
        }
      }

    } catch (error) {
      toast.error('Failed to load assessment');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setRunOutput(null);
    setSelectedTestCaseId(null);
    setCustomInput('');
    setShowOutputConsole(false);
  }, [currentQuestionIdx]);

  const handleRunCode = async () => {
    if (isRunningCode) return;
    setIsRunningCode(true);
    setRunOutput(null);
    setShowOutputConsole(true);

    try {
      const code = answers[currentQ.id] ?? currentQ.starter_code ?? '';
      const response = await candidateApi.runCode(attemptId, {
        question_id: currentQ.id,
        code,
        language: currentQ.language || 'python',
        test_case_id: selectedTestCaseId || undefined,
        custom_input: selectedTestCaseId === null ? customInput : undefined
      });
      setRunOutput(response);
    } catch (error: any) {
      toast.error(error.message || 'Failed to execute code');
      setRunOutput({
        stderr: error.message || 'Connection to execution server failed.',
        exit_code: -1
      });
    } finally {
      setIsRunningCode(false);
    }
  };

  const handleAnswerChange = (questionId: number, value: any) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: value
    }));
    // Debounced auto-save: wait 1.5s after the candidate stops typing
    if (saveTimersRef.current[questionId]) clearTimeout(saveTimersRef.current[questionId]);
    saveTimersRef.current[questionId] = setTimeout(() => {
      candidateApi.saveAnswer(attemptId, questionId, value).catch(() => {});
    }, 1500);
  };

  const toggleMultiSelect = (questionId: number, option: string) => {
    setAnswers(prev => {
      const current = Array.isArray(prev[questionId]) ? prev[questionId] : [];
      const updated = current.includes(option)
        ? current.filter((o: string) => o !== option)
        : [...current, option];
      // Auto-save immediately for checkbox toggles (no typing debounce needed)
      if (saveTimersRef.current[questionId]) clearTimeout(saveTimersRef.current[questionId]);
      saveTimersRef.current[questionId] = setTimeout(() => {
        candidateApi.saveAnswer(attemptId, questionId, updated).catch(() => {});
      }, 300);
      return { ...prev, [questionId]: updated };
    });
  };

  const handleOpenSubmitModal = (autoSubmit = false) => {
    setIsAutoSubmit(autoSubmit);
    setShowSubmitModal(true);
    if (autoSubmit) {
      handleSubmit();
    }
  };

  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      // Stop camera/intervals immediately — before await so no race condition
      stopProctoring();
      const data = await candidateApi.submitAttempt(attemptId, answers);
      toast.success('Assessment submitted successfully!');
      setAttempt(data);
    } catch (error: any) {
      toast.error(error.message || 'Failed to submit assessment');
    } finally {
      setSubmitting(false);
      setShowSubmitModal(false);
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (loading) return <div className="flex justify-center items-center h-screen bg-[#F8FAFC]"><Loader2 className="animate-spin text-secondary" size={32} /></div>;
  if (!attempt) return <div className="text-center py-12 h-screen bg-[#F8FAFC]">Attempt not found.</div>;

  if (attempt.status === 'submitted' || attempt.status === 'graded') {
    const showSummary = attempt?.assessment?.show_result_summary;
    if (showSummary === true || showSummary === 1 || showSummary === '1' || showSummary === 'true') {
      const totalQuestions = attempt.answers.length;
      let attempted = 0;
      let correct = 0;
      let incorrect = 0;
      
      attempt.answers.forEach((a: any) => {
        if (a.answer !== null && a.answer !== '' && (!Array.isArray(a.answer) || a.answer.length > 0)) {
          attempted++;
        }
        if (a.is_correct === true) correct++;
        if (a.is_correct === false) incorrect++;
      });
      
      const notAttempted = totalQuestions - attempted;
      
      const needsGrading = attempt.grading_metadata?.requires_manual_grading && attempt.status === 'submitted';
      const passMark = attempt.assessment?.pass_score || 50;
      const hasPassed = Number(attempt.score || 0) >= passMark;
      const passedStr = needsGrading ? 'Pending Manual Grading' : hasPassed ? 'Passed' : 'Failed';
      const statusColor = needsGrading ? 'text-amber-500' : hasPassed ? 'text-emerald-600' : 'text-rose-600';
      
      const score = attempt.score !== null ? `${Number(attempt.score).toFixed(1)}%` : 'Pending';

      return (
        <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center px-6 py-3">
          <div className="max-w-lg w-full bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
            <h2 className="text-2xl font-black text-primary mb-6 text-center">Assessment Result</h2>
            
            <div className="space-y-4 mb-8">
              <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
                <span className="font-bold text-slate-500">Status</span>
                <span className={`font-black ${statusColor}`}>{passedStr}</span>
              </div>
              <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
                <span className="font-bold text-slate-500">Score</span>
                <span className="font-black text-slate-800">{score}</span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-blue-50 rounded-xl text-center">
                  <div className="text-2xl font-black text-blue-600">{attempted}</div>
                  <div className="text-xs font-bold text-blue-500 uppercase tracking-widest mt-1">Attempted</div>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl text-center">
                  <div className="text-2xl font-black text-slate-600">{notAttempted}</div>
                  <div className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-1">Not Attempted</div>
                </div>
                <div className="p-4 bg-emerald-50 rounded-xl text-center">
                  <div className="text-2xl font-black text-emerald-600">{correct}</div>
                  <div className="text-xs font-bold text-emerald-500 uppercase tracking-widest mt-1">Correct</div>
                </div>
                <div className="p-4 bg-rose-50 rounded-xl text-center">
                  <div className="text-2xl font-black text-rose-600">{incorrect}</div>
                  <div className="text-xs font-bold text-rose-500 uppercase tracking-widest mt-1">Incorrect</div>
                </div>
              </div>
            </div>

            <Link href={`/candidate/applications/${applicationId}/assessment`} className="w-full text-center px-6 py-3 bg-primary text-white rounded-xl font-bold block hover:bg-primary/80 transition-colors">
              Continue
            </Link>
          </div>
        </div>
      );
    }

    return (
      <div className="h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="max-w-md w-full bg-white p-8 rounded-3xl shadow-sm text-center border border-slate-100">
          <div className="flex items-center justify-center mb-4">
            <CircleCheck size={48} className="text-accent" />
            </div>
          <h2 className="text-2xl font-black text-primary mb-4">Assessment Completed</h2>
          <p className="text-slate-500 mb-8 font-medium">You have already submitted this assessment.</p>
          <Link href={`/candidate/applications/${applicationId}/assessment`} className="px-6 py-3 bg-secondary text-white rounded-xl font-bold inline-block hover:bg-secondary/80 transition-colors w-full">
            Go Back
          </Link>
        </div>
      </div>
    );
  }

  if (attempt.assessment?.proctoring_mode !== 'disabled' && attempt.status === 'in_progress' && !permissionsGranted) {
    return (
      <div className="h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full bg-white p-8 rounded-3xl shadow-sm text-center border border-slate-100">
          <h2 className="text-xl font-black text-slate-800 mb-4">Device Permissions Required</h2>
          <p className="text-slate-500 mb-6 font-medium">This assessment is proctored. Please allow camera and microphone access to continue.</p>
          <div className="flex justify-center">
            <Loader2 className="animate-spin text-secondary" size={32} />
          </div>
        </div>
      </div>
    );
  }

  const questions = attempt.answers.map((a: any) => a.question);
  const currentQ = questions[currentQuestionIdx];
  const isLast = currentQuestionIdx === questions.length - 1;

  const attemptedCount = Object.keys(answers).filter(k => {
    const val = answers[Number(k)];
    return val !== null && val !== undefined && val !== '' && (!Array.isArray(val) || val.length > 0);
  }).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] animate-in fade-in duration-500">
      
      {/* Custom Header matching the design */}
      <div className="h-16 bg-primary flex items-center justify-between px-4 md:px-8 text-white shrink-0 shadow-md sticky top-0 z-50">
        <div className="hidden md:flex items-center gap-4 text-sm font-medium text-[#b5a6c9]">
          <button onClick={() => router.push('/candidate')} className="hover:text-white transition-colors tracking-wide cursor-pointer">Account</button>
          <span className="text-[#6c5196]">|</span>
          {attempt?.assessment?.allow_calculator && (
            <button onClick={() => setShowCalculator(true)} className="hover:text-white transition-colors tracking-wide cursor-pointer">Calculator</button>
          )}
          <button onClick={() => setShowReportError(true)} className="hover:text-white transition-colors tracking-wide cursor-pointer">Report Error</button>
          {attempt?.assessment?.allow_dictionary && (
            <button onClick={() => setShowDictionary(true)} className="hover:text-white transition-colors tracking-wide cursor-pointer">Dictionary</button>
          )}
        </div>
        <div className="flex md:hidden items-center text-sm font-medium text-[#b5a6c9]">
          <button onClick={() => router.push('/candidate')} className="hover:text-white transition-colors cursor-pointer">Exit</button>
        </div>
        
        <div className="flex items-center gap-4 md:gap-6">
          <div className="hidden md:flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-sm">
              {user?.name?.charAt(0) || <User size={16} />}
            </div>
            <span className="text-sm font-medium text-white">{user?.name || 'Candidate'}</span>
          </div>
          
          <button 
            onClick={() => handleOpenSubmitModal()}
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
            
            {proctoringActive && (
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-red-500/20 text-red-500" title="Proctoring Active">
                <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse block" />
              </div>
            )}
          </div>
        </div>

      {/* Main Content Area */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto p-4 md:px-8 md:py-4 flex flex-col md:flex-row gap-6 md:gap-8">
        
        {/* Left Sidebar: Question Map */}
        <div className="w-full md:w-[360px] max-h-[600px] overflow-auto shrink-0 bg-white rounded-xl border border-slate-200 shadow-sm p-6 h-fit order-2 md:order-1">
          <div className="text-sm font-medium text-slate-600 mb-6 tracking-wide">
            Attempted {attemptedCount}/{questions.length}
          </div>
          <div className="grid grid-cols-5 md:grid-cols-7 gap-1">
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
        <div className={`flex-1 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col order-1 md:order-2 ${currentQ?.type === 'coding' ? 'h-[550px]' : 'max-h-[600px]'}`}>
          {/* Mobile Tools Bar */}
          <div className="flex md:hidden items-center justify-around px-4 py-5 border-b border-slate-100 bg-slate-50 text-[12px] font-bold text-slate-500 rounded-t-xl uppercase tracking-widest">
            {attempt?.assessment?.allow_calculator && (
              <>
              <button onClick={() => setShowCalculator(true)} className="text-primary hover:text-slate-800 transition-colors cursor-pointer">Calculator</button> |
              </>
            )}
            <button onClick={() => setShowReportError(true)} className="text-red-500 hover:text-red-700 transition-colors cursor-pointer">Report Error</button> |
            {attempt?.assessment?.allow_dictionary && (
              <button onClick={() => setShowDictionary(true)} className="text-secondary hover:text-slate-800 transition-colors cursor-pointer">Dictionary</button>
            )}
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
          {currentQ.type !== 'coding' ? (
            <div className="flex-1 p-6 md:p-8 max-h-[400px] overflow-auto">
              <MarkdownRenderer content={currentQ.prompt} className="!text-lg !font-medium !text-slate-800 mb-6" />

              <div className="space-y-3">
                {currentQ.type === 'mcq' && currentQ.options?.map((opt: string, i: number) => {
                  const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
                  const isChecked = answers[currentQ.id] === opt;
                  return (
                    <label 
                      key={i}
                      className={`flex items-center gap-3 px-4 py-1 rounded-xl border cursor-pointer transition-all ${
                        isChecked 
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

                {currentQ.type === 'multiselect' && currentQ.options?.map((opt: string, i: number) => {
                  const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
                  const isChecked = Array.isArray(answers[currentQ.id]) && answers[currentQ.id].includes(opt);
                  return (
                    <label 
                      key={i}
                      className={`flex items-center gap-3 px-4 py-1 rounded-xl border cursor-pointer transition-all ${
                        isChecked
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

                {currentQ.type === 'true_false' && ['true', 'false'].map((opt) => (
                  <label 
                    key={opt}
                    className={`flex items-center gap-4 p-4 rounded-xl border cursor-pointer transition-all ${
                      answers[currentQ.id] === opt 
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

                {currentQ.type === 'essay' && (
                  <textarea 
                    value={answers[currentQ.id] || ''}
                    onChange={(e) => handleAnswerChange(currentQ.id, e.target.value)}
                    placeholder="Type your answer here..."
                    className="w-full p-4 rounded-xl border border-slate-200 focus:border-slate-400 focus:ring-1 focus:ring-slate-400 outline-none min-h-[200px] text-slate-700 resize-y transition-all"
                  />
                )}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col md:flex-row min-h-0 max-h-full overflow-hidden">
              {/* Left Pane: Prompt & Test Cases */}
              <div className="w-full md:w-1/2 px-6 py-1 md:px-8 md:py-2 overflow-y-auto border-r border-slate-100 flex flex-col">
                  <MarkdownRenderer content={currentQ.prompt} className="!text-lg !font-medium !text-slate-800 mb-2" />
                  
                {/* Test Cases Info */}
                {currentQ.testCases && currentQ.testCases.length > 0 && (
                  <div className="mt-auto pt-6 border-t border-slate-100">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Visible Test Cases</h4>
                    <div className="space-y-2">
                      {currentQ.testCases.map((tc: any, i: number) => (
                        <div key={tc.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs font-mono text-slate-600 flex justify-between items-center">
                          <div>
                            <span className="font-bold text-slate-400 mr-2">Case {i + 1}:</span>
                            <span>Input: <code className="bg-slate-100 px-1 rounded">{tc.input || 'None'}</code></span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTestCaseId(tc.id);
                              toast.success(`Selected Case ${i + 1} for execution input`);
                            }}
                            className={`px-2 py-1 rounded text-[10px] font-bold border transition-colors ${selectedTestCaseId === tc.id ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'}`}
                          >
                            Select
                          </button>
                        </div>
                      ))}
                      <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs font-mono text-slate-600 flex justify-between items-center">
                        <div>
                          <span className="font-bold text-slate-400 mr-2">Custom:</span>
                          <span>Use custom stdin below</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTestCaseId(null);
                            toast.success('Switched to Custom Input mode');
                          }}
                          className={`px-2 py-1 rounded text-[10px] font-bold border transition-colors ${selectedTestCaseId === null ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'}`}
                        >
                          Select
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Right Pane: Monaco Editor & Console */}
              <div className="w-full md:w-1/2 flex flex-col min-h-0 bg-slate-50 max-h-[600px] overflow-y-auto">
                {/* Toolbar */}
                <div className="flex items-center justify-between top-0 sticky z-10 px-4 py-2 bg-slate-100 border-b border-slate-200 shrink-0">
                  <div className="flex items-center gap-2 text-slate-600">
                    <CodeIcon size={16} />
                    <span className="text-xs font-bold uppercase tracking-wider">{currentQ.language || 'python'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRunCode}
                      disabled={isRunningCode}
                      className="h-8 px-4 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                    >
                      {isRunningCode ? <Loader2 size={12} className="animate-spin" /> : <Clock size={12} />}
                      Run Code
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowOutputConsole(p => !p)}
                      className="h-8 px-3 bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 text-xs font-bold rounded-lg transition-colors"
                    >
                      {showOutputConsole ? 'Hide Console' : 'Show Console'}
                    </button>
                  </div>
                </div>

                {/* Editor */}
                <div className="flex-1 min-h-[300px] relative border-b border-slate-200">
                  <Editor
                    height="100%"
                    language={currentQ.language === 'cpp' ? 'cpp' : currentQ.language === 'golang' ? 'go' : currentQ.language}
                    value={answers[currentQ.id] ?? currentQ.starter_code ?? ''}
                    onChange={(val: string | undefined) => handleAnswerChange(currentQ.id, val ?? '')}
                    theme="vs-dark"
                    options={{
                      fontSize: 14,
                      minimap: { enabled: false },
                      scrollBeyondLastLine: false,
                      automaticLayout: true,
                      tabSize: 4,
                    }}
                  />
                </div>

                {/* Output Console / Stdin Input */}
                {showOutputConsole && (
                  <div className="h-56 bg-slate-900 text-slate-100 flex flex-col shrink-0 overflow-hidden font-mono text-xs border-t border-slate-800">
                    <div className="flex items-center justify-between bg-slate-950 px-4 py-2 border-b border-slate-800 select-none">
                      <span className="font-bold text-slate-400">Terminal Output & Input</span>
                      <button onClick={() => setShowOutputConsole(false)} className="text-slate-500 hover:text-slate-300">✕</button>
                    </div>
                    
                    <div className="flex-1 flex overflow-hidden">
                      {/* Console Output */}
                      <div className="flex-1 p-4 overflow-y-auto border-r border-slate-800 select-text">
                        {isRunningCode ? (
                          <div className="flex items-center gap-2 text-slate-400">
                            <Loader2 size={12} className="animate-spin" /> Running code...
                          </div>
                        ) : runOutput ? (
                          <div className="space-y-2">
                            {runOutput.stdout && (
                              <div>
                                <div className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest mb-0.5">stdout</div>
                                <pre className="text-emerald-400 whitespace-pre-wrap">{runOutput.stdout}</pre>
                              </div>
                            )}
                            {runOutput.stderr && (
                              <div>
                                <div className="text-[10px] font-bold text-rose-500 uppercase tracking-widest mb-0.5">stderr / compiler</div>
                                <pre className="text-rose-400 whitespace-pre-wrap">{runOutput.stderr}</pre>
                              </div>
                            )}
                            {!runOutput.stdout && !runOutput.stderr && (
                              <div className="text-slate-500 italic">No output returned.</div>
                            )}
                            
                            <div className="pt-2 border-t border-slate-800 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-400">
                              <div>Status: <span className={runOutput.exit_code === 0 ? 'text-emerald-400' : 'text-rose-400'}>{runOutput.exit_code === 0 ? 'Success' : `Error (Exit ${runOutput.exit_code})`}</span></div>
                              {runOutput.execution_time_ms !== undefined && <div>Time: <span>{Number(runOutput.execution_time_ms).toFixed(0)} ms</span></div>}
                              {runOutput.memory_used_kb !== undefined && <div>Memory: <span>{Number(runOutput.memory_used_kb).toFixed(0)} KB</span></div>}
                            </div>
                          </div>
                        ) : (
                          <div className="text-slate-500 italic">Press "Run Code" to execute on Piston.</div>
                        )}
                      </div>

                      {/* Stdin Input */}
                      {selectedTestCaseId === null && (
                        <div className="w-1/3 p-3 bg-slate-950 flex flex-col">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Custom Stdin</span>
                          <textarea
                            value={customInput}
                            onChange={(e) => setCustomInput(e.target.value)}
                            className="flex-1 p-2 rounded bg-slate-900 border border-slate-800 outline-none text-slate-200 font-mono text-xs resize-none focus:border-slate-700"
                            placeholder="Type input here..."
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Card Footer */}
          <div className="px-6 py-2 border-t border-slate-100 flex items-center justify-between bg-slate-50/50 rounded-b-xl">
            <button 
              onClick={() => setCurrentQuestionIdx(prev => Math.max(0, prev - 1))}
              disabled={currentQuestionIdx === 0}
              className="px-6 py-2 rounded-lg font-bold text-white bg-secondary hover:bg-secondary/80 disabled:opacity-50 disabled:bg-slate-300 disabled:text-slate-500 transition-all shadow-sm"
            >
              Previous
            </button>

            {!isLast ? (
              <button 
                onClick={() => setCurrentQuestionIdx(prev => Math.min(questions.length - 1, prev + 1))}
                className="px-6 py-2 rounded-lg font-bold text-white bg-secondary hover:bg-secondary/80 transition-all shadow-sm"
              >
                Next
              </button>
            ) : (
               <button 
                onClick={() => handleOpenSubmitModal()}
                disabled={submitting}
                className="px-6 py-2 rounded-lg font-bold text-white bg-accent hover:bg-accent/80 transition-all shadow-sm flex items-center gap-2"
              >
                {submitting && <Loader2 size={16} className="animate-spin" />}
                <span className="hidden md:block">Submit Assessment</span>
                <span className="block md:hidden">Submit</span>
              </button>
            )}
          </div>
        </div>
      </div>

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

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
          <div className="bg-white rounded-2xl p-6 md:p-8 w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200">
            <h3 className="text-xl font-black text-primary mb-2">
              {isAutoSubmit ? 'Time is Up! Submitting...' : 'Submit Assessment'}
            </h3>
            <p className="text-sm text-slate-500 mb-6">
              {isAutoSubmit 
                ? 'Your time has run out. Your assessment is being submitted automatically.'
                : 'Are you sure you want to submit? You cannot change your answers after submission.'}
            </p>

            <div className="bg-slate-50 rounded-xl p-4 mb-6 border border-slate-100 flex justify-between items-center">
              <div className="text-center">
                <p className="text-2xl font-black text-emerald-600">{attemptedCount}</p>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mt-1">Answered</p>
              </div>
              <div className="w-px h-10 bg-slate-200" />
              <div className="text-center">
                <p className="text-2xl font-black text-amber-500">{questions.length - attemptedCount}</p>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mt-1">Unanswered</p>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              {!isAutoSubmit && (
                <button 
                  onClick={() => setShowSubmitModal(false)}
                  disabled={submitting}
                  className="px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors disabled:opacity-50"
                >
                  Go Back
                </button>
              )}
              <button 
                onClick={handleSubmit}
                disabled={submitting || isAutoSubmit}
                className="px-5 py-2.5 text-sm font-bold bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                {submitting && <Loader2 size={16} className="animate-spin" />}
                {submitting ? 'Submitting...' : 'Confirm Submission'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Camera Covered Modal */}
      {isCameraCovered && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md px-4">
          <div className="bg-white rounded-3xl p-8 w-full max-w-lg shadow-2xl text-center border-4 border-rose-500 animate-in zoom-in duration-300">
            <div className="w-20 h-20 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <ShieldAlert className="text-rose-600" size={40} />
            </div>
            <h2 className="text-2xl font-black text-primary mb-4">Camera Obscured</h2>
            <p className="text-slate-600 font-medium mb-6 text-lg leading-relaxed">
              We cannot detect any light from your webcam. Please ensure your camera is not covered and you are in a well-lit environment.
            </p>
            <div className="bg-rose-50 rounded-xl p-4 border border-rose-100 mb-2">
              <p className="text-sm font-bold text-rose-600">
                This warning will automatically disappear once brightness is detected. This event has been logged.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
