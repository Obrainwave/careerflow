'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Building2, 
  Briefcase, 
  Users, 
  Settings, 
  CreditCard,
  MessageSquare,
  User,
  Megaphone,
  Layers,
  FileText,
  UserCheck,
  Calendar,
  BarChart3,
  Heart,
  Code
} from 'lucide-react';
import { chatApi } from '@/lib/api';

interface SidebarProps {
  expanded: boolean;
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ expanded, isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const [unreadCount, setUnreadCount] = useState(0);

  // Clear unread count locally when the user is actively viewing the Messages page
  const isOnMessagesPage = pathname === '/company/messages';
  const displayedUnreadCount = isOnMessagesPage ? 0 : unreadCount;

  useEffect(() => {
    const controller = new AbortController();
    
    const fetchUnreadCount = async () => {
      try {
        const threads = await chatApi.getConversations({ signal: controller.signal } as any);
        if (threads && Array.isArray(threads)) {
          const count = threads.reduce((acc, t) => acc + (t.unread_count || 0), 0);
          setUnreadCount(count);
        }
      } catch (err: any) {
        if (err.name === 'AbortError') return;
        console.error('Failed to fetch unread count for sidebar:', err);
      }
    };

    fetchUnreadCount();

    const interval = setInterval(fetchUnreadCount, 15000);
    return () => {
      clearInterval(interval);
      controller.abort();
    };
  }, []);

  const menuItems = [
    { name: 'Dashboard', icon: Building2, href: '/company' },
    { name: 'Analytics', icon: BarChart3, href: '/company/analytics' },
    { name: 'Billing & Subscriptions', icon: CreditCard, href: '/company/billing' },
    { name: 'Job Listings', icon: Briefcase, href: '/company/jobs' },
    { name: 'Pipeline Library', icon: Layers, href: '/company/pipelines' },
    { name: 'All Candidates', icon: Users, href: '/company/candidates' },
    { name: 'Followers', icon: Heart, href: '/company/followers' },
    { name: 'Interviews', icon: Calendar, href: '/company/interviews' },
    { name: 'Interviewers', icon: UserCheck, href: '/company/interviewers' },
    { name: 'Advert Campaigns', icon: Megaphone, href: '/company/adverts' },
    { name: 'Question Bank', icon: FileText, href: '/company/question-bank' },
    { name: 'API Docs', icon: Code, href: '/company/api-docs' },
    { name: 'All Messages', icon: MessageSquare, href: '/company/messages' },
    { name: 'My Profile', icon: User, href: '/company/profile' },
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
          const isMessages = item.name === 'Messages';
          const hasUnread = isMessages && displayedUnreadCount > 0;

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
                {/* Tiny notification dot when collapsed */}
                {hasUnread && !expanded && (
                  <span className="absolute -top-1 -right-1 flex h-2 w-2 rounded-full bg-red-500 ring-2 ring-[var(--primary)] animate-pulse" />
                )}
              </div>
              
              <span className={`font-bold text-sm whitespace-nowrap transition-all duration-300 ${expanded ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4 w-0'} flex items-center justify-between flex-1`}>
                <span>{item.name}</span>
                {/* Detailed badge when expanded */}
                {hasUnread && expanded && (
                  <span className="ml-2 bg-red-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full flex items-center justify-center shrink-0 min-w-[18px] h-[18px] shadow-[0_0_8px_rgba(239,68,68,0.5)] animate-pulse">
                    {displayedUnreadCount}
                  </span>
                )}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Settings - Fixed at bottom */}
      <div className="p-4 border-t border-white/10 shrink-0">
        <Link 
          href="/company/settings"
          className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all group relative overflow-hidden`}
          style={{ 
            background: pathname === '/company/settings' ? 'rgba(255,255,255,0.1)' : 'transparent',
            color: pathname === '/company/settings' ? 'white' : 'rgba(255,255,255,0.6)'
          }}
          title={!expanded ? 'Settings' : undefined}
        >
          {pathname === '/company/settings' && (
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 rounded-r-full bg-[var(--accent)] shadow-[0_0_10px_var(--accent)]" />
          )}
          <Settings size={20} className={`shrink-0 transition-transform ${pathname === '/company/settings' ? 'scale-110' : 'group-hover:scale-110 group-hover:text-white'}`} />
          <span className={`font-bold text-sm whitespace-nowrap transition-all duration-300 ${expanded ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4 w-0'}`}>
            Settings
          </span>
        </Link>
      </div>
    </aside>
    </>
  );
}
