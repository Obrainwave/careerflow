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
          
          const activeUsersMap = new Map<string, any>();

          const checkIsBot = (user: any): boolean => {
            if (!user) return false;
            if (typeof user.is_bot === 'boolean') return user.is_bot;
            if (user.info && typeof user.info.is_bot === 'boolean') return user.info.is_bot;
            return false;
          };

          const getUserKey = (user: any): string => {
            if (!user) return 'unknown_' + Math.random();
            if (user.id) return String(user.id);
            if (user.session_id) return String(user.session_id);
            if (user.info?.session_id) return String(user.info.session_id);
            if (typeof user === 'string') return user;
            return JSON.stringify(user);
          };

          const updatePresenceState = () => {
            let real = 0;
            let bot = 0;
            activeUsersMap.forEach((u) => {
              if (checkIsBot(u)) {
                bot++;
              } else {
                real++;
              }
            });
            const total = activeUsersMap.size;
            const data = { total, real, bot };

            (window as any).currentOnlineUsersData = data;
            (window as any).currentOnlineUsers = total;

            window.dispatchEvent(new CustomEvent('onlineUsersChanged', { detail: data }));
          };

          channel.here((users: any[]) => {
            activeUsersMap.clear();
            if (Array.isArray(users)) {
              users.forEach((u) => {
                activeUsersMap.set(getUserKey(u), u);
              });
            }
            updatePresenceState();
          })
          .joining((user: any) => {
            activeUsersMap.set(getUserKey(user), user);
            updatePresenceState();
          })
          .leaving((user: any) => {
            activeUsersMap.delete(getUserKey(user));
            updatePresenceState();
          });
        }
      }
    } catch (e) {
      console.error("Presence tracking failed", e);
    }
  }, [pathname, searchParams]);

  return null;
}
