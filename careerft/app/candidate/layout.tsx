'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { LayoutDashboard, Briefcase, FileText, Megaphone, User, Loader2, Settings } from 'lucide-react';
import { authApi } from '@/lib/api';
import { logout } from '@/lib/auth-client';
import Header from './components/Header';
import Sidebar from './components/Sidebar';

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
    { name: 'Resumes', icon: FileText, href: '/candidate/resumes' },
    { name: 'Adverts', icon: Megaphone, href: '/candidate/adverts' },
    { name: 'Settings', icon: Settings, href: '/candidate/settings' },
  ];

  const isAssessmentPage = pathname.includes('/assessment/');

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
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-100 shadow-2xl px-1 py-1.5 flex justify-around items-center pb-safe">
        {candidateNav.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || (item.href !== '/candidate' && pathname.startsWith(item.href));
          return (
            <Link 
              key={item.name} 
              href={item.href}
              className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all relative ${
                isActive 
                  ? 'text-secondary scale-105 font-black' 
                  : 'text-slate-400 font-bold hover:text-slate-600'
              }`}
            >
              <div className={`p-1.5 rounded-lg transition-all ${isActive ? 'bg-secondary/10' : ''}`}>
                <Icon size={18} strokeWidth={isActive ? 2.5 : 2} />
              </div>
              <span className="text-[9px] font-black tracking-tighter uppercase leading-none mt-0.5">{item.name}</span>
              {isActive && (
                <div className="absolute top-0 w-1 h-1 bg-secondary rounded-full shadow-lg shadow-blue-500/50" />
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
