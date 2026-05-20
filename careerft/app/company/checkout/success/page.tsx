'use client';

import React, { Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { CheckCircle2, ArrowRight, Briefcase, FileText } from 'lucide-react';
import Link from 'next/link';

function SuccessContent() {
  const searchParams = useSearchParams();
  const reference = searchParams.get('reference');

  return (
    <div className="min-h-screen bg-soft/30 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-[2rem] shadow-premium px-10 pt-6 pb-8 text-center space-y-3 animate-in zoom-in-95 duration-500">
        <div className="w-15 h-15 bg-emerald-50 text-emerald-500 rounded-2xl flex items-center justify-center mx-auto">
          <CheckCircle2 size={35} />
        </div>
        
        <div>
          <h1 className="text-xl md:text-2xl font-black text-[var(--primary)] mb-2">Payment Successful!</h1>
          <p className="text-soft font-medium">Thank you for your purchase. Your transaction is complete and your product is being activated.</p>
        </div>

        {reference && (
          <div className="p-4 bg-soft/30 rounded-2xl">
            <p className="text-[10px] font-black text-softer uppercase tracking-widest mb-1">Reference Number</p>
            <p className="text-sm font-bold text-[var(--primary)]">{reference}</p>
          </div>
        )}

        <div className="space-y-3">
          <Link 
            href="/company/jobs"
            className="w-full h-12 bg-[var(--primary)] text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:scale-[1.02] transition-all"
          >
            <Briefcase size={20} />
            Back to My Jobs
          </Link>
          <Link 
            href="/company/billing"
            className="w-full h-12 bg-white text-[var(--primary)] border border-soft rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-soft/30 transition-all"
          >
            <FileText size={20} />
            View Billing History
          </Link>
        </div>

        <p className="text-[10px] text-softer font-bold uppercase tracking-widest pt-4">
          A receipt has been sent to your email.
        </p>
      </div>
    </div>
  );
}

export default function SuccessPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <SuccessContent />
    </Suspense>
  );
}
