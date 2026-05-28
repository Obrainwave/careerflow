'use client';

import React, { useState, useEffect } from 'react';
import { adminApi } from '@/lib/api';
import { Loader2, CheckCircle2, AlertCircle, XCircle, X, Globe } from 'lucide-react';

export default function BlogFetchStatusIndicator({ onCompleted }: { onCompleted?: () => void }) {
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSessions();
    const interval = setInterval(fetchSessions, 3000); // Poll every 3 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchSessions = async () => {
    try {
      const res = await adminApi.getBlogSessions();
      console.log('[BlogFetchStatusIndicator] raw API response:', res);
      const incoming = res.sessions || [];

      setSessions(prev => {
        const incomingMap = new Map(incoming.map((s: any) => [s.id, s]));
        const prevMap     = new Map(prev.map((s: any) => [s.id, s]));

        // Update sessions we already knew about with fresh data,
        // or keep the last known state if the API stopped returning them.
        // We never change a session's status ourselves — only the API can do that.
        let hasNewCompletion = false;
        const merged = prev.map((s: any) => {
          if (incomingMap.has(s.id)) {
            const inc = incomingMap.get(s.id) as any;
            if ((s.status === 'running' || s.status === 'pending') && (inc?.status === 'completed' || inc?.status === 'failed')) {
              hasNewCompletion = true;
            }
            return inc;
          }
          return s;
        });

        if (hasNewCompletion && onCompleted) {
          setTimeout(onCompleted, 100);
        }

        // Add brand-new sessions from the API
        incoming.forEach((s: any) => {
          if (!prevMap.has(s.id)) merged.push(s);
        });

        return merged;
      });
    } catch (err) {
      // On network error, don't touch local state — keep whatever was showing
      console.error('Failed to fetch blog fetch sessions:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDismiss = async (id: number) => {
    try {
      await adminApi.deleteBlogSession(id);
      setSessions(prev => prev.filter(s => s.id !== id));
    } catch (err) {
      console.error('Failed to dismiss session:', err);
    }
  };

  if (sessions.length === 0) return null;

  return (
    <div className="mb-6 space-y-3">
      {sessions.map(session => {
        const isFailed = session.status === 'failed';
        const isCompleted = session.status === 'completed';
        const progress = session.total_targets > 0 
          ? Math.round((session.processed_targets / session.total_targets) * 100) 
          : 0;

        const totalArticles = (session.successful_targets || 0) + (session.duplicate_targets || 0);

        return (
          <div 
            key={session.id} 
            className={`p-4 bg-white rounded-2xl border-2 shadow-sm flex flex-col gap-3 transition-all animate-in fade-in slide-in-from-top-2 ${
              isFailed ? 'border-red-50' : isCompleted ? 'border-emerald-50' : 'border-blue-50'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shadow-lg ${
                  isFailed ? 'bg-red-600 shadow-red-100' : isCompleted ? 'bg-emerald-600 shadow-emerald-100' : 'bg-blue-600 shadow-blue-100'
                }`}>
                  {isFailed ? (
                    <XCircle size={16} className="text-white" />
                  ) : isCompleted ? (
                    <CheckCircle2 size={16} className="text-white" />
                  ) : (
                    <Loader2 size={16} className="text-white animate-spin" />
                  )}
                </div>
                <div>
                  <h4 className="text-[11px] font-black uppercase tracking-widest text-slate-900">
                    {isFailed ? 'Article Fetch Failed' : isCompleted ? 'Fetch Completed' : 'Fetching Articles...'}
                  </h4>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">
                    Guardian API • Session #{session.id} • {totalArticles > 0 ? `${totalArticles} / ${totalArticles} articles` : `${session.processed_targets} / ${session.total_targets || '?'} pages`} processed
                    {session.successful_targets > 0 && <span className="text-emerald-600"> • {session.successful_targets} new added</span>}
                    {session.duplicate_targets > 0 && <span className="text-amber-500"> • {session.duplicate_targets} duplicates skipped</span>}
                    {session.failed_targets > 0 && <span className="text-red-600"> • {session.failed_targets} failed</span>}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className={`text-[11px] font-black px-2 py-1 rounded-lg uppercase tracking-tight ${
                  isFailed ? 'text-red-600 bg-red-50' : isCompleted ? 'text-emerald-600 bg-emerald-50' : 'text-blue-600 bg-blue-50'
                }`}>
                  {isFailed ? 'Error' : isCompleted ? '100%' : `${progress}%`}
                </div>
                <button 
                  onClick={() => handleDismiss(session.id)}
                  className="p-1 hover:bg-slate-100 rounded-md text-slate-400 hover:text-slate-600 transition-colors"
                  title="Dismiss"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all duration-500 ease-out shadow-[0_0_8px_rgba(37,99,235,0.4)] ${
                  isFailed ? 'bg-red-500' : isCompleted ? 'bg-emerald-500' : 'bg-blue-600'
                }`}
                style={{ width: `${isFailed || isCompleted ? 100 : progress}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
