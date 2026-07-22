'use client';

import React, { useState, useEffect } from 'react';
import { Wallet, DollarSign, ArrowUpRight, ArrowDownRight, CreditCard, CheckCircle2, AlertCircle, Save, History } from 'lucide-react';
import { authorPortalApi } from '@/lib/api';
import toast from 'react-hot-toast';

export default function AuthorWalletPage() {
  const [wallet, setWallet] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [paymentInfo, setPaymentInfo] = useState<any>({
    bank_name: '',
    account_number: '',
    account_name: '',
    swift_code: '',
    paypal_email: ''
  });

  const [loading, setLoading] = useState(true);
  const [savingPaymentInfo, setSavingPaymentInfo] = useState(false);

  const payoutThreshold = 50.0; // Default payout threshold in USD

  useEffect(() => {
    async function loadData() {
      try {
        const [wRes, tRes, pRes, infoRes] = await Promise.all([
          authorPortalApi.getWallet().catch(() => null),
          authorPortalApi.getWalletTransactions().catch(() => null),
          authorPortalApi.getPayments().catch(() => null),
          authorPortalApi.getPaymentInfo().catch(() => null),
        ]);

        if (wRes && wRes.data) setWallet(wRes.data);
        if (tRes && tRes.data) setTransactions(Array.isArray(tRes.data) ? tRes.data : (tRes.data.data || []));
        if (pRes && pRes.data) setPayments(Array.isArray(pRes.data) ? pRes.data : (pRes.data.data || []));
        if (infoRes && infoRes.data) {
          setPaymentInfo({
            bank_name: infoRes.data.bank_name || '',
            account_number: infoRes.data.account_number || '',
            account_name: infoRes.data.account_name || '',
            swift_code: infoRes.data.swift_code || '',
            paypal_email: infoRes.data.paypal_email || ''
          });
        }
      } catch (err) {
        console.error('Failed to load wallet data:', err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const handleUpdatePaymentInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPaymentInfo(true);

    try {
      const res = await authorPortalApi.updatePaymentInfo(paymentInfo);
      if (res && (res.status === 'success' || res.data)) {
        toast.success('Payment information updated successfully!');
      } else {
        toast.error(res?.error || 'Failed to update payment info.');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Update failed.');
    } finally {
      setSavingPaymentInfo(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500 font-medium">Loading wallet & payments data...</div>;
  }

  const currentBalance = Number(wallet?.balance || 0);
  const totalEarned = Number(wallet?.total_earned || 0);
  const totalPaid = Number(wallet?.total_paid || 0);
  const thresholdProgress = Math.min(100, Math.round((currentBalance / payoutThreshold) * 100));

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white rounded-[24px] p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Wallet & Earnings Payouts</h1>
          <p className="text-xs text-slate-500 mt-1">Manage payout methods, view wallet balances, and track automated ledger transactions.</p>
        </div>
      </div>

      {/* Balance Cards & Threshold Progress */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Card 1: Current Balance */}
        <div className="bg-white rounded-[24px] p-6 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Available Balance</span>
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div>
            <span className="text-3xl font-extrabold text-slate-900 tracking-tight">
              ${currentBalance.toFixed(2)}
            </span>
          </div>

          {/* Payout Threshold Bar */}
          <div className="pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between text-[11px] font-bold mb-1">
              <span className="text-slate-500">Payout Threshold (${payoutThreshold.toFixed(0)})</span>
              <span className={thresholdProgress >= 100 ? 'text-emerald-600' : 'text-blue-600'}>{thresholdProgress}%</span>
            </div>
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${thresholdProgress >= 100 ? 'bg-emerald-500' : 'bg-blue-600'}`}
                style={{ width: `${thresholdProgress}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Card 2: Total Earned */}
        <div className="bg-white rounded-[24px] p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Lifetime Earned</span>
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-extrabold text-indigo-900 tracking-tight">
              ${totalEarned.toFixed(2)}
            </span>
            <p className="text-xs text-slate-400 mt-1">Includes article approvals & qualified views</p>
          </div>
        </div>

        {/* Card 3: Total Paid */}
        <div className="bg-white rounded-[24px] p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Paid Out</span>
            <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-extrabold text-slate-900 tracking-tight">
              ${totalPaid.toFixed(2)}
            </span>
            <p className="text-xs text-slate-400 mt-1">Processed payouts via Bank/PayPal</p>
          </div>
        </div>
      </div>

      {/* Payment Information Form Card */}
      <form onSubmit={handleUpdatePaymentInfo} className="bg-white rounded-[24px] p-6 md:p-8 border border-slate-200/80 shadow-sm space-y-6">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-blue-600" />
          <span>Payment & Bank Details</span>
        </h3>

        {/* Bank Details Section */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Bank Transfer Details</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Bank Name</label>
              <input
                type="text"
                placeholder="e.g. Chase Bank"
                value={paymentInfo.bank_name}
                onChange={e => setPaymentInfo({ ...paymentInfo, bank_name: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Account Number / IBAN</label>
              <input
                type="text"
                placeholder="0000000000"
                value={paymentInfo.account_number}
                onChange={e => setPaymentInfo({ ...paymentInfo, account_number: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Account Holder Name</label>
              <input
                type="text"
                placeholder="Sarah Snow"
                value={paymentInfo.account_name}
                onChange={e => setPaymentInfo({ ...paymentInfo, account_name: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">SWIFT / BIC Code</label>
              <input
                type="text"
                placeholder="CHASUS33XXX"
                value={paymentInfo.swift_code}
                onChange={e => setPaymentInfo({ ...paymentInfo, swift_code: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>
          </div>
        </div>

        {/* PayPal Section */}
        <div className="pt-4 border-t border-slate-100 space-y-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">PayPal Express Payout</h4>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">PayPal Account Email</label>
            <input
              type="email"
              placeholder="sarah.paypal@example.com"
              value={paymentInfo.paypal_email}
              onChange={e => setPaymentInfo({ ...paymentInfo, paypal_email: e.target.value })}
              className="w-full max-w-md px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:border-blue-600 focus:bg-white"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            disabled={savingPaymentInfo}
            className="bg-[#061276] hover:bg-[#081896] text-white font-extrabold text-sm px-6 py-3 rounded-xl transition-all shadow-md flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{savingPaymentInfo ? 'Saving Details...' : 'Save Payment Details'}</span>
          </button>
        </div>
      </form>

      {/* Wallet Ledger Transactions Table */}
      <div className="bg-white rounded-[24px] border border-slate-200/80 shadow-sm p-6">
        <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
          <History className="w-5 h-5 text-indigo-600" />
          <span>Wallet Transactions History</span>
        </h3>

        {transactions.length === 0 ? (
          <p className="text-xs text-slate-400 p-4 text-center">No transaction entries recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-400 pb-3">
                  <th className="pb-3">Type</th>
                  <th className="pb-3">Description</th>
                  <th className="pb-3 text-right">Amount</th>
                  <th className="pb-3 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-800">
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
    </div>
  );
}
