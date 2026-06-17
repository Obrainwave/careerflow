'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { CheckCircle2, ArrowRight, Briefcase, FileText, XCircle, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { apiRequest } from '@/lib/api';

function SuccessContent() {
  const searchParams = useSearchParams();
  const reference = searchParams.get('reference') || searchParams.get('trxref') || searchParams.get('paymentReference') || searchParams.get('order_id');
  
  const [verifying, setVerifying] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!reference) {
      setVerifying(false);
      return;
    }

    apiRequest(`/payments/callback/paystack?reference=${reference}`)
      .then((res) => {
        if (res.status === 'success') {
          setVerifying(false);
        } else {
          setError(res.message || 'Payment verification failed.');
          setVerifying(false);
        }
      })
      .catch((err) => {
        setError(err.message || 'Payment verification failed.');
        setVerifying(false);
      });
  }, [reference]);

  if (verifying) {
    return (
      <div className="min-h-screen bg-soft/30 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-[2rem] shadow-premium px-10 pt-10 pb-10 text-center space-y-4 animate-in zoom-in-95 duration-500">
          <Loader2 size={40} className="animate-spin text-[var(--primary)] mx-auto" />
          <h1 className="text-xl font-bold text-[var(--primary)]">Verifying Payment...</h1>
          <p className="text-soft font-medium text-sm">Please wait while we confirm your transaction.</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-soft/30 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-[2rem] shadow-premium px-10 pt-8 pb-8 text-center space-y-4 animate-in zoom-in-95 duration-500">
          <div className="w-16 h-16 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center mx-auto">
            <XCircle size={36} />
          </div>
          <h1 className="text-xl font-bold text-red-600">Verification Failed</h1>
          <p className="text-soft font-medium text-sm">{error}</p>
          <div className="pt-4">
             <Link href="/company/billing" className="text-[var(--primary)] font-bold text-sm hover:underline">
               Go to Billing
             </Link>
          </div>
        </div>
      </div>
    );
  }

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
