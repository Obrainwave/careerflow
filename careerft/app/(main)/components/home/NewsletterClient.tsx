'use client';

import React, { useState } from 'react';
import { Send, Loader2 } from 'lucide-react';
import { jobBoardApi } from '@/lib/api';
import toast from 'react-hot-toast';

export default function NewsletterClient() {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [isSubscribing, setIsSubscribing] = useState(false);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail) return;
    setIsSubscribing(true);
    try {
      const res = await jobBoardApi.subscribeNewsletter({ email: newsletterEmail });
      toast.success(res.message || 'Successfully subscribed!');
      setNewsletterEmail('');
    } catch (error: any) {
      toast.error(error.message || 'Failed to subscribe');
    } finally {
      setIsSubscribing(false);
    }
  };

  return (
    <div className="relative rounded-[40px] bg-[#071275] px-8 sm:px-12 md:px-16 py-10 overflow-hidden shadow-2xl text-center flex flex-col items-center justify-center space-y-6 border border-white/5">
      <div className="absolute right-[-10%] top-[-20%] w-[400px] h-[400px] bg-blue-500/10 rounded-full blur-[80px] pointer-events-none" />
      <div className="absolute left-[-10%] bottom-[-20%] w-[350px] h-[350px] bg-[#2563EB]/10 rounded-full blur-[60px] pointer-events-none" />

      <div className="space-y-3 z-10 max-w-xl">
        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#38BDF8]">Daily Notifications</span>
        <h3 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
          Subscribe Our Newsletter To Get Daily Job Alert
        </h3>
        <p className="text-xs sm:text-sm text-blue-100/70 font-medium leading-relaxed">
          Stay updated with remote job listings, trending salary guides, and expert interview strategies sent directly to your inbox.
        </p>
      </div>

      <form
        onSubmit={handleNewsletterSubmit}
        className="w-full max-w-lg px-2 py-1 bg-white/10 backdrop-blur-md rounded-xl sm:rounded-[24px] border border-white/10 flex flex-col sm:flex-row items-center gap-2 z-10 shadow-inner"
      >
        <div className="flex items-center gap-3 flex-1 w-full pl-3">
          <Send className="text-blue-300 shrink-0" size={16} />
          <input
            type="email"
            value={newsletterEmail}
            onChange={(e) => setNewsletterEmail(e.target.value)}
            placeholder="Enter your professional email address..."
            required
            className="w-full h-11 outline-none text-white bg-transparent font-medium placeholder:text-blue-200/50 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={isSubscribing}
          className="w-full sm:w-auto bg-white text-[#071275] px-8 py-3 rounded-md sm:rounded-2xl font-bold text-xs uppercase tracking-wider transition-all hover:bg-blue-50 active:scale-95 shadow-lg shrink-0 flex justify-center items-center gap-2 disabled:opacity-70"
        >
          {isSubscribing ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
          <span>{isSubscribing ? 'Subscribing...' : 'Subscribe'}</span>
        </button>
      </form>
    </div>
  );
}
