'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import { Eye, EyeOff, Loader2, Lock, Mail, Building2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { authApi } from '@/lib/api';
import toast from 'react-hot-toast';

interface FormData {
  email: string;
  password: string;
  password_confirmation: string;
}

interface PasswordStrength {
  score: number;
  label: string;
  color: string;
}

function getPasswordStrength(pw: string): PasswordStrength {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  const levels: PasswordStrength[] = [
    { score: 0, label: '', color: '' },
    { score: 1, label: 'Weak', color: '#ef4444' },
    { score: 2, label: 'Fair', color: '#f59e0b' },
    { score: 3, label: 'Good', color: '#3b82f6' },
    { score: 4, label: 'Strong', color: '#10b981' },
  ];
  return levels[score];
}

export default function ClaimAccountPage() {
  const router = useRouter();
  const params = useParams();
  const token = params.token as string;

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [initialError, setInitialError] = useState('');
  const [companyName, setCompanyName] = useState('');

  const [form, setForm] = useState<FormData>({
    email: '',
    password: '',
    password_confirmation: '',
  });

  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [globalError, setGlobalError] = useState('');

  const strength = getPasswordStrength(form.password);

  useEffect(() => {
    // If logged in, redirect them based on role
    const userStr = localStorage.getItem('user');
    const auth_token = localStorage.getItem('auth_token');
    if (userStr && auth_token) {
      router.replace('/');
      return;
    }

    if (!token) {
      setInitialError('Invalid claim link.');
      setLoadingInitial(false);
      return;
    }

    authApi.getClaimInfo(token)
      .then(res => {
        setCompanyName(res.company_name);
        setForm(prev => ({ ...prev, email: res.email || '' }));
      })
      .catch(err => {
        setInitialError(err.error || 'This link has expired or is invalid.');
      })
      .finally(() => {
        setLoadingInitial(false);
      });
  }, [token, router]);

  const set = (key: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(prev => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFieldErrors({});
    setGlobalError('');

    try {
      const res = await authApi.completeClaim(token, form);
      localStorage.setItem('auth_token', res.token);
      localStorage.setItem('user', JSON.stringify(res.user));
      toast.success('Account activated successfully!');
      
      // Emit auth event for global state
      window.dispatchEvent(new Event('auth-change'));
      
      router.replace('/company');
    } catch (err: any) {
      if (err.errors) {
        setFieldErrors(err.errors);
        toast.error('Please check the form for errors.');
      } else {
        const msg = err.error ?? 'Activation failed. Please try again.';
        setGlobalError(msg);
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const inputClass = (field: keyof FormData) =>
    `w-full pl-11 h-11 pr-4 py-3.5 rounded-xl outline-none font-medium text-sm transition-all`;

  const inputStyle = (field: keyof FormData) => ({
    background: 'color-mix(in srgb, var(--primary) 4%, transparent)',
    color: 'var(--primary)',
    border: fieldErrors[field] ? '1.5px solid rgb(239,68,68)' : '1.5px solid transparent',
  });

  const focusStyle = (e: React.FocusEvent<HTMLInputElement>) => {
    e.target.style.border = '1.5px solid var(--secondary)';
  };
  const blurStyle = (field: keyof FormData) => (e: React.FocusEvent<HTMLInputElement>) => {
    e.target.style.border = fieldErrors[field] ? '1.5px solid rgb(239,68,68)' : '1.5px solid transparent';
  };

  if (loadingInitial) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="animate-spin w-8 h-8 text-primary" />
      </div>
    );
  }

  if (initialError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 max-w-md w-full text-center space-y-4">
          <div className="w-16 h-16 bg-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto">
            <AlertCircle size={32} />
          </div>
          <h2 className="text-xl font-bold text-slate-800">Link Invalid or Expired</h2>
          <p className="text-slate-600 text-sm">{initialError}</p>
          <div className="pt-4">
            <Link href="/register" className="text-secondary font-bold hover:underline">
              Go to Registration
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--background)' }}>
      {/* Left Panel — Brand */}
      <div
        className="hidden lg:flex flex-col justify-between w-[42%] p-16 relative overflow-hidden"
        style={{ background: 'var(--primary)' }}
      >
        <div className="absolute -top-32 -right-20 w-80 h-80 rounded-full opacity-10" style={{ background: 'var(--accent)' }} />
        <div className="absolute bottom-0 left-0 w-96 h-96 rounded-full opacity-5" style={{ background: 'var(--secondary)' }} />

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

        {/* Content */}
        <div className="relative z-10 space-y-8">
          <div className="space-y-4">
            <h2 className="text-4xl font-black text-white leading-tight">
              Welcome to<br />CareerFlow.
            </h2>
            <p className="text-lg leading-relaxed" style={{ color: 'rgba(255,255,255,0.6)' }}>
              Activate your employer access for <strong>{companyName}</strong> and start managing your candidates immediately.
            </p>
          </div>

          {/* Feature list */}
          <div className="space-y-4">
            {[
              'Review candidate profiles directly',
              'Smart candidate matching with AI',
              'Analytics & hiring insights dashboard',
              'Branded company profile page',
            ].map(feat => (
              <div key={feat} className="flex items-center gap-3">
                <CheckCircle2 size={20} style={{ color: 'var(--accent)' }} />
                <span className="text-sm font-medium" style={{ color: 'rgba(255,255,255,0.75)' }}>{feat}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs relative z-10" style={{ color: 'rgba(255,255,255,0.3)' }}>© 2026 ZuqoLab CareerFlow. All rights reserved.</p>
      </div>

      {/* Right Panel — Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 overflow-y-auto">
        <div className="w-full max-w-lg space-y-6">
          {/* Mobile Logo */}
          <div className="lg:hidden">
            <Link href="/" className="inline-block transition-transform hover:scale-105">
              <img src="/logos/logo.png" alt="CareerFlow Logo" className="h-10 w-auto" />
            </Link>
          </div>

          <div>
            <h1 className="text-3xl font-black tracking-tight" style={{ color: 'var(--primary)' }}>Activate Account</h1>
            <p className="mt-2 text-sm" style={{ color: 'color-mix(in srgb, var(--primary) 50%, transparent)' }}>
              Set a password for your employer account to gain full access.
            </p>
          </div>

          {/* Global Error */}
          {globalError && (
            <div className="flex items-start gap-3 p-4 rounded-xl border" style={{ background: 'rgba(239,68,68,0.05)', borderColor: 'rgba(239,68,68,0.2)' }}>
              <AlertCircle size={18} className="shrink-0 mt-0.5 text-red-500" />
              <p className="text-sm font-medium text-red-600">{globalError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Disabled Company Name (visual only) */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>Company</label>
              <div className="relative">
                <Building2 size={16} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'color-mix(in srgb, var(--primary) 35%, transparent)' }} />
                <input type="text" disabled value={companyName} className="w-full pl-11 h-11 pr-4 py-3.5 rounded-xl font-medium text-sm bg-slate-100 text-slate-500 cursor-not-allowed" />
              </div>
            </div>

            {/* Email (Editable) */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>Work Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'color-mix(in srgb, var(--primary) 35%, transparent)' }} />
                <input id="reg-email" type="email" required autoComplete="email" value={form.email} onChange={set('email')} placeholder="jane@example.com"
                  className={inputClass('email')} style={inputStyle('email')} onFocus={focusStyle} onBlur={blurStyle('email')} />
              </div>
              {fieldErrors.email && <p className="text-xs text-red-500">{fieldErrors.email[0]}</p>}
            </div>

            <div className="flex flex-col md:flex-row gap-2">
              {/* Password */}
              <div className="space-y-2 flex-1">
                <label className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>Password</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'color-mix(in srgb, var(--primary) 35%, transparent)' }} />
                  <input id="reg-password" type={showPw ? 'text' : 'password'} required autoComplete="new-password" value={form.password} onChange={set('password')} placeholder="Min. 8 chars"
                    className={`${inputClass('password')} pr-12`} style={inputStyle('password')} onFocus={focusStyle} onBlur={blurStyle('password')} />
                  <button type="button" onClick={() => setShowPw(v => !v)} className="absolute right-4 top-1/2 -translate-y-1/2" style={{ color: 'color-mix(in srgb, var(--primary) 35%, transparent)' }}>
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {/* Strength indicator */}
                {form.password && (
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-300" style={{ width: `${strength.score * 25}%`, background: strength.color }} />
                    </div>
                    <span className="text-[10px] font-bold" style={{ color: strength.color }}>{strength.label}</span>
                  </div>
                )}
                {fieldErrors.password && <p className="text-xs text-red-500">{fieldErrors.password[0]}</p>}
              </div>

              {/* Confirm Password */}
              <div className="space-y-2 flex-1">
                <label className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>Confirm Password</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'color-mix(in srgb, var(--primary) 35%, transparent)' }} />
                  <input id="reg-password-confirm" type={showConfirmPw ? 'text' : 'password'} required autoComplete="new-password" value={form.password_confirmation} onChange={set('password_confirmation')} placeholder="Repeat password"
                    className={`${inputClass('password_confirmation')} pr-12`} style={inputStyle('password_confirmation')} onFocus={focusStyle} onBlur={blurStyle('password_confirmation')} />
                  <button type="button" onClick={() => setShowConfirmPw(v => !v)} className="absolute right-4 top-1/2 -translate-y-1/2" style={{ color: 'color-mix(in srgb, var(--primary) 35%, transparent)' }}>
                    {showConfirmPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {form.password_confirmation && form.password !== form.password_confirmation && (
                  <p className="text-xs text-red-500 font-medium">Passwords do not match.</p>
                )}
                {fieldErrors.password_confirmation && <p className="text-xs text-red-500">{fieldErrors.password_confirmation[0]}</p>}
              </div>
            </div>

            {/* Submit */}
            <button
              id="claim-submit-btn"
              type="submit"
              disabled={loading}
              className="w-full h-11 py-3 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 transition-all disabled:opacity-60"
              style={{ background: 'var(--secondary)', boxShadow: '0 4px 14px color-mix(in srgb, var(--secondary) 30%, transparent)' }}
            >
              {loading ? (
                <><Loader2 size={18} className="animate-spin" /> Activating...</>
              ) : (
                'Activate Account'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
