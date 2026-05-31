'use client';

import React, { useEffect, useState } from 'react';
import AdminLayoutClient from './AdminLayoutClient';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (!savedUser) {
      router.push('/login?error=access_denied');
      return;
    }
    try {
      const parsed = JSON.parse(savedUser);
      if (!['admin', 'superadmin'].includes(parsed.role)) {
        router.push('/login?error=access_denied');
        return;
      }
      setUser(parsed);
    } catch (e) {
      router.push('/login?error=access_denied');
      return;
    }
    setLoading(false);
  }, [router]);

  if (loading || !user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC]">
        <Loader2 className="animate-spin text-secondary mb-3" size={40} />
        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest animate-pulse">Initializing Workspace...</p>
      </div>
    );
  }

  return (
    <AdminLayoutClient user={user}>
      {children}
    </AdminLayoutClient>
  );
}
