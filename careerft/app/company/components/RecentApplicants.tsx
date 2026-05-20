'use client';

import React, { useState, useEffect } from 'react';
import { MessageSquare } from 'lucide-react';
import { authApi } from '@/lib/api';
import ChatDrawer from '@/app/components/ChatDrawer';

interface Applicant {
  id: number;
  candidate_name: string;
  candidate_email: string;
  candidate_id: number | null;
  job_title: string;
  job_id: number | null;
  stage: string;
  applied_at: string;
}

interface RecentApplicantsProps {
  applicants: Applicant[];
}

export default function RecentApplicants({ applicants }: RecentApplicantsProps) {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [activeChatApp, setActiveChatApp] = useState<Applicant | null>(null);

  useEffect(() => {
    authApi.me().then((user) => {
      if (user) setCurrentUser(user);
    });
  }, []);

  return (
    <>
      {applicants.length > 0 ? (
        <div className="divide-y divide-gray-100/50 max-h-[450px] overflow-y-auto pr-2">
          {applicants.map((app) => (
            <div
              key={app.id}
              className="flex items-center justify-between py-4 first:pt-0 last:pb-0 hover:bg-slate-50/50 px-3 rounded-2xl transition-all"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-50/50 flex items-center justify-center text-blue-600 font-bold shrink-0 border border-blue-100/30 shadow-sm text-sm">
                  {app.candidate_name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800">{app.candidate_name}</h4>
                  <p className="text-xs text-slate-400 font-medium">{app.candidate_email}</p>
                  <p className="text-[10px] font-black uppercase tracking-wider text-secondary mt-1">
                    Applied for: {app.job_title}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {/* Chat Button — only show when we have both IDs */}
                {app.candidate_id && app.job_id && (
                  <button
                    onClick={() => setActiveChatApp(app)}
                    title={`Chat with ${app.candidate_name}`}
                    className="p-2 rounded-xl bg-blue-50 hover:bg-blue-600 text-blue-500 hover:text-white border border-blue-100 hover:border-blue-600 transition-all shadow-sm hover:shadow-md hover:scale-105 active:scale-95"
                  >
                    <MessageSquare size={15} />
                  </button>
                )}

                <div className="text-right">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest bg-blue-50/50 text-blue-600 border border-blue-100/30 shadow-sm">
                    {app.stage}
                  </span>
                  <p className="text-[10px] text-slate-400 mt-1 font-bold">{app.applied_at}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-8 md:py-12 text-center">
          <div
            className="w-12 h-12 md:w-16 md:h-16 rounded-xl md:rounded-2xl flex items-center justify-center mb-4"
            style={{ background: 'color-mix(in srgb, var(--primary) 4%, transparent)' }}
          >
            <span className="text-xl md:text-2xl">👋</span>
          </div>
          <h4 className="text-base md:font-bold mb-2" style={{ color: 'var(--primary)' }}>
            No recent applicants
          </h4>
          <p
            className="text-xs md:text-sm max-w-sm"
            style={{ color: 'color-mix(in srgb, var(--primary) 50%, transparent)' }}
          >
            When candidates apply to your active job postings, their applications will appear here.
          </p>
        </div>
      )}

      {/* ChatDrawer */}
      {activeChatApp && activeChatApp.candidate_id && activeChatApp.job_id && currentUser && (
        <ChatDrawer
          isOpen={!!activeChatApp}
          onClose={() => setActiveChatApp(null)}
          jobId={Number(activeChatApp.job_id)}
          jobTitle={activeChatApp.job_title}
          partnerId={Number(activeChatApp.candidate_id)}
          partnerName={activeChatApp.candidate_name}
          currentUser={currentUser}
        />
      )}
    </>
  );
}
