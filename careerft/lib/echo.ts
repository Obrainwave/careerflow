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

  const echo = new Echo({
    broadcaster: 'reverb',
    key: process.env.NEXT_PUBLIC_REVERB_APP_KEY || 'careerflow-key-secret',
    wsHost: process.env.NEXT_PUBLIC_REVERB_HOST || host,
    wsPort: process.env.NEXT_PUBLIC_REVERB_PORT ? Number(process.env.NEXT_PUBLIC_REVERB_PORT) : 8080,
    wssPort: process.env.NEXT_PUBLIC_REVERB_PORT ? Number(process.env.NEXT_PUBLIC_REVERB_PORT) : (isSecure ? 443 : 8080),
    forceTLS: isSecure,
    enabledTransports: ['ws', 'wss'],
    authEndpoint: '/api/backend/broadcasting/auth',
  });

  (window as any).echoInstance = echo;
  return echo;
};
