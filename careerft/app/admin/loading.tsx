import React from 'react';
import { Loader2 } from 'lucide-react';

export default function AdminLoading() {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
      <Loader2 className="animate-spin text-secondary" size={40} />
      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest animate-pulse">Loading Workspace...</p>
    </div>
  );
}
