import { XCircle, AlertTriangle, CheckCircle2, MapPin, Mail } from 'lucide-react';
import { Candidate } from './page';
import { getImageUrl } from '@/lib/util';

interface CandidateDrawerProps {
  viewingUser: Candidate;
  onClose: () => void;
  onEdit: () => void;
}

const SettingPill = ({ label, active }: { label: string; active?: boolean }) => (
  <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md w-fit ${active ? 'bg-green-50 text-green-600' : 'bg-red-100 text-red-500'}`}>
    {label}: {active ? 'ON' : 'OFF'}
  </span>
);

export default function CandidateDrawer({ viewingUser, onClose, onEdit }: CandidateDrawerProps) {
  return (
    <div className="fixed inset-0 z-[100] flex justify-end">
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
        <div className="p-8 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-2xl font-black text-[#071275]">Candidate Details</h2>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:bg-slate-100 rounded-full transition-colors"
          >
            <XCircle size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-8">
          <div className="flex items-center gap-4">
            {viewingUser.avatar ? (
              <img src={getImageUrl(viewingUser.avatar)} alt={viewingUser.name} className="w-16 h-16 rounded-2xl object-cover" />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-[#071275]/5 text-[#071275] flex items-center justify-center font-black text-2xl">
                {viewingUser.name.charAt(0)}
              </div>
            )}
            <div>
              <h3 className="text-xl font-bold text-[#071275]">{viewingUser.name}</h3>
              <p className="text-sm text-slate-500 flex items-center gap-2 mt-1">
                <Mail size={14} /> {viewingUser.email}
              </p>
            </div>
          </div>

          <div className="grid gap-6">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <p className="text-xs font-black uppercase tracking-widest text-slate-400">Status</p>
                <div className="flex items-center gap-2">
                  {viewingUser.suspended_at ? (
                    <span className="px-3 py-1 bg-red-50 text-red-600 rounded-full text-xs font-bold flex items-center gap-1.5 w-fit">
                      <AlertTriangle size={12} /> Suspended
                    </span>
                  ) : viewingUser.email_verified_at ? (
                    <span className="px-3 py-1 bg-green-50 text-green-600 rounded-full text-xs font-bold flex items-center gap-1.5 w-fit">
                      <CheckCircle2 size={12} /> Verified
                    </span>
                  ) : (
                    <span className="px-3 py-1 bg-amber-50 text-amber-600 rounded-full text-xs font-bold flex items-center gap-1.5 w-fit">
                      <XCircle size={12} /> Pending Verification
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-black uppercase tracking-widest text-slate-400">Location</p>
                <p className="text-sm font-bold text-slate-700 flex items-center gap-2">
                  <MapPin size={16} className="text-slate-400" />
                  {viewingUser.location || 'Not provided'}
                </p>
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-black uppercase tracking-widest text-slate-400">Applications</p>
              <div className="grid grid-cols-2 gap-3">
                <p className="text-sm font-bold text-slate-700">
                  {viewingUser.total_applications_count || 0} Total ({viewingUser.active_applications_count || 0} Active)
                </p>
                {viewingUser.last_applied_date && (
                  <p className="text-xs font-bold text-slate-500">
                    Last applied: {new Date(viewingUser.last_applied_date).toLocaleDateString()}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-black uppercase tracking-widest text-slate-400">Settings & Alerts</p>
              <div className="grid grid-cols-2 gap-2 mt-1 space-y-2">
                <SettingPill label="Employer Emails" active={viewingUser.settings?.preferences?.receive_employer_emails} />
                <SettingPill label="System Updates" active={viewingUser.settings?.receive_updates} />
                <SettingPill label="Sponsor Emails" active={viewingUser.settings?.preferences?.send_sponsor_emails} />
                <SettingPill label="Blog Avatar" active={viewingUser.settings?.preferences?.show_image_in_comments} />
                <SettingPill label="Weekly Jobs" active={viewingUser.settings?.preferences?.weekly_job_updates_alert} />
                <SettingPill label="Weekly Travel" active={viewingUser.settings?.preferences?.weekly_travel_updates_alert} />
                <SettingPill label="Instant Job Alerts" active={viewingUser.settings?.preferences?.new_job_post_alert} />
                <SettingPill label="Weekly Blog" active={viewingUser.settings?.preferences?.weekly_blog_updates_alert} />
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-black uppercase tracking-widest text-slate-400">Joined Date</p>
              <p className="text-sm font-bold text-slate-700">
                {new Date(viewingUser.created_at).toLocaleDateString(undefined, {
                  weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
                })}
              </p>
            </div>
          </div>
        </div>

        <div className="p-8 border-t border-slate-100 bg-slate-50/50">
          <div className="flex gap-4">
            <button
              onClick={onEdit}
              className="flex-1 py-4 bg-white border border-slate-200 text-slate-700 rounded-2xl font-black uppercase tracking-widest text-xs shadow-sm hover:bg-slate-50 transition-all"
            >
              Edit Profile
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
