import { XCircle, AlertTriangle, CheckCircle2, MapPin, Mail } from 'lucide-react';
import { Employer } from './page';
import { getImageUrl } from '@/lib/util';

interface EmployerDrawerProps {
  viewingUser: Employer;
  onClose: () => void;
  onEdit: () => void;
}

const SettingPill = ({ label, active }: { label: string; active?: boolean }) => (
  <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md w-fit ${active ? 'bg-green-50 text-green-600' : 'bg-red-100 text-red-500'}`}>
    {label}: {active ? 'ON' : 'OFF'}
  </span>
);

export default function EmployerDrawer({ viewingUser, onClose, onEdit }: EmployerDrawerProps) {
  return (
    <div className="fixed inset-0 z-[100] flex justify-end">
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
        <div className="px-8 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-2xl font-black text-[#071275]">Employer Details</h2>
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
              <p className="text-xs font-black uppercase tracking-widest text-slate-400">Jobs</p>
              <div className="grid grid-cols-2 gap-3">
                <p className="text-sm font-bold text-slate-700">
                  {viewingUser.company?.total_jobs_count || 0} Total ({viewingUser.company?.active_jobs_count || 0} Active)
                </p>
                {viewingUser.company?.last_date_posted && (
                  <p className="text-xs font-bold text-slate-500">
                    Last posted: {new Date(viewingUser.company.last_date_posted).toLocaleDateString()}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-black uppercase tracking-widest text-slate-400">Settings & Alerts</p>
              <div className="grid grid-cols-2 gap-2 mt-1 space-y-2">
                <span className="text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md w-fit bg-blue-50 text-blue-600">
                  Currency: {viewingUser.settings?.currency || 'NGN'}
                </span>
                <SettingPill label="Applicant Chats" active={viewingUser.settings?.receive_chats} />
                <SettingPill label="System Updates" active={viewingUser.settings?.receive_updates} />
                <SettingPill label="Blog Avatar" active={viewingUser.settings?.preferences?.show_image_in_comments} />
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

            <div className="space-y-1 pt-2">
              <p className="text-xs font-black uppercase tracking-widest text-slate-400">Subscription Plan</p>
              {viewingUser.company?.active_subscription ? (
                <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 flex flex-col gap-1">
                  <p className="text-sm font-black text-blue-700">
                    {viewingUser.company.active_subscription.pricing_plan?.name || 'Unknown Plan'}
                  </p>
                  <p className="text-xs font-bold text-blue-600/80">
                    {viewingUser.company.active_subscription.end_date 
                      ? `Expires: ${new Date(viewingUser.company.active_subscription.end_date).toLocaleDateString()}` 
                      : 'Lifetime Plan'}
                  </p>
                </div>
              ) : (
                <p className="text-sm font-bold text-slate-500">No active subscription</p>
              )}
            </div>

            {viewingUser.company && (
              <div className="space-y-3 pt-2">
                <p className="text-xs font-black uppercase tracking-widest text-slate-400">Company Profile</p>
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 flex flex-col gap-4">
                  <div className="flex items-start gap-4">
                    {viewingUser.company.logo ? (
                      <img src={getImageUrl(viewingUser.company.logo)} alt="Logo" className="w-12 h-12 rounded-xl object-cover bg-white border border-slate-200 shrink-0" />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xl shrink-0">
                        {(viewingUser.company.name || 'C')[0]}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-bold text-slate-800">{viewingUser.company.name || 'No Company Name'}</h4>
                      {viewingUser.company.website && (
                        <a href={viewingUser.company.website} target="_blank" rel="noreferrer" className="text-xs text-blue-500 font-medium truncate block mt-0.5 hover:underline">
                          {viewingUser.company.website}
                        </a>
                      )}
                      <div className="flex flex-col gap-1 mt-2 text-[11px] text-slate-500 font-medium">
                        {viewingUser.company.contact_email && <span className="flex items-center gap-1.5"><Mail size={12} /> {viewingUser.company.contact_email}</span>}
                        {viewingUser.company.contact_phone && <span className="flex items-center gap-1.5"><MapPin size={12} /> {viewingUser.company.contact_phone}</span>}
                      </div>
                    </div>
                  </div>
                  {viewingUser.company.description && (
                    <div className="pt-3 border-t border-slate-200/60">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Description</p>
                      <div
                        className="text-xs text-slate-600 leading-relaxed prose prose-sm max-w-none prose-slate"
                        dangerouslySetInnerHTML={{ __html: viewingUser.company.description }}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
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
