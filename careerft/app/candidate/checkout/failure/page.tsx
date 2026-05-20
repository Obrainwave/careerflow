'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { XCircle, RefreshCw, HelpCircle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

function FailureContent() {
  const searchParams = useSearchParams();
  const error = searchParams.get('error');
  const reference = searchParams.get('reference');

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-[2rem] shadow-2xl px-10 pt-8 pb-8 text-center space-y-4 animate-in zoom-in-95 duration-500 border border-slate-100">
        <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
          <XCircle size={36} />
        </div>
        
        <div className="space-y-2">
          <h1 className="text-xl md:text-2xl font-black text-primary tracking-tight">Payment Failed</h1>
          <p className="text-slate-500 font-medium text-sm">Something went wrong while processing your payment. No funds were captured.</p>
        </div>

        {error && (
          <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl">
            <p className="text-[10px] font-black text-rose-600 uppercase tracking-widest mb-1">Error Message</p>
            <p className="text-xs font-bold text-rose-700 leading-relaxed">{error}</p>
          </div>
        )}

        <div className="space-y-3 pt-2">
          <Link 
            href="/candidate/adverts"
            className="w-full h-12 bg-secondary text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition-all shadow-md shadow-secondary/10"
          >
            <RefreshCw size={18} />
            Try Again
          </Link>
          <button 
            onClick={() => window.location.href = 'mailto:support@zuqolab.com'}
            className="w-full h-12 bg-white text-primary border border-slate-200 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-slate-50 active:scale-95 transition-all"
          >
            <HelpCircle size={18} />
            Contact Support
          </button>
        </div>

        <Link 
          href="/candidate"
          className="inline-flex items-center gap-2 text-xs font-black text-slate-400 uppercase tracking-widest hover:text-primary transition-colors pt-2"
        >
          <ArrowLeft size={14} />
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}

export default function CandidateFailurePage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500 font-bold">Loading...</div>}>
      <FailureContent />
    </Suspense>
  );
}
