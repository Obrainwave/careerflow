'use client';

import { useEffect } from 'react';
import { jobBoardApi } from '@/lib/api';

interface TravelTelemetryProps {
  slug: string;
}

export default function TravelTelemetry({ slug }: TravelTelemetryProps) {
  useEffect(() => {
    let sessionId = sessionStorage.getItem('careerflow_session_id');
    if (!sessionId) {
      sessionId = Math.random().toString(36).substring(2) + Date.now().toString(36);
      sessionStorage.setItem('careerflow_session_id', sessionId);
    }

    const referrer = typeof document !== 'undefined' ? document.referrer : '';

    // Log the initial destination page view
    jobBoardApi.trackDestinationEngagement(slug, {
      session_id: sessionId,
      action: 'view',
      referrer: referrer
    }).catch(err => console.error('Failed to log destination page view:', err));

    // Send heartbeat every 10 seconds to update read duration
    const interval = setInterval(() => {
      if (!sessionId) return;
      jobBoardApi.trackDestinationEngagement(slug, {
        session_id: sessionId,
        action: 'heartbeat',
        duration: 10
      }).catch(err => console.error('Failed to log destination heartbeat:', err));
    }, 10000);

    return () => clearInterval(interval);
  }, [slug]);

  return null;
}
