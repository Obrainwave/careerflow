'use client';

import React, { useState, useEffect } from 'react';
import { 
  Megaphone, 
  TrendingUp, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Plus, 
  Calendar, 
  Coins, 
  Info,
  Copy,
  ExternalLink,
  Loader2,
  XCircle,
  X
} from 'lucide-react';
import { jobBoardApi } from '@/lib/api';
import toast from 'react-hot-toast';
import Link from 'next/link';

// Custom AdvertModal for booking new slots
import AdvertModal from '@/app/(main)/components/AdvertModal';

interface AdvertBooking {
  id: number;
  advert_slot_id: number;
  advertiser_name: string;
  advertiser_email: string;
  advertiser_phone: string | null;
  media_file: string;
  media_url: string;
  starts_at: string | null;
  ends_at: string | null;
  days_purchased: number;
  status: 'pending' | 'active' | 'completed' | 'rejected' | 'pending_payment';
  created_at: string;
  advert_slot?: {
    name: string;
    placement: string;
    dimensions: string;
    price_ngn_per_day: number;
    price_usd_per_day: number;
  };
  transaction?: {
    reference: string;
    amount: number;
    currency: string;
    status: string;
    gateway: string;
  };
}

export default function AdvertsTrackingView() {
  const [bookings, setBookings] = useState<AdvertBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'active' | 'pending' | 'completed'>('all');
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const data = await jobBoardApi.getUserAdvertBookings();
      setBookings(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('Failed to load user advert bookings:', err);
      toast.error('Could not load your advert bookings. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const getImageUrl = (url: string | null) => {
    if (!url) return '/placeholders/ad-placeholder.png';
    if (url.startsWith('http://')) return url.replace('http://', 'https://');
    if (url.startsWith('https://')) return url;
    const rawBackendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://localhost:8300';
    const backendUrl = rawBackendUrl.replace('http://', 'https://');
    return `${backendUrl}${url.startsWith('/') ? '' : '/'}${url}`;
  };

  const copyToClipboard = (text: string, id: number) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success('Reference copied to clipboard!');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredBookings = bookings.filter(b => {
    if (filter === 'all') return true;
    if (filter === 'active') return b.status === 'active';
    if (filter === 'pending') return b.status === 'pending' || b.status === 'pending_payment';
    if (filter === 'completed') return b.status === 'completed' || b.status === 'rejected';
    return true;
  });

  const getStatusBadge = (status: AdvertBooking['status']) => {
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-[0_0_8px_rgba(16,185,129,0.1)] animate-pulse">
            <CheckCircle2 size={12} />
            Running
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-amber-500/10 text-amber-500 border border-amber-500/20">
            <Clock size={12} />
            Pending Review
          </span>
        );
      case 'pending_payment':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-blue-500/10 text-blue-500 border border-blue-500/20">
            <Coins size={12} />
            Pending Payment
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-slate-500/10 text-slate-500 border border-slate-500/20">
            <Calendar size={12} />
            Ended
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-rose-500/10 text-rose-500 border border-rose-500/20">
            <XCircle size={12} />
            Rejected
          </span>
        );
      default:
        return null;
    }
  };

  // Stats Counters
  const totalCount = bookings.length;
  const activeCount = bookings.filter(b => b.status === 'active').length;
  const pendingCount = bookings.filter(b => b.status === 'pending' || b.status === 'pending_payment').length;
  const completedCount = bookings.filter(b => b.status === 'completed').length;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <Loader2 className="animate-spin text-blue-600" size={36} />
        <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Loading your campaigns...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      
      {/* Premium Banner Header */}
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#071275] via-[#091a9f] to-[#1a45d0] p-8 md:p-12 text-white shadow-2xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/5 rounded-full blur-3xl -translate-y-1/3 translate-x-1/3" />
        <div className="absolute bottom-0 left-0 w-64 h-60 bg-secondary/10 rounded-full blur-2xl translate-y-1/2 -translate-x-1/2" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-white/10 backdrop-blur-md border border-white/10 text-xs font-black uppercase tracking-widest text-accent">
              <Megaphone size={12} />
              Advert Campaigns
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight leading-[1.1]">
              Promote Your <span className="text-secondary">Brand.</span>
            </h1>
            <p className="text-sm md:text-base text-white/60 font-medium max-w-xl leading-relaxed">
              Track your active advert banners, check performance, monitor transaction logs, and scale your audience outreach in real-time.
            </p>
          </div>

          <button
            onClick={() => setIsBookModalOpen(true)}
            className="flex items-center justify-center gap-2 px-6 py-4 bg-secondary hover:bg-secondary/90 text-white font-black uppercase tracking-widest text-xs rounded-2xl shadow-xl transition-all hover:scale-[1.02] active:scale-[0.98] shrink-0"
          >
            <Plus size={16} strokeWidth={3} />
            <span>Launch New Campaign</span>
          </button>
        </div>
      </div>

      {/* Stats Quick Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Placements', value: totalCount, icon: Megaphone, color: 'text-blue-500 bg-blue-50 border-blue-100' },
          { label: 'Live Running', value: activeCount, icon: TrendingUp, color: 'text-emerald-500 bg-emerald-50 border-emerald-100' },
          { label: 'Awaiting Actions', value: pendingCount, icon: Clock, color: 'text-amber-500 bg-amber-50 border-amber-100' },
          { label: 'Completed Slots', value: completedCount, icon: CheckCircle2, color: 'text-slate-500 bg-slate-50 border-slate-100' },
        ].map((stat, i) => (
          <div key={i} className="p-6 bg-white rounded-3xl border border-slate-100 shadow-sm flex flex-col gap-2 group hover:border-blue-200 transition-colors">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${stat.color} group-hover:scale-105 transition-transform`}>
              <stat.icon size={20} />
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{stat.label}</span>
            <span className="text-2xl font-black text-slate-800">{stat.value}</span>
          </div>
        ))}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-100 pb-2 overflow-x-auto custom-scrollbar">
        {[
          { id: 'all', label: 'All Campaigns', count: totalCount },
          { id: 'active', label: 'Live Banners', count: activeCount },
          { id: 'pending', label: 'Pending / Unpaid', count: pendingCount },
          { id: 'completed', label: 'Completed / Historical', count: completedCount },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setFilter(t.id as any)}
            className={`px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all shrink-0 flex items-center gap-2 ${
              filter === t.id 
                ? 'bg-primary text-white shadow-lg shadow-slate-900/10' 
                : 'text-slate-400 hover:text-secondary hover:bg-slate-50'
            }`}
          >
            <span>{t.label}</span>
            <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
              filter === t.id ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
            }`}>
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* Campaigns Listing */}
      {filteredBookings.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredBookings.map((b) => (
            <div 
              key={b.id} 
              className="bg-white rounded-[2rem] border border-slate-100 p-6 md:p-8 flex flex-col gap-6 shadow-sm hover:shadow-xl transition-all"
            >
              {/* Top Banner Info */}
              <div className="flex items-start gap-4">
                <div className="relative w-20 h-20 rounded-2xl overflow-hidden border border-slate-100 bg-slate-50 shrink-0 group">
                  <img 
                    src={getImageUrl(b.media_file)} 
                    alt={b.advert_slot?.name ?? 'Creative'} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {getStatusBadge(b.status)}
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-2 py-0.5 bg-slate-50 rounded-lg">
                      {b.advert_slot?.dimensions ?? '600x160'}
                    </span>
                  </div>
                  <h3 className="text-lg font-black text-[#071275] leading-tight truncate">
                    {b.advert_slot?.name ?? 'Advert slot'}
                  </h3>
                  <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
                    Placement: <strong className="text-slate-600 font-bold">{b.advert_slot?.placement ?? 'Default'}</strong>
                  </p>
                </div>
              </div>

              {/* Campaign Schedule & Dates */}
              <div className="grid grid-cols-2 gap-4 bg-slate-50/50 p-4 rounded-2xl border border-slate-100 text-xs">
                <div className="space-y-1">
                  <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">Duration Scheduled</span>
                  <p className="font-bold text-slate-700">{b.days_purchased} Active Days</p>
                </div>
                <div className="space-y-1">
                  <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">Start / End dates</span>
                  <p className="font-bold text-slate-700">
                    {b.starts_at ? new Date(b.starts_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Pending'} -{' '}
                    {b.ends_at ? new Date(b.ends_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Pending'}
                  </p>
                </div>
              </div>

              {/* Billing and Transactions */}
              <div className="space-y-3 pt-2 border-t border-slate-50">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-medium">Standard Daily Rate</span>
                  <span className="font-bold text-slate-800">
                    {b.transaction?.currency === 'NGN' 
                      ? `₦${(b.advert_slot?.price_ngn_per_day ?? 0).toLocaleString()}` 
                      : `$${(b.advert_slot?.price_usd_per_day ?? 0).toLocaleString()}`} / day
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-medium">Total Paid Amount</span>
                  <span className="font-black text-slate-900 text-sm">
                    {b.transaction?.currency === 'NGN' ? '₦' : '$'}
                    {(b.transaction?.amount ?? 0).toLocaleString()}
                  </span>
                </div>

                {b.transaction && (
                  <div className="flex items-center justify-between p-3 bg-[#071275]/5 rounded-xl border border-[#071275]/10 mt-2">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-[9px] font-black uppercase tracking-widest text-[#071275]/70">Reference Code</span>
                      <span className="font-mono text-xs text-[#071275] truncate font-semibold select-all">
                        {b.transaction.reference}
                      </span>
                    </div>
                    <button
                      onClick={() => copyToClipboard(b.transaction!.reference, b.id)}
                      className="p-2 rounded-lg bg-white border border-[#071275]/10 text-[#071275] hover:bg-secondary hover:text-white transition-all shrink-0 shadow-sm"
                      title="Copy reference code"
                    >
                      {copiedId === b.id ? 'Copied!' : <Copy size={12} />}
                    </button>
                  </div>
                )}
              </div>

              {/* Destination url preview */}
              {b.media_url && (
                <a
                  href={b.media_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-auto flex items-center justify-center gap-2 w-full py-3 bg-slate-50 hover:bg-[#071275]/10 border border-slate-100 hover:border-[#071275]/20 text-[#071275] font-black uppercase tracking-widest text-[11px] rounded-xl transition-all"
                >
                  <span>Destination URL</span>
                  <ExternalLink size={12} />
                </a>
              )}
            </div>
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="p-12 md:p-20 text-center rounded-[2rem] bg-white border border-dashed border-slate-200 space-y-6">
          <div className="w-20 h-20 rounded-full bg-slate-50 flex items-center justify-center text-4xl shadow-inner mx-auto">
            📢
          </div>
          <div className="max-w-sm mx-auto space-y-2">
            <h3 className="text-xl font-black text-slate-800">Launch Your First Banner</h3>
            <p className="text-sm text-slate-400 font-medium">
              We have highly targeted advert slots on the Homepage, Blog section, Job feeds, and Travel deal listing pages. Reach thousands of digital nomads today!
            </p>
          </div>
          <button
            onClick={() => setIsBookModalOpen(true)}
            className="inline-flex items-center gap-2 px-6 py-4 bg-secondary text-white font-black uppercase tracking-widest text-xs rounded-2xl shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <Plus size={16} strokeWidth={3} />
            <span>Scale Your Brand Now</span>
          </button>
        </div>
      )}

      {/* Booking Modal Flow */}
      <AdvertModal 
        isOpen={isBookModalOpen}
        isGeneralBooking={true}
        onClose={() => {
          setIsBookModalOpen(false);
          fetchBookings(); // refresh when closed to load any new bookings
        }}
      />
    </div>
  );
}
