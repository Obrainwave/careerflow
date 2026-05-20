'use client';

import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { AuthUser } from '../../lib/auth-client';

export default function AdminLayoutClient({
  children,
  user,
}: {
  children: React.ReactNode;
  user: AuthUser;
}) {
  const [expanded, setExpanded] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setMounted(true);
    
    const handleResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (mobile) setExpanded(false);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (!mounted) return null;

  return (
    <div className="flex h-screen overflow-hidden transition-colors duration-300" style={{ background: 'var(--background)', color: 'var(--foreground)' }}>
      {/* Refactored Sidebar Component */}
      <Sidebar expanded={expanded} isMobile={isMobile} setExpanded={setExpanded} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Refactored Header Component */}
        <Header expanded={expanded} setExpanded={setExpanded} user={user} isMobile={isMobile} />

        {/* Content Wrapper */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar relative">
          {children}
        </main>
      </div>
    </div>
  );
}
