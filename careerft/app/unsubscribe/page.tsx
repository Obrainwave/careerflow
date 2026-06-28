'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, AlertCircle, Loader2, Mail, ArrowRight } from 'lucide-react';
import { apiRequest } from '@/lib/api';

function UnsubscribeContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get('email');

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!email) {
      setStatus('error');
      setMessage('No email address provided in the unsubscribe link.');
      return;
    }

    const performUnsubscribe = async () => {
      try {
        const res = await apiRequest(`/marketing/unsubscribe?email=${encodeURIComponent(email)}`);
        setStatus('success');
        setMessage(res.message || 'You have been successfully unsubscribed from further marketing emails.');
      } catch (err: any) {
        setStatus('error');
        setMessage(err.message || 'Failed to process your unsubscribe request.');
      }
    };

    performUnsubscribe();
  }, [email]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl border border-slate-100 shadow-xl p-6 sm:p-8 text-center space-y-6 animate-in zoom-in-95 duration-300">
        {status === 'loading' && (
          <div className="space-y-4 py-8">
            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
              <Loader2 className="animate-spin" size={32} />
            </div>
            <h2 className="text-xl font-black text-primary">Processing Unsubscribe...</h2>
            <p className="text-xs text-slate-500 font-medium">Please wait while we update your email preferences.</p>
          </div>
        )}

        {status === 'success' && (
          <div className="space-y-4 py-4">
            <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-2xl flex items-center justify-center mx-auto shadow-sm border border-emerald-100">
              <CheckCircle2 size={32} />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-black text-primary">Unsubscribed Successfully</h2>
              <p className="text-xs text-slate-600 font-medium leading-relaxed">{message}</p>
              {email && (
                <span className="inline-block px-3 py-1 bg-slate-100 text-slate-500 text-[11px] font-bold rounded-lg mt-2">
                  {email}
                </span>
              )}
            </div>
            <div className="pt-4 space-y-3">
              <Link
                href="/jobs"
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-secondary text-white rounded-xl text-xs font-black uppercase tracking-wider hover:scale-[1.02] active:scale-95 transition-all shadow-md shadow-blue-500/20"
              >
                Browse Available Jobs <ArrowRight size={16} />
              </Link>
              <Link
                href="/"
                className="block text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors"
              >
                Return to Homepage
              </Link>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-4 py-4">
            <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center mx-auto shadow-sm border border-rose-100">
              <AlertCircle size={32} />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-black text-primary">Unsubscribe Request Failed</h2>
              <p className="text-xs text-rose-600 font-medium leading-relaxed">{message}</p>
            </div>
            <div className="pt-4 space-y-3">
              <Link
                href="/"
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-slate-800 transition-all shadow-md"
              >
                Return to Homepage
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function UnsubscribePage() {
  return (
    <Suspense fallback={
      <div className="min-h-[70vh] flex items-center justify-center">
        <Loader2 className="animate-spin text-blue-600" size={32} />
      </div>
    }>
      <UnsubscribeContent />
    </Suspense>
  );
}
