'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

function SocialCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const provider = searchParams.get('provider');
    const code = searchParams.get('code');
    const state = searchParams.get('state') || '';

    if (!provider || !code) {
      setErrorMsg('Invalid request. Missing code or provider.');
      toast.error('Authentication failed.');
      setTimeout(() => router.replace('/login?error=social_auth_failed'), 2000);
      return;
    }

    const authenticateUser = async () => {
      try {
        const res = await fetch(`/api/auth/social/callback/${provider}?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`);
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || 'Authentication failed on server.');
        }

        // Store user details for client-side checks
        localStorage.setItem('user', JSON.stringify(data.user));
        localStorage.setItem('auth_token', 'social_authenticated');
        toast.success(`Welcome back, ${data.user.name}!`);

        // Redirect based on role
        const role = data.user?.role;
        if (role === 'admin' || role === 'superadmin') {
          router.replace('/admin');
        } else if (role === 'company') {
          router.replace('/company');
        } else if (role === 'interviewer') {
          router.replace('/interviewer');
        } else {
          router.replace('/candidate');
        }
      } catch (err: any) {
        console.error('Social login callback error:', err);
        setErrorMsg(err.message || 'Verification failed.');
        toast.error(err.message || 'Social authentication failed.');
        setTimeout(() => router.replace('/login?error=social_auth_failed'), 3000);
      }
    };

    authenticateUser();
  }, [router, searchParams]);

  const providerName = searchParams.get('provider') 
    ? searchParams.get('provider')!.charAt(0).toUpperCase() + searchParams.get('provider')!.slice(1)
    : 'Social';

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden" style={{ background: 'var(--background)' }}>
      {/* Decorative background shapes for rich aesthetics */}
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full opacity-5" style={{ background: 'var(--primary)' }} />
      <div className="absolute -bottom-20 -right-20 w-80 h-80 rounded-full opacity-5" style={{ background: 'var(--secondary)' }} />

      <div className="relative z-10 w-full max-w-md p-8 rounded-3xl border text-center shadow-xl backdrop-blur-md" 
           style={{ 
             background: 'rgba(255, 255, 255, 0.7)', 
             borderColor: 'color-mix(in srgb, var(--primary) 8%, transparent)' 
           }}>
        
        {/* Logo */}
        <div className="flex justify-center mb-6">
          <img src="/logos/logo.png" alt="CareerFlow Logo" className="h-10 w-auto" />
        </div>

        {errorMsg ? (
          <div className="space-y-4">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-red-100 text-red-500 mb-2">
              <AlertCircle size={24} />
            </div>
            <h2 className="text-xl font-black text-slate-800">Authentication Error</h2>
            <p className="text-sm text-slate-500 font-medium leading-relaxed">{errorMsg}</p>
            <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider animate-pulse">Redirecting to Login...</p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="relative flex items-center justify-center w-16 h-16 mx-auto">
              <div className="absolute inset-0 rounded-full border-4 border-slate-100 border-t-secondary animate-spin" style={{ borderColor: 'color-mix(in srgb, var(--secondary) 15%, transparent)', borderTopColor: 'var(--secondary)' }} />
              <Loader2 className="w-6 h-6 text-secondary animate-pulse" style={{ color: 'var(--secondary)' }} />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-black text-slate-800">Securing Session</h2>
              <p className="text-sm text-slate-500 font-medium">
                Authenticating with {providerName} and building your command centre...
              </p>
            </div>
            
            <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden relative">
              <div className="absolute top-0 bottom-0 left-0 bg-secondary rounded-full animate-progress" style={{ background: 'var(--secondary)', width: '60%' }} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SocialCallbackPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--background)' }}>
        <Loader2 className="w-8 h-8 text-slate-400 animate-spin" />
      </div>
    }>
      <SocialCallbackContent />
    </Suspense>
  );
}
