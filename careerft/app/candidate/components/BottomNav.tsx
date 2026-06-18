"use client";

import React from 'react';
import Link from 'next/link';

type NavItem = { name: string; icon: any; href: string };

export default function BottomNav({ items, pathname }: { items: NavItem[]; pathname: string }) {
  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-100 shadow-2xl px-1 py-1.5 flex justify-around items-center pb-safe">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.href || (item.href !== '/candidate' && pathname.startsWith(item.href));
        return (
          <Link 
            key={item.name} 
            href={item.href}
            className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all relative ${
              isActive 
                ? 'text-secondary scale-105 font-black' 
                : 'text-slate-500 group-hover:text-slate-600'
            }`}
          >
            <div className={`p-1.5 rounded-lg transition-all ${isActive ? 'bg-secondary/10' : ''}`}>
              <Icon size={18} strokeWidth={isActive ? 2.5 : 2} />
            </div>
            <span className="text-[8px] font-black uppercase tracking-widest uppercase leading-none mt-0.5">{item.name}</span>
            {isActive && (
              <div className="absolute top-0 w-1 h-1 bg-secondary rounded-full shadow-lg shadow-blue-500/50" />
            )}
          </Link>
        );
      })}
    </div>
  );
}
