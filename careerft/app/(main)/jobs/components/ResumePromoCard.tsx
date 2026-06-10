import React from 'react';
import Link from 'next/link';
import { FileText, Sparkles, ArrowRight } from 'lucide-react';

export default function ResumePromoCard() {
  return (
    <div className="p-6 rounded-[1rem] bg-gradient-to-br from-primary to-secondary text-white space-y-4 shadow-xl shadow-indigo-500/20 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-16 -mt-16" />
      <div className="absolute bottom-0 left-0 w-24 h-24 bg-fuchsia-400/20 rounded-full blur-xl -ml-12 -mb-12" />
      
      <div className="relative z-10 flex items-center justify-between">
        <FileText className="text-fuchsia-300 fill-fuchsia-400/20" size={30} />
        <Sparkles size={16} className="text-yellow-300" />
      </div>
      
      <div className="relative z-10">
        <h4 className="font-black text-xl leading-tight">Stand Out to Employers</h4>
        <p className="text-sm text-indigo-100 font-medium mt-1">Create a beautiful, professional resume in minutes and land your dream job.</p>
      </div>
      
      <Link 
        href="/resume-builder"
        className="relative z-10 w-full py-3 bg-white text-primary rounded-xl text-xs md:text-sm font-black uppercase tracking-widest hover:bg-indigo-50 transition-all cursor-pointer flex items-center justify-center gap-2"
      >
        <span>Build Resume</span>
        <ArrowRight size={16} />
      </Link>
    </div>
  );
}
