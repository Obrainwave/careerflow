'use client';

import { useEffect } from 'react';

interface GuestTrackerProps {
  jobTitle?: string;
  searchQuery?: string;
}

export default function GuestTracker({ jobTitle, searchQuery }: GuestTrackerProps) {
  useEffect(() => {
    const termToTrack = jobTitle || searchQuery;
    if (!termToTrack) return;

    try {
      const stored = localStorage.getItem('guest_preferences');
      let prefs: string[] = stored ? JSON.parse(stored) : [];

      // Remove if it already exists (case-insensitive dedup)
      const termLower = termToTrack.toLowerCase().trim();
      prefs = prefs.filter(p => p.toLowerCase().trim() !== termLower);

      // Prepend to front
      prefs.unshift(termToTrack.trim());

      // Keep max 5 items
      if (prefs.length > 5) {
        prefs = prefs.slice(0, 5);
      }

      localStorage.setItem('guest_preferences', JSON.stringify(prefs));
    } catch (err) {
      console.error('Failed to update guest preferences in localStorage', err);
    }
  }, [jobTitle, searchQuery]);

  return null;
}
