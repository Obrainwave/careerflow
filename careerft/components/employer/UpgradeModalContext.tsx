'use client';

import React, { createContext, useContext, useState } from 'react';
import { ShieldAlert, X, Zap } from 'lucide-react';
import Link from 'next/link';

interface UpgradeModalContextType {
  showUpgradeModal: (message?: string) => void;
  hideUpgradeModal: () => void;
}

const UpgradeModalContext = createContext<UpgradeModalContextType>({
  showUpgradeModal: () => {},
  hideUpgradeModal: () => {},
});

export const UpgradeModalProvider = ({ children }: { children: React.ReactNode }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');

  const showUpgradeModal = (msg?: string) => {
    setMessage(msg || 'Upgrade your plan to access this feature.');
    setIsOpen(true);
  };

  const hideUpgradeModal = () => {
    setIsOpen(false);
    setMessage('');
  };

  return (
    <UpgradeModalContext.Provider value={{ showUpgradeModal, hideUpgradeModal }}>
      {children}
      {isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" 
            onClick={hideUpgradeModal} 
          />
          <div className="relative w-full max-w-md bg-white rounded-[2rem] shadow-2xl p-8 animate-in zoom-in-95 duration-200 flex flex-col items-center text-center">
            <button 
              onClick={hideUpgradeModal}
              className="absolute top-4 right-4 p-2 bg-soft/20 text-soft hover:bg-soft hover:text-white rounded-full transition-all"
            >
              <X size={18} />
            </button>
            
            <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center mb-4">
              <ShieldAlert className="text-amber-500" size={40} />
            </div>
            
            <h3 className="text-2xl font-black text-[var(--primary)] mb-2">Feature Locked</h3>
            <p className="text-soft font-medium text-sm mb-6 leading-relaxed">
              {message}
            </p>
            
            <Link 
              href="/company/subscription"
              onClick={hideUpgradeModal}
              className="w-full flex items-center justify-center gap-2 h-11 bg-[var(--secondary)] hover:bg-[var(--secondary)]/90 text-white rounded-xl font-black uppercase text-[12px] tracking-wider transition-all"
            >
              <Zap size={18} />
              View Subscription Plans
            </Link>
            
            <button 
              onClick={hideUpgradeModal}
              className="mt-4 text-xs font-bold text-soft hover:text-[var(--primary)] uppercase tracking-wider"
            >
              Maybe Later
            </button>
          </div>
        </div>
      )}
    </UpgradeModalContext.Provider>
  );
};

export const useUpgradeModal = () => useContext(UpgradeModalContext);
