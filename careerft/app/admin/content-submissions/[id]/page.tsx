'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { adminApi } from '@/lib/api';
import { ArrowLeft, CheckCircle2, XCircle, AlertCircle, FileText, User, ShieldAlert, X, Check } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminContentSubmissionReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const submissionId = Number(resolvedParams.id);

  const [submission, setSubmission] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState(false);

  // Reject Modal
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectionNote, setRejectionNote] = useState('');
  const [canResubmit, setCanResubmit] = useState(true);
  const [rejecting, setRejecting] = useState(false);

  const fetchDetail = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getAdminSubmission(submissionId);
      setSubmission(res.data || res);
    } catch (err) {
      toast.error('Failed to load submission review detail');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [submissionId]);

  const handleApprove = async () => {
    if (!confirm('Are you sure you want to approve this content submission? This will create a public blog post and credit the author wallet.')) return;
    setApproving(true);
    try {
      await adminApi.approveSubmission(submissionId);
      toast.success('Submission approved and published successfully!');
      fetchDetail();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to approve submission');
    } finally {
      setApproving(false);
    }
  };

  const handleRejectConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectionNote.trim()) {
      toast.error('Please provide a detailed rejection note.');
      return;
    }

    setRejecting(true);
    try {
      await adminApi.rejectSubmission(submissionId, {
        rejection_note: rejectionNote,
        can_resubmit: canResubmit,
      });
      toast.success('Submission rejected');
      setIsRejectModalOpen(false);
      fetchDetail();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to reject submission');
    } finally {
      setRejecting(false);
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-slate-400 font-medium">Loading review interface...</div>;
  }

  if (!submission) {
    return (
      <div className="p-12 text-center">
        <p className="text-sm font-bold text-slate-800">Submission not found.</p>
        <Link href="/admin/content-submissions" className="text-xs text-blue-600 font-bold underline mt-2 block">
          Return to Submissions List
        </Link>
      </div>
    );
  }

  const similarityResults = submission.similarity_results || [];
  const topic = submission.topic;
  const maxPlagiarism = topic?.max_plagiarism_percent || 10;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Link
          href="/admin/content-submissions"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm"
        >
          <ArrowLeft size={16} />
          <span>Back to Submissions</span>
        </Link>

        <span
          className={`text-xs font-bold px-3 py-1.5 rounded-full uppercase tracking-wider ${
            submission.status === 'approved'
              ? 'bg-emerald-100 text-emerald-800'
              : submission.status === 'rejected'
              ? 'bg-rose-100 text-rose-800'
              : 'bg-amber-100 text-amber-800'
          }`}
        >
          Status: {submission.status}
        </span>
      </div>

      {/* Split Review Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Left Panel: Content Render (8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-[28px] p-6 md:p-8 border border-slate-200 shadow-sm space-y-6">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
              {topic?.category?.name || 'Category'}
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900 mt-3 leading-tight">
              {submission.title}
            </h1>
            <div className="flex items-center gap-4 text-xs text-slate-400 font-medium mt-2">
              <span>Word Count: {submission.word_count || 0} words</span>
              <span>•</span>
              <span>Min Required: {topic?.min_words || 800} words</span>
            </div>

            {Array.isArray(submission.tags) && submission.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {submission.tags.map((t: string, idx: number) => (
                  <span key={idx} className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200">
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </div>

          {submission.featured_image && (
            <div className="w-full max-h-80 rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
              <img src={submission.featured_image} alt={submission.title} className="w-full h-full object-cover" />
            </div>
          )}

          {/* Full Article Content */}
          <div className="pt-4 border-t border-slate-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3">Article Body Content</h3>
            <div
              className="bg-slate-50 p-6 rounded-2xl border border-slate-100 text-sm text-slate-800 leading-relaxed prose prose-slate max-w-none max-h-[550px] overflow-y-auto custom-scrollbar"
              dangerouslySetInnerHTML={{ __html: submission.content }}
            />
          </div>
        </div>

        {/* Right Panel: Review Metadata & Actions (4 cols) */}
        <div className="lg:col-span-4 space-y-6">

          {/* Author Metadata Card */}
          <div className="bg-white rounded-[24px] p-6 border border-slate-200 shadow-sm space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Author Profile</h3>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-extrabold flex items-center justify-center text-sm">
                {submission.author?.user?.name?.[0] || 'A'}
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">{submission.author?.user?.name || submission.author?.name}</p>
                <p className="text-xs text-slate-500">{submission.author?.user?.email}</p>
              </div>
            </div>
          </div>

          {/* Topic & Guidelines Card */}
          <div className="bg-white rounded-[24px] p-6 border border-slate-200 shadow-sm space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Topic Guidelines</h3>
            <p className="text-sm font-bold text-slate-900">{topic?.title || 'Custom Topic'}</p>
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs font-medium space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Max Plagiarism Guideline:</span>
                <span className="font-bold text-amber-600">&lt; {maxPlagiarism}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Approval Reward:</span>
                <span className="font-bold text-emerald-600">${topic?.approval_amount || '50.00'}</span>
              </div>
            </div>
          </div>

          {/* AI Similarity Match Results */}
          <div className="bg-white rounded-[24px] p-6 border border-slate-200 shadow-sm space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Similarity Results</h3>
            {similarityResults.length === 0 ? (
              <div className="p-3 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-200 flex items-center gap-2">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                <span>No similarity detected against existing articles!</span>
              </div>
            ) : (
              <div className="space-y-2">
                {similarityResults.map((item: any, idx: number) => (
                  <div key={idx} className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs space-y-1">
                    <p className="font-bold text-amber-950 truncate">{item.title || 'Matched Post'}</p>
                    <p className="text-amber-800 font-extrabold">{Number(item.similarity_percentage || 0).toFixed(1)}% match</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          {submission.status === 'pending' && (
            <div className="bg-white rounded-[24px] p-6 border border-slate-200 shadow-sm space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Review Decision</h3>
              <button
                onClick={handleApprove}
                disabled={approving}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
              >
                <CheckCircle2 size={16} />
                <span>{approving ? 'Approving & Publishing...' : 'Approve & Publish Article'}</span>
              </button>

              <button
                onClick={() => setIsRejectModalOpen(true)}
                className="w-full py-3 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-extrabold text-xs rounded-xl transition-all flex items-center justify-center gap-2"
              >
                <XCircle size={16} />
                <span>Reject Submission</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Reject Modal */}
      {isRejectModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <form onSubmit={handleRejectConfirm} className="bg-white rounded-[28px] max-w-lg w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-rose-900 flex items-center gap-2">
                <ShieldAlert size={20} className="text-rose-600" />
                <span>Reject Submission</span>
              </h3>
              <button type="button" onClick={() => setIsRejectModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Rejection Note (Detailed feedback sent to author) <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={4}
                required
                placeholder="Explain why this submission was rejected and what needs improvement..."
                value={rejectionNote}
                onChange={e => setRejectionNote(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="flex items-center gap-3 pt-2">
              <input
                type="checkbox"
                id="allow-resubmit"
                checked={canResubmit}
                onChange={e => setCanResubmit(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
              />
              <label htmlFor="allow-resubmit" className="text-xs font-bold text-slate-700 cursor-pointer">
                Allow author to resubmit a revised version of this article
              </label>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
              <button type="button" onClick={() => setIsRejectModalOpen(false)} className="px-4 py-2 text-xs font-bold text-slate-500">
                Cancel
              </button>
              <button
                type="submit"
                disabled={rejecting}
                className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs rounded-xl shadow-md"
              >
                {rejecting ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
