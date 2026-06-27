'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight, Download, Save } from 'lucide-react';

interface ResumeHeaderProps {
  onDownload?: () => void;
  onSave?: () => void;
  onSaveAndExit?: () => void;
  savingStatus?: 'idle' | 'saving' | 'saved' | 'error';
}

export default function ResumeHeader({ onDownload, onSave, onSaveAndExit, savingStatus }: ResumeHeaderProps) {
  const router = useRouter();

  const handleDownloadClick = () => {
    if (onDownload) onDownload();
  };
  return (
    <div className="bg-white border-b border-soft sticky top-0 md:top-20 z-40">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 md:h-20 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-lg md:text-xl font-black tracking-tight text-[#071275]">Resume Builder</h1>
              {savingStatus && savingStatus !== 'idle' && (
                <div className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md flex items-center gap-1.5 transition-all duration-500 ${
                  savingStatus === 'saving' ? 'text-blue-500 animate-pulse' : 
                  savingStatus === 'saved' ? 'text-emerald-500' : 
                  'text-red-500'
                }`}>
                  <div className={`w-1 h-1 rounded-full ${
                    savingStatus === 'saving' ? 'bg-blue-500' : 
                    savingStatus === 'saved' ? 'bg-emerald-500' : 
                    'bg-red-500'
                  }`} />
                  {savingStatus === 'saving' ? 'Saving...' : savingStatus}
                </div>
              )}
            </div>
            <nav className="hidden md:flex items-center gap-2 mt-1 text-xs font-bold uppercase tracking-widest text-slate-400">
              <Link href="/" className="hover:text-secondary transition-colors">Home</Link>
              <ChevronRight size={10} strokeWidth={3} />
              <span className="text-slate-600">Resume Builder</span>
            </nav>
          </div>
        </div>

        <div className="flex items-center gap-2 md:gap-4">
          <button 
            onClick={onSave}
            disabled={savingStatus === 'saving'}
            className="hidden sm:flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border border-slate-200 text-slate-600 hover:bg-slate-50 transition-all disabled:opacity-50"
          >
            <Save size={18} />
            <span>Save Draft</span>
          </button>
          <button 
            onClick={onSaveAndExit}
            disabled={savingStatus === 'saving'}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border border-slate-200 text-slate-600 hover:bg-slate-50 transition-all disabled:opacity-50"
          >
            <Save size={18} />
            <span>Save & Exit</span>
          </button>
          <button 
            onClick={handleDownloadClick}
            className="flex items-center gap-2 px-4 md:px-6 py-2.5 rounded-xl text-sm font-black uppercase tracking-widest text-white bg-secondary shadow-lg shadow-pink-100 hover:scale-105 active:scale-95 transition-all"
          >
            <Download size={18} />
            <span className="hidden xs:inline">Download PDF</span>
            <span className="xs:hidden">PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
}
