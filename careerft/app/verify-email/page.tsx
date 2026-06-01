'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, Mail, ShieldCheck, ArrowRight, RefreshCw } from 'lucide-react';
import { authApi } from '@/lib/api';
import toast from 'react-hot-toast';
import Link from 'next/link';

function VerifyEmailForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';

  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [timer, setTimer] = useState(0);

  useEffect(() => {
    if (!email) {
      toast.error('Missing email address.');
      router.push('/register');
    }
  }, [email, router]);

  useEffect(() => {
    let interval: any;
    if (timer > 0) {
      interval = setInterval(() => setTimer(prev => prev - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [timer]);

  const handleChange = (index: number, value: string) => {
    if (value.length > 1) value = value.slice(-1);
    if (!/^\d*$/.test(value)) return;

    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);

    // Auto-focus next
    if (value && index < 5) {
      const nextInput = document.getElementById(`code-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      const prevInput = document.getElementById(`code-${index - 1}`);
      prevInput?.focus();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullCode = code.join('');
    if (fullCode.length !== 6) {
      toast.error('Please enter the 6-digit code.');
      return;
    }

    setLoading(true);
    try {
      const response = await authApi.verifyEmail({ email, code: fullCode });
      toast.success('Email verified successfully!');
      
      // Store token and redirect
      if (response.token) {
        localStorage.setItem('auth_token', response.token);
        localStorage.setItem('user', JSON.stringify(response.user));
        
        const role = response.user.role;
        if (role === 'admin' || role === 'superadmin') window.location.href = '/admin';
        else if (role === 'company') window.location.href = '/company';
        else window.location.href = '/candidate';
      }
    } catch (err: any) {
      toast.error(err.error || 'Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (timer > 0) return;
    setResending(true);
    try {
      await authApi.resendVerification({ email });
      toast.success('A new verification code has been sent.');
      setTimer(60); // 1 minute cooldown
    } catch (err: any) {
      toast.error(err.error || 'Failed to resend code.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
      <div className="w-full max-w-md space-y-8 bg-white p-10 rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100">
        <div className="text-center space-y-3">
          <Link href="/" className="inline-block mb-4">
            <img src="/logos/logo.png" alt="CareerFlow" className="h-10 mx-auto" />
          </Link>
          <h1 className="text-3xl font-black text-[#061276]">Verify your email</h1>
          <p className="text-slate-500 text-sm">
            We've sent a 6-digit verification code to <br />
            <span className="font-bold text-slate-800">{email}</span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="flex justify-between gap-2">
            {code.map((digit, i) => (
              <input
                key={i}
                id={`code-${i}`}
                type="text"
                inputMode="numeric"
                value={digit}
                onChange={e => handleChange(i, e.target.value)}
                onKeyDown={e => handleKeyDown(i, e)}
                className="w-12 h-14 text-center text-xl font-bold rounded-xl border-2 border-slate-100 bg-slate-50 focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
                required
              />
            ))}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-14 bg-[#1a45d0] hover:bg-[#061276] text-white font-bold rounded-2xl shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            {loading ? <Loader2 className="animate-spin" /> : <>Verify Account <ArrowRight size={18} /></>}
          </button>
        </form>

        <div className="text-center space-y-4">
          <p className="text-sm text-slate-500">
            Didn't receive the code?{' '}
            <button
              onClick={handleResend}
              disabled={resending || timer > 0}
              className="font-bold text-blue-600 hover:text-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1.5"
            >
              {resending ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
              {timer > 0 ? `Resend in ${timer}s` : 'Resend now'}
            </button>
          </p>
          
          <Link href="/login" className="text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors uppercase tracking-widest">
            Back to login
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-blue-600" size={40} /></div>}>
      <VerifyEmailForm />
    </Suspense>
  );
}
