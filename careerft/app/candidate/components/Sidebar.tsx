'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  FileText,
  Briefcase,
  User,
  Bookmark,
  LogOut,
  X,
  Megaphone,
  Settings,
  BarChart3,
  MessageSquare,
  Target
} from 'lucide-react';

import { candidateApi } from '@/lib/api';
import { calculateProfileCompleteness } from '@/lib/profileCompleteness';

interface SidebarProps {
  onLogout: () => void;
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ onLogout, isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const [user, setUser] = React.useState<any>(null);
  const [resume, setResume] = React.useState<any>(null);

  const loadResume = async () => {
    try {
      const res = await candidateApi.getMyResumes();
      const list = res.data || res;
      if (Array.isArray(list) && list.length > 0) {
        setResume(list[0]);
      }
    } catch (e) {
      // ignore silently
    }
  };

  React.useEffect(() => {
    const loadUser = () => {
      const savedUser = localStorage.getItem('user');
      if (savedUser) {
        setUser(JSON.parse(savedUser));
      }
    };
    loadUser();
    loadResume();

    window.addEventListener('userUpdated', loadUser);
    window.addEventListener('resumeUpdated', loadResume);
    return () => {
      window.removeEventListener('userUpdated', loadUser);
      window.removeEventListener('resumeUpdated', loadResume);
    };
  }, []);

  const pct = calculateProfileCompleteness(user, resume);

  const menuItems = [
    { label: 'Overview', icon: LayoutDashboard, href: '/candidate' },
    { label: 'Interview Preparation', icon: Target, href: '/candidate/interview-prep', isNew: true },
    { label: 'Applications', icon: Briefcase, href: '/candidate/applications' },
    { label: 'Application Tracker', icon: BarChart3, href: '/candidate/tracker' },
    { label: 'My Resumes', icon: FileText, href: '/candidate/resumes' },
    { label: 'Saved Jobs', icon: Bookmark, href: '/candidate/saved' },
    { label: 'Messages', icon: MessageSquare, href: '/candidate/messages' },
    { label: 'My Adverts', icon: Megaphone, href: '/candidate/adverts' },
    { label: 'My Profile', icon: User, href: '/candidate/profile' },
    { label: 'Settings', icon: Settings, href: '/candidate/settings' },
  ];

  return (
    <>
      {/* Backdrop for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden backdrop-blur-sm transition-all"
          onClick={onClose}
        />
      )}

      <aside className={`
        lg:col-span-3 space-y-6 
        fixed inset-y-0 left-0 lg:sticky lg:top-28 lg:inset-y-auto lg:left-auto z-50 
        w-72 lg:w-auto bg-[#F8FAFC] lg:bg-transparent
        transform ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'} 
        transition-transform duration-300 ease-in-out
        px-6 py-4 lg:p-0 border-r border-slate-100 lg:border-none
        overflow-y-auto h-screen lg:h-fit lg:max-h-[calc(100vh-140px)] lg:self-start
      `}>
        <div className="flex items-center justify-between lg:hidden mb-4">
          <Link href="/">
            <img src="/logos/logo.png" alt="Logo" className="h-8 w-auto" />
          </Link>
          <button onClick={onClose} className="p-2 text-slate-500 hover:text-blue-600">
            <X size={24} />
          </button>
        </div>

        <nav className="bg-blue-200 rounded-3xl p-4 border border-slate-100 space-y-1">
          {menuItems.map(item => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={onClose}
                className={`flex items-center justify-between px-4 py-3 rounded-xl text-sm font-bold transition-all ${isActive ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'text-slate-600 hover:bg-slate-50 hover:text-blue-600'}`}
              >
                <div className="flex items-center gap-3">
                  <item.icon size={20} />
                  {item.label}
                </div>
                {"isNew" in item && item.isNew && (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${isActive ? 'bg-white/20 text-white' : 'bg-red-100 text-red-600'}`}>New</span>
                )}
              </Link>
            );
          })}

          <button
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold bg-red-50 text-red-500 hover:bg-red-100 transition-all mt-4"
          >
            <LogOut size={20} />
            Logout
          </button>
        </nav>

        <div className="bg-gradient-to-br from-[#071275] to-[#1a45d0] rounded-3xl p-6 text-white space-y-4 mb-12">
          <p className="font-bold text-sm md:text-lg leading-tight">
            {pct < 100 ? 'Complete your profile to get noticed!' : 'Your profile is fully complete and shining!'}
          </p>
          <div className="w-full bg-white/20 h-2 rounded-full overflow-hidden">
            <div className="h-full bg-white transition-all duration-500 ease-out" style={{ width: `${pct}%` }} />
          </div>
          <p className="text-xs text-white/60 font-medium">{pct}% profile completion</p>
          <Link
            href={pct < 100 ? '/candidate/profile?tab=resume' : '/candidate/profile'}
            onClick={onClose}
            className="w-full py-2.5 bg-white text-blue-600 rounded-xl text-sm font-bold hover:bg-blue-50 transition-all flex items-center justify-center"
          >
            {pct < 100 ? 'Update Now' : 'View Profile'}
          </Link>
        </div>
      </aside>
    </>
  );
}
