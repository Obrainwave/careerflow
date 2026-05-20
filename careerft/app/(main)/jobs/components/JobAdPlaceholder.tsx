'use client';

import React, { useState } from 'react';
import { Star } from 'lucide-react';
import AdvertModal from '../../components/AdvertModal';

export default function JobAdPlaceholder() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <div 
        onClick={() => setIsOpen(true)}
        className="aspect-square rounded-3xl bg-slate-100 border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-center p-8 group cursor-pointer hover:bg-slate-50 hover:border-blue-200 transition-all"
      >
        <div className="w-16 h-16 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-300 group-hover:scale-110 group-hover:text-blue-500 transition-all mb-4">
          <Star size={32} />
        </div>
        <p className="text-xs font-black uppercase tracking-widest text-slate-400">Advertisement</p>
        <p className="text-sm text-slate-500 font-bold mt-2">Space available for your brand.</p>
        <button className="mt-4 text-xs font-black text-blue-600 hover:underline cursor-pointer">
          Contact Sales →
        </button>
      </div>

      <AdvertModal 
        isOpen={isOpen} 
        onClose={() => setIsOpen(false)} 
      />
    </>
  );
}
