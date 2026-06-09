'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { candidateApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, ChevronLeft, PlayCircle, Clock, AlertCircle, CheckCircle } from 'lucide-react';
import Link from 'next/link';

export default function CandidateAssessmentStartPage() {
  const params = useParams();
  const router = useRouter();
  const applicationId = Number(params.id);

  const [application, setApplication] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    fetchData();
  }, [applicationId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const app = await candidateApi.getApplication(applicationId);
      setApplication(app);
    } catch (error) {
      toast.error('Failed to load application details');
    } finally {
      setLoading(false);
    }
  };

  const handleStart = async () => {
    if (!application?.stage?.assessment) return;
    
    setStarting(true);
    try {
      // 1. Create a new attempt
      const attempt = await candidateApi.startAttempt({
        application_id: applicationId,
        assessment_id: application.stage.assessment.id
      });
      
      // 2. Redirect to the quiz page using the attempt ID
      router.push(`/candidate/applications/${applicationId}/assessment/${attempt.id}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to start assessment');
      setStarting(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin text-secondary" size={32} /></div>;
  }

  if (!application) {
    return <div className="text-center py-12 text-slate-500">Application not found.</div>;
  }

  const assessment = application.stage?.assessment;

  if (!assessment) {
    return (
      <div className="max-w-2xl mx-auto py-12 text-center space-y-4">
        <AlertCircle size={48} className="mx-auto text-slate-300" />
        <h2 className="text-xl font-bold text-slate-800">No Assessment Available</h2>
        <p className="text-slate-500">There is no assessment configured for this stage of your application.</p>
        <Link href="/candidate/applications" className="inline-block mt-4 text-secondary font-bold">
          &larr; Back to Applications
        </Link>
      </div>
    );
  }

  const attemptsTaken = application.attempts?.filter((a: any) => a.assessment_id === assessment.id) || [];
  const hasRemainingAttempts = attemptsTaken.length < assessment.max_attempts;
  const passedAttempt = attemptsTaken.find((a: any) => a.passed === true);
  const lastAttempt = attemptsTaken[attemptsTaken.length - 1];

  return (
    <div className="max-w-3xl mx-auto pb-12 animate-in fade-in duration-500">
      <Link href="/candidate/applications" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-slate-900 mb-8 transition-colors">
        <ChevronLeft size={16} /> Back to Applications
      </Link>

      <div className="bg-white rounded-3xl border border-slate-100 p-8 md:p-12 shadow-sm text-center">
        <div className="w-18 h-18 bg-secondary/10 text-secondary rounded-xl flex items-center justify-center mx-auto mb-6">
          <PlayCircle size={40} />
        </div>
        
        <h1 className="text-3xl font-black text-primary mb-2">{assessment.title}</h1>
        <p className="text-slate-500 mb-8 max-w-lg mx-auto leading-relaxed">
          {assessment.description || 'Complete this assessment to proceed to the next stage of your application.'}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 text-left">
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Time Limit</span>
            <div className="flex items-center gap-2 text-slate-800 font-bold">
              <Clock size={16} className="text-purple-500" />
              {assessment.time_limit_minutes ? `${assessment.time_limit_minutes} Minutes` : 'No Time Limit'}
            </div>
          </div>
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Questions</span>
            <div className="flex items-center gap-2 text-slate-800 font-bold">
              <AlertCircle size={16} className="text-blue-500" />
              {assessment.question_count} Questions
            </div>
          </div>
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Attempts</span>
            <div className="flex items-center gap-2 text-slate-800 font-bold">
              <CheckCircle size={16} className="text-emerald-500" />
              {attemptsTaken.length} / {assessment.max_attempts} Used
            </div>
          </div>
        </div>

        {assessment.instructions && (
          <div className="bg-amber-50 border border-amber-100 rounded-2xl p-6 text-left mb-8">
            <h3 className="font-bold text-amber-900 mb-2">Instructions</h3>
            <div className="text-sm text-amber-800 leading-relaxed whitespace-pre-wrap">
              {assessment.instructions}
            </div>
          </div>
        )}

        {/* {passedAttempt && (
          <div className="bg-emerald-50 border border-emerald-100 p-6 rounded-2xl mb-6">
            <CheckCircle size={32} className="mx-auto text-emerald-500 mb-3" />
            <h3 className="text-lg font-bold text-emerald-900 mb-1">Assessment Passed</h3>
            <p className="text-emerald-700">You scored {passedAttempt.score}%. Your application will now move forward.</p>
          </div>
        )} */}

        {lastAttempt?.status === 'in_progress' ? (
          <button 
            onClick={() => router.push(`/candidate/applications/${applicationId}/assessment/${lastAttempt.id}`)}
            className="w-full md:w-auto px-12 py-3 bg-primary/80 hover:bg-primary/80 text-white font-black rounded-2xl shadow-xl shadow-purple-200 transition-all hover:-translate-y-1"
          >
            Resume Assessment
          </button>
        ) : hasRemainingAttempts ? (
          <button 
            onClick={handleStart}
            disabled={starting}
            className="w-full md:w-auto px-12 py-3 bg-accent hover:bg-accent/80 text-white font-black rounded-xl shadow-xl shadow-purple-200 transition-all hover:-translate-y-1 disabled:opacity-50 disabled:hover:translate-y-0"
          >
            <span className="hidden md:block">{starting ? <Loader2 size={20} className="animate-spin mx-auto" /> : (passedAttempt ? 'Retake Assessment' : 'Start Assessment Now')}</span>
            <span className="block md:hidden">{starting ? <Loader2 size={20} className="animate-spin mx-auto" /> : 'Start Now'}</span>
          </button>
        ) : !passedAttempt && (
           <div className="bg-rose-50 border border-rose-100 p-6 rounded-2xl mb-6">
            <AlertCircle size={32} className="mx-auto text-rose-500 mb-3" />
            <h3 className="text-lg font-bold text-rose-900 mb-1">Maximum Attempts Reached</h3>
            <p className="text-rose-700">You have used all {assessment.max_attempts} attempts for this assessment. The employer will review your latest submission.</p>
          </div>
        )}
      </div>
    </div>
  );
}
