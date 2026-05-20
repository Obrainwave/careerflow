'use client';

import React from 'react';
import Link from 'next/link';
import { Search, Bell, Menu } from 'lucide-react';
import { toLower } from '@/lib/util';

interface HeaderProps {
  user: {
    email: string;
    name: string;
    avatar?: string;
  };
  onMenuClick: () => void;
}

export default function Header({ user, onMenuClick }: HeaderProps) {
  return (
    <header className="h-20 bg-white border-b border-slate-100 flex items-center justify-between px-8 sticky top-0 z-30">
      <div className="flex items-center gap-4">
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
        <h2 className="text-lg font-black text-[#071275] hidden md:block">My Dashboard</h2>
      </div>

      <div className="flex items-center gap-6">
        <div className="relative hidden lg:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Search jobs..." 
            className="pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 outline-none w-64"
          />
        </div>
        <button className="p-2.5 bg-slate-50 text-slate-400 hover:text-[#1a45d0] hover:bg-blue-50 rounded-xl transition-all relative">
          <Bell size={20} />
          <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white" />
        </button>
        <div className="flex items-center gap-3 pl-4 border-l border-slate-100">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-[#071275]">{user.name}</p>
            <p className="text-xs text-slate-400 font-medium">{toLower(user.email)}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-black overflow-hidden relative">
            {user.avatar ? (
              <img 
                src={user.avatar.startsWith('/') ? `http://localhost:8300${user.avatar}` : user.avatar} 
                alt={user.name} 
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = 'https://placehold.co/150?text=' + user.name.charAt(0);
                }}
              />
            ) : (
              <span>{user.name.charAt(0)}</span>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
