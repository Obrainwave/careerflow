'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, ArrowRight, Megaphone, LayoutDashboard } from 'lucide-react';
import Link from 'next/link';

function SuccessContent() {
  const searchParams = useSearchParams();
  const reference = searchParams.get('reference');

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
