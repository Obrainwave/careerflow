'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, Mail, AlertCircle, ArrowLeft } from 'lucide-react';
import { authApi } from '@/lib/api';
import toast from 'react-hot-toast';

export default function ForgotPasswordPage() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFieldErrors({});
    setGlobalError('');

    try {
      await authApi.forgotPassword({ email });
      toast.success('Password reset code sent!');
      router.push(`/reset-password?email=${encodeURIComponent(email)}`);
    } catch (err: any) {
      if (err.errors) {
        setFieldErrors(err.errors);
      } else {
        const msg = err.error ?? 'Failed to request reset. Please try again.';
        setGlobalError(msg);
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--background)' }}>
      {/* Left Panel — Brand Illustration */}
      <div
        className="hidden lg:flex flex-col justify-between w-[45%] p-16 relative overflow-hidden"
        style={{ background: 'var(--primary)' }}
      >
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full opacity-10" style={{ background: 'var(--accent)' }} />
        <div className="absolute -bottom-20 -right-20 w-80 h-80 rounded-full opacity-10" style={{ background: 'var(--secondary)' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full opacity-5" style={{ background: 'var(--accent)' }} />

        <div className="relative z-10">
          <Link href="/" className="inline-block transition-transform hover:scale-105">
            <img 
              src="/logos/logo.png" 
              alt="CareerFlow Logo" 
              className="h-12 w-auto" 
              style={{ filter: 'brightness(0) invert(1)' }}
            />
          </Link>
        </div>

        <div className="relative z-10 space-y-8">
          <div className="space-y-4">
            <h2 className="text-4xl font-black text-white leading-tight">
              Reset your password.
            </h2>
            <p className="text-lg leading-relaxed" style={{ color: 'rgba(255,255,255,0.6)' }}>
              Don't worry, it happens to the best of us. We'll send you a secure code to get you back into your account.
            </p>
          </div>
        </div>

        <p className="text-xs relative z-10" style={{ color: 'rgba(255,255,255,0.3)' }}>
          © 2026 ZuqoLab CareerFlow. All rights reserved.
        </p>
      </div>

      {/* Right Panel — Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden mb-8">
            <Link href="/" className="inline-block transition-transform hover:scale-105">
              <img src="/logos/logo.png" alt="CareerFlow Logo" className="h-10 w-auto" />
            </Link>
          </div>

          <div>
            <Link href="/login" className="inline-flex items-center gap-2 text-sm font-medium hover:opacity-80 transition-opacity mb-6" style={{ color: 'var(--primary)' }}>
              <ArrowLeft size={16} /> Back to login
            </Link>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight" style={{ color: 'var(--primary)' }}>Forgot Password</h1>
            <p className="mt-2 text-sm" style={{ color: 'color-mix(in srgb, var(--primary) 50%, transparent)' }}>
              Enter your email and we'll send you a reset code.
            </p>
          </div>

          {globalError && (
            <div className="flex items-start gap-3 p-4 rounded-xl border" style={{ background: 'rgba(239,68,68,0.05)', borderColor: 'rgba(239,68,68,0.2)' }}>
              <AlertCircle size={18} className="shrink-0 mt-0.5 text-red-500" />
              <p className="text-sm font-medium text-red-600">{globalError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label htmlFor="email" className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>
                Email Address
              </label>
              <div className="relative">
                <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'color-mix(in srgb, var(--primary) 35%, transparent)' }} />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full h-11 pl-11 pr-4 rounded-xl outline-none font-medium text-sm transition-all"
                  style={{
                    background: 'color-mix(in srgb, var(--primary) 4%, transparent)',
                    color: 'var(--primary)',
                    border: fieldErrors.email ? '1.5px solid rgb(239,68,68)' : '1.5px solid transparent',
                  }}
                  onFocus={e => { e.target.style.border = `1.5px solid var(--secondary)`; }}
                  onBlur={e => { e.target.style.border = fieldErrors.email ? '1.5px solid rgb(239,68,68)' : '1.5px solid transparent'; }}
                />
              </div>
              {fieldErrors.email && <p className="text-xs text-red-500 font-medium">{fieldErrors.email[0]}</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 transition-all disabled:opacity-60"
              style={{
                background: 'var(--secondary)',
                boxShadow: '0 4px 14px color-mix(in srgb, var(--secondary) 30%, transparent)',
              }}
            >
              {loading ? <><Loader2 size={18} className="animate-spin" /> Sending...</> : 'Send Reset Code'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
