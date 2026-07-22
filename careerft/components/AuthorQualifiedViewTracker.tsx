'use client';

import React, { useEffect, useRef, useState } from 'react';
import { authorPortalApi } from '@/lib/api';

interface QualifiedViewTrackerProps {
  blogPostId: number;
  readingTimeMinutes?: number;
  hasAuthor?: boolean;
}

export function AuthorQualifiedViewTracker({
  blogPostId,
  readingTimeMinutes = 5,
  hasAuthor = true,
}: QualifiedViewTrackerProps) {
  const [scrollDepth, setScrollDepth] = useState(0);
  const [isQualified, setIsQualified] = useState(false);
  const secondsRef = useRef(0);
  const markerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hasAuthor || isQualified) return;

    // Generate non-PII browser fingerprint
    let fingerprint = 'unknown_fp';
    try {
      if (typeof window !== 'undefined') {
        const raw =
          navigator.userAgent +
          window.screen.width +
          window.screen.height +
          Intl.DateTimeFormat().resolvedOptions().timeZone;
        fingerprint = btoa(raw).replace(/[^a-zA-Z0-9]/g, '').substring(0, 64);
      }
    } catch (e) {
      console.error('Failed to compute fingerprint:', e);
    }

    // Scroll depth tracking via IntersectionObserver on 50% marker
    let maxScroll = 0;
    const handleScroll = () => {
      const windowHeight = window.innerHeight;
      const fullHeight = document.documentElement.scrollHeight;
      const currentScroll = window.scrollY + windowHeight;
      const depth = Math.min(100, Math.round((currentScroll / fullHeight) * 100));
      if (depth > maxScroll) {
        maxScroll = depth;
        setScrollDepth(depth);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    // Read time counter
    const timer = setInterval(() => {
      secondsRef.current += 1;
    }, 1000);

    // Send view event telemetry every 10 seconds
    const pingInterval = setInterval(async () => {
      if (isQualified) return;

      try {
        const res = await authorPortalApi.trackViewEvent(blogPostId, {
          read_seconds: secondsRef.current,
          scroll_depth: maxScroll,
          visitor_fingerprint: fingerprint,
        });

        if (res && res.qualified) {
          setIsQualified(true);
          clearInterval(pingInterval);
          clearInterval(timer);
        }
      } catch (err) {
        // Silently swallow network errors for analytics telemetry
      }
    }, 10000);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearInterval(timer);
      clearInterval(pingInterval);
    };
  }, [blogPostId, hasAuthor, isQualified]);

  if (!hasAuthor) return null;

  return (
    <div
      ref={markerRef}
      id="author-50-percent-view-marker"
      className="w-full h-1 pointer-events-none opacity-0 my-8"
      aria-hidden="true"
    />
  );
}

export default AuthorQualifiedViewTracker;
