'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, Loader2, Lock, Mail, AlertCircle } from 'lucide-react';
import { authApi } from '@/lib/api';
import toast from 'react-hot-toast';

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const from = params.get('from') || params.get('redirect') || '';
  const error = params.get('error');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState('');

  useEffect(() => {
    if (error === 'access_denied') {
      localStorage.removeItem('user');
      localStorage.removeItem('auth_token');
      document.cookie = 'cf_token=; Max-Age=0; path=/;';
      document.cookie = 'cf_token=; Max-Age=0; path=/; secure;';
      return;
    }

    const checkSession = async () => {
      const userStr = localStorage.getItem('user');
      const token = localStorage.getItem('auth_token');

      if (!userStr || !token) return;

      try {
        const res = await authApi.me();
        if (!res) throw new Error('Invalid session');

        const user = JSON.parse(userStr);
        const role = user?.role;
        //   if (role === 'admin' || role === 'superadmin') {
        //     window.location.href = '/admin';
        //   } else if (role === 'company') {
        //     window.location.href = '/company';
        //   } else if (role === 'interviewer') {
        //     window.location.href = '/interviewer';
        //   } else {
        //     window.location.href = '/candidate';
        //   }

        if (role) {
          if (role === 'admin' || role === 'superadmin') {
            // window.location.href = '/admin';
            router.push('/admin')
          } else if (role === 'company') {
            // window.location.href = '/company';
            router.push('/company')
          } else if (role === 'interviewer') {
            // window.location.href = '/interviewer';
            router.push('/interviewer')
          } else {
            // window.location.href = '/candidate';
            router.push('/candidate')
          }
        } else {
          return;
        }

      } catch (e) {
        localStorage.removeItem('user');
        localStorage.removeItem('auth_token');
      }
    }
    checkSession();
  }, [router, error]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFieldErrors({});
    setGlobalError('');

    try {
      const data = await authApi.login({ email, password });

      // Persist user for client-side checks
      localStorage.setItem('user', JSON.stringify(data.user));
      if (data.token) {
        localStorage.setItem('auth_token', data.token);
      }

      toast.success('Welcome back!');

      // If we have an intended destination, go there
      if (from && from.startsWith('/')) {
        window.location.href = from;
        return;
      }

      // Default role-based redirect
      const role = data.user?.role;
      if (role) {
        if (role === 'admin' || role === 'superadmin') {
          // window.location.href = '/admin';
          router.push('/admin')
        } else if (role === 'company') {
          // window.location.href = '/company';
          router.push('/company')
        } else if (role === 'interviewer') {
          // window.location.href = '/interviewer';
          router.push('/interviewer')
        } else if (role === 'author') {
          router.push('/author')
        } else {
          // window.location.href = '/candidate';
          router.push('/candidate')
        }
      } else {
        return;
      }
    } catch (err: any) {
      if (err.requires_verification) {
        toast.error('Email not verified. Redirecting...');
        router.push(`/verify-email?email=${encodeURIComponent(email)}`);
      } else if (err.errors) {
        setFieldErrors(err.errors);
      } else {
        const msg = err.error ?? 'Login failed. Please try again.';
        setGlobalError(msg);
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = async (provider: 'google' | 'github') => {
    try {
      setLoading(true);
      const res = await fetch(`/api/auth/social/redirect/${provider}`);
      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.error || 'Failed to initiate social login');
      }
      window.location.href = data.url;
    } catch (err: any) {
      toast.error(err.message || 'Social login initiation failed.');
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
        {/* Decorative circles */}
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full opacity-10" style={{ background: 'var(--accent)' }} />
        <div className="absolute -bottom-20 -right-20 w-80 h-80 rounded-full opacity-10" style={{ background: 'var(--secondary)' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full opacity-5" style={{ background: 'var(--accent)' }} />

        {/* Logo */}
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

        {/* Centre Content */}
        <div className="relative z-10 space-y-8">
          <div className="space-y-4">
            <h2 className="text-4xl font-black text-white leading-tight">
              Your career<br />command centre.
            </h2>
            <p className="text-lg leading-relaxed" style={{ color: 'rgba(255,255,255,0.6)' }}>
              Post jobs, manage applications, and grow your team with the intelligent platform built for modern companies.
            </p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-4">
            {[
              { label: 'Active Jobs', value: '12k+' },
              { label: 'Companies', value: '3.2k' },
              { label: 'Monthly Applicants', value: '80k' },
              { label: 'Avg. Time to Hire', value: '12 days' },
            ].map(({ label, value }) => (
              <div key={label} className="rounded-2xl p-4" style={{ background: 'rgba(255,255,255,0.06)' }}>
                <p className="text-2xl font-black text-white">{value}</p>
                <p className="text-xs mt-1 font-medium" style={{ color: 'rgba(255,255,255,0.5)' }}>{label}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs relative z-10" style={{ color: 'rgba(255,255,255,0.3)' }}>
          © 2026 ZuqoLab CareerFlow. All rights reserved.
        </p>
      </div>

      {/* Right Panel — Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6">
          {/* Mobile Logo */}
          <div className="lg:hidden">
            <Link href="/" className="inline-block transition-transform hover:scale-105">
              <img src="/logos/logo.png" alt="CareerFlow Logo" className="h-10 w-auto" />
            </Link>
          </div>

          <div>
            <h1 className="text-3xl font-black tracking-tight" style={{ color: 'var(--primary)' }}>Welcome back</h1>
            <p className="mt-2 text-sm" style={{ color: 'color-mix(in srgb, var(--primary) 50%, transparent)' }}>
              Sign in to your account
            </p>
          </div>

          {/* Access Denied Alert */}
          {error === 'access_denied' && (
            <div className="flex items-start gap-3 p-4 rounded-xl border" style={{ background: 'rgba(239,68,68,0.05)', borderColor: 'rgba(239,68,68,0.2)' }}>
              <AlertCircle size={18} className="shrink-0 mt-0.5 text-red-500" />
              <p className="text-sm font-medium text-red-600">You don't have permission to access that page.</p>
            </div>
          )}

          {error === 'social_auth_failed' && (
            <div className="flex items-start gap-3 p-4 rounded-xl border" style={{ background: 'rgba(239,68,68,0.05)', borderColor: 'rgba(239,68,68,0.2)' }}>
              <AlertCircle size={18} className="shrink-0 mt-0.5 text-red-500" />
              <p className="text-sm font-medium text-red-600">Social authentication failed. Please try again.</p>
            </div>
          )}

          {/* Global Error */}
          {globalError && (
            <div className="flex items-start gap-3 p-4 rounded-xl border" style={{ background: 'rgba(239,68,68,0.05)', borderColor: 'rgba(239,68,68,0.2)' }}>
              <AlertCircle size={18} className="shrink-0 mt-0.5 text-red-500" />
              <p className="text-sm font-medium text-red-600">{globalError}</p>
            </div>
          )}

          <form className="space-y-5">
            {/* Email */}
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
                    boxShadow: fieldErrors.email ? 'none' : 'none',
                  }}
                  onFocus={e => { e.target.style.border = `1.5px solid var(--secondary)`; }}
                  onBlur={e => { e.target.style.border = fieldErrors.email ? '1.5px solid rgb(239,68,68)' : '1.5px solid transparent'; }}
                />
              </div>
              {fieldErrors.email && <p className="text-xs text-red-500 font-medium">{fieldErrors.email[0]}</p>}
            </div>

            {/* Password */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>
                  Password
                </label>
                <Link href="/forgot-password" className="text-xs font-bold transition-colors hover:underline" style={{ color: 'var(--secondary)' }}>
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'color-mix(in srgb, var(--primary) 35%, transparent)' }} />
                <input
                  id="password"
                  type={showPw ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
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

            {/* Submit */}
            <button
              // id="login-submit-btn"
              // type="submit"
              onClick={handleSubmit}
              disabled={loading}
              className="w-full h-11 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 transition-all disabled:opacity-60"
              style={{
                background: 'var(--secondary)',
                boxShadow: '0 4px 14px color-mix(in srgb, var(--secondary) 30%, transparent)',
              }}
            >
              {loading ? <><Loader2 size={18} className="animate-spin" /> Signing in...</> : 'Sign In'}
            </button>
          </form>

          {/* Separator */}
          <div className="relative flex items-center justify-center my-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t" style={{ borderColor: 'color-mix(in srgb, var(--primary) 10%, transparent)' }} />
            </div>
            <span className="relative px-3 text-xs uppercase tracking-widest font-bold" style={{ color: 'color-mix(in srgb, var(--primary) 40%, transparent)', background: 'var(--background)' }}>
              Or continue with
            </span>
          </div>

          {/* Social Buttons */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleSocialLogin('google')}
              disabled={loading}
              className="flex items-center justify-center gap-2 h-11 px-4 rounded-xl border font-bold text-xs uppercase tracking-wider transition-all disabled:opacity-60"
              style={{
                borderColor: 'color-mix(in srgb, var(--primary) 15%, transparent)',
                background: 'color-mix(in srgb, var(--primary) 2%, transparent)',
                color: 'var(--primary)',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'color-mix(in srgb, var(--primary) 6%, transparent)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'color-mix(in srgb, var(--primary) 2%, transparent)'; }}
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.92h6.69c-.29 1.5-.1.14-.1.14v3.29h2.24l.02.01c.02.01 2.895-1.92 2.895-5.29z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.97-1.08 7.96-2.91l-3.87-3c-1.08.72-2.46 1.16-4.09 1.16-3.15 0-5.81-2.13-6.76-5.01H1.05v3.1A11.996 11.996 0 0012 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.24 14.24a7.16 7.16 0 010-4.48v-3.1H1.05a11.996 11.996 0 000 10.68l4.19-3.1z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.96 1.19 15.24 0 12 0 7.31 0 3.25 2.69 1.05 6.66l4.19 3.1c.95-2.88 3.61-5.01 6.76-5.01z"
                />
              </svg>
              Google
            </button>
            <button
              type="button"
              onClick={() => handleSocialLogin('github')}
              disabled={loading}
              className="flex items-center justify-center gap-2 h-11 px-4 rounded-xl border font-bold text-xs uppercase tracking-wider transition-all disabled:opacity-60"
              style={{
                borderColor: 'color-mix(in srgb, var(--primary) 15%, transparent)',
                background: 'color-mix(in srgb, var(--primary) 2%, transparent)',
                color: 'var(--primary)',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'color-mix(in srgb, var(--primary) 6%, transparent)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'color-mix(in srgb, var(--primary) 2%, transparent)'; }}
            >
              <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24" style={{ color: 'var(--primary)' }}>
                <path fillRule="evenodd" clipRule="evenodd" d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.11.82-.26.82-.577v-2.234c-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.43.372.82 1.102.82 2.222v3.293c0 .319.22.694.825.576C20.565 21.795 24 17.3 24 12c0-6.63-5.37-12-12-12z" />
              </svg>
              GitHub
            </button>
          </div>

          {/* Register link */}
          <p className="text-center text-sm" style={{ color: 'color-mix(in srgb, var(--primary) 55%, transparent)' }}>
            Don't have an account?{' '}
            <Link href="/register" className="font-bold transition-colors hover:underline" style={{ color: 'var(--secondary)' }}>
              Register Now
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
