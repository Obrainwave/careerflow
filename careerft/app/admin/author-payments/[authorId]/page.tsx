'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { adminApi } from '@/lib/api';
import { ArrowLeft, Wallet, CreditCard, DollarSign, History, CheckCircle2, Building, Mail } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminAuthorPaymentDetailPage({ params }: { params: Promise<{ authorId: string }> }) {
  const resolvedParams = use(params);
  const authorId = Number(resolvedParams.authorId);

  const [authorDetail, setAuthorDetail] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchDetail = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getAdminPaymentDetail(authorId);
      setAuthorDetail(res.data || res);
    } catch (err) {
      toast.error('Failed to load author payment ledger detail');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [authorId]);

  if (loading) {
    return <div className="p-12 text-center text-slate-400 font-medium">Loading payment ledger detail...</div>;
  }

  if (!authorDetail) {
    return (
      <div className="p-12 text-center">
        <p className="text-sm font-bold text-slate-800">Author ledger not found.</p>
        <Link href="/admin/author-payments" className="text-xs text-blue-600 font-bold underline mt-2 block">
          Return to Author Payments
        </Link>
      </div>
    );
  }

  const author = authorDetail.author || authorDetail;
  const user = author.user;
  const wallet = author.wallet || {};
  const paymentInfo = author.payment_info || {};
  const transactions = authorDetail.transactions || [];
  const payments = authorDetail.payments || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Link
          href="/admin/author-payments"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm"
        >
          <ArrowLeft size={16} />
          <span>Back to Author Payments</span>
        </Link>
      </div>

      {/* Author & Wallet Summary Header Card */}
      <div className="bg-white rounded-[28px] p-6 md:p-8 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black flex items-center justify-center text-xl shadow-md">
            {user?.name?.[0] || 'A'}
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">{user?.name || author.name}</h1>
            <p className="text-xs text-slate-500 mt-0.5">{user?.email}</p>
            <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 inline-block mt-2">
              {author.is_approved ? 'Approved Author' : 'Pending Approval'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-6 bg-slate-50 p-4 rounded-2xl border border-slate-100">
          <div>
            <span className="text-[11px] font-bold uppercase text-slate-400 block">Available Balance</span>
            <span className="text-xl font-extrabold text-slate-900">${Number(wallet.balance || 0).toFixed(2)}</span>
          </div>
          <div className="h-8 w-px bg-slate-200"></div>
          <div>
            <span className="text-[11px] font-bold uppercase text-slate-400 block">Lifetime Earned</span>
            <span className="text-xl font-extrabold text-indigo-600">${Number(wallet.total_earned || 0).toFixed(2)}</span>
          </div>
          <div className="h-8 w-px bg-slate-200"></div>
          <div>
            <span className="text-[11px] font-bold uppercase text-slate-400 block">Total Paid Out</span>
            <span className="text-xl font-extrabold text-slate-600">${Number(wallet.total_paid || 0).toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Payment Information Details */}
      <div className="bg-white rounded-[28px] p-6 border border-slate-200 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <CreditCard size={18} className="text-blue-600" />
          <span>Configured Payment Details</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* Bank */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-1.5">
            <h4 className="font-bold text-slate-700 uppercase tracking-wider text-[10px] flex items-center gap-1.5">
              <Building size={14} className="text-slate-400" />
              <span>Direct Bank Wire Details</span>
            </h4>
            <p><span className="text-slate-400">Bank Name:</span> <strong className="text-slate-800">{paymentInfo.bank_name || 'N/A'}</strong></p>
            <p><span className="text-slate-400">Account Number:</span> <strong className="text-slate-800">{paymentInfo.account_number || 'N/A'}</strong></p>
            <p><span className="text-slate-400">Account Name:</span> <strong className="text-slate-800">{paymentInfo.account_name || 'N/A'}</strong></p>
            <p><span className="text-slate-400">SWIFT/BIC:</span> <strong className="text-slate-800">{paymentInfo.swift_code || 'N/A'}</strong></p>
          </div>

          {/* PayPal */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-1.5">
            <h4 className="font-bold text-slate-700 uppercase tracking-wider text-[10px] flex items-center gap-1.5">
              <Mail size={14} className="text-slate-400" />
              <span>PayPal Account Details</span>
            </h4>
            <p><span className="text-slate-400">PayPal Email:</span> <strong className="text-slate-800">{paymentInfo.paypal_email || 'N/A'}</strong></p>
          </div>
        </div>
      </div>

      {/* Wallet Transactions Table */}
      <div className="bg-white rounded-[28px] p-6 border border-slate-200 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <History size={18} className="text-indigo-600" />
          <span>Wallet Ledger Transactions</span>
        </h3>

        {transactions.length === 0 ? (
          <p className="text-xs text-slate-400 p-4 text-center">No wallet transactions recorded for this author.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-400 pb-3">
                  <th className="pb-3">Type</th>
                  <th className="pb-3">Description</th>
                  <th className="pb-3 text-right">Amount</th>
                  <th className="pb-3 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {transactions.map((tx: any, idx: number) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-3 font-bold uppercase">
                      <span className={`px-2.5 py-1 rounded-full ${tx.type === 'credit' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                        {tx.type}
                      </span>
                    </td>
                    <td className="py-3 text-slate-700">{tx.description}</td>
                    <td className={`py-3 text-right font-extrabold ${tx.type === 'credit' ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {tx.type === 'credit' ? '+' : '-'}${Number(tx.amount || 0).toFixed(2)}
                    </td>
                    <td className="py-3 text-right text-slate-400">
                      {tx.created_at ? new Date(tx.created_at).toLocaleDateString() : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payment History Table */}
      <div className="bg-white rounded-[28px] p-6 border border-slate-200 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <DollarSign size={18} className="text-emerald-600" />
          <span>Recorded Payout History</span>
        </h3>

        {payments.length === 0 ? (
          <p className="text-xs text-slate-400 p-4 text-center">No recorded payouts found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-400 pb-3">
                  <th className="pb-3">Channel</th>
                  <th className="pb-3">Reference</th>
                  <th className="pb-3 text-right">Amount</th>
                  <th className="pb-3 text-center">Status</th>
                  <th className="pb-3 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {payments.map((p: any, idx: number) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-3 font-bold text-slate-900 uppercase">{p.payment_channel}</td>
                    <td className="py-3 text-slate-600">{p.reference_number || 'N/A'}</td>
                    <td className="py-3 text-right font-extrabold text-emerald-600">${Number(p.amount || 0).toFixed(2)}</td>
                    <td className="py-3 text-center">
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px] uppercase">
                        {p.status || 'paid'}
                      </span>
                    </td>
                    <td className="py-3 text-right text-slate-400">
                      {p.created_at ? new Date(p.created_at).toLocaleDateString() : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
