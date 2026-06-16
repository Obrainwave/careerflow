import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

if (typeof window !== 'undefined') {
  (window as any).Pusher = Pusher;
}

export const getEchoInstance = (): any => {
  if (typeof window === 'undefined') return null;

  // Utilize a singleton instance registered on the window object to prevent duplicate socket channels
  if ((window as any).echoInstance) {
    return (window as any).echoInstance;
  }

  const host = window.location.hostname;
  const isSecure = window.location.protocol === 'https:';

  // Strip any protocol prefix (e.g. 'https://') from the host env var — wsHost must be a bare hostname
  let fallbackHost = host;
  try {
    if (process.env.NEXT_PUBLIC_API_URL) {
      fallbackHost = new URL(process.env.NEXT_PUBLIC_API_URL).hostname;
    }
  } catch (e) { }

  const rawHost = process.env.NEXT_PUBLIC_REVERB_HOST || fallbackHost;
  const wsHost = rawHost.replace(/^https?:\/\//, '');

  // Honour the scheme env var if set, otherwise fall back to page protocol
  const scheme = process.env.NEXT_PUBLIC_REVERB_SCHEME || (isSecure ? 'https' : 'http');
  const forceTLS = scheme === 'https';

  const port = process.env.NEXT_PUBLIC_REVERB_PORT ? Number(process.env.NEXT_PUBLIC_REVERB_PORT) : (forceTLS ? 443 : 8090);

  const echo = new Echo({
    broadcaster: 'reverb',
    key: process.env.NEXT_PUBLIC_REVERB_APP_KEY || 'careerflow-key-secret',
    wsHost,
    wsPort: port,
    wssPort: port,
    forceTLS,
    enabledTransports: ['ws', 'wss'],
    authEndpoint: '/api/backend/broadcasting/auth',
  });

  (window as any).echoInstance = echo;
  return echo;
};
