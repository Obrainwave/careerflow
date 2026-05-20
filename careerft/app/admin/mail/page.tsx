'use client';

import React, { useState, useEffect } from 'react';
import { 
  Mail, 
  Plus, 
  Send, 
  Trash2, 
  Users, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Loader2, 
  AlertCircle,
  Eye, 
  SendToBack,
  RefreshCw,
  X,
  Sparkles,
  Layers,
  Code
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { adminApi } from '@/lib/api';

export default function AdminMailPage() {
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Stats
  const [totalSentCount, setTotalSentCount] = useState(0);
  const [totalDelivered, setTotalDelivered] = useState(0);
  const [totalFailed, setTotalFailed] = useState(0);

  // Compose / Edit Drawer State
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<any | null>(null);
  const [formData, setFormData] = useState({
    subject: '',
    target_audience: 'all',
    html_content: '',
    format: 'text' // 'text' (default styled wrapping) or 'html' (raw standalone page)
  });

  // Test Email Modal
  const [isTestModalOpen, setIsTestModalOpen] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [testLoading, setTestLoading] = useState(false);
  const [testMessage, setTestMessage] = useState({ type: '', text: '' });

  // Send Campaign Confirmation Modal
  const [isSendConfirmOpen, setIsSendConfirmOpen] = useState(false);
  const [selectedCampaignForSend, setSelectedCampaignForSend] = useState<any | null>(null);

  // Compose / Action Loading
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Live HTML Preview Tab
  const [previewTab, setPreviewTab] = useState<'edit' | 'preview'>('edit');

  useEffect(() => {
    fetchCampaigns();
  }, [currentPage]);

  const fetchCampaigns = async () => {
    setRefreshing(true);
    try {
      const response = await adminApi.getEmailCampaigns(currentPage);
      setCampaigns(response.data || []);
      setTotalPages(response.last_page || 1);

      // Summarize stats
      const allCampaigns = response.data || [];
      setTotalSentCount(allCampaigns.length);
      setTotalDelivered(allCampaigns.reduce((acc: number, curr: any) => acc + (curr.delivered_count || 0), 0));
      setTotalFailed(allCampaigns.reduce((acc: number, curr: any) => acc + (curr.failed_count || 0), 0));

      setError('');
    } catch (err: any) {
      setError(err.message || 'Failed to load email campaigns.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleOpenCompose = (campaign: any = null) => {
    if (campaign) {
      setEditingCampaign(campaign);
      setFormData({
        subject: campaign.subject,
        target_audience: campaign.target_audience,
        html_content: campaign.html_content,
        format: campaign.format || 'text'
      });
    } else {
      setEditingCampaign(null);
      setFormData({
        subject: '',
        target_audience: 'all',
        html_content: getDefaultTextTemplate(),
        format: 'text'
      });
    }
    setPreviewTab('edit');
    setIsDrawerOpen(true);
  };

  const handleFormatChange = (newFormat: 'text' | 'html') => {
    if (formData.format === newFormat) return;

    // Confirm template swap if contents are dirty to avoid losing work
    if (formData.html_content && formData.html_content !== getDefaultTextTemplate() && formData.html_content !== getDefaultHtmlTemplate()) {
      if (!confirm('Are you sure you want to change format? Your current text will be reset to the default template for the chosen format.')) {
        return;
      }
    }

    setFormData({
      ...formData,
      format: newFormat,
      html_content: newFormat === 'text' ? getDefaultTextTemplate() : getDefaultHtmlTemplate()
    });
  };

  const handleSaveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setError('');
    setSuccess('');

    try {
      if (editingCampaign) {
        await adminApi.updateEmailCampaign(editingCampaign.id, formData);
        setSuccess('Campaign draft updated successfully!');
      } else {
        await adminApi.createEmailCampaign(formData);
        setSuccess('Campaign draft saved successfully!');
      }
      setIsDrawerOpen(false);
      fetchCampaigns();
    } catch (err: any) {
      setError(err.message || 'Failed to save campaign draft.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenSendConfirmation = (campaign: any) => {
    setSelectedCampaignForSend(campaign);
    setIsSendConfirmOpen(true);
  };

  const handleConfirmSend = async () => {
    if (!selectedCampaignForSend) return;
    const campaignId = selectedCampaignForSend.id;
    setIsSendConfirmOpen(false);
    
    setActionLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await adminApi.sendEmailCampaign(campaignId);
      setSuccess(response.message || 'Campaign successfully queued for background delivery!');
      fetchCampaigns();
    } catch (err: any) {
      setError(err.message || 'Failed to dispatch email campaign.');
    } finally {
      setActionLoading(false);
      setSelectedCampaignForSend(null);
    }
  };

  const handleSendTestEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testEmail) return;

    setTestLoading(true);
    setTestMessage({ type: '', text: '' });

    try {
      const response = await adminApi.testEmailCampaign({
        email: testEmail,
        subject: formData.subject,
        html_content: formData.html_content,
        format: formData.format
      });
      setTestMessage({ type: 'success', text: response.message || 'Test email dispatched successfully!' });
    } catch (err: any) {
      setTestMessage({ type: 'error', text: err.message || 'Failed to dispatch test email.' });
    } finally {
      setTestLoading(false);
    }
  };

  const handleDeleteCampaign = async (campaignId: number) => {
    if (!confirm('Are you sure you want to delete this email campaign record?')) return;

    setError('');
    setSuccess('');

    try {
      await adminApi.deleteEmailCampaign(campaignId);
      setSuccess('Campaign deleted successfully.');
      fetchCampaigns();
    } catch (err: any) {
      setError(err.message || 'Failed to delete campaign.');
    }
  };

  const getDefaultTextTemplate = () => {
    return `<h2>🚀 Elevate Your Career trajectory!</h2>
<p>Hello {{name}},</p>
<p>We are thrilled to present our brand new, premium resume builder templates designed to impress elite global employers!</p>
<p>Login to your account dashboard today, customize your profile settings, and start receiving verified internal matches automatically.</p>
<br>
<a href="https://careerflow.com" style="display: inline-block; padding: 12px 24px; background-color: #071275; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: bold;">Get Started Now</a>`;
  };

  const getDefaultHtmlTemplate = () => {
    return `<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: 'Inter', Helvetica, Arial, sans-serif; background-color: #f8fafc; color: #1e293b; margin: 0; padding: 20px; }
    .card { background-color: #ffffff; max-width: 600px; margin: 0 auto; border-radius: 16px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); overflow: hidden; }
    .header { background-color: #ec4899; color: #ffffff; padding: 30px; text-align: center; }
    .content { padding: 40px 30px; line-height: 1.6; }
    .footer { background-color: #f1f5f9; padding: 20px; text-align: center; font-size: 11px; color: #64748b; }
    .btn { display: inline-block; padding: 12px 24px; background-color: #ec4899; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: bold; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1 style="margin: 0; font-size: 24px; font-weight: 800;">Exclusive Broadcast</h1>
    </div>
    <div class="content">
      <h2 style="margin-top: 0;">Hello {{name}},</h2>
      <p>This is a completely bespoke custom HTML campaign designed to match your brand style exactly.</p>
      <p>Whether you're matching with cutting-edge roles or managing incoming talent pipelines, we are here to streamline your journey.</p>
      <a href="https://careerflow.com" class="btn" style="color: #ffffff;">Access Your Dashboard</a>
    </div>
    <div class="footer">
      <p>You received this email because you opted into CareerFlow alerts.</p>
      <p><a href="{{unsubscribe_url}}" style="color: #ec4899; text-decoration: underline;">Unsubscribe</a> from further communication.</p>
    </div>
  </div>
</body>
</html>`;
  };

  const getMockLayoutWrapper = (content: string) => {
    return `<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Preview</title>
</head>
<body style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; margin: 0; padding: 0; background-color: #f8fafc; color: #1e293b;">
    <div class="container" style="max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.05); border: 1px solid #e2e8f0;">
        <div class="header" style="background-color: #071275; padding: 40px 20px; text-align: center;">
            <a href="#" style="text-decoration: none; color: #ffffff; font-size: 20px; font-weight: 800; tracking-widest: 1px;">
                CAREERFLOW
            </a>
        </div>
        <div class="content" style="padding: 40px;">
            ${content}
            
            <p style="font-size: 16px; color: #475569; margin-top: 24px; margin-bottom: 24px;">Cheers,<br><strong>The CareerFlow Team</strong></p>

            <div style="margin-top: 40px; border-top: 1px solid #f1f5f9; padding-top: 20px; font-size: 12px; color: #94a3b8; text-align: center;">
                You are receiving this because you subscribed to updates on CareerFlow. 
                <br>
                <a href="#" style="color: #071275; text-decoration: underline; font-weight: bold;">Unsubscribe</a> from these marketing emails.
            </div>
        </div>
        <div class="footer" style="padding: 24px 40px; background-color: #f8fafc; text-align: center; font-size: 14px; color: #64748b; border-top: 1px solid #e2e8f0;">
            &copy; 2026 CareerFlow. All rights reserved.<br>
            Trending Jobs & Remote Opportunities
        </div>
    </div>
</body>
</html>`;
  };

  const getActivePreviewHtml = () => {
    const rawContent = formData.html_content.replace('{{name}}', 'Hiring Manager').replace('{{unsubscribe_url}}', '#');
    if (formData.format === 'html') {
      return rawContent;
    }
    return getMockLayoutWrapper(rawContent);
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="animate-spin text-[var(--secondary)]" size={40} />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in-50 duration-500">
      
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-xl md:text-2xl font-black tracking-tight text-[var(--primary)] flex items-center gap-2">
            <Mail size={32} className="text-[var(--secondary)]" />
            Email Marketing
          </h1>
          <p className="text-soft mt-1 font-medium">Broadcast custom SMTP campaigns, news alerts, and premium nurture chains.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={fetchCampaigns} 
            disabled={refreshing}
            className="p-3 bg-white border border-soft hover:bg-soft/10 text-soft rounded-xl transition-all flex items-center gap-2 font-bold text-sm shadow-premium"
          >
            <RefreshCw className={refreshing ? 'animate-spin' : ''} size={16} />
            Refresh
          </button>
          <button 
            onClick={() => handleOpenCompose()}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-[var(--primary)] text-white rounded-xl font-black shadow-premium hover:scale-[1.02] active:scale-[0.98] transition-all text-sm"
          >
            <Plus size={18} />
            New Broadcast
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="p-6 bg-white rounded-2xl border border-soft shadow-sm hover:shadow-md transition-all flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Campaigns</p>
            <h3 className="text-3xl font-black text-slate-800 mt-1">{totalSentCount}</h3>
          </div>
          <div className="p-3 bg-blue-50 text-blue-500 rounded-xl">
            <Mail size={24} />
          </div>
        </div>

        <div className="p-6 bg-white rounded-2xl border border-soft shadow-sm hover:shadow-md transition-all flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Emails Delivered</p>
            <h3 className="text-3xl font-black text-emerald-600 mt-1">{totalDelivered}</h3>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-500 rounded-xl">
            <CheckCircle2 size={24} />
          </div>
        </div>

        <div className="p-6 bg-white rounded-2xl border border-soft shadow-sm hover:shadow-md transition-all flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Bounced / Failed</p>
            <h3 className="text-3xl font-black text-red-600 mt-1">{totalFailed}</h3>
          </div>
          <div className="p-3 bg-red-50 text-red-500 rounded-xl">
            <XCircle size={24} />
          </div>
        </div>

        <div className="p-6 bg-white rounded-2xl border border-soft shadow-sm hover:shadow-md transition-all flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">SMTP Success Rate</p>
            <h3 className="text-3xl font-black text-slate-800 mt-1">
              {totalDelivered + totalFailed > 0 
                ? `${Math.round((totalDelivered / (totalDelivered + totalFailed)) * 100)}%` 
                : '100%'}
            </h3>
          </div>
          <div className="p-3 bg-purple-50 text-purple-500 rounded-xl">
            <Sparkles size={24} />
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-100 flex items-center gap-3 text-red-700">
          <AlertCircle size={20} />
          <span className="font-bold text-sm">{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center gap-3 text-emerald-700">
          <CheckCircle2 size={20} />
          <span className="font-bold text-sm">{success}</span>
        </div>
      )}

      {/* Main Table Content */}
      <div className="bg-white rounded-[2rem] border border-soft shadow-premium overflow-hidden">
        <div className="p-6 border-b border-soft bg-soft/10 flex items-center justify-between">
          <h3 className="text-lg font-black text-[var(--primary)]">Broadcast History</h3>
          <span className="text-xs font-bold text-soft">Page {currentPage} of {totalPages}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-soft text-[10px] font-black uppercase tracking-wider text-soft bg-soft/5">
                <th className="py-4 px-6">Subject</th>
                <th className="py-4 px-6">Format Type</th>
                <th className="py-4 px-6">Target Audience</th>
                <th className="py-4 px-6">Delivered / Total</th>
                <th className="py-4 px-6">Status</th>
                <th className="py-4 px-6">Sent Date</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-soft">
              {campaigns.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-soft font-bold text-sm">
                    No marketing campaigns created yet. Click "New Broadcast" to compose!
                  </td>
                </tr>
              ) : (
                campaigns.map((c) => (
                  <tr key={c.id} className="hover:bg-soft/10 transition-colors">
                    <td className="py-4 px-6 font-bold text-slate-800 text-sm max-w-xs truncate">{c.subject}</td>
                    <td className="py-4 px-6">
                      {c.format === 'html' ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-pink-600 bg-pink-50 px-2 py-0.5 rounded border border-pink-100">
                          <Code size={10} />
                          HTML Broadcast
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                          <Layers size={10} />
                          Styled Layout
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-6">
                      <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-slate-100 text-slate-600">
                        {c.target_audience}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-slate-700">{c.delivered_count} / {c.total_recipients}</p>
                        {c.status === 'sending' && (
                          <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-500 animate-pulse" style={{ width: '60%' }} />
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      {c.status === 'draft' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 text-slate-600 border border-slate-100 text-[10px] font-black uppercase">
                          Draft
                        </span>
                      )}
                      {c.status === 'sending' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-600 border border-blue-100 text-[10px] font-black uppercase">
                          <Loader2 className="animate-spin" size={10} />
                          Sending
                        </span>
                      )}
                      {c.status === 'sent' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100 text-[10px] font-black uppercase">
                          Sent
                        </span>
                      )}
                      {c.status === 'failed' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 text-red-600 border border-red-100 text-[10px] font-black uppercase">
                          Failed
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-6 text-xs text-soft font-bold">
                      {c.sent_at ? new Date(c.sent_at).toLocaleString() : 'Not Sent'}
                    </td>
                    <td className="py-4 px-6 text-right space-x-2">
                      <button 
                        onClick={() => handleOpenCompose(c)}
                        disabled={c.status === 'sending'}
                        className="p-2 bg-soft hover:bg-slate-200 text-slate-600 rounded-lg transition-colors inline-flex items-center disabled:opacity-50"
                        title="Edit Campaign"
                      >
                        <Eye size={16} />
                      </button>
                      {c.status === 'draft' && (
                        <button 
                          onClick={() => handleOpenSendConfirmation(c)}
                          className="p-2 bg-[var(--secondary)]/10 hover:bg-[var(--secondary)]/20 text-[var(--secondary)] rounded-lg transition-colors inline-flex items-center font-bold text-xs gap-1"
                          title="Queue/Send Campaign"
                        >
                          <Send size={14} />
                          Send
                        </button>
                      )}
                      <button 
                        onClick={() => handleDeleteCampaign(c.id)}
                        disabled={c.status === 'sending'}
                        className="p-2 bg-red-50 hover:bg-red-100 text-red-500 rounded-lg transition-colors inline-flex items-center disabled:opacity-50"
                        title="Delete Record"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-6 border-t border-soft bg-soft/5 flex items-center justify-between">
            <button 
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 border border-soft rounded-lg text-sm font-bold disabled:opacity-50 hover:bg-soft/10 transition-colors"
            >
              Previous
            </button>
            <button 
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-4 py-2 border border-soft rounded-lg text-sm font-bold disabled:opacity-50 hover:bg-soft/10 transition-colors"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Create / Edit Campaign Drawer */}
      <AnimatePresence>
        {isDrawerOpen && (
          <div className="fixed inset-0 z-[100] flex justify-end">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-[var(--primary)]/25 backdrop-blur-sm"
              onClick={() => setIsDrawerOpen(false)}
            />

            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="relative w-full max-w-4xl bg-white h-screen shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Drawer Header */}
              <div className="px-6 py-3 md:px-8 md:py-5 border-b border-soft flex items-center justify-between bg-soft/5">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-[var(--secondary)]/10 text-[var(--secondary)] rounded-xl">
                    <Mail size={20} />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-[var(--primary)]">
                      {editingCampaign ? 'View / Edit Campaign' : 'Compose Newsletter'}
                    </h3>
                    <p className="text-xs font-bold text-soft mt-0.5">Build a high-impact email campaign targeting your users.</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsDrawerOpen(false)}
                  className="p-2 hover:bg-soft rounded-xl text-soft transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Format selection tabs */}
              <div className="px-8 pt-4 bg-slate-50/50 border-b border-soft">
                <div className="flex gap-4 mb-4">
                  <button
                    type="button"
                    onClick={() => handleFormatChange('text')}
                    className={`flex-1 py-3 px-4 rounded-xl border flex items-center justify-center gap-2 font-bold text-xs uppercase tracking-wider transition-all ${
                      formData.format === 'text'
                        ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-sm'
                        : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    <Layers size={14} />
                    Styled Layout (Text/Rich)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFormatChange('html')}
                    className={`flex-1 py-3 px-4 rounded-xl border flex items-center justify-center gap-2 font-bold text-xs uppercase tracking-wider transition-all ${
                      formData.format === 'html'
                        ? 'bg-pink-50 border-pink-200 text-pink-700 shadow-sm'
                        : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    <Code size={14} />
                    HTML Broadcast (Raw Page)
                  </button>
                </div>
                
              </div>

              {/* Drawer Tabs (Edit vs Preview) */}
              <div className="px-8 border-b border-soft flex gap-6 shrink-0 bg-white">
                <button 
                  type="button"
                  onClick={() => setPreviewTab('edit')}
                  className={`py-3 text-[10px] font-black uppercase tracking-wider border-b-2 transition-all ${
                    previewTab === 'edit' 
                      ? 'border-[var(--secondary)] text-[var(--secondary)]' 
                      : 'border-transparent text-softer hover:text-soft'
                  }`}
                >
                  Template Code
                </button>
                <button 
                  type="button"
                  onClick={() => setPreviewTab('preview')}
                  className={`py-3 text-[10px] font-black uppercase tracking-wider border-b-2 transition-all ${
                    previewTab === 'preview' 
                      ? 'border-[var(--secondary)] text-[var(--secondary)]' 
                      : 'border-transparent text-softer hover:text-soft'
                  }`}
                >
                  Live Visual Preview
                </button>
              </div>

              {/* Drawer Content */}
              <form onSubmit={handleSaveDraft} className="flex-1 flex flex-col overflow-hidden">
                <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 custom-scrollbar">
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-[var(--primary)] px-1">Campaign Subject</label>
                      <input 
                        type="text" 
                        required
                        value={formData.subject}
                        onChange={e => setFormData({ ...formData, subject: e.target.value })}
                        placeholder="e.g. 🚀 Launching our brand new resume templates!"
                        className="w-full h-12 px-4 rounded-xl border border-secondary/20 focus:border-blue-100 outline-none font-bold text-sm bg-soft/30 transition-all"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-[var(--primary)] px-1">Target Audience</label>
                      <select
                        value={formData.target_audience}
                        onChange={e => setFormData({ ...formData, target_audience: e.target.value })}
                        className="w-full h-12 px-4 rounded-xl border border-secondary/20 focus:border-blue-100 outline-none font-bold text-sm bg-soft/30 transition-all cursor-pointer"
                      >
                        <option value="all">All Users & Subscribers</option>
                        <option value="candidates">Candidates (Job Seekers) only</option>
                        <option value="employers">Employers (Companies) only</option>
                        <option value="subscribers">Job Alert Subscribers only</option>
                      </select>
                    </div>
                  </div>

                  {previewTab === 'edit' ? (
                    <div className="space-y-2 flex flex-col h-[48vh]">
                      <div className="flex justify-between items-center px-1">
                        <label className="text-[10px] font-black uppercase tracking-widest text-[var(--primary)]">
                          {formData.format === 'text' ? 'Styled Message Body (HTML/Text allowed)' : 'Raw HTML Code'}
                        </label>
                        <span className="text-[9px] font-bold text-[var(--secondary)] flex items-center gap-1 bg-[var(--secondary)]/10 px-2 py-0.5 rounded-full">
                          Supported tags: {"{{name}}"}, {"{{unsubscribe_url}}"}
                        </span>
                      </div>
                      <textarea
                        required
                        value={formData.html_content}
                        onChange={e => setFormData({ ...formData, html_content: e.target.value })}
                        placeholder={formData.format === 'text' ? '<h2>Title</h2><p>Your content here...</p>' : '<html><body>...</body></html>'}
                        className="w-full flex-1 p-5 rounded-xl border border-secondary/20 focus:border-blue-100 outline-none font-mono text-xs bg-slate-950 text-emerald-400 custom-scrollbar resize-none"
                      />
                    </div>
                  ) : (
                    <div className="space-y-2 flex flex-col h-[48vh]">
                      <label className="text-[10px] font-black uppercase tracking-widest text-[var(--primary)] px-1">Visual Render Output</label>
                      <div className="flex-1 w-full border border-soft rounded-xl overflow-hidden bg-slate-100 p-4">
                        <iframe 
                          srcDoc={getActivePreviewHtml()}
                          title="Preview"
                          className="w-full h-full bg-white rounded-lg border-0 shadow-inner"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Drawer Footer Actions */}
                <div className="p-6 border-t border-soft bg-soft/10 flex gap-4 shrink-0 justify-between items-center">
                  <button 
                    type="button"
                    onClick={() => setIsTestModalOpen(true)}
                    disabled={!formData.subject || !formData.html_content}
                    className="h-12 px-6 border border-[var(--secondary)] text-[var(--secondary)] rounded-xl font-black text-xs uppercase tracking-widest hover:bg-[var(--secondary)]/10 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
                  >
                    <SendToBack size={16} />
                    Send Test Mail
                  </button>
                  
                  <div className="flex gap-3">
                    <button 
                      type="button"
                      onClick={() => setIsDrawerOpen(false)}
                      className="h-12 px-6 border border-soft rounded-xl font-bold text-soft hover:bg-soft/10 transition-all text-sm"
                    >
                      Close
                    </button>
                    {(!editingCampaign || editingCampaign.status === 'draft') && (
                      <button 
                        type="submit"
                        disabled={actionLoading}
                        className="h-12 px-8 bg-[var(--primary)] text-white rounded-xl font-black shadow-premium hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-75"
                      >
                        {actionLoading ? <Loader2 className="animate-spin" size={18} /> : 'Save Draft'}
                      </button>
                    )}
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Test Email Modal */}
      <AnimatePresence>
        {isTestModalOpen && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/40 backdrop-blur-md"
              onClick={() => setIsTestModalOpen(false)}
            />

            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-md bg-white rounded-2xl p-6 shadow-2xl space-y-6"
            >
              <div className="flex items-center justify-between border-b border-soft pb-4">
                <h4 className="text-lg font-black text-[var(--primary)]">Dispatch Test Email</h4>
                <button 
                  onClick={() => {
                    setIsTestModalOpen(false);
                    setTestMessage({ type: '', text: '' });
                  }}
                  className="p-1 hover:bg-soft rounded-lg text-soft transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              {testMessage.text && (
                <div className={`p-4 rounded-xl text-xs font-bold flex items-center gap-2 border ${
                  testMessage.type === 'success' 
                    ? 'bg-emerald-50 border-emerald-100 text-emerald-700' 
                    : 'bg-red-50 border-red-100 text-red-700'
                }`}>
                  {testMessage.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                  <span>{testMessage.text}</span>
                </div>
              )}

              <form onSubmit={handleSendTestEmail} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-soft px-1">Recipient Test Email</label>
                  <input 
                    type="email" 
                    required
                    value={testEmail}
                    onChange={e => setTestEmail(e.target.value)}
                    placeholder="your-email@example.com"
                    className="w-full h-12 px-4 rounded-xl border border-secondary/20 focus:border-blue-100 outline-none font-bold text-sm bg-soft/10"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button 
                    type="button"
                    onClick={() => {
                      setIsTestModalOpen(false);
                      setTestMessage({ type: '', text: '' });
                    }}
                    className="flex-1 h-12 rounded-xl font-bold text-soft border border-soft hover:bg-soft/10 transition-all text-sm"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={testLoading || !testEmail}
                    className="flex-[2] h-12 bg-[var(--primary)] text-white rounded-xl font-black shadow-premium hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-70 disabled:scale-100"
                  >
                    {testLoading ? <Loader2 className="animate-spin" size={18} /> : 'Send Test'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Send Campaign Confirmation Modal */}
      <AnimatePresence>
        {isSendConfirmOpen && selectedCampaignForSend && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/40 backdrop-blur-md"
              onClick={() => {
                setIsSendConfirmOpen(false);
                setSelectedCampaignForSend(null);
              }}
            />

            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-lg bg-white rounded-2xl p-8 shadow-2xl space-y-6"
            >
              <div className="flex items-center justify-between border-b border-soft pb-4">
                <h4 className="text-xl font-black text-[var(--primary)] flex items-center gap-2">
                  <Send className="text-[var(--secondary)]" size={24} />
                  Confirm Broadcast Dispatch
                </h4>
                <button 
                  onClick={() => {
                    setIsSendConfirmOpen(false);
                    setSelectedCampaignForSend(null);
                  }}
                  className="p-1 hover:bg-soft rounded-lg text-soft transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-4">
                <p className="text-sm font-semibold text-slate-500">
                  You are about to queue this email campaign for immediate delivery. Please review the campaign specs below:
                </p>

                <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 space-y-3">
                  <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Campaign Subject</span>
                    <span className="text-sm font-black text-slate-800">{selectedCampaignForSend.subject}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Target Audience</span>
                      <span className="px-2.5 py-0.5 mt-1 inline-block rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-black uppercase">
                        {selectedCampaignForSend.target_audience}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Layout Format</span>
                      <span className={`px-2.5 py-0.5 mt-1 inline-block rounded-full text-[10px] font-black uppercase ${
                        selectedCampaignForSend.format === 'html'
                          ? 'bg-pink-50 border-pink-100 text-pink-700'
                          : 'bg-blue-50 border-blue-100 text-blue-700'
                      }`}>
                        {selectedCampaignForSend.format === 'html' ? 'HTML Broadcast' : 'Styled Layout'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-amber-50 border border-amber-100 flex gap-3 text-amber-800 text-xs font-bold leading-relaxed">
                  <AlertCircle size={20} className="shrink-0" />
                  <span>
                    <strong>Important Warning:</strong> Once confirmed, this campaign will be processed asynchronously by the background job workers and dispatched to all selected recipients. <strong>This action cannot be undone.</strong>
                  </span>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button 
                  type="button"
                  onClick={() => {
                    setIsSendConfirmOpen(false);
                    setSelectedCampaignForSend(null);
                  }}
                  className="flex-1 h-12 rounded-xl font-bold text-soft border border-soft hover:bg-soft/10 transition-all text-sm bg-white"
                >
                  Cancel
                </button>
                <button 
                  type="button"
                  onClick={handleConfirmSend}
                  className="flex-[2] h-12 bg-[var(--primary)] text-white rounded-xl font-black shadow-premium hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 text-sm"
                >
                  Confirm & Dispatch
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
