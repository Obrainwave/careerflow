'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { getEchoInstance } from '@/lib/echo';
import { getTrafficSource } from '@/utils/analytics';
import { analyticsApi } from '@/lib/api';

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
        const trafficData = getTrafficSource() || { source: 'direct', medium: 'none', campaign: 'none' };
        
        analyticsApi.trackPageview({
          url: currentUrl,
          session_id: sessionId,
          referrer: document.referrer,
          source: trafficData.source,
          medium: trafficData.medium,
          campaign: trafficData.campaign
        }).catch((err: any) => console.error('Failed to track page view', err));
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
                  analyticsApi.authBroadcasting({
                    socket_id: socketId,
                    channel_name: channel.name,
                    session_id: sessionId
                  })
                  .then((data: any) => callback(false, data))
                  .catch((error: any) => callback(true, error));
                }
              };
            }
          }));
          
          (window as any).trackingEcho = trackingEcho;
          const channel = trackingEcho.join('presence-online');
          
          const checkIsBot = (user: any): boolean => {
            if (!user) return false;
            // 'here' members: flat shape { id, is_bot, ... }
            if (typeof user.is_bot === 'boolean') return user.is_bot;
            // 'joining'/'leaving' members: nested shape { id, info: { is_bot, ... } }
            if (user.info && typeof user.info.is_bot === 'boolean') return user.info.is_bot;
            return false;
          };

          // Simple counters — avoids any Map key uniqueness issues entirely
          let total = 0;
          let real = 0;
          let bot = 0;

          const broadcastPresence = () => {
            const data = { total, real, bot };
            (window as any).currentOnlineUsersData = data;
            (window as any).currentOnlineUsers = total;
            window.dispatchEvent(new CustomEvent('onlineUsersChanged', { detail: data }));
          };

          channel.here((users: any[]) => {
            // here() gives the full member list — reset and recount from scratch
            const all = Array.isArray(users) ? users : [];
            total = all.length;
            bot = all.filter(u => checkIsBot(u)).length;
            real = total - bot;
            broadcastPresence();
          })
          .joining((user: any) => {
            total++;
            if (checkIsBot(user)) bot++;
            else real++;
            broadcastPresence();
          })
          .leaving((user: any) => {
            if (total > 0) total--;
            if (checkIsBot(user)) { if (bot > 0) bot--; }
            else { if (real > 0) real--; }
            broadcastPresence();
          });
        }
      }
    } catch (e) {
      console.error("Presence tracking failed", e);
    }
  }, [pathname, searchParams]);

  return null;
}
