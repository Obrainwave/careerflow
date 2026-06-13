'use client';

import React, { useState, useEffect } from 'react';
import { candidateApi, apiRequest } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, ArrowLeft, Mail, Download, CheckCircle, XCircle } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

export default function CandidateOfferPage() {
  const { id } = useParams();
  const router = useRouter();
  const applicationId = Number(id);

  const [offer, setOffer] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [responseNotes, setResponseNotes] = useState('');
  const [responding, setResponding] = useState(false);

  useEffect(() => {
    fetchOffer();
  }, [applicationId]);

  const fetchOffer = async () => {
    try {
      const data = await apiRequest(`/candidate/applications/${applicationId}/offer`);
      if (!data) {
        toast.error('No offer found for this application');
        router.push('/candidate/applications');
      } else {
        setOffer(data);
      }
    } catch (error) {
      toast.error('Failed to load offer');
      router.push('/candidate/applications');
    } finally {
      setLoading(false);
    }
  };

  const handleResponse = async (status: 'accepted' | 'rejected') => {
    if (!confirm(`Are you sure you want to ${status} this offer?`)) return;
    
    setResponding(true);
    try {
      await apiRequest(`/candidate/applications/${applicationId}/offer/respond`, {
        method: 'POST',
        body: JSON.stringify({
          status,
          candidate_notes: responseNotes
        })
      });
      toast.success(`Offer ${status} successfully`);
      fetchOffer();
    } catch (error) {
      toast.error('Failed to submit response');
    } finally {
      setResponding(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="animate-spin text-[var(--primary)]" size={40} />
      </div>
    );
  }

  if (!offer) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link href="/candidate/applications" className="inline-flex items-center text-sm font-bold text-slate-500 hover:text-[var(--primary)] transition-colors">
        <ArrowLeft size={16} className="mr-2" /> Back to Applications
      </Link>

      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden p-8">
        <div className="flex items-start justify-between border-b border-slate-100 pb-6 mb-6">
          <div>
            <h1 className="text-2xl font-black text-[var(--primary)] flex items-center gap-3">
              <Mail className="text-[var(--secondary)]" /> Official Job Offer
            </h1>
            <p className="text-sm font-medium text-slate-500 mt-2">
              Please review the offer details and PDF document carefully before responding.
            </p>
          </div>
          
          <div className={`px-4 py-2 rounded-xl text-sm font-black uppercase tracking-widest border ${
            offer.candidate_response === 'accepted' ? 'bg-emerald-100 border-emerald-200 text-emerald-700' :
            offer.candidate_response === 'rejected' ? 'bg-red-100 border-red-200 text-red-700' :
            'bg-amber-100 border-amber-200 text-amber-700'
          }`}>
            Status: {offer.candidate_response === 'accepted' ? 'Accepted' :
             offer.candidate_response === 'rejected' ? 'Rejected' : 'Pending Review'}
          </div>
        </div>

        <div className="bg-slate-50 rounded-2xl p-6 mb-8 border border-slate-100 flex flex-col md:flex-row gap-6 justify-between items-center">
          <div className="space-y-4">
            <div className="flex gap-12">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Offered Salary</p>
                <p className="text-lg font-black text-slate-800">
                  {offer.currency} {parseFloat(offer.salary_offered).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Proposed Start Date</p>
                <p className="text-lg font-black text-slate-800">
                  {offer.start_date ? new Date(offer.start_date).toLocaleDateString() : 'TBD'}
                </p>
              </div>
            </div>
          </div>

          {offer.pdf_path && (
            <a
              href={offer.pdf_path.startsWith('http') ? offer.pdf_path : `http://localhost:8000${offer.pdf_path}`}
              target="_blank" rel="noopener noreferrer"
              className="px-6 py-3 bg-[var(--primary)] text-white font-bold rounded-xl flex items-center gap-2 hover:bg-[var(--secondary)] transition-colors shadow-premium"
            >
              <Download size={18} /> View Official PDF
            </a>
          )}
        </div>

        {!offer.candidate_response || offer.candidate_response === 'pending' ? (
          <div className="space-y-4">
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-700">Submit Your Response</h3>
            <textarea
              value={responseNotes}
              onChange={e => setResponseNotes(e.target.value)}
              placeholder="Any comments or questions for the employer? (Optional)"
              rows={4}
              className="w-full p-4 rounded-xl bg-white border border-slate-200 focus:border-[var(--primary)] outline-none text-sm font-medium resize-y"
            />
            <div className="flex gap-4 pt-2">
              <button
                onClick={() => handleResponse('rejected')}
                disabled={responding}
                className="flex-1 py-3 bg-red-50 text-red-600 font-bold rounded-xl border border-red-100 hover:bg-red-100 transition-colors flex justify-center items-center gap-2"
              >
                {responding ? <Loader2 size={18} className="animate-spin" /> : <><XCircle size={18} /> Decline Offer</>}
              </button>
              <button
                onClick={() => handleResponse('accepted')}
                disabled={responding}
                className="flex-[2] py-3 bg-emerald-500 text-white font-bold rounded-xl hover:bg-emerald-600 transition-colors shadow-lg shadow-emerald-500/20 flex justify-center items-center gap-2"
              >
                {responding ? <Loader2 size={18} className="animate-spin" /> : <><CheckCircle size={18} /> Accept Offer</>}
              </button>
            </div>
          </div>
        ) : (
          <div className="p-6 bg-slate-50 border border-slate-100 rounded-2xl">
            <h3 className="text-sm font-black text-slate-700 mb-2">Your Response Notes</h3>
            <p className="text-sm text-slate-600 italic">
              {offer.candidate_notes || 'No additional notes provided.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
