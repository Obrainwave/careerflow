'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, Loader2, Lock, AlertCircle } from 'lucide-react';
import { authApi } from '@/lib/api';
import toast from 'react-hot-toast';

function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const defaultEmail = params.get('email') || '';

  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [timeLeft, setTimeLeft] = useState(120);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState('');

  React.useEffect(() => {
    if (timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  const handleResend = async () => {
    if (!defaultEmail || timeLeft > 0 || resending) return;
    setResending(true);
    try {
      await authApi.forgotPassword({ email: defaultEmail });
      toast.success('A new reset code has been sent!');
      setTimeLeft(120);
    } catch (err: any) {
      toast.error(err.error ?? 'Failed to resend code. Please try again.');
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!defaultEmail) {
      toast.error('Missing email address. Please request a new reset link.');
      return;
    }

    setLoading(true);
    setFieldErrors({});
    setGlobalError('');

    try {
      await authApi.resetPassword({ 
        email: defaultEmail, 
        code, 
        password, 
        password_confirmation: passwordConfirm 
      });
      toast.success('Password successfully reset!');
      router.push('/login');
    } catch (err: any) {
      if (err.errors) {
        setFieldErrors(err.errors);
      } else {
        const msg = err.error ?? 'Failed to reset password. Please try again.';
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
              Create a new password.
            </h2>
            <p className="text-lg leading-relaxed" style={{ color: 'rgba(255,255,255,0.6)' }}>
              Make sure it's at least 8 characters long and contains a mix of letters and numbers.
            </p>
          </div>
        </div>

        <p className="text-xs relative z-10" style={{ color: 'rgba(255,255,255,0.3)' }}>
          © 2026 ZuqoLab CareerFlow. All rights reserved.
        </p>
      </div>

      {/* Right Panel — Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-8">
          <div className="lg:hidden mb-8">
            <Link href="/" className="inline-block transition-transform hover:scale-105">
              <img src="/logos/logo.png" alt="CareerFlow Logo" className="h-10 w-auto" />
            </Link>
          </div>

          <div>
            <h1 className="text-3xl font-black tracking-tight" style={{ color: 'var(--primary)' }}>Reset Password</h1>
            <p className="mt-2 text-sm" style={{ color: 'color-mix(in srgb, var(--primary) 50%, transparent)' }}>
              Enter the 6-digit code sent to your email and choose a new password.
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
              <label htmlFor="code" className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>
                Verification Code
              </label>
              <input
                id="code"
                type="text"
                required
                value={code}
                onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="w-full h-11 px-4 rounded-xl outline-none font-medium text-lg tracking-[0.25em] text-center transition-all"
                style={{
                  background: 'color-mix(in srgb, var(--primary) 4%, transparent)',
                  color: 'var(--primary)',
                  border: fieldErrors.code ? '1.5px solid rgb(239,68,68)' : '1.5px solid transparent',
                }}
                onFocus={e => { e.target.style.border = `1.5px solid var(--secondary)`; }}
                onBlur={e => { e.target.style.border = fieldErrors.code ? '1.5px solid rgb(239,68,68)' : '1.5px solid transparent'; }}
              />
              <div className="flex items-start justify-between">
                <div>
                  {fieldErrors.code && <p className="text-xs text-red-500 font-medium">{fieldErrors.code[0]}</p>}
                </div>
                <div className="text-xs">
                  {timeLeft > 0 ? (
                    <span className="font-medium" style={{ color: 'color-mix(in srgb, var(--primary) 40%, transparent)' }}>
                      Resend in {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
                    </span>
                  ) : (
                    <button 
                      type="button"
                      onClick={handleResend} 
                      disabled={resending}
                      className="font-bold transition-colors hover:underline disabled:opacity-50 disabled:no-underline" 
                      style={{ color: 'var(--secondary)' }}
                    >
                      {resending ? 'Resending...' : 'Resend Code'}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="password" className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>
                New Password
              </label>
              <div className="relative">
                <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'color-mix(in srgb, var(--primary) 35%, transparent)' }} />
                <input
                  id="password"
                  type={showPw ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Min. 8 chars, upper, lower, number"
                  className="w-full h-11 pl-11 pr-12 rounded-xl outline-none font-medium text-sm transition-all"
                  style={{
                    background: 'color-mix(in srgb, var(--primary) 4%, transparent)',
                    color: 'var(--primary)',
                    border: fieldErrors.password ? '1.5px solid rgb(239,68,68)' : '1.5px solid transparent',
                  }}
                  onFocus={e => { e.target.style.border = `1.5px solid var(--secondary)`; }}
                  onBlur={e => { e.target.style.border = fieldErrors.password ? '1.5px solid rgb(239,68,68)' : '1.5px solid transparent'; }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(v => !v)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 transition-colors"
                  style={{ color: 'color-mix(in srgb, var(--primary) 35%, transparent)' }}
                >
                  {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {fieldErrors.password && <p className="text-xs text-red-500 font-medium">{fieldErrors.password[0]}</p>}
            </div>

            <div className="space-y-2">
              <label htmlFor="passwordConfirm" className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>
                Confirm New Password
              </label>
              <div className="relative">
                <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'color-mix(in srgb, var(--primary) 35%, transparent)' }} />
                <input
                  id="passwordConfirm"
                  type={showPw ? 'text' : 'password'}
                  required
                  value={passwordConfirm}
                  onChange={e => setPasswordConfirm(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 pl-11 pr-12 rounded-xl outline-none font-medium text-sm transition-all"
                  style={{
                    background: 'color-mix(in srgb, var(--primary) 4%, transparent)',
                    color: 'var(--primary)',
                    border: '1.5px solid transparent',
                  }}
                  onFocus={e => { e.target.style.border = `1.5px solid var(--secondary)`; }}
                  onBlur={e => { e.target.style.border = '1.5px solid transparent'; }}
                />
              </div>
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
              {loading ? <><Loader2 size={18} className="animate-spin" /> Resetting...</> : 'Reset Password'}
            </button>
          </form>

          <div className="flex flex-col items-center gap-2">
            <p className="text-center text-sm mt-4" style={{ color: 'color-mix(in srgb, var(--primary) 55%, transparent)' }}>
              Remembered your password?{' '}
              <Link href="/login" className="font-bold transition-colors hover:underline" style={{ color: 'var(--secondary)' }}>
                Sign In
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}
