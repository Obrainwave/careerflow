'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { adminApi } from '@/lib/api';
import { DollarSign, Wallet, CreditCard, ArrowRight, Loader2, X, Plus } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminAuthorPaymentsPage() {
  const [authors, setAuthors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Record Payment Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedAuthor, setSelectedAuthor] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    payment_channel: 'bank_transfer',
    reference_number: '',
    admin_note: ''
  });

  const fetchAuthorsWithPayments = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getAdminPayments();
      setAuthors(res.data?.data || res.data || res || []);
    } catch (err) {
      toast.error('Failed to load author payment ledgers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuthorsWithPayments();
  }, []);

  const handleOpenRecordModal = (author: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedAuthor(author);
    setPaymentForm({
      amount: String(author.wallet?.balance || 0),
      payment_channel: 'bank_transfer',
      reference_number: '',
      admin_note: ''
    });
    setIsModalOpen(true);
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAuthor) return;

    const amountNum = Number(paymentForm.amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      toast.error('Please enter a valid payout amount.');
      return;
    }

    setSubmitting(true);
    try {
      await adminApi.recordAuthorPayment(selectedAuthor.id, {
        amount: amountNum,
        payment_channel: paymentForm.payment_channel,
        reference_number: paymentForm.reference_number,
        admin_note: paymentForm.admin_note
      });
      toast.success('Author payout recorded successfully!');
      setIsModalOpen(false);
      fetchAuthorsWithPayments();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to record payment');
    } finally {
      setSubmitting(false);
    }
  };

  const payoutThreshold = 50.0;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl md:text-3xl font-black tracking-tight text-primary">Author Payments & Payouts</h1>
        <p className="text-sm mt-1 text-slate-500">
          Monitor author wallet balances, verify Bank/PayPal payout details, and record manual payment disbursements.
        </p>
      </div>

      <div className="rounded-3xl border border-gray-200 shadow-sm overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-200 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                <th className="px-6 py-5">Author</th>
                <th className="px-6 py-5 text-right">Wallet Balance</th>
                <th className="px-6 py-5 text-right">Total Earned</th>
                <th className="px-6 py-5 text-right">Total Paid</th>
                <th className="px-6 py-5 text-center">Payment Methods</th>
                <th className="px-6 py-5 text-center">Threshold</th>
                <th className="px-6 py-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 text-xs font-medium text-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-8 py-20 text-center">
                    <Loader2 size={32} className="animate-spin mx-auto mb-4 text-blue-600" />
                    <span className="text-sm font-medium text-slate-400">Loading payout ledgers...</span>
                  </td>
                </tr>
              ) : authors.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-8 py-20 text-center">
                    <div className="w-16 h-16 bg-slate-100 rounded-3xl flex items-center justify-center mx-auto mb-4">
                      <DollarSign size={24} className="text-slate-400" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">No author payment records found</h3>
                  </td>
                </tr>
              ) : (
                authors.map((author) => {
                  const balance = Number(author.wallet?.balance || 0);
                  const earned = Number(author.wallet?.total_earned || 0);
                  const paid = Number(author.wallet?.total_paid || 0);
                  const hasBank = Boolean(author.payment_info?.bank_name && author.payment_info?.account_number);
                  const hasPaypal = Boolean(author.payment_info?.paypal_email);
                  const reachedThreshold = balance >= payoutThreshold;

                  return (
                    <tr
                      key={author.id}
                      onClick={() => window.location.href = `/admin/author-payments/${author.id}`}
                      className="hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-extrabold flex items-center justify-center text-xs">
                            {author.user?.name?.[0] || 'A'}
                          </div>
                          <div>
                            <span className="font-bold block text-slate-900">{author.user?.name || author.name}</span>
                            <span className="text-[11px] text-slate-400 block">{author.user?.email}</span>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-5 text-right font-black text-slate-900">
                        ${balance.toFixed(2)}
                      </td>

                      <td className="px-6 py-5 text-right font-extrabold text-indigo-600">
                        ${earned.toFixed(2)}
                      </td>

                      <td className="px-6 py-5 text-right font-extrabold text-slate-600">
                        ${paid.toFixed(2)}
                      </td>

                      <td className="px-6 py-5 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${hasBank ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-400'}`}>
                            Bank {hasBank ? '✓' : '✗'}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${hasPaypal ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-400'}`}>
                            PayPal {hasPaypal ? '✓' : '✗'}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-5 text-center">
                        <span
                          className={`text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full ${
                            reachedThreshold ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {reachedThreshold ? 'Ready for Payout' : 'Below $50'}
                        </span>
                      </td>

                      <td className="px-6 py-5 text-right">
                        <button
                          onClick={(e) => handleOpenRecordModal(author, e)}
                          className="px-3.5 py-1.5 bg-[#061276] hover:bg-blue-800 text-white font-extrabold text-xs rounded-xl shadow-sm transition-all"
                        >
                          Record Payment
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Modal */}
      {isModalOpen && selectedAuthor && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <form onSubmit={handleRecordPayment} className="bg-white rounded-[28px] max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Record Author Payout</h3>
                <p className="text-xs text-slate-500">For {selectedAuthor.user?.name || selectedAuthor.name}</p>
              </div>
              <button type="button" onClick={() => setIsModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Amount to Payout ($ USD)</label>
              <input
                type="number"
                step="0.01"
                required
                value={paymentForm.amount}
                onChange={e => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Payment Channel</label>
              <select
                value={paymentForm.payment_channel}
                onChange={e => setPaymentForm({ ...paymentForm, payment_channel: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium"
              >
                <option value="bank_transfer">Direct Bank Wire Transfer</option>
                <option value="paypal">PayPal Express Payout</option>
                <option value="manual_cash">Other / Manual</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Reference Number / Transaction ID</label>
              <input
                type="text"
                placeholder="e.g. TXN-99882311"
                value={paymentForm.reference_number}
                onChange={e => setPaymentForm({ ...paymentForm, reference_number: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Admin Internal Note</label>
              <textarea
                rows={2}
                placeholder="Optional internal note for accounting..."
                value={paymentForm.admin_note}
                onChange={e => setPaymentForm({ ...paymentForm, admin_note: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium"
              />
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-xs font-bold text-slate-500">
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md"
              >
                {submitting ? 'Recording...' : 'Confirm & Record Payout'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
