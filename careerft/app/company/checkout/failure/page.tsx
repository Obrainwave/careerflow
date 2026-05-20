'use client';

import React, { Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { XCircle, RefreshCw, HelpCircle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

function FailureContent() {
  const searchParams = useSearchParams();
  const error = searchParams.get('error');
  const reference = searchParams.get('reference');

  return (
    <div className="min-h-screen bg-soft/30 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-[2rem] shadow-premium px-10 pt-6 pb-8 text-center space-y-3 animate-in zoom-in-95 duration-500">
        <div className="w-15 h-15 bg-red-50 text-red-500 rounded-3xl flex items-center justify-center mx-auto">
          <XCircle size={35} />
        </div>
        
        <div>
          <h1 className="text-xl md:text-2xl font-black text-[var(--primary)] mb-2">Payment Failed</h1>
          <p className="text-soft font-medium">Something went wrong while processing your payment. No funds were captured.</p>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-100 rounded-2xl">
            <p className="text-[10px] font-black text-red-600 uppercase tracking-widest mb-1">Error Message</p>
            <p className="text-sm font-bold text-red-700">{error}</p>
          </div>
        )}

        <div className="space-y-3">
          <Link 
            href="/company/checkout"
            className="w-full h-12 bg-[var(--primary)] text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:scale-[1.02] transition-all"
          >
            <RefreshCw size={20} />
            Try Again
          </Link>
          <button 
            className="w-full h-12 bg-white text-[var(--primary)] border border-soft rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-soft/30 transition-all"
          >
            <HelpCircle size={20} />
            Contact Support
          </button>
        </div>

        <Link 
          href="/company/jobs"
          className="inline-flex items-center gap-2 text-xs font-black text-softer uppercase tracking-widest hover:text-[var(--primary)] transition-colors"
        >
          <ArrowLeft size={14} />
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}

export default function FailurePage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <FailureContent />
    </Suspense>
  );
}
