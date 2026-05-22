'use client';

import React, { useState, useEffect } from 'react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { 
  Loader2, 
  RefreshCw, 
  Save, 
  AlertTriangle, 
  CheckCircle,
  Clock
} from 'lucide-react';
import { FaFacebook, FaLinkedin, FaXTwitter, FaInstagram } from "react-icons/fa6";
import moment from 'moment';

export default function SocialAccountsPage() {
  const [activeTab, setActiveTab] = useState('facebook');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [savingToken, setSavingToken] = useState(false);
  
  const [socialAccounts, setSocialAccounts] = useState<any[]>([]);
  
  // Forms
  const [fbTokenInput, setFbTokenInput] = useState('');

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getSocialAccounts();
      setSocialAccounts(res.data || []);
    } catch (err: any) {
      toast.error('Failed to fetch social accounts');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToken = async (platform: string) => {
    if (platform === 'facebook' && !fbTokenInput.trim()) {
      return toast.error('Please enter a valid token');
    }

    setSavingToken(true);
    try {
      const tokenToSave = platform === 'facebook' ? fbTokenInput : '';
      await adminApi.saveSocialToken(platform, tokenToSave);
      toast.success(`${platform} token saved successfully!`);
      setFbTokenInput('');
      fetchAccounts();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save token');
    } finally {
      setSavingToken(false);
    }
  };

  const handleSyncPages = async (platform: string) => {
    setSyncing(true);
    try {
      await adminApi.syncSocialAccounts(platform);
      toast.success(`${platform} pages synced successfully!`);
      fetchAccounts();
    } catch (err: any) {
      toast.error(err.message || `Failed to sync ${platform} pages`);
    } finally {
      setSyncing(false);
    }
  };

  const fbAccount = socialAccounts.find(a => a.platform === 'facebook');
  
  // Calculate days left for Facebook Token
  let daysLeft = 0;
  if (fbAccount?.expires_at) {
    const expiresAt = moment(fbAccount.expires_at);
    daysLeft = Math.max(0, expiresAt.diff(moment(), 'days'));
  }

  return (
    <div className="p-6 md:p-12 max-w-6xl mx-auto animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Social Accounts</h1>
          <p className="text-slate-500 mt-2 text-sm font-medium">Manage your social media API credentials and synced pages.</p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      ) : (
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
          
          {/* Tabs Header */}
          <div className="flex overflow-x-auto border-b border-slate-100 no-scrollbar">
            <button
              onClick={() => setActiveTab('facebook')}
              className={`flex items-center gap-2 px-8 py-5 text-sm font-bold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'facebook' ? 'border-[#1877F2] text-[#1877F2] bg-blue-50/50' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
              }`}
            >
              <FaFacebook size={18} />
              Facebook
            </button>
            <button
              onClick={() => setActiveTab('linkedin')}
              className={`flex items-center gap-2 px-8 py-5 text-sm font-bold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'linkedin' ? 'border-[#0A66C2] text-[#0A66C2] bg-blue-50/50' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
              }`}
            >
              <FaLinkedin size={18} />
              LinkedIn
            </button>
            <button
              onClick={() => setActiveTab('twitter')}
              className={`flex items-center gap-2 px-8 py-5 text-sm font-bold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'twitter' ? 'border-slate-900 text-slate-900 bg-slate-50' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
              }`}
            >
              <FaXTwitter size={18} />
              X (Twitter)
            </button>
            <button
              onClick={() => setActiveTab('instagram')}
              className={`flex items-center gap-2 px-8 py-5 text-sm font-bold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'instagram' ? 'border-[#E4405F] text-[#E4405F] bg-pink-50/50' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
              }`}
            >
              <FaInstagram size={18} />
              Instagram
            </button>
          </div>

          {/* Tab Content */}
          <div className="p-6 md:p-8">
            {activeTab === 'facebook' && (
              <div className="max-w-3xl space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
                
                {fbAccount?.expires_at && (
                  <div className={`p-4 rounded-2xl flex items-start gap-4 ${
                    daysLeft <= 3 ? 'bg-red-50 border border-red-100 text-red-900' :
                    daysLeft <= 7 ? 'bg-yellow-50 border border-yellow-100 text-yellow-900' :
                    'bg-green-50 border border-green-100 text-green-900'
                  }`}>
                    {daysLeft <= 3 ? (
                      <AlertTriangle className="text-red-500 shrink-0 mt-0.5" size={20} />
                    ) : daysLeft <= 7 ? (
                      <Clock className="text-yellow-500 shrink-0 mt-0.5" size={20} />
                    ) : (
                      <CheckCircle className="text-green-500 shrink-0 mt-0.5" size={20} />
                    )}
                    <div>
                      <h4 className="font-bold">Token Expiration Status</h4>
                      <p className="text-sm mt-1 opacity-90">
                        Your long-lived user access token expires in <strong>{daysLeft} days</strong> (on {moment(fbAccount.expires_at).format('MMM Do YYYY')}). 
                        Facebook requires tokens to be refreshed every 60 days. You will receive email alerts as the date approaches.
                      </p>
                    </div>
                  </div>
                )}

                {/* Token Form */}
                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                  <h3 className="font-bold text-slate-900 mb-2">Update User Access Token</h3>
                  <p className="text-sm text-slate-500 mb-4">
                    Generate a short-lived User Access Token from the Facebook Graph API Explorer and paste it below. 
                    We will automatically exchange it for a long-lived token.
                  </p>
                  <div className="flex gap-3">
                    <input 
                      type="text" 
                      value={fbTokenInput}
                      onChange={(e) => setFbTokenInput(e.target.value)}
                      placeholder="Paste your Short-Lived User Access Token here..."
                      className="flex-1 h-12 px-4 rounded-xl border border-slate-200 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 font-mono text-sm"
                    />
                    <button 
                      onClick={() => handleSaveToken('facebook')}
                      disabled={savingToken || !fbTokenInput.trim()}
                      className="h-12 px-6 bg-[#1877F2] text-white rounded-xl font-bold flex items-center gap-2 hover:bg-[#166FE5] disabled:opacity-50 transition-colors"
                    >
                      {savingToken ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                      Save Token
                    </button>
                  </div>
                </div>

                {/* Synced Pages */}
                {fbAccount?.access_token && (
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-bold text-slate-900">Synced Pages</h3>
                      <button 
                        onClick={() => handleSyncPages('facebook')}
                        disabled={syncing}
                        className="px-4 py-2 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl font-bold text-sm flex items-center gap-2 transition-colors disabled:opacity-50"
                      >
                        <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                        Sync Facebook Pages
                      </button>
                    </div>
                    
                    {fbAccount.pages_data && fbAccount.pages_data.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {fbAccount.pages_data.map((page: any) => (
                          <div key={page.id} className="p-4 rounded-2xl border border-slate-200 bg-white flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
                              <FaFacebook size={24} />
                            </div>
                            <div className="overflow-hidden">
                              <h4 className="font-bold text-slate-900 truncate">{page.name}</h4>
                              <p className="text-xs text-slate-500 font-mono truncate">ID: {page.id}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-8 text-center rounded-2xl border border-dashed border-slate-300">
                        <p className="text-slate-500 font-medium">No pages synced yet. Click "Sync Facebook Pages" to fetch them.</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {activeTab !== 'facebook' && (
              <div className="py-20 text-center animate-in fade-in duration-300">
                <h3 className="text-xl font-black text-slate-900 mb-2">Coming Soon</h3>
                <p className="text-slate-500 font-medium">Integration for this platform is under development.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
