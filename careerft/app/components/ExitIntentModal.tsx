'use client';

import React, { useState, useEffect } from 'react';
import { X, Mail, Sparkles, ArrowRight } from 'lucide-react';

export function ExitIntentModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [hasShown, setHasShown] = useState(false);

  useEffect(() => {
    const handleMouseLeave = (e: MouseEvent) => {
      if (e.clientY <= 20 && !hasShown) {
        setIsOpen(true);
        setHasShown(true);
      }
    };

    document.addEventListener('mouseleave', handleMouseLeave);
    return () => document.removeEventListener('mouseleave', handleMouseLeave);
  }, [hasShown]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    
    // In a real app, call Brevo API or your own endpoint
    console.log('Subscribing:', email);
    setSubmitted(true);
    setTimeout(() => setIsOpen(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-6 animate-in fade-in duration-300">
      <div className="absolute inset-0 bg-[var(--primary)]/90 backdrop-blur-sm" onClick={() => setIsOpen(false)} />
      
      <div className="relative w-full max-w-lg bg-white rounded-[2rem] overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300">
        <button 
          onClick={() => setIsOpen(false)}
          className="absolute top-6 right-6 p-2 text-[var(--primary)]/20 hover:text-[var(--primary)] transition-colors"
        >
          <X size={24} />
        </button>

        <div className="p-12 text-center space-y-8">
          <div className="w-20 h-20 bg-[var(--secondary)]/10 rounded-3xl flex items-center justify-center mx-auto">
            <Sparkles className="text-[var(--secondary)]" size={40} />
          </div>

          <div className="space-y-4">
            <h2 className="text-4xl font-black text-[var(--primary)] tracking-tight">Wait! Don't leave yet.</h2>
            <p className="text-soft font-medium leading-relaxed">
              Join 5,000+ professionals getting exclusive remote job opportunities and career hacks delivered weekly.
            </p>
          </div>

          {submitted ? (
            <div className="py-4 text-emerald-500 font-black flex items-center justify-center gap-2 animate-in slide-in-from-top-2">
              <Sparkles size={20} />
              Welcome to the flow!
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative">
                <Mail className="absolute left-5 top-1/2 -translate-y-1/2 text-[var(--primary)]/30" size={20} />
                <input 
                  type="email"
                  placeholder="your@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-16 pl-14 pr-6 bg-soft/10 rounded-2xl font-bold text-[var(--primary)] placeholder:text-[var(--primary)]/20 focus:outline-none focus:ring-2 focus:ring-[var(--secondary)] transition-all"
                  required
                />
              </div>
              <button 
                type="submit"
                className="w-full h-16 bg-[var(--primary)] text-white rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-3 group hover:scale-[1.02] active:scale-95 transition-all shadow-xl"
              >
                Get Job Alerts
                <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
              </button>
            </form>
          )}

          <p className="text-[10px] font-black uppercase tracking-widest text-[var(--primary)]/20">
            No spam. Just career-defining opportunities.
          </p>
        </div>
      </div>
    </div>
  );
}
