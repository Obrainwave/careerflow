'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PenTool, CheckCircle, AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import { authorPortalApi, jobBoardApi } from '@/lib/api';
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

export default function AuthorRegisterPage() {
  const router = useRouter();
  const [countries, setCountries] = useState<any[]>([]);
  const [loadingCountries, setLoadingCountries] = useState(true);

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    const token = localStorage.getItem('auth_token');
    if (userStr && token) {
      try {
        const user = JSON.parse(userStr);
        const role = user?.role;
        const account = user?.account;
        if (role === 'admin' || role === 'superadmin') {
          router.replace('/admin');
        } else if (role === 'company') {
          router.replace('/company');
        } else if (role === 'author' || account === 4) {
          router.replace('/author');
        } else {
          router.replace('/candidate');
        }
      } catch (e) {
        localStorage.removeItem('user');
        localStorage.removeItem('auth_token');
      }
    }
  }, [router]);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
    phone: '',
    country_id: '',
    writing_skill: ''
  });

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadCountries() {
      try {
        const res = await jobBoardApi.getCountries();
        if (Array.isArray(res)) {
          setCountries(res);
          if (res.length > 0) {
            setFormData(prev => ({ ...prev, country_id: String(res[0].id) }));
          }
        }
      } catch (e) {
        console.error('Failed to load countries:', e);
      } finally {
        setLoadingCountries(false);
      }
    }
    loadCountries();
  }, []);

  const writingLength = formData.writing_skill.length;
  const isWritingSkillValid = writingLength >= 300;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isWritingSkillValid) {
      setError('Please write at least 300 characters describing your writing experience.');
      return;
    }

    if (formData.password !== formData.password_confirmation) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await authorPortalApi.register(formData);
      if (res && (res.status === 'success' || res.message)) {
        router.push(`/verify-email?email=${encodeURIComponent(formData.email)}`);
      } else {
        setError(res?.error || 'Registration failed. Please check your details.');
      }
    } catch (err: any) {
      console.error('Author registration error:', err);
      setError(err?.message || err?.error || 'Failed to register author account.');
    } finally {
      setSubmitting(false);
    }
  };

  const strength = getPasswordStrength(formData.password);

  return (
    <div className="min-h-screen bg-[#061276] flex items-center justify-center p-4 md:p-8 font-sans">
      <div className="max-w-2xl w-full bg-white rounded-[28px] shadow-2xl p-6 md:p-10 border border-white/20">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-400 to-primary text-white font-bold flex items-center justify-center mx-auto mb-4 shadow-lg">
            <PenTool className="w-7 h-7" />
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-primary tracking-tight">
            Apply as a Careerflow Author
          </h1>
          <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto">
            Publish high-impact career & tech articles, reach thousands of professionals, and earn revenue per article and qualified reader.
          </p>
        </div>

        {error && (
          <div className="mb-6 bg-rose-50 border border-rose-200 text-rose-800 text-xs md:text-sm p-4 rounded-2xl flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Application Error</p>
              <p>{error}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Full Name */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Full Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Sarah Snow"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:outline-none focus:border-blue-600 focus:bg-white transition-all"
            />
            <p className="text-[11px] text-slate-400 mt-1 italic">
              Firstname must come first, Surname/Lastname must come last
            </p>
          </div>

          {/* Email & Phone */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Email Address <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                required
                placeholder="sarah@example.com"
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:outline-none focus:border-blue-600 focus:bg-white transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Phone Number
              </label>
              <input
                type="tel"
                placeholder="+1 (555) 000-0000"
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:outline-none focus:border-blue-600 focus:bg-white transition-all"
              />
            </div>
          </div>

          {/* Passwords */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Password <span className="text-rose-500">*</span>
              </label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={formData.password}
                onChange={e => setFormData({ ...formData, password: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:outline-none focus:border-blue-600 focus:bg-white transition-all"
              />
              {formData.password && (
                <div className="mt-2 flex items-center gap-3">
                  <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-300" style={{ width: `${strength.score * 25}%`, background: strength.color }} />
                  </div>
                  <span className="text-[10px] font-bold" style={{ color: strength.color }}>{strength.label}</span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Confirm Password <span className="text-rose-500">*</span>
              </label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={formData.password_confirmation}
                onChange={e => setFormData({ ...formData, password_confirmation: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:outline-none focus:border-blue-600 focus:bg-white transition-all"
              />
            </div>
          </div>

          {/* Country Selection */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Country <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={formData.country_id}
              onChange={e => setFormData({ ...formData, country_id: e.target.value })}
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:outline-none focus:border-blue-600 focus:bg-white transition-all"
            >
              {loadingCountries ? (
                <option value="">Loading countries...</option>
              ) : (
                countries.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} (+{c.phonecode})
                  </option>
                ))
              )}
            </select>
          </div>

          {/* About Writing Skill */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                About Your Writing Experience <span className="text-rose-500">*</span>
              </label>
              <span className={`text-xs font-bold ${isWritingSkillValid ? 'text-emerald-600' : 'text-amber-600'}`}>
                {writingLength} / 300 characters min
              </span>
            </div>
            <textarea
              rows={4}
              required
              placeholder="Tell us about your writing background, published works, subjects of expertise, and why you want to write for Careerflow..."
              value={formData.writing_skill}
              onChange={e => setFormData({ ...formData, writing_skill: e.target.value })}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:border-blue-600 focus:bg-white transition-all"
            />
          </div>

          {/* Submit CTA */}
          <button
            type="submit"
            disabled={submitting || !isWritingSkillValid}
            className="w-full py-3 bg-gradient-to-r from-blue-400 to-primary hover:from-blue-500 hover:to-primary text-white font-extrabold text-sm rounded-lg transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-6"
          >
            {submitting ? (
              <span>Submitting Application...</span>
            ) : (
              <>
                <span>Submit Author Application</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          <p className="text-center text-xs text-slate-500 mt-4">
            Already have an author account?{' '}
            <Link href="/login" className="text-blue-600 font-bold hover:underline">
              Log in here
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
