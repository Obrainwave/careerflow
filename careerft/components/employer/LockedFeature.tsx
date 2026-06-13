'use client';

import React from 'react';
import { Lock, Zap } from 'lucide-react';
import Link from 'next/link';

interface LockedFeatureProps {
  featureName: string;
  description?: string;
  className?: string;
}

export default function LockedFeature({ featureName, description, className = '' }: LockedFeatureProps) {
  return (
    <div className={`flex flex-col items-center justify-center gap-5 py-20 px-8 bg-gradient-to-b from-amber-50 to-white border-2 border-dashed border-amber-200 rounded-3xl text-center ${className}`}>
      <div className="w-20 h-20 bg-amber-100 rounded-2xl flex items-center justify-center shadow-inner">
        <Lock className="text-amber-500" size={36} />
      </div>
      <div className="space-y-2">
        <h3 className="text-2xl font-black text-[var(--primary)] tracking-tight">
          {featureName} is Locked
        </h3>
        <p className="text-soft font-medium text-sm max-w-sm mx-auto leading-relaxed">
          {description ?? `Upgrade your subscription plan to unlock ${featureName} and access the full suite of ATS features.`}
        </p>
      </div>
      <Link
        href="/company/billing"
        id="locked-feature-upgrade-btn"
        className="inline-flex items-center gap-2 px-8 py-3 bg-[var(--secondary)] hover:bg-[var(--secondary)]/90 text-white rounded-xl font-black text-sm uppercase tracking-wider transition-all shadow-lg shadow-[var(--secondary)]/25 hover:scale-[1.02] active:scale-[0.98]"
      >
        <Zap size={18} />
        Upgrade Plan
      </Link>
    </div>
  );
}
