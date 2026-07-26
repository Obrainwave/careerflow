'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Mail, Phone, MessageCircle, Info, Loader2, X, Lock, CheckCircle2, Sparkles, ArrowRight } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import toast from 'react-hot-toast';

interface Props {
  job: {
    id: number;
    slug: string;
  };
  user: any | null;
}

export default function AdminContactReveal({ job, user }: Props) {
  const [revealedContact, setRevealedContact] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const router = useRouter();

  const handleReveal = async () => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }

    if (user.role !== 'user') {
      toast.error('Only Job Seekers can view contact details');
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest(`/admin-sourced-jobs/${job.id}/reveal-contact`, { method: 'POST' });
      if (data && data.contact) {
        setRevealedContact(data.contact);
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to reveal contact details');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="rounded-[1rem] p-2 md:p-6 mb-4 bg-transparent border-none">
        <h2 className="text-xl md:text-3xl font-bold mb-4 text-blue-700 underline">Method of Application</h2>

        {revealedContact ? (
          <div className="space-y-4">
            {revealedContact.email && (
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1 mb-1"><Mail size={12} /> Email</p>
                <a href={`mailto:${revealedContact.email}`} className="text-blue-600 font-medium hover:underline break-all">{revealedContact.email}</a>
              </div>
            )}
            {revealedContact.phone && (
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1 mb-1"><Phone size={12} /> Phone</p>
                <a href={`tel:${revealedContact.phone}`} className="text-blue-600 font-medium hover:underline">{revealedContact.phone}</a>
              </div>
            )}
            {revealedContact.whatsapp && (
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1 mb-1"><MessageCircle size={12} /> WhatsApp</p>
                <a href={`https://wa.me/${revealedContact.whatsapp.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 font-medium hover:underline">{revealedContact.whatsapp}</a>
              </div>
            )}
            {revealedContact.instructions && (
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1 mb-1"><Info size={12} /> Instructions</p>
                <p className="text-sm text-slate-700 whitespace-pre-wrap">{revealedContact.instructions}</p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-slate-300 font-mono text-lg space-y-1 hidden md:block">
              <div>*************************</div>
              <div>*************************</div>
              <div>*************************</div>
            </div>
            <div className="text-slate-300 font-mono text-sm space-y-1 block md:hidden">
              <div>*****************</div>
              <div>*****************</div>
              <div>*****************</div>
            </div>
            <button
              onClick={handleReveal}
              disabled={loading}
              className="w-full sm:w-auto px-8 py-2 md:py-2.5 bg-primary text-white rounded-lg font-bold text-sm transition-all hover:bg-secondary flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : null}
              Reveal Contact Details
            </button>
          </div>
        )}
      </div>

      {showAuthModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          {/* Backdrop with Blur */}
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-md transition-opacity animate-in fade-in duration-300"
            onClick={() => setShowAuthModal(false)}
          />

          {/* Super Professional & Mobile Responsive Modal Content */}
          <div className="relative bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-300 z-10 my-auto">
            {/* Top Decorative Gradient Line */}
            <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-primary shrink-0" />

            {/* Close Button */}
            <button
              onClick={() => setShowAuthModal(false)}
              className="absolute top-3 right-3 sm:top-4 sm:right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all duration-200 z-20"
              aria-label="Close"
            >
              <X size={18} className="sm:w-5 sm:h-5" />
            </button>

            {/* Scrollable Content Container */}
            <div className="p-5 sm:p-8 overflow-y-auto custom-scrollbar">
              {/* Header Icon Badge */}
              <div className="flex justify-center mb-3 sm:mb-4">
                <div className="relative">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-xl shadow-blue-500/25 ring-4 sm:ring-8 ring-blue-50">
                    <Lock size={22} className="sm:w-6 sm:h-6" />
                  </div>
                  <div className="absolute -top-1 -right-1 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-amber-400 border-2 border-white flex items-center justify-center text-amber-950 shadow-sm">
                    <Sparkles size={10} className="sm:w-3 sm:h-3 fill-amber-950" />
                  </div>
                </div>
              </div>

              {/* Title & Description */}
              <div className="text-center space-y-1.5 sm:space-y-2 mb-5 sm:mb-7">
                <h3 className="text-xl sm:text-2xl font-black text-primary tracking-tight">
                  Unlock Contact Details
                </h3>
                <p className="text-slate-600 text-xs sm:text-sm leading-relaxed max-w-sm mx-auto font-medium">
                  Create a free CareerFlow account to view application contact details and apply for this job.
                </p>
              </div>

              {/* Premium Benefits Box */}
              <div className="bg-gradient-to-br from-slate-50 to-blue-50/30 rounded-2xl p-4 sm:p-5 border border-slate-100/80 mb-5 sm:mb-7 shadow-inner">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-blue-700 bg-blue-100/80 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md">
                    Account Member Benefits
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                  {[
                    'Apply faster',
                    'Save jobs',
                    'Build your resume',
                    'Access interview preparation'
                  ].map((benefit, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                        <CheckCircle2 size={12} className="sm:w-[14px] sm:h-[14px] stroke-[2.5]" />
                      </div>
                      <span className="text-xs font-bold text-slate-800">{benefit}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 md:space-y-2.5">
                <button
                  onClick={() => router.push(`/register?redirect=/jobs/${job.slug}`)}
                  className="w-full h-10 md:h-12 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-lg md:rounded-xl shadow-lg shadow-blue-600/25 hover:shadow-blue-600/40 hover:scale-[1.01] active:scale-[0.99] transition-all duration-200 flex items-center justify-center gap-2 text-xs sm:text-sm"
                >
                  <span>Create Free Account</span>
                  <ArrowRight size={16} />
                </button>

                <button
                  onClick={() => router.push(`/login?redirect=/jobs/${job.slug}`)}
                  className="w-full h-10 md:h-12 bg-white border-2 border-slate-200 hover:border-slate-300 text-slate-800 font-bold rounded-lg md:rounded-xl transition-all duration-200 hover:bg-slate-50 active:scale-[0.99] text-xs sm:text-sm"
                >
                  Login to Existing Account
                </button>
              </div>

              {/* Footer text */}
              <p className="text-center text-[10px] sm:text-xs text-slate-400 font-medium mt-4 sm:mt-6">
                By continuing, you agree to CareerFlow&apos;s{' '}
                <Link href="/terms" target="_blank" className="underline hover:text-slate-600 font-semibold transition-colors">
                  Terms of Service
                </Link>{' '}
                &amp;{' '}
                <Link href="/privacy" target="_blank" className="underline hover:text-slate-600 font-semibold transition-colors">
                  Privacy Policy
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
