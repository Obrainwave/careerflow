'use client';

import { useEffect } from 'react';

interface BlogTrackerProps {
  blogTitle?: string;
  categoryName?: string;
  searchQuery?: string;
}

export default function BlogTracker({ blogTitle, categoryName, searchQuery }: BlogTrackerProps) {
  useEffect(() => {
    const termToTrack = blogTitle || searchQuery || categoryName;
    if (!termToTrack) return;

    try {
      const stored = localStorage.getItem('blog_preferences');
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

      localStorage.setItem('blog_preferences', JSON.stringify(prefs));
    } catch (err) {
      console.error('Failed to update blog preferences in localStorage', err);
    }
  }, [blogTitle, categoryName, searchQuery]);

  return null;
}
