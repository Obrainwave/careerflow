'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Cookie, X } from 'lucide-react';
import Link from 'next/link';

export default function CookieConsent() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Check if user has already made a choice
    const consent = localStorage.getItem('cookie_consent');
    if (!consent) {
      // Small delay so it doesn't pop up instantly, making it feel smoother
      const timer = setTimeout(() => setShow(true), 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleConsent = (choice: 'accepted' | 'declined') => {
    localStorage.setItem('cookie_consent', choice);
    setShow(false);
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 50, scale: 0.95 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }} // Spring-like cubic-bezier
          className="fixed bottom-12 left-4 right-4 md:bottom-6 md:left-6 md:right-auto z-50 md:max-w-sm pointer-events-auto"
        >
          <div className="relative overflow-hidden rounded-3xl border border-white/20 bg-primary backdrop-blur-xl p-6 shadow-2xl shadow-blue-900/20">
            {/* Glossy top highlight */}
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"></div>

            <button
              onClick={() => handleConsent('declined')}
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
              aria-label="Close"
            >
              <X size={18} />
            </button>

            <div className="flex gap-4 mb-4">
              <div className="flex-shrink-0 flex items-center justify-center w-12 h-12 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                <Cookie size={24} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white mb-1 tracking-tight">We value your privacy</h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  We use cookies to enhance your browsing experience, serve personalized ads or content, and analyze our traffic. By clicking &quot;Accept All&quot;, you consent to our use of cookies.{' '}
                  <Link href="/privacy" aria-label="Read more about our privacy policy" className="text-blue-400 hover:text-blue-300 underline underline-offset-2 font-medium">
                    Read Our Privacy Policy
                  </Link>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 mt-6">
              <button
                onClick={() => handleConsent('declined')}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-700 bg-white hover:bg-accent text-slate-600 hover:text-white text-sm font-bold transition-all focus:ring-2 focus:ring-slate-500 outline-none"
              >
                Decline
              </button>
              <button
                onClick={() => handleConsent('accepted')}
                className="flex-1 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold shadow-lg shadow-blue-500/20 transition-all focus:ring-2 focus:ring-blue-400 outline-none"
              >
                Accept All
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
