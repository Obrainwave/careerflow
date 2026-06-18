'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, BookOpen, Briefcase, FileText, User, Settings, Plane } from 'lucide-react';
import { AuthUser } from '../../../lib/auth-client';

export default function MobileBottomNav() {
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => res.ok ? res.json() : null)
      .then(data => setUser(data))
      .catch(() => { });
  }, []);

  const navItems = [
    { label: 'Home', icon: Home, href: '/' },
    { label: 'Jobs', icon: Briefcase, href: '/jobs' },
    { label: 'Blog', icon: BookOpen, href: '/blog' },
    { label: 'Travel', icon: Plane, href: '/travel' },
    {
      label: user ? 'Account' : 'Sign In',
      icon: user ? User : Settings,
      href: user ? (user.role === 'admin' || user.role === 'superadmin' ? '/admin' : user.role === 'user' ? '/candidate' : user.role === 'interviewer' ? '/interviewer' : '/company') : '/login'
    },
  ];

  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-[100] bg-white/80 backdrop-blur-xl border-t border-slate-100 shadow-[0_-4px_20px_rgb(0,0,0,0.05)]">
      <nav className="flex items-center justify-around h-16 px-2">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex-1 flex flex-col items-center justify-center gap-1 group transition-all"
            >
              <div className={`transition-all ${isActive ? 'text-[#1a45d0]' : 'text-slate-500 group-hover:text-slate-600'}`}>
                <Icon size={18} strokeWidth={isActive ? 3 : 2.5} />
              </div>
              <span className={`text-[8px] font-black uppercase tracking-widest ${isActive ? 'text-[#1a45d0]' : 'text-slate-500'}`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
