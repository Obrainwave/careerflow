'use client';

import React, { useState, useEffect } from 'react';
import {
  Settings,
  Bell,
  Save,
  Loader2,
  Mail,
  Sparkles,
  ShieldCheck
} from 'lucide-react';
import toast from 'react-hot-toast';
import { authApi } from '@/lib/api';

export default function CandidateSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  // Settings / Preferences Form State
  const [settingsData, setSettingsData] = useState({
    receive_chats: true, // receive messages/chats trigger
    receive_updates: true, // email updates from us
    receive_employer_emails: true, // emails from employers
    send_sponsor_emails: true, // sponsor alerts
    show_image_in_comments: true, // show profile image in blog comments
    weekly_job_updates_alert: true, // weekly job digest
    weekly_travel_updates_alert: true, // weekly travel/career path digest
    new_job_post_alert: false, // instant new job post alerts (off by default)
    weekly_blog_updates_alert: true, // weekly blog digest
  });

  useEffect(() => {
    loadSettingsData();
  }, []);

  const loadSettingsData = async () => {
    setLoading(true);
    try {
      const res = await authApi.getSettings();
      if (res && res.status === 'success' && res.settings) {
        setSettingsData({
          receive_chats: res.settings.receive_chats !== false,
          receive_updates: res.settings.receive_updates !== false,
          receive_employer_emails: res.settings.receive_employer_emails !== false,
          send_sponsor_emails: res.settings.send_sponsor_emails !== false,
          show_image_in_comments: res.settings.preferences?.show_image_in_comments !== false,
          weekly_job_updates_alert: res.settings.weekly_job_updates_alert !== false,
          weekly_travel_updates_alert: res.settings.weekly_travel_updates_alert !== false,
          new_job_post_alert: res.settings.new_job_post_alert === true,
          weekly_blog_updates_alert: res.settings.weekly_blog_updates_alert !== false,
        });
      }
    } catch (err) {
      console.error('Failed to load candidate settings:', err);
      toast.error('Failed to load settings preferences.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleChange = (field: keyof typeof settingsData) => {
    setSettingsData(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  const handleSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await authApi.updateSettings(settingsData);
      if (res && res.status === 'success') {
        toast.success('Notification preferences updated successfully!');
      } else {
        toast.error('Failed to save settings.');
      }
    } catch (err: any) {
      toast.error(err.message || 'An error occurred while saving settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center">
        <Loader2 className="animate-spin text-secondary mx-auto mb-3" size={32} />
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Loading settings...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-300 pb-20">
      <div>
        <h1 className="text-2xl md:text-3xl font-black text-primary tracking-tight">Notification Settings</h1>
        <p className="text-slate-500 font-medium mt-1 text-sm md:text-base">Configure how you receive job alerts, updates, and direct emails from recruiters.</p>
      </div>

      <form onSubmit={handleSettingsSubmit} className="bg-white rounded-2xl border border-slate-100 p-6 md:p-8 space-y-8 shadow-sm">
        <h3 className="text-md font-black text-primary border-b border-slate-100 pb-3 flex items-center gap-2">
          <Bell className="text-secondary" size={18} />
          Email & Alert Preferences
        </h3>

        <div className="space-y-4">
          {/* Employer Emails Toggle */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 p-5 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="space-y-1 max-w-xl">
              <h4 className="text-xs font-black text-primary uppercase tracking-wider flex items-center gap-2">
                <Mail className="text-secondary" size={14} />
                Receive email from employers
              </h4>
              <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                Allow registered and verified employers on our platform to reach out and email you directly regarding vacancies, skills match, and interview offers.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleToggleChange('receive_employer_emails')}
              className={`w-14 h-7 rounded-full transition-colors relative shrink-0 focus:outline-none ${settingsData.receive_employer_emails ? 'bg-secondary' : 'bg-slate-200'
                }`}
            >
              <div className={`w-5.5 h-5.5 bg-white rounded-full absolute top-0.75 transition-all shadow-md ${settingsData.receive_employer_emails ? 'right-0.75' : 'left-0.75'
                }`} />
            </button>
          </div>

          {/* Platform Updates Toggle */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 p-5 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="space-y-1 max-w-xl">
              <h4 className="text-xs font-black text-primary uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="text-secondary" size={14} />
                Receive our email updates
              </h4>
              <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                Receive periodic email communications, career newsletters, application progress guides, and platform maintenance updates.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleToggleChange('receive_updates')}
              className={`w-14 h-7 rounded-full transition-colors relative shrink-0 focus:outline-none ${settingsData.receive_updates ? 'bg-secondary' : 'bg-slate-200'
                }`}
            >
              <div className={`w-5.5 h-5.5 bg-white rounded-full absolute top-0.75 transition-all shadow-md ${settingsData.receive_updates ? 'right-0.75' : 'left-0.75'
                }`} />
            </button>
          </div>

          {/* Employer Job Sponsor Alerts Toggle */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 p-5 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="space-y-1 max-w-xl">
              <h4 className="text-xs font-black text-primary uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="text-secondary" size={14} />
                Employer job sponsor emails
              </h4>
              <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                Receive high-priority notification emails when an employer sponsors or boosts a job listing that perfectly matches your resume skills and details.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleToggleChange('send_sponsor_emails')}
              className={`w-14 h-7 rounded-full transition-colors relative shrink-0 focus:outline-none ${settingsData.send_sponsor_emails ? 'bg-secondary' : 'bg-slate-200'
                }`}
            >
              <div className={`w-5.5 h-5.5 bg-white rounded-full absolute top-0.75 transition-all shadow-md ${settingsData.send_sponsor_emails ? 'right-0.75' : 'left-0.75'
                }`} />
            </button>
          </div>

          {/* Show Image in Comments Toggle */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 p-5 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="space-y-1 max-w-xl">
              <h4 className="text-xs font-black text-primary uppercase tracking-wider flex items-center gap-2">
                <Settings className="text-secondary" size={14} />
                Profile Image in Blog Comments
              </h4>
              <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                Allow your profile picture to be displayed publicly next to your comments on the platform's blog posts. If disabled, a default avatar will be shown instead.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleToggleChange('show_image_in_comments')}
              className={`w-14 h-7 rounded-full transition-colors relative shrink-0 focus:outline-none ${settingsData.show_image_in_comments ? 'bg-secondary' : 'bg-slate-200'
                }`}
            >
              <div className={`w-5.5 h-5.5 bg-white rounded-full absolute top-0.75 transition-all shadow-md ${settingsData.show_image_in_comments ? 'right-0.75' : 'left-0.75'
                }`} />
            </button>
          </div>

          {/* Weekly Job Updates Toggle */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 p-5 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="space-y-1 max-w-xl">
              <h4 className="text-xs font-black text-primary uppercase tracking-wider flex items-center gap-2">
                <Bell className="text-secondary" size={14} />
                Weekly Job Updates
              </h4>
              <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                Receive a curated weekly digest of new job opportunities. It is personalised to your saved alert preferences or the latest platform-wide listings.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleToggleChange('weekly_job_updates_alert')}
              className={`w-14 h-7 rounded-full transition-colors relative shrink-0 focus:outline-none ${settingsData.weekly_job_updates_alert ? 'bg-secondary' : 'bg-slate-200'
                }`}
            >
              <div className={`w-5.5 h-5.5 bg-white rounded-full absolute top-0.75 transition-all shadow-md ${settingsData.weekly_job_updates_alert ? 'right-0.75' : 'left-0.75'
                }`} />
            </button>
          </div>

          {/* Weekly Travel & Career Path Updates Toggle */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 p-5 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="space-y-1 max-w-xl">
              <h4 className="text-xs font-black text-primary uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="text-secondary" size={14} />
                Weekly Travel & Career Path Updates
              </h4>
              <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                Get a weekly roundup of featured remote work destinations and career travel guides to help you explore your next chapter.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleToggleChange('weekly_travel_updates_alert')}
              className={`w-14 h-7 rounded-full transition-colors relative shrink-0 focus:outline-none ${settingsData.weekly_travel_updates_alert ? 'bg-secondary' : 'bg-slate-200'
                }`}
            >
              <div className={`w-5.5 h-5.5 bg-white rounded-full absolute top-0.75 transition-all shadow-md ${settingsData.weekly_travel_updates_alert ? 'right-0.75' : 'left-0.75'
                }`} />
            </button>
          </div>

          {/* New Job Post Alert Toggle — off by default */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 p-5 bg-slate-50 rounded-2xl border border-amber-100">
            <div className="space-y-1 max-w-xl">
              <h4 className="text-xs font-black text-primary uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="text-amber-500" size={14} />
                New Job Post Alerts
              </h4>
              <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                Be notified as soon as new jobs matching your saved alert criteria are posted on the platform. This sends more frequent emails. Enable only if you want high-frequency alerts.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleToggleChange('new_job_post_alert')}
              className={`w-14 h-7 rounded-full transition-colors relative shrink-0 focus:outline-none ${settingsData.new_job_post_alert ? 'bg-secondary' : 'bg-slate-200'
                }`}
            >
              <div className={`w-5.5 h-5.5 bg-white rounded-full absolute top-0.75 transition-all shadow-md ${settingsData.new_job_post_alert ? 'right-0.75' : 'left-0.75'
                }`} />
            </button>
          </div>

          {/* Weekly Blog Updates Toggle */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 p-5 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="space-y-1 max-w-xl">
              <h4 className="text-xs font-black text-primary uppercase tracking-wider flex items-center gap-2">
                <Mail className="text-secondary" size={14} />
                Weekly Blog & Article Updates
              </h4>
              <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                Receive a weekly selection of the latest career tips, industry insights, and job search guides published on the platform's blog.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleToggleChange('weekly_blog_updates_alert')}
              className={`w-14 h-7 rounded-full transition-colors relative shrink-0 focus:outline-none ${settingsData.weekly_blog_updates_alert ? 'bg-secondary' : 'bg-slate-200'
                }`}
            >
              <div className={`w-5.5 h-5.5 bg-white rounded-full absolute top-0.75 transition-all shadow-md ${settingsData.weekly_blog_updates_alert ? 'right-0.75' : 'left-0.75'
                }`} />
            </button>
          </div>
        </div>

        {/* Save settings action */}
        <div className="flex justify-end pt-3 border-t border-slate-100">
          <button
            type="submit"
            disabled={savingSettings}
            className="px-6 py-2.5 bg-secondary text-white rounded-xl font-black text-xs uppercase tracking-widest hover:scale-105 active:scale-95 transition-all flex items-center gap-2 shadow-lg shadow-secondary/15 disabled:opacity-50"
          >
            {savingSettings ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
            Save Preferences
          </button>
        </div>
      </form>
    </div>
  );
}
