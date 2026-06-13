'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Building2, 
  User,
  Settings,
  Calendar,
  ClipboardList,
  Briefcase,
  Users
} from 'lucide-react';

interface SidebarProps {
  expanded: boolean;
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ expanded, isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();

  const menuItems = [
    { name: 'Dashboard', icon: Building2, href: '/interviewer' },
    { name: 'My Jobs', icon: Briefcase, href: '/interviewer/jobs' },
    { name: 'Candidates', icon: Users, href: '/interviewer/candidates' },
    { name: 'Interviews', icon: Calendar, href: '/interviewer/interviews' },
    { name: 'Feedback', icon: ClipboardList, href: '/interviewer/feedback' },
    { name: 'My Profile', icon: User, href: '/interviewer/profile' },
  ];

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside 
        className={`
          fixed inset-y-0 left-0 z-[60] lg:relative lg:z-20
          h-screen shrink-0 transition-all duration-300 
          ${expanded ? 'lg:w-64' : 'lg:w-20'} 
          ${isOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0'}
          flex flex-col overflow-hidden
        `}
        style={{ 
          background: 'var(--primary)',
          boxShadow: '4px 0 24px rgba(0,0,0,0.05)'
        }}
      >
      {/* Logo Section - Fixed */}
      <div className="p-6 flex items-center justify-center h-18 border-b border-white/10 shrink-0">
        <Link href="/" className="flex items-center gap-3">
          <img 
            src="/logos/logo.png" 
            alt="CareerFlow Logo" 
            className={`w-auto transition-all duration-300 ${expanded ? 'h-10 md:h-12' : 'h-8'}`} 
            style={{ filter: 'brightness(0) invert(1)' }}
          />
        </Link>
      </div>

      {/* Navigation - Scrollable */}
      <nav className="p-4 space-y-2 mt-4 flex-1 overflow-y-auto custom-scrollbar overflow-x-hidden">
        {menuItems.map((item) => {
          const isActive = pathname === item.href;

          return (
            <Link 
              key={item.name}
              href={item.href}
              onClick={onClose}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all group relative overflow-hidden ${isActive ? 'bg-[rgba(255,255,255,0.1)] text-white' : 'text-[rgba(255,255,255,0.6)] hover:text-white'}`}
              title={!expanded ? item.name : undefined}
            >
              {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 rounded-r-full bg-[var(--accent)] shadow-[0_0_10px_var(--accent)]" />
              )}
              
              <div className="relative shrink-0">
                <item.icon size={20} className={`transition-transform ${isActive ? 'scale-110' : 'group-hover:scale-110 group-hover:text-white'}`} />
              </div>
              
              <span className={`font-bold text-sm whitespace-nowrap transition-all duration-300 ${expanded ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4 w-0'} flex items-center justify-between flex-1`}>
                <span>{item.name}</span>
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Settings - Fixed at bottom */}
      <div className="p-4 border-t border-white/10 shrink-0">
        <Link 
          href="/interviewer/settings"
          className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all group relative overflow-hidden`}
          style={{ 
            background: pathname === '/interviewer/settings' ? 'rgba(255,255,255,0.1)' : 'transparent',
            color: pathname === '/interviewer/settings' ? 'white' : 'rgba(255,255,255,0.6)'
          }}
          title={!expanded ? 'Settings' : undefined}
          onClick={onClose}
        >
          {pathname === '/interviewer/settings' && (
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 rounded-r-full bg-[var(--accent)] shadow-[0_0_10px_var(--accent)]" />
          )}
          <Settings size={20} className={`shrink-0 transition-transform ${pathname === '/interviewer/settings' ? 'scale-110' : 'group-hover:scale-110 group-hover:text-white'}`} />
          <span className={`font-bold text-sm whitespace-nowrap transition-all duration-300 ${expanded ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4 w-0'}`}>
            Settings
          </span>
        </Link>
      </div>
    </aside>
    </>
  );
}
