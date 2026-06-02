'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { getEchoInstance } from '@/lib/echo';

export default function AnalyticsTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const trackedUrlRef = useRef<string | null>(null);

  useEffect(() => {
    // Generate simple session ID if not exists
    let sessionId = localStorage.getItem('analytics_session_id');
    if (!sessionId) {
      sessionId = 'sess_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      localStorage.setItem('analytics_session_id', sessionId);
    }

    // Ping pageview API
        const currentUrl = window.location.pathname + window.location.search;
    if (trackedUrlRef.current !== currentUrl) {
      trackedUrlRef.current = currentUrl;
      
      // Do not track admin pages
      if (!currentUrl.startsWith('/admin')) {
        fetch('/api/backend/analytics/pageview', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({
            url: currentUrl,
            session_id: sessionId,
            referrer: document.referrer
          }),
          mode: 'cors'
        }).catch(err => console.error('Failed to track page view', err));
      }
    }

    // Connect to global online presence
    try {
      const mainEcho = getEchoInstance();
      if (mainEcho) {
        const echoOptions = Object.assign({}, mainEcho.options, {
          authEndpoint: '/api/backend/analytics/broadcasting/auth',
          auth: {
            headers: {
              'X-Session-ID': sessionId,
            }
          }
        });

        if (!window.hasOwnProperty('trackingEcho')) {
          const trackingEcho = new (mainEcho.constructor)(Object.assign({}, echoOptions, {
            authorizer: (channel: any, options: any) => {
              return {
                authorize: (socketId: string, callback: Function) => {
                  fetch('/api/backend/analytics/broadcasting/auth', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                    body: JSON.stringify({
                      socket_id: socketId,
                      channel_name: channel.name,
                      session_id: sessionId
                    })
                  })
                  .then(response => response.json())
                  .then(data => callback(false, data))
                  .catch(error => callback(true, error));
                }
              };
            }
          }));
          
          (window as any).trackingEcho = trackingEcho;
          const channel = trackingEcho.join('presence-online');
          
          channel.here((users: any[]) => {
            (window as any).currentOnlineUsers = users.length;
            window.dispatchEvent(new CustomEvent('onlineUsersChanged', { detail: users.length }));
          })
          .joining((user: any) => {
            const newCount = ((window as any).currentOnlineUsers || 0) + 1;
            (window as any).currentOnlineUsers = newCount;
            window.dispatchEvent(new CustomEvent('onlineUsersChanged', { detail: newCount }));
          })
          .leaving((user: any) => {
            const newCount = Math.max(0, ((window as any).currentOnlineUsers || 1) - 1);
            (window as any).currentOnlineUsers = newCount;
            window.dispatchEvent(new CustomEvent('onlineUsersChanged', { detail: newCount }));
          });
        }
      }
    } catch (e) {
      console.error("Presence tracking failed", e);
    }
  }, [pathname, searchParams]);

  return null;
}
