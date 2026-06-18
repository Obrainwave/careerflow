'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Search, Bell, Menu, User, Settings, Briefcase, LogOut, Home, X } from 'lucide-react';
import { getImageUrl, toLower } from '@/lib/util';
import { logout as clientLogout } from '@/lib/auth-client';
import NotificationDropdown from '@/app/components/shared/NotificationDropdown';
import ChatUnreadBadge from '@/app/components/shared/ChatUnreadBadge';
import toast from 'react-hot-toast';

interface HeaderProps {
  user: {
    email: string;
    name: string;
    avatar?: string;
  };
  onMenuClick: () => void;
}

export default function Header({ user, onMenuClick }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onResize = () => setIsMobile(typeof window !== 'undefined' ? window.innerWidth < 768 : false);
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [menuOpen]);

  // lock body scroll on mobile drawer
  useEffect(() => {
    if (menuOpen && isMobile) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = prev; };
    }
    return;
  }, [menuOpen, isMobile]);

  const doLogout = async () => {
    setMenuOpen(false);
    try {
      await clientLogout();
    } catch (e) {
      toast.error('Failed to logout.');
    }
  };

  return (
    <header className="h-20 bg-white border-b border-slate-100 flex items-center justify-between px-3 md:px-8 sticky top-0 z-30">
      <div className="flex items-center gap-1">
        <button
          onClick={onMenuClick}
          className="p-2 lg:hidden text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
        >
          <Menu size={24} />
        </button>

        <Link href="/" className="flex items-center gap-2">
          <img src="/logos/logo.png" alt="Logo" className="h-10 w-auto" />
        </Link>
        <div className="h-8 w-px bg-slate-100 hidden md:block" />
        <h2 className="text-lg font-black text-primary hidden md:block">My Dashboard</h2>
      </div>

      <div className="flex items-center gap-1 md:gap-3">
        <div className="relative hidden lg:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Search jobs..."
            className="pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 outline-none w-64"
          />
        </div>
        <ChatUnreadBadge messagesHref="/candidate/applications" />
        <NotificationDropdown />
        <div className="flex items-center gap-3 pl-4 border-l border-slate-100">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-[#071275]">{user.name}</p>
            <p className="text-xs text-slate-400 font-medium">{toLower(user.email)}</p>
          </div>
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen(v => !v)}
              className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-black overflow-hidden relative focus:outline-none focus:ring-2 focus:ring-blue-300"
              aria-expanded={menuOpen}
              aria-label="User menu"
            >
              {user.avatar ? (
                <img
                  src={getImageUrl(user.avatar)}
                  alt={user.name}
                  className="w-full h-full object-cover"
                  onError={(e) => { (e.target as HTMLImageElement).src = 'https://placehold.co/150?text=' + user.name.charAt(0); }}
                />
              ) : (
                <span>{user.name.charAt(0)}</span>
              )}
            </button>

            {menuOpen && (
              isMobile ? (
                <div className="fixed inset-0 z-40">
                  <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
                  <div className="absolute left-0 right-0 bottom-0 mx-auto max-w-lg rounded-t-2xl bg-white shadow-2xl p-5 max-h-[85vh] overflow-auto animate-slide-up">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="w-14 h-14 rounded-lg bg-slate-100 overflow-hidden flex items-center justify-center">
                        {user.avatar ? (
                          <img src={getImageUrl(user.avatar)} alt={user.name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-lg font-black text-slate-700">{user.name.charAt(0)}</span>
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-lg text-slate-900">{user.name}</p>
                        <p className="text-sm text-slate-500">{toLower(user.email)}</p>
                      </div>
                      <button onClick={() => setMenuOpen(false)} className="ml-auto p-2 text-slate-500"><X size={20} /></button>
                    </div>

                    <nav className="grid gap-1">
                      <Link href="/candidate" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50">
                        <Home size={18} />
                        <span className="font-medium">Dashboard</span>
                      </Link>
                      <Link href="/candidate/applications" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50">
                        <Briefcase size={18} />
                        <span className="font-medium">Applications</span>
                      </Link>
                      <Link href="/candidate/profile" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50">
                        <User size={18} />
                        <span className="font-medium">Profile</span>
                      </Link>
                      <Link href="/candidate/settings" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50">
                        <Settings size={18} />
                        <span className="font-medium">Settings</span>
                      </Link>

                    </nav>

                    <div className="mt-4 mb-12">
                      <button onClick={doLogout} className="w-full bg-red-600 text-white py-2.5 rounded-lg hover:bg-red-700 flex items-center justify-center gap-2">
                        <LogOut size={16} />
                        <span className="font-semibold">Sign out</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-slate-100 z-40">
                  <div className="p-3 border-b border-slate-100">
                    <p className="font-bold text-slate-900 text-sm">{user.name}</p>
                    <p className="text-xs text-slate-500">{toLower(user.email)}</p>
                  </div>
                  <nav className="flex flex-col">
                    <Link href="/candidate" onClick={() => setMenuOpen(false)} className="px-4 py-2 hover:bg-slate-50">Dashboard</Link>
                    <Link href="/candidate/profile" onClick={() => setMenuOpen(false)} className="px-4 py-2 hover:bg-slate-50">Profile</Link>
                    <Link href="/candidate/settings" onClick={() => setMenuOpen(false)} className="px-4 py-2 hover:bg-slate-50">Settings</Link>
                    <Link href="/candidate/applications" onClick={() => setMenuOpen(false)} className="px-4 py-2 hover:bg-slate-50">Applications</Link>
                    <button onClick={doLogout} className="w-full text-left px-4 py-2 text-red-600 hover:bg-red-50">Logout</button>
                  </nav>
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
