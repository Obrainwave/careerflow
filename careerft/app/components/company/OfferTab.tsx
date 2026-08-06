import React, { useState } from 'react';
import { apiRequest } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, FileText, Send, Download, Mail, X, AlertCircle, Eye, RefreshCw, Trash2 } from 'lucide-react';
import { formatDayMonthDate } from '@/lib/formatDate';
import { useUpgradeModal } from '@/components/employer/UpgradeModalContext';
import { CURRENCIES } from '@/app/constants/currencies';

interface OfferTabProps {
  applicationId: number;
  offer: any;
  onUpdate: () => void;
  candidateName: string;
}

export default function OfferTab({ applicationId, offer, onUpdate, candidateName }: OfferTabProps) {
  const [loading, setLoading] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'issue' | 'delete' | 'resend' | null>(null);
  const { showUpgradeModal } = useUpgradeModal();

  const [form, setForm] = useState({
    salary_offered: offer?.salary_offered || '',
    currency: offer?.currency || 'USD',
    start_date: offer?.start_date ? offer.start_date.split('T')[0] : '',
    letter_body: offer?.letter_body || `Dear ${candidateName},\n\nWe are thrilled to offer you the position. We believe your skills and experience are an excellent match for our company.\n\nPlease find the details of your offer below.\n\nSincerely,\nThe Hiring Team`
  });

  const handleDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    setDrafting(true);
    try {
      await apiRequest(`/employer/applications/${applicationId}/offer/draft`, {
        method: 'POST',
        body: JSON.stringify(form)
      });
      toast.success('Offer drafted successfully');
      onUpdate();
    } catch (error: any) {
      if (error.message && error.message.includes('Please upgrade.')) {
        showUpgradeModal(error.message);
      } else {
        toast.error('Failed to draft offer');
      }
    } finally {
      setDrafting(false);
    }
  };

  const handleIssue = async () => {
    setConfirmAction(null);
    setLoading(true);
    try {
      await apiRequest(`/employer/applications/${applicationId}/offer/issue`, {
        method: 'POST'
      });
      toast.success('Offer issued successfully');
      onUpdate();
    } catch (error: any) {
      if (error.message && error.message.includes('Please upgrade.')) {
        showUpgradeModal(error.message);
      } else {
        toast.error('Failed to issue offer');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setConfirmAction(null);
    try {
      await apiRequest(`/employer/applications/${applicationId}/offer/resend`, {
        method: 'POST'
      });
      toast.success('Email resent successfully');
    } catch (error: any) {
      if (error.message && error.message.includes('Please upgrade.')) {
        showUpgradeModal(error.message);
      } else {
        toast.error('Failed to resend email');
      }
    }
  };

  const handleDelete = async () => {
    setConfirmAction(null);
    setLoading(true);
    try {
      await apiRequest(`/employer/applications/${applicationId}/offer`, {
        method: 'DELETE'
      });
      toast.success('Offer deleted successfully');
      onUpdate();
    } catch (error: any) {
      toast.error('Failed to delete offer');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Status Banner */}
      {offer?.status === 'issued' ? (
        <div className="relative bg-emerald-50 border border-emerald-200 rounded-2xl p-6 flex flex-col justify-between items-center gap-4">
          <button
            onClick={() => setConfirmAction('delete')}
            disabled={loading}
            className="absolute top-4 right-4 p-2 text-red-500 hover:bg-red-100 rounded-full transition-colors disabled:opacity-50"
            title="Delete Offer"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={18} />}
          </button>
          <div>
            <h3 className="text-emerald-800 font-black text-lg flex items-center gap-2">
              <Mail size={20} /> Offer Letter Issued
            </h3>
            <p className="text-emerald-600 text-sm font-medium mt-1">
              Issued on {formatDayMonthDate(offer.issued_at)}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {offer.pdf_path && (
              <a
                href={offer.pdf_path.startsWith('http') ? offer.pdf_path : `/api/backend/employer/applications/${applicationId}/offer/download`}
                target="_blank" rel="noopener noreferrer"
                className="px-5 py-2.5 bg-white border border-emerald-200 text-emerald-700 font-bold rounded-xl text-sm flex items-center gap-2 hover:bg-emerald-50 transition-colors"
              >
                <Download size={16} /> View PDF
              </a>
            )}
            <button
              onClick={() => setConfirmAction('resend')}
              className="px-4 py-2.5 bg-white border border-slate-200 text-slate-700 font-bold rounded-xl text-sm flex items-center gap-2 hover:bg-slate-50 transition-colors shadow-sm"
            >
              <RefreshCw size={16} /> Resend Email
            </button>
            <div className={`px-4 py-2 rounded-xl text-sm font-black uppercase tracking-widest border ${
              offer.candidate_response === 'accepted' ? 'bg-emerald-100 border-emerald-200 text-emerald-700' :
              offer.candidate_response === 'rejected' ? 'bg-red-100 border-red-200 text-red-700' :
              'bg-amber-100 border-amber-200 text-amber-700'
            }`}>
              {offer.candidate_response === 'accepted' ? 'Accepted' :
               offer.candidate_response === 'rejected' ? 'Rejected' : 'Pending Response'}
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleDraft} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-6 relative">
          {/* Header */}
          <div className="flex justify-between items-center pb-4 border-b border-slate-100">
            <h3 className="text-[var(--primary)] font-black text-lg flex items-center gap-2">
              <FileText size={18} /> {offer?.status === 'draft' ? 'Edit Offer Draft' : 'Draft New Offer'}
            </h3>
            <div className="flex items-center gap-3">
              {offer?.status === 'draft' && (
                <span className="px-3 py-1 bg-amber-100 text-amber-700 text-[10px] font-black uppercase tracking-widest rounded-lg">
                  Draft Saved
                </span>
              )}
              {offer?.status === 'draft' && (
                <button
                  type="button"
                  onClick={() => setConfirmAction('delete')}
                  disabled={loading}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-full transition-colors disabled:opacity-50"
                  title="Delete Draft"
                >
                  {loading ? <Loader2 size={18} className="animate-spin" /> : <Trash2 size={18} />}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-widest text-slate-500">Payment Amount</label>
              <input
                type="number"
                value={form.salary_offered}
                onChange={e => setForm({...form, salary_offered: e.target.value})}
                placeholder="e.g. 120000"
                className="w-full h-11 px-4 rounded-xl bg-slate-50 border border-slate-200 focus:border-[var(--primary)] outline-none text-sm font-medium"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-widest text-slate-500">Currency</label>
              <select
                value={form.currency}
                onChange={e => setForm({...form, currency: e.target.value})}
                className="w-full h-11 px-4 rounded-xl bg-slate-50 border border-slate-200 focus:border-[var(--primary)] outline-none text-sm font-medium"
              >
                <option value="USD">USD ($)</option>
                <option value="NGN">NGN (₦)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-widest text-slate-500">Start Date</label>
              <input
                type="date"
                value={form.start_date}
                onChange={e => setForm({...form, start_date: e.target.value})}
                className="w-full h-11 px-4 rounded-xl bg-slate-50 border border-slate-200 focus:border-[var(--primary)] outline-none text-sm font-medium"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-widest text-slate-500">Offer Letter Body</label>
            <textarea
              required
              value={form.letter_body}
              onChange={e => setForm({...form, letter_body: e.target.value})}
              rows={8}
              className="w-full p-4 rounded-xl bg-slate-50 border border-slate-200 focus:border-[var(--primary)] outline-none text-sm font-medium resize-y"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="submit"
              disabled={drafting}
              className="px-6 py-2.5 bg-blue-100 text-secondary font-bold rounded-xl text-sm hover:bg-secondary hover:text-white transition-all flex items-center gap-2"
            >
              {drafting ? <Loader2 size={16} className="animate-spin" /> : 'Save Draft'}
            </button>
            {offer?.status === 'draft' && (
              <>
                <a
                  href={`/api/backend/employer/applications/${applicationId}/offer/preview`}
                  target="_blank" rel="noopener noreferrer"
                  className="px-6 py-2.5 bg-orange-50 border border-orange-200 text-orange-500 font-bold rounded-xl text-sm hover:bg-orange-100 transition-all flex items-center gap-2"
                >
                  <Eye size={16} /> Preview PDF
                </a>
                <button
                  type="button"
                  onClick={() => setConfirmAction('issue')}
                  disabled={loading}
                  className="px-6 py-2.5 bg-[var(--primary)] text-white font-bold rounded-xl text-sm hover:bg-[var(--secondary)] shadow-premium hover:shadow-none transition-all flex items-center gap-2"
                >
                  {loading ? <Loader2 size={16} className="animate-spin" /> : <><Send size={16} /> Issue & Email Offer</>}
                </button>
              </>
            )}
          </div>
        </form>
      )}

      {offer?.candidate_notes && (
        <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 mt-4">
          <h4 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-2">Candidate's Response Note</h4>
          <p className="text-sm font-medium text-slate-700 italic border-l-4 border-slate-300 pl-4 py-1">{offer.candidate_notes}</p>
        </div>
      )}

      {confirmAction && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" 
            onClick={() => setConfirmAction(null)} 
          />
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl p-8 animate-in zoom-in-95 duration-200 flex flex-col items-center text-center">
            <button 
              onClick={() => setConfirmAction(null)}
              className="absolute top-4 right-4 p-2 bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800 rounded-full transition-all"
            >
              <X size={18} />
            </button>
            
            <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-4 ${
              confirmAction === 'delete' ? 'bg-red-50' : 'bg-blue-50'
            }`}>
              <AlertCircle className={confirmAction === 'delete' ? 'text-red-500' : 'text-blue-500'} size={40} />
            </div>
            
            <h3 className="text-xl font-black text-[var(--primary)] mb-2">
              {confirmAction === 'issue' ? 'Issue Offer Letter?' :
               confirmAction === 'resend' ? 'Resend Offer Email?' : 'Delete Offer Letter?'}
            </h3>
            <p className="text-slate-500 font-medium text-sm mb-8 leading-relaxed">
              {confirmAction === 'issue' ? 'Are you sure you want to issue this offer? This action will generate a PDF and email it directly to the candidate.' :
               confirmAction === 'resend' ? 'Are you sure you want to resend the offer email to the candidate?' : 
               'Are you sure you want to delete this offer? This will allow you to issue a fresh one. The candidate will no longer be able to access the old offer link.'}
            </p>
            
            <div className="flex gap-3 w-full">
              <button 
                onClick={() => setConfirmAction(null)}
                className="flex-1 h-12 rounded-xl font-bold text-slate-500 border border-slate-200 hover:bg-slate-50 transition-all text-sm"
              >
                Cancel
              </button>
              <button 
                onClick={
                  confirmAction === 'issue' ? handleIssue :
                  confirmAction === 'resend' ? handleResend : handleDelete
                }
                className={`flex-1 h-12 text-white rounded-xl font-black text-sm uppercase tracking-wider transition-all flex items-center justify-center shadow-lg ${
                  confirmAction === 'delete' ? 'bg-red-500 hover:bg-red-600' : 'bg-[var(--primary)] hover:bg-[var(--secondary)]'
                }`}
              >
                {confirmAction === 'issue' ? 'Issue Offer' :
                 confirmAction === 'resend' ? 'Resend Email' : 'Delete Offer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
