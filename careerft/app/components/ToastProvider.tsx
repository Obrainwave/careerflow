'use client';

import { Toaster } from 'react-hot-toast';

export function ToastProvider() {
  return (
    <Toaster 
      position="bottom-right"
      containerStyle={{ zIndex: 99999 }}
      toastOptions={{
        style: {
          borderRadius: '0.5rem',
          background: '#fff',
          color: '#071275',
          fontSize: '14px',
          fontWeight: '700',
          boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
          border: '1px solid #f1f5f9',
          padding: '12px 20px',
        },
        duration: 4000,
        success: {
          iconTheme: {
            primary: '#10b981',
            secondary: '#fff',
          },
        },
        error: {
          iconTheme: {
            primary: '#ef4444',
            secondary: '#fff',
          },
        },
      }}
    />
  );
}
