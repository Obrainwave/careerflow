'use client';

import React from 'react';
import { 
  LayoutDashboard, 
  Maximize2, 
  Languages, 
  Bell,
  Menu,
  LogOut,
} from 'lucide-react';
import { logout, AuthUser } from '../../../lib/auth-client';

interface HeaderProps {
  expanded: boolean;
  setExpanded: (expanded: boolean) => void;
  user: AuthUser;
  isMobile?: boolean;
}

export function Header({ expanded, setExpanded, user, isMobile }: HeaderProps) {
  return (
    <header
      className="h-20 flex items-center justify-between px-4 md:px-8 shrink-0 z-30 w-full"
      style={{
        background: 'color-mix(in srgb, var(--background) 80%, transparent)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid color-mix(in srgb, var(--foreground) 8%, transparent)',
      }}
    >
      <div className="flex items-center gap-4">
        {/* The Request: Collapsible Trigger */}
        <button 
          onClick={() => setExpanded(!expanded)}
          className="p-2 rounded-lg hover:bg-[color-mix(in srgb,var(--primary)_5%,transparent)] transition-colors"
          style={{ color: 'var(--primary)' }}
        >
          <Menu size={20} />
        </button>
        <div className="flex items-center gap-2">
          {!isMobile && <LayoutDashboard size={20} style={{ color: 'var(--accent)' }} />}
          <h1 className="text-md md:text-lg font-bold tracking-tight" style={{ color: 'var(--primary)' }}>
            Admin Dashboard
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-3 md:gap-6">
        <div className="hidden sm:flex items-center gap-4" style={{ color: 'color-mix(in srgb, var(--foreground) 50%, transparent)' }}>
          <div className="relative">
            <Bell size={20} className="cursor-pointer hover:text-[var(--accent)] transition-colors" />
            <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full border-2 border-[var(--background)]" />
          </div>
        </div>
        
        <div
          className="flex items-center gap-3 pl-6"
          style={{ borderLeft: '1px solid color-mix(in srgb, var(--foreground) 10%, transparent)' }}
        >
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold" style={{ color: 'var(--primary)' }}>{user.name}</p>
            <p className="text-xs capitalize" style={{ color: 'color-mix(in srgb, var(--foreground) 45%, transparent)' }}>{user.role}</p>
          </div>
          <div className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-[var(--background)] shadow-sm">
            <img 
              src={user.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${user.name}`} 
              alt="Profile" 
              className="w-full h-full object-cover"
            />
          </div>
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
