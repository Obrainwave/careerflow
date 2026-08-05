'use client';

import React, { useEffect, useRef } from 'react';
import { useAdCodes } from '../context/AdCodesContext';

interface AdSlotProps {
  page: string;
  position: string;
  className?: string;
}

export default function AdSlot({ page, position, className = '' }: AdSlotProps) {
  const { ads, loading } = useAdCodes();
  const containerRef = useRef<HTMLDivElement>(null);
  const injectedKeyRef = useRef<string>('');

  useEffect(() => {
    if (loading) return; // Wait until ads are fully loaded
    if (!containerRef.current) return;

    // Filter ads for this exact slot
    const matchedAds = ads.filter(
      (ad) =>
        ad.is_active &&
        ad.position === position &&
        (ad.pages.includes(page) || ad.pages.includes('all'))
    ).sort((a, b) => b.priority - a.priority);

    // Deduplicate — don't re-inject if nothing changed
    const key = matchedAds.map((a) => a.id).join(',');
    if (injectedKeyRef.current === key) return;
    injectedKeyRef.current = key;

    // Clear slot before injecting
    containerRef.current.innerHTML = '';

    if (matchedAds.length === 0) return;

    matchedAds.forEach((ad) => {
      const wrapper = document.createElement('div');
      wrapper.className = `ad-wrapper ad-${ad.ad_type} mb-4 last:mb-0 w-full overflow-hidden flex justify-center`;

      try {
        // createContextualFragment properly executes inline <script> tags
        const range = document.createRange();
        range.selectNode(document.body);
        const fragment = range.createContextualFragment(ad.code);
        wrapper.appendChild(fragment);
        containerRef.current?.appendChild(wrapper);
      } catch (err) {
        console.error('[AdSlot] Inject failed:', ad.name, err);
      }
    });
  // ads is the direct dependency — re-runs any time context updates, including initial load
  }, [ads, loading, page, position]);

  return (
    <div
      ref={containerRef}
      className={`ad-slot-container w-full flex flex-col items-center justify-center ${className}`}
    />
  );
}
