'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2, Lock, Mail, User, Phone, Building2, Globe, AlertCircle, CheckCircle2 } from 'lucide-react';
import { authApi } from '@/lib/api';
import toast from 'react-hot-toast';

interface FormData {
  name: string;
  company_name: string;
  email: string;
  password: string;
  password_confirmation: string;
  phone: string;
  website: string;
  role: 'user' | 'company';
}

interface PasswordStrength {
  score: number;  // 0–4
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

export default function RegisterPage() {
  const router = useRouter();

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    const token = localStorage.getItem('auth_token');
    if (userStr && token) {
      try {
        const user = JSON.parse(userStr);
        const role = user?.role;
        if (role === 'admin' || role === 'superadmin') {
          router.replace('/admin');
        } else if (role === 'company') {
          router.replace('/company');
        } else {
          router.replace('/candidate');
        }
      } catch (e) {
        localStorage.removeItem('user');
        localStorage.removeItem('auth_token');
      }
    }
  }, [router]);

  const [form, setForm] = useState<FormData>({
    name: '', company_name: '', email: '', password: '',
    password_confirmation: '', phone: '', website: '',
    role: 'user', // Default to individual
  });
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [globalError, setGlobalError] = useState('');

  const strength = getPasswordStrength(form.password);

  const set = (key: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(prev => ({ ...prev, [key]: e.target.value }));

  const setRole = (role: 'user' | 'company') => {
    setForm(prev => ({ ...prev, role }));
    setFieldErrors({}); // Clear errors when switching
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFieldErrors({});
    setGlobalError('');

    try {
      await authApi.register(form);
      toast.success('Account created! Please verify your email.');
      router.push(`/verify-email?email=${encodeURIComponent(form.email)}`);
    } catch (err: any) {
      if (err.errors) {
        setFieldErrors(err.errors);
        toast.error('Please check the form for errors.');
      } else {
        const msg = err.error ?? 'Registration failed. Please try again.';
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
              {form.role === 'company' ? 'Start hiring\nsmarter today.' : 'Find your\ndream career.'}
            </h2>
            <p className="text-lg leading-relaxed" style={{ color: 'rgba(255,255,255,0.6)' }}>
              {form.role === 'company'
                ? 'Join thousands of companies posting jobs and finding qualified candidates on CareerFlow.'
                : 'Connect with top-tier companies and discover opportunities that match your skills and passion.'}
            </p>
          </div>

          {/* Feature list */}
          <div className="space-y-4">
            {(form.role === 'company' ? [
              'Post unlimited job listings',
              'Smart candidate matching with AI',
              'Analytics & hiring insights dashboard',
              'Branded company profile page',
            ] : [
              'Personalized job recommendations',
              'One-click resume builder',
              'Direct connection with top employers',
              'Exclusive career growth insights',
            ]).map(feat => (
              <div key={feat} className="flex items-center gap-3">
                <CheckCircle2 size={20} style={{ color: 'var(--accent)' }} />
                <span className="text-sm font-medium" style={{ color: 'rgba(255,255,255,0.75)' }}>{feat}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs relative z-10" style={{ color: 'rgba(255,255,255,0.3)' }}>© 2026 ZuqoLab CareerFlow. All rights reserved.</p>
      </div>

      {/* Right Panel — Registration Form */}
      <div className="flex-1 flex items-start justify-center p-6 sm:p-12 overflow-y-auto">
        <div className="w-full max-w-lg space-y-6">
          {/* Mobile Logo */}
          <div className="lg:hidden">
            <Link href="/" className="inline-block transition-transform hover:scale-105">
              <img src="/logos/logo.png" alt="CareerFlow Logo" className="h-10 w-auto" />
            </Link>
          </div>

          <div>
            <h1 className="text-3xl font-black tracking-tight" style={{ color: 'var(--primary)' }}>Create account</h1>
            <p className="mt-2 text-sm" style={{ color: 'color-mix(in srgb, var(--primary) 50%, transparent)' }}>
              Join CareerFlow to unlock your professional potential.
            </p>
          </div>

          {/* Role Switcher */}
          <div className="p-1.5 rounded-2xl border border-secondary bg-slate-50 flex items-center gap-1">
            <button
              type="button"
              onClick={() => setRole('user')}
              className={`flex-1 py-3 rounded-xl text-[9px] md:text-xs font-black uppercase tracking-widest transition-all ${form.role === 'user' ? 'bg-white text-secondary shadow-md' : 'text-slate-400'
                }`}
            >
              I'm a Job Seeker
            </button>
            <button
              type="button"
              onClick={() => setRole('company')}
              className={`flex-1 py-3 rounded-xl text-[9px] md:text-xs font-black uppercase tracking-widest transition-all ${form.role === 'company' ? 'bg-white text-secondary shadow-md' : 'text-slate-400'
                }`}
            >
              I'm an Employer
            </button>
          </div>

          {/* Global Error */}
          {globalError && (
            <div className="flex items-start gap-3 p-4 rounded-xl border" style={{ background: 'rgba(239,68,68,0.05)', borderColor: 'rgba(239,68,68,0.2)' }}>
              <AlertCircle size={18} className="shrink-0 mt-0.5 text-red-500" />
              <p className="text-sm font-medium text-red-600">{globalError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Name + Company (two-column) */}
            <div className={`grid grid-cols-1 ${form.role === 'company' ? 'sm:grid-cols-2' : ''} gap-4`}>
              {/* Your Name */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>Full Name</label>
                <div className="relative">
                  <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'color-mix(in srgb, var(--primary) 35%, transparent)' }} />
                  <input id="reg-name" type="text" required autoComplete="name" value={form.name} onChange={set('name')} placeholder="Jane Smith"
                    className={inputClass('name')} style={inputStyle('name')} onFocus={focusStyle} onBlur={blurStyle('name')} />
                </div>
                {fieldErrors.name && <p className="text-xs text-red-500">{fieldErrors.name[0]}</p>}
              </div>

              {/* Company Name */}
              {form.role === 'company' && (
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>Company Name</label>
                  <div className="relative">
                    <Building2 size={16} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'color-mix(in srgb, var(--primary) 35%, transparent)' }} />
                    <input id="reg-company" type="text" required value={form.company_name} onChange={set('company_name')} placeholder="Acme Corp"
                      className={inputClass('company_name')} style={inputStyle('company_name')} onFocus={focusStyle} onBlur={blurStyle('company_name')} />
                  </div>
                  {fieldErrors.company_name && <p className="text-xs text-red-500">{fieldErrors.company_name[0]}</p>}
                </div>
              )}
            </div>

            {/* Email */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>{form.role === 'company' ? 'Work Email' : 'Email Address'}</label>
              <div className="relative">
                <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'color-mix(in srgb, var(--primary) 35%, transparent)' }} />
                <input id="reg-email" type="email" required autoComplete="email" value={form.email} onChange={set('email')} placeholder="jane@example.com"
                  className={inputClass('email')} style={inputStyle('email')} onFocus={focusStyle} onBlur={blurStyle('email')} />
              </div>
              {fieldErrors.email && <p className="text-xs text-red-500">{fieldErrors.email[0]}</p>}
            </div>

            {/* Phone + Website */}
            <div className={`grid grid-cols-1 ${form.role === 'company' ? 'sm:grid-cols-2' : ''} gap-4`}>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>Phone <span style={{ color: 'color-mix(in srgb, var(--primary) 35%, transparent)', fontWeight: 400 }}>(optional)</span></label>
                <div className="relative">
                  <Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'color-mix(in srgb, var(--primary) 35%, transparent)' }} />
                  <input id="reg-phone" type="tel" value={form.phone} onChange={set('phone')} placeholder="+1 555 000 0000"
                    className={inputClass('phone')} style={inputStyle('phone')} onFocus={focusStyle} onBlur={blurStyle('phone')} />
                </div>
              </div>
              {form.role === 'company' && (
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>Website <span style={{ color: 'color-mix(in srgb, var(--primary) 35%, transparent)', fontWeight: 400 }}>(optional)</span></label>
                  <div className="relative">
                    <Globe size={16} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'color-mix(in srgb, var(--primary) 35%, transparent)' }} />
                    <input id="reg-website" type="url" value={form.website} onChange={set('website')} placeholder="https://acme.com"
                      className={inputClass('website')} style={inputStyle('website')} onFocus={focusStyle} onBlur={blurStyle('website')} />
                  </div>
                  {fieldErrors.website && <p className="text-xs text-red-500">{fieldErrors.website[0]}</p>}
                </div>
              )}
            </div>
            <div className="flex flex-col md:flex-row gap-2">
              {/* Password */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>Password</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'color-mix(in srgb, var(--primary) 35%, transparent)' }} />
                  <input id="reg-password" type={showPw ? 'text' : 'password'} required autoComplete="new-password" value={form.password} onChange={set('password')} placeholder="Min. 8 chars, upper, lower, number"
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
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>Confirm Password</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'color-mix(in srgb, var(--primary) 35%, transparent)' }} />
                  <input id="reg-password-confirm" type={showConfirmPw ? 'text' : 'password'} required autoComplete="new-password" value={form.password_confirmation} onChange={set('password_confirmation')} placeholder="Repeat your password"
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
              id="register-submit-btn"
              type="submit"
              disabled={loading}
              className="w-full h-11 py-3 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 transition-all disabled:opacity-60"
              style={{ background: 'var(--secondary)', boxShadow: '0 4px 14px color-mix(in srgb, var(--secondary) 30%, transparent)' }}
            >
              {loading ? (
                <><Loader2 size={18} className="animate-spin" /> Creating account...</>
              ) : (
                `Create ${form.role === 'company' ? 'Company' : 'Candidate'} Account`
              )}
            </button>

            <p className="text-center text-xs" style={{ color: 'color-mix(in srgb, var(--primary) 40%, transparent)' }}>
              By creating an account you agree to our{' '}
              <Link href="/terms" className="font-bold underline">Terms of Service</Link>
              {' '}and{' '}
              <Link href="/privacy" className="font-bold underline">Privacy Policy</Link>.
            </p>
          </form>

          {form.role === 'user' && (
            <>
              {/* Separator */}
              <div className="relative flex items-center justify-center my-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t" style={{ borderColor: 'color-mix(in srgb, var(--primary) 10%, transparent)' }} />
                </div>
                <span className="relative px-3 text-xs uppercase tracking-widest font-bold" style={{ color: 'color-mix(in srgb, var(--primary) 40%, transparent)', background: 'var(--background)' }}>
                  Or sign up with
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
            </>
          )}

          <p className="text-center text-sm" style={{ color: 'color-mix(in srgb, var(--primary) 55%, transparent)' }}>
            Already have an account?{' '}
            <Link href="/login" className="font-bold hover:underline" style={{ color: 'var(--secondary)' }}>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
