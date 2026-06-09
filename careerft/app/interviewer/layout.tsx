import React from 'react';
import { getCurrentUser } from '../../lib/auth';
import { redirect } from 'next/navigation';
import InterviewerLayoutClient from './InterviewerLayoutClient';
import { Loader2 } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function InterviewerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'interviewer') {
    redirect('/login?error=access_denied');
  }

    if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC]">
        <Loader2 className="animate-spin text-blue-600" size={40} />
        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest animate-pulse">Fetching you details...</p>
      </div>
    );
  }

  return (
    <InterviewerLayoutClient user={user}>
      {children}
    </InterviewerLayoutClient>
  );
}
