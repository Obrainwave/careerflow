'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, ArrowRight, Megaphone, LayoutDashboard, XCircle, Loader2 } from 'lucide-react';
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
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-[2rem] shadow-2xl px-10 pt-10 pb-10 text-center space-y-4 animate-in zoom-in-95 duration-500 border border-slate-100">
          <Loader2 size={40} className="animate-spin text-primary mx-auto" />
          <h1 className="text-xl font-bold text-primary">Verifying Payment...</h1>
          <p className="text-slate-500 font-medium text-sm">Please wait while we confirm your transaction.</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-[2rem] shadow-2xl px-10 pt-8 pb-8 text-center space-y-4 animate-in zoom-in-95 duration-500 border border-slate-100">
          <div className="w-16 h-16 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center mx-auto">
            <XCircle size={36} />
          </div>
          <h1 className="text-xl font-bold text-red-600">Verification Failed</h1>
          <p className="text-slate-500 font-medium text-sm">{error}</p>
          <div className="pt-4">
             <Link href="/candidate" className="text-primary font-bold text-sm hover:underline">
               Go to Dashboard
             </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-[2rem] shadow-2xl px-10 pt-8 pb-8 text-center space-y-4 animate-in zoom-in-95 duration-500 border border-slate-100">
        <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
          <CheckCircle2 size={36} />
        </div>
        
        <div className="space-y-2">
          <h1 className="text-2xl font-black text-primary tracking-tight">Payment Successful!</h1>
          <p className="text-slate-500 font-medium text-sm">
            Thank you for booking your advert campaign. Your ad creative has been successfully uploaded and is pending review by our administrator.
          </p>
        </div>

        {reference && (
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Reference Number</p>
            <p className="text-sm font-bold text-primary">{reference}</p>
          </div>
        )}

        <div className="space-y-3 pt-2">
          <Link 
            href="/candidate/adverts"
            className="w-full h-12 bg-secondary text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition-all shadow-md shadow-secondary/10"
          >
            <Megaphone size={18} />
            Back to My Adverts
          </Link>
          <Link 
            href="/candidate"
            className="w-full h-12 bg-white text-primary border border-slate-200 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-slate-50 active:scale-95 transition-all"
          >
            <LayoutDashboard size={18} />
            Back to Dashboard
          </Link>
        </div>

        <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest pt-4">
          A receipt has been sent to your email.
        </p>
      </div>
    </div>
  );
}

export default function CandidateSuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500 font-bold">Loading...</div>}>
      <SuccessContent />
    </Suspense>
  );
}
