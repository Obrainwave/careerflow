'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Building2, Briefcase, Megaphone, CreditCard, Settings, BarChart3, MessageCircle } from 'lucide-react';
import { Sidebar, Header } from './components';
import { AuthUser } from '../../lib/auth-client';

import { SubscriptionProvider } from '../../lib/contexts/SubscriptionContext';
import { UpgradeModalProvider } from '../../components/employer/UpgradeModalContext';

interface CompanyLayoutClientProps {
  children: React.ReactNode;
  user: AuthUser;
}

export default function CompanyLayoutClient({
  children,
  user,
}: CompanyLayoutClientProps) {
  const [expanded, setExpanded] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const employerNav = [
    { name: 'Dashboard', icon: Building2, href: '/company' },
    { name: 'Jobs', icon: Briefcase, href: '/company/jobs' },
    { name: 'Messages', icon: MessageCircle, href: '/company/messages' },
    { name: 'Analytics', icon: BarChart3, href: '/company/analytics' },
    { name: 'Billings', icon: CreditCard, href: '/company/billing' },
    { name: 'Settings', icon: Settings, href: '/company/settings' },
  ];

  return (
    <SubscriptionProvider>
      <UpgradeModalProvider>
        <div className="flex h-screen overflow-hidden transition-colors duration-300" style={{ background: 'var(--background)', color: 'var(--foreground)' }}>
          {/* Sidebar as drawer on mobile, collapsible on desktop */}
          <Sidebar
            expanded={expanded}
            isOpen={isSidebarOpen}
            onClose={() => setIsSidebarOpen(false)}
          />

          <div className="flex-1 flex flex-col min-w-0">
            <Header
              expanded={expanded}
              setExpanded={setExpanded}
              onMenuClick={() => setIsSidebarOpen(true)}
              user={user}
            />

            <main className="flex-1 overflow-y-auto p-4 md:p-8 pb-20 lg:pb-8 custom-scrollbar">
              {children}
            </main>
          </div>

          {/* Bottom Nav for Mobile / Tablet */}
          <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-100 shadow-2xl px-1 py-1.5 flex justify-around items-center pb-safe">
            {employerNav.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || (item.href !== '/company' && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all relative ${isActive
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
      </UpgradeModalProvider>
    </SubscriptionProvider>
  );
}
