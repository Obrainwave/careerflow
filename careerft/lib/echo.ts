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

  const echo = new Echo({
    broadcaster: 'reverb',
    key: 'careerflow-key-secret',
    wsHost: host,
    wsPort: 8080,
    wssPort: 8080,
    forceTLS: false,
    enabledTransports: ['ws', 'wss'],
    authEndpoint: '/api/backend/broadcasting/auth',
  });

  (window as any).echoInstance = echo;
  return echo;
};
