'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { LayoutDashboard, Briefcase, FileText, Megaphone, User, Loader2, Settings, MessageSquare } from 'lucide-react';
import { authApi } from '@/lib/api';
import { logout } from '@/lib/auth-client';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import BottomNav from './components/BottomNav';

export default function CandidateLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (!savedUser) {
      router.push('/login?error=access_denied');
      return;
    }
    const parsed = JSON.parse(savedUser);
    if (!['user', 'candidate'].includes(parsed.role)) {
      router.push('/login?error=access_denied');
      return;
    }
    setUser(parsed);
    setLoading(false);
  }, [router]);

  useEffect(() => {
    const handleUserUpdate = () => {
      const savedUser = localStorage.getItem('user');
      if (savedUser) {
        setUser(JSON.parse(savedUser));
      }
    };
    window.addEventListener('userUpdated', handleUserUpdate);
    return () => {
      window.removeEventListener('userUpdated', handleUserUpdate);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC]">
        <Loader2 className="animate-spin text-blue-600" size={40} />
        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest animate-pulse">Fetching your details...</p>
      </div>
    );
  }

  const candidateNav = [
    { name: 'Dashboard', icon: LayoutDashboard, href: '/candidate' },
    { name: 'Applied', icon: Briefcase, href: '/candidate/applications' },
    { name: 'Messages', icon: MessageSquare, href: '/candidate/messages' },
    { name: 'Resumes', icon: FileText, href: '/candidate/resumes' },
    { name: 'Jobs', icon: Briefcase, href: '/jobs' },
    // { name: 'Settings', icon: Settings, href: '/candidate/settings' },
  ];

  const isAssessmentPage = (pathname.includes('/assessment/') || pathname.includes('/interview-prep/attempt/')) && !pathname.includes('/results');

  if (isAssessmentPage) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Header
        user={user}
        onMenuClick={() => setIsSidebarOpen(true)}
      />

      <div className="max-w-[1440px] mx-auto p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <Sidebar
          onLogout={handleLogout}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />

        <main className="lg:col-span-9 space-y-8 pb-20 lg:pb-0">
          {children}
        </main>
      </div>

      {/* Bottom Nav for Mobile / Tablet */}
      <BottomNav items={candidateNav} pathname={pathname} />
    </div>
  );
}
