'use client';

import React, { useState, useRef, useEffect } from 'react';
import { getImageUrl, toLower } from '@/lib/util';
import toast from 'react-hot-toast';
import Link from 'next/link';
import {
  Building2,
  Maximize2,
  Bell,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import { logout as clientLogout, AuthUser } from '../../../lib/auth-client';
import NotificationDropdown from '@/app/components/shared/NotificationDropdown';
import ChatUnreadBadge from '@/app/components/shared/ChatUnreadBadge';

interface HeaderProps {
  expanded: boolean;
  setExpanded: (expanded: boolean) => void;
  onMenuClick: () => void;
  user: AuthUser;
}

export function Header({ expanded, setExpanded, onMenuClick, user }: HeaderProps) {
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
    <header
      className="h-18 flex items-center justify-between px-3 md:px-8 shrink-0 z-10"
      style={{
        background: 'color-mix(in srgb, var(--background) 80%, transparent)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid color-mix(in srgb, var(--foreground) 8%, transparent)',
      }}
    >
      <div className="flex items-center gap-2 md:gap-4">
        {/* Mobile Menu Toggle */}
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-lg hover:bg-slate-50 transition-colors"
          style={{ color: 'var(--primary)' }}
        >
          <Menu size={20} />
        </button>

        {/* Desktop Collapse Toggle */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="hidden lg:flex p-2 rounded-lg hover:bg-[color-mix(in srgb,var(--primary)_5%,transparent)] transition-colors"
          style={{ color: 'var(--primary)' }}
        >
          <Menu size={20} />
        </button>

        <div className="flex items-center gap-2">
          <Building2 size={20} className="hidden sm:block" style={{ color: 'var(--accent)' }} />
          <h1 className="hidden md:block text-sm md:text-lg font-bold tracking-tight" style={{ color: 'var(--primary)' }}>
            Dashboard
          </h1>
          <Link href="/" className="flex items-center gap-2 md:hidden">
            <img src="/logos/logo.png" alt="Logo" className="h-10 w-auto" />
          </Link>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex items-center gap-0" style={{ color: 'color-mix(in srgb, var(--foreground) 50%, transparent)' }}>
          <div className="relative">
            <ChatUnreadBadge messagesHref="/company/messages" />
          </div>
          <div className="relative">
            <NotificationDropdown />
          </div>
        </div>

        <div
          className="flex items-center gap-2 pl-2"
          style={{ borderLeft: '1px solid color-mix(in srgb, var(--foreground) 10%, transparent)' }}
        >
          <Link href="/company/profile" className="text-right hidden sm:block hover:opacity-80 transition-opacity">
            <p className="text-sm font-bold" style={{ color: 'var(--primary)' }}>{user.name}</p>
            <p className="text-xs" style={{ color: 'color-mix(in srgb, var(--foreground) 45%, transparent)' }}>{user.email}</p>
          </Link>
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen(v => !v)}
              className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-[var(--background)] shadow-sm hover:opacity-80 transition-opacity flex items-center justify-center bg-red-500"
              aria-expanded={menuOpen}
              aria-label="User menu"
            >
              {user.avatar ? (
                <img
                  src={getImageUrl(user.avatar)}
                  alt={user.name}
                  className="w-full h-full object-cover"
                  onError={(e) => { (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/initials/svg?seed=${user.name}`; }}
                />
              ) : (
                <span className="font-bold text-white">{user.name.charAt(0)}</span>
              )}
            </button>

            {menuOpen && (
              isMobile ? (
                <div className="fixed inset-0 z-[10000]">
                  <div className="absolute bottom-0 inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
                  <div className="absolute left-0 right-0 -bottom-150 mx-auto max-w-lg rounded-t-2xl bg-white shadow-2xl p-5 h-[90vh] overflow-auto animate-slide-up">
                    <div className="flex items-center gap-4 mb-0">
                      <div className="w-14 h-14 rounded-lg bg-slate-100 overflow-hidden flex items-center justify-center">
                        {user.avatar ? (
                          <img
                            src={getImageUrl(user.avatar)}
                            alt={user.name}
                            className="w-full h-full object-cover"
                            onError={(e) => { (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/initials/svg?seed=${user.name}`; }}
                          />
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
                      <Link href="/company" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50">Dashboard</Link>
                      <Link href="/company/billing" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50">Billing</Link>
                      <Link href="/company/jobs" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50">Job Listings</Link>
                      <Link href="/company/messages" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50">Messages</Link>
                      <Link href="/company/profile" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50">Profile</Link>
                      <Link href="/company/settings" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50">Settings</Link>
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
                    <Link href="/company" onClick={() => setMenuOpen(false)} className="px-4 py-2 hover:bg-slate-50">Dashboard</Link>
                    <Link href="/company/messages" onClick={() => setMenuOpen(false)} className="px-4 py-2 hover:bg-slate-50">Messages</Link>
                    <Link href="/company/billing" onClick={() => setMenuOpen(false)} className="px-4 py-2 hover:bg-slate-50">Billing</Link>
                    <Link href="/company/profile" onClick={() => setMenuOpen(false)} className="px-4 py-2 hover:bg-slate-50">Profile</Link>
                    <Link href="/company/settings" onClick={() => setMenuOpen(false)} className="px-4 py-2 hover:bg-slate-50">Settings</Link>
                    <button onClick={doLogout} className="w-full text-left px-4 py-2 text-red-600 hover:bg-red-50">Logout</button>
                  </nav>
                </div>
              )
            )}
          </div>
          <button
            onClick={doLogout}
            className="hidden md:block p-2 rounded-lg hover:bg-red-50 text-red-500 transition-colors"
            title="Log Out"
          >
            <LogOut size={20} />
          </button>
        </div>
      </div>
    </header>
  );
}
