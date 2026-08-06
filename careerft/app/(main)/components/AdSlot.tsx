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

    console.log(`[AdSlot Debug] position: ${position}, total ads: ${ads.length}, matched: ${matchedAds.length}`, matchedAds);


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

      const iframe = document.createElement('iframe');
      iframe.id = `ad-iframe-${ad.id}`;
      iframe.style.width = '100%';
      iframe.style.border = 'none';
      iframe.style.overflow = 'hidden';
      iframe.scrolling = 'no';
      // Give a minimum height so it doesn't collapse before loading
      iframe.style.minHeight = '100px';
      
      // We inject the ad into an isolated iframe to prevent React/DOM conflicts.
      // This allows Adsterra's 'document.write' and global variables to work perfectly.
      const html = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <style>
              body { margin: 0; padding: 0; display: flex; justify-content: center; align-items: center; background: transparent; overflow: hidden; }
            </style>
          </head>
          <body>
            ${ad.code}
            <script>
              // Report height back to parent window to auto-resize
              function reportHeight() {
                const h = document.body.scrollHeight;
                if (h > 0) {
                  window.parent.postMessage({ type: 'ad-resize', id: '${ad.id}', height: h }, '*');
                }
              }
              window.addEventListener('load', reportHeight);
              // Also check periodically in case the ad loads asynchronously
              setInterval(reportHeight, 1000);
            </script>
          </body>
        </html>
      `;
      
      iframe.srcdoc = html;
      wrapper.appendChild(iframe);
      containerRef.current?.appendChild(wrapper);
    });

  // ads is the direct dependency — re-runs any time context updates, including initial load
  }, [ads, loading, page, position]);

  // Listen for resize messages from the iframes
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'ad-resize' && event.data.id && event.data.height) {
        const iframe = document.getElementById(`ad-iframe-${event.data.id}`);
        if (iframe) {
          // Add a little padding to prevent scrollbars
          iframe.style.height = `${event.data.height + 10}px`;
        }
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  return (
    <div
      ref={containerRef}
      className={`ad-slot-container w-full flex flex-col items-center justify-center ${className}`}
      data-debug-page={page}
      data-debug-position={position}
      data-debug-ads-count={ads.length}
      data-debug-loading={String(loading)}
    />
  );
}

