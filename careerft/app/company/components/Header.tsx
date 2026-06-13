'use client';

import React from 'react';
import Link from 'next/link';
import { 
  Building2, 
  Maximize2, 
  Bell,
  Menu,
  LogOut,
} from 'lucide-react';
import { logout, AuthUser } from '../../../lib/auth-client';
import NotificationDropdown from '@/app/components/shared/NotificationDropdown';
import ChatUnreadBadge from '@/app/components/shared/ChatUnreadBadge';

interface HeaderProps {
  expanded: boolean;
  setExpanded: (expanded: boolean) => void;
  onMenuClick: () => void;
  user: AuthUser;
}

export function Header({ expanded, setExpanded, onMenuClick, user }: HeaderProps) {
  return (
    <header
      className="h-18 flex items-center justify-between px-4 md:px-8 shrink-0 z-10"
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
          <h1 className="text-sm md:text-lg font-bold tracking-tight" style={{ color: 'var(--primary)' }}>
            Dashboard
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-6">
        <div className="flex items-center gap-4" style={{ color: 'color-mix(in srgb, var(--foreground) 50%, transparent)' }}>
          <div className="relative">
            <ChatUnreadBadge messagesHref="/company/messages" />
          </div>
          <div className="relative">
            <NotificationDropdown />
          </div>
        </div>
        
        <div
          className="flex items-center gap-3 pl-6"
          style={{ borderLeft: '1px solid color-mix(in srgb, var(--foreground) 10%, transparent)' }}
        >
          <Link href="/company/profile" className="text-right hidden sm:block hover:opacity-80 transition-opacity">
            <p className="text-sm font-bold" style={{ color: 'var(--primary)' }}>{user.name}</p>
            <p className="text-xs" style={{ color: 'color-mix(in srgb, var(--foreground) 45%, transparent)' }}>{user.email}</p>
          </Link>
          <Link href="/company/profile" className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-[var(--background)] shadow-sm hover:opacity-80 transition-opacity">
            <img 
              src={user.avatar ? (user.avatar.startsWith('http') ? user.avatar : `http://localhost:8300${user.avatar}`) : `https://api.dicebear.com/7.x/initials/svg?seed=${user.name}`} 
              alt="Profile" 
              className="w-full h-full object-cover"
            />
          </Link>
          <button 
            onClick={logout}
            className="ml-2 p-2 rounded-lg hover:bg-red-50 text-red-500 transition-colors"
            title="Log Out"
          >
            <LogOut size={20} />
          </button>
        </div>
      </div>
    </header>
  );
}
