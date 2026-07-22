'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, AlertCircle, CheckCircle2, Clock, FileText, RotateCcw, Tag } from 'lucide-react';
import { authorPortalApi } from '@/lib/api';
import { getImageUrl } from '@/lib/util';

export default function AuthorSubmissionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const submissionId = Number(resolvedParams.id);

  const [submission, setSubmission] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDetail() {
      try {
        const res = await authorPortalApi.getSubmission(submissionId);
        if (res && res.data) {
          setSubmission(res.data);
        } else if (res) {
          setSubmission(res);
        }
      } catch (err) {
        console.error('Failed to load submission detail:', err);
      } finally {
        setLoading(false);
      }
    }

    loadDetail();
  }, [submissionId]);

  if (loading) {
    return <div className="p-8 text-center text-slate-500 font-medium">Loading submission detail...</div>;
  }

  if (!submission) {
    return (
      <div className="bg-white rounded-[24px] p-8 text-center border border-slate-200">
        <p className="text-sm font-bold text-slate-800">Submission Not Found</p>
        <Link href="/author/submissions" className="text-xs text-blue-600 font-bold hover:underline mt-2 inline-block">
          Return to My Submissions
        </Link>
      </div>
    );
  }

  const categoryName = submission.category?.name || submission.topic?.category?.name || 'General';
  const imageUrl = submission.image || submission.featured_image;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back Header */}
      <div className="flex items-center justify-between">
        <Link
          href="/author/submissions"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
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

      {/* Rejection Alert Box */}
      {submission.status === 'rejected' && (
        <div className="bg-rose-50 border border-rose-200 rounded-[24px] p-6 text-rose-900 space-y-3">
          <div className="flex items-center gap-2 font-bold text-sm">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>Submission Review Feedback & Rejection Note</span>
          </div>
          <p className="text-xs font-medium text-rose-800 leading-relaxed bg-white/60 p-4 rounded-2xl border border-rose-100">
            {submission.rejection_note || 'No detailed rejection note provided by reviewer.'}
          </p>

          <div className="flex items-center justify-between pt-2 text-xs">
            <span className="font-bold text-rose-700">
              {submission.can_resubmit ? 'Resubmission Allowed' : 'Resubmission Not Allowed'}
            </span>
            {submission.can_resubmit && (
              <button
                onClick={() => router.push('/author/submit')}
                className="bg-rose-600 hover:bg-rose-700 text-white font-bold px-4 py-2 rounded-xl transition-colors flex items-center gap-1.5 shadow-sm"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Resubmit Content</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Detail Content Card */}
      <div className="bg-white rounded-[24px] p-6 md:p-8 border border-slate-200/80 shadow-sm space-y-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-100/50">
            <Tag className="w-3 h-3 text-blue-500" />
            <span>{categoryName}</span>
          </span>
          <h1 className="text-xl md:text-2xl font-extrabold text-slate-900 mt-3 leading-tight">
            {submission.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2 md:gap-4 text-xs text-slate-500 font-medium mt-2">
            <span>Category: <strong className="text-slate-700">{categoryName}</strong></span>
            <span>•</span>
            <span>Topic: <strong className="text-slate-700">{submission.topic?.topic || submission.topic?.title || 'General'}</strong></span>
            <span>•</span>
            <span>Word Count: <strong className="text-slate-700">{submission.word_count || 0} words</strong></span>
            <span>•</span>
            <span>Date: <strong className="text-slate-700">{submission.created_at ? new Date(submission.created_at).toLocaleDateString() : 'N/A'}</strong></span>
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

        {imageUrl && (
          <div className="w-full max-h-96 rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-50">
            <img src={getImageUrl(imageUrl)} alt={submission.title} className="w-full h-full object-cover" />
          </div>
        )}

        {/* Content Body Preview */}
        <div className="pt-4 border-t border-slate-100">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3">Submitted Content Preview</h3>
          <div
            className="bg-slate-50 p-6 md:p-8 rounded-2xl border border-slate-100 text-sm text-slate-800 leading-relaxed prose prose-slate max-w-none max-h-[550px] overflow-y-auto custom-scrollbar"
            dangerouslySetInnerHTML={{ __html: submission.content || '' }}
          />
        </div>
      </div>
    </div>
  );
}
