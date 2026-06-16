'use client';

import React, { useState, useEffect } from 'react';
import { 
  Megaphone, 
  Search, 
  Filter, 
  Mail, 
  Phone, 
  Building2, 
  User, 
  Clock,
  CheckCircle2, 
  XCircle, 
  Trash2, 
  Loader2,
  ExternalLink,
  DollarSign,
  Calendar,
  AlertCircle,
  Eye,
  Check,
  X,
  FileImage,
  Layers,
  FileText
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';

interface AdvertBooking {
  id: number;
  advert_slot_id: number;
  company_id: number | null;
  transaction_id: number | null;
  advertiser_name: string;
  advertiser_email: string;
  advertiser_phone: string | null;
  media_file: string;
  media_url: string | null;
  days_purchased: number;
  currency_paid: string;
  amount_paid: string | number;
  status: 'pending_payment' | 'pending_review' | 'active' | 'rejected' | 'expired';
  starts_at: string | null;
  ends_at: string | null;
  admin_notes: string | null;
  created_at: string;
  advert_slot?: {
    id: number;
    name: string;
    placement: string;
    dimensions: string;
  };
  company?: {
    id: number;
    name: string;
    logo: string | null;
  };
  transaction?: {
    id: number;
    reference: string;
    gateway: string;
    status: string;
  };
}

const getImageUrl = (path: string) => {
  if (!path) return '';
  if (path.startsWith('http://')) return path.replace('http://', 'https://');
  if (path.startsWith('https://')) return path;
  const rawHost = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'https://localhost:8300';
  const host = rawHost.replace('http://', 'https://');
  if (path.startsWith('/storage')) return `${host}${path}`;
  return `${host}/storage/${path}`;
};

export default function AdminAdvertBookingsPage() {
  const [bookings, setBookings] = useState<AdvertBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<any>(null);
  const [statusFilter, setStatusFilter] = useState<string>('');
  
  // Interactive Modal States
  const [previewCreativeUrl, setPreviewCreativeUrl] = useState<string | null>(null);
  const [activeActionBooking, setActiveActionBooking] = useState<AdvertBooking | null>(null);
  const [actionType, setActionType] = useState<'approve' | 'reject' | 'deactivate' | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [actionSubmitting, setActionSubmitting] = useState(false);
  
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getAdvertBookings(page, statusFilter || undefined);
      setBookings(data.data || []);
      setMeta(data);
    } catch (err) {
      toast.error('Failed to load advert bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [page, statusFilter]);

  const handleActionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeActionBooking || !actionType) return;

    if (actionType === 'reject' && !adminNotes.trim()) {
      toast.error('Please provide a reason/notes for rejecting this creative.');
      return;
    }

    setActionSubmitting(true);
    try {
      if (actionType === 'approve') {
        await adminApi.approveAdvertBooking(activeActionBooking.id, {
          admin_notes: adminNotes.trim() || undefined
        });
        toast.success('Creative approved! The booking is now live.');
      } else if (actionType === 'reject') {
        await adminApi.rejectAdvertBooking(activeActionBooking.id, {
          admin_notes: adminNotes.trim()
        });
        toast.success('Creative rejected successfully.');
      } else if (actionType === 'deactivate') {
        await adminApi.deactivateAdvertBooking(activeActionBooking.id, {
          admin_notes: adminNotes.trim() || undefined
        });
        toast.success('Campaign deactivated successfully. Slot is now vacant.');
      }
      
      setActiveActionBooking(null);
      setActionType(null);
      setAdminNotes('');
      fetchBookings();
    } catch (err: any) {
      toast.error(err.message || `Failed to ${actionType} booking`);
    } finally {
      setActionSubmitting(false);
    }
  };

  const handleDeleteBooking = async () => {
    if (!deleteConfirmId) return;
    setIsDeleting(true);
    try {
      await adminApi.deleteAdvertBooking(deleteConfirmId);
      toast.success('Advert booking deleted');
      setDeleteConfirmId(null);
      fetchBookings();
    } catch (err) {
      toast.error('Delete failed');
    } finally {
      setIsDeleting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-600 text-[10px] font-black uppercase tracking-widest border border-emerald-100">Live / Active</span>;
      case 'pending_review':
        return <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-600 text-[10px] font-black uppercase tracking-widest border border-indigo-100 animate-pulse">Needs Review</span>;
      case 'rejected':
        return <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-600 text-[10px] font-black uppercase tracking-widest border border-rose-100">Rejected</span>;
      case 'pending_payment':
        return <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-600 text-[10px] font-black uppercase tracking-widest border border-amber-100">Awaiting Payment</span>;
      case 'expired':
        return <span className="px-2.5 py-1 rounded-full bg-slate-50 text-slate-500 text-[10px] font-black uppercase tracking-widest border border-slate-100">Expired</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full bg-slate-50 text-slate-600 text-[10px] font-black uppercase tracking-widest border border-slate-200">{status}</span>;
    }
  };

  const formatPrice = (amount: string | number, currency: string) => {
    const symbol = currency === 'USD' ? '$' : '₦';
    const num = typeof amount === 'number' ? amount : parseFloat(amount) || 0;
    return `${symbol}${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-[#071275] tracking-tight flex items-center gap-3">
            <Megaphone size={32} className="text-blue-600" />
            Advert Booking & Approvals
          </h1>
          <p className="text-slate-500 font-medium mt-1">Review self-serve advertiser creatives, track payments, and manage active slots.</p>
        </div>

        {/* Filter controls */}
        <div className="flex items-center gap-2">
          <Filter size={16} className="text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-xs font-black uppercase tracking-widest text-[#071275] focus:outline-none focus:border-blue-500 transition-all cursor-pointer shadow-sm"
          >
            <option value="">All Bookings</option>
            <option value="pending_review">Needs Review</option>
            <option value="active">Active/Live</option>
            <option value="pending_payment">Awaiting Payment</option>
            <option value="rejected">Rejected</option>
            <option value="expired">Expired</option>
          </select>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1200px] text-left table-auto">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100">
                <th className="px-8 py-5 text-[11px] font-black uppercase tracking-widest text-slate-400">Advertiser</th>
                <th className="px-8 py-5 text-[11px] font-black uppercase tracking-widest text-slate-400">Creative details</th>
                <th className="px-8 py-5 text-[11px] font-black uppercase tracking-widest text-slate-400">Placement Slot</th>
                <th className="px-8 py-5 text-[11px] font-black uppercase tracking-widest text-slate-400">Payment & Duration</th>
                <th className="px-8 py-5 text-[11px] font-black uppercase tracking-widest text-slate-400">Status</th>
                <th className="px-8 py-5 text-[11px] font-black uppercase tracking-widest text-slate-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={6} className="px-8 py-6 h-24 bg-slate-50/20" />
                  </tr>
                ))
              ) : bookings.length > 0 ? (
                bookings.map((booking) => (
                  <tr key={booking.id} className="hover:bg-slate-50/50 transition-colors group">
                    {/* Advertiser Information */}
                    <td className="px-8 py-6">
                      <div className="flex flex-col gap-1.5">
                        <p className="text-sm font-bold text-[#071275] flex items-center gap-2">
                          <User size={14} className="text-slate-400" /> {booking.advertiser_name}
                        </p>
                        <p className="text-xs text-blue-600 font-medium flex items-center gap-2">
                          <Mail size={14} className="text-blue-400" /> {booking.advertiser_email}
                        </p>
                        {booking.advertiser_phone && (
                          <p className="text-xs text-slate-500 font-medium flex items-center gap-2">
                            <Phone size={14} className="text-slate-400" /> {booking.advertiser_phone}
                          </p>
                        )}
                        {booking.company && (
                          <p className="text-xs text-slate-600 font-bold flex items-center gap-2 mt-0.5">
                            <Building2 size={14} className="text-slate-400" /> {booking.company.name}
                          </p>
                        )}
                      </div>
                    </td>

                    {/* Creative Media Thumbnail */}
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-14 h-14 bg-slate-100 rounded-xl overflow-hidden border border-slate-200 relative group/thumb cursor-pointer shrink-0"
                          onClick={() => setPreviewCreativeUrl(getImageUrl(booking.media_file))}
                          title="View larger image"
                        >
                          <img 
                            src={getImageUrl(booking.media_file)} 
                            alt="Creative Thumbnail" 
                            className="w-full h-full object-cover transition-transform group-hover/thumb:scale-110"
                            onError={(e) => {
                              // Fallback if image doesn't load
                              (e.target as any).src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="%23cbd5e1" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>';
                            }}
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center text-white">
                            <Eye size={14} />
                          </div>
                        </div>
                        <div className="flex flex-col gap-1 min-w-0">
                          {booking.media_url ? (
                            <a 
                              href={booking.media_url} 
                              target="_blank" 
                              rel="noopener noreferrer sponsored"
                              className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 min-w-0 truncate"
                            >
                              Destination URL <ExternalLink size={10} />
                            </a>
                          ) : (
                            <span className="text-[10px] text-slate-400 font-bold">No redirect URL</span>
                          )}
                          <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider flex items-center gap-1">
                            <FileImage size={10} /> {booking.advert_slot?.dimensions || 'Any size'}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Placement Slot */}
                    <td className="px-8 py-6">
                      <div className="flex flex-col gap-1">
                        <span className="text-xs font-black text-[#071275]">
                          {booking.advert_slot?.name || 'Unknown Slot'}
                        </span>
                        <span className="text-[10px] bg-slate-100 text-slate-600 font-bold px-2 py-0.5 rounded-md uppercase tracking-wider w-max">
                          {booking.advert_slot?.placement || 'General'}
                        </span>
                      </div>
                    </td>

                    {/* Pricing, Duration & Transaction */}
                    <td className="px-8 py-6">
                      <div className="flex flex-col gap-1.5">
                        <p className="text-sm font-black text-slate-900 flex items-center gap-1">
                          <DollarSign size={14} className="text-emerald-500 shrink-0" />
                          {formatPrice(booking.amount_paid, booking.currency_paid)}
                        </p>
                        <p className="text-xs text-slate-500 font-bold flex items-center gap-1.5">
                          <Calendar size={13} />
                          {booking.days_purchased} Days
                        </p>
                        {booking.transaction && (
                          <div className="text-[10px] text-slate-400 font-medium leading-tight">
                            Ref: <span className="font-bold text-slate-500 select-all">{booking.transaction.reference}</span>
                            <br />
                            Gateway: <span className="uppercase font-bold text-slate-500">{booking.transaction.gateway}</span>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Status badge & start/end dates */}
                    <td className="px-8 py-6">
                      <div className="flex flex-col gap-1.5">
                        <div>{getStatusBadge(booking.status)}</div>
                        
                        {booking.status === 'active' && booking.starts_at && booking.ends_at && (
                          <span className="text-[10px] text-slate-400 font-bold leading-tight">
                            Live: {new Date(booking.starts_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                            {' - '}
                            {new Date(booking.ends_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                          </span>
                        )}

                        {booking.admin_notes && (
                          <p className="text-[10px] text-slate-500 italic max-w-[180px] line-clamp-2" title={booking.admin_notes}>
                            Note: {booking.admin_notes}
                          </p>
                        )}
                      </div>
                    </td>

                    {/* Approval Action buttons */}
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {booking.status === 'pending_review' ? (
                          <>
                            <button
                              onClick={() => {
                                setActiveActionBooking(booking);
                                setActionType('approve');
                                setAdminNotes('');
                              }}
                              className="p-1.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border border-emerald-100 rounded-lg transition-all"
                              title="Approve & Go Live"
                            >
                              <Check size={16} />
                            </button>
                            <button
                              onClick={() => {
                                setActiveActionBooking(booking);
                                setActionType('reject');
                                setAdminNotes('');
                              }}
                              className="p-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-100 rounded-lg transition-all"
                              title="Reject Creative"
                            >
                              <X size={16} />
                            </button>
                          </>
                        ) : (
                          <div className="flex gap-2">
                            {booking.status === 'rejected' && (
                              <button
                                onClick={() => {
                                  setActiveActionBooking(booking);
                                  setActionType('approve');
                                  setAdminNotes(booking.admin_notes || '');
                                }}
                                className="px-2 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-[9px] font-black uppercase tracking-widest text-[#071275] transition-all"
                                title="Re-approve Booking"
                              >
                                Approve
                              </button>
                            )}
                            {booking.status === 'active' && (
                              <button
                                onClick={() => {
                                  setActiveActionBooking(booking);
                                  setActionType('deactivate');
                                  setAdminNotes('');
                                }}
                                className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 border border-amber-100 rounded-lg text-[9px] font-black uppercase tracking-widest text-amber-700 transition-all"
                                title="Deactivate Campaign immediately"
                              >
                                Deactivate
                              </button>
                            )}
                          </div>
                        )}
                        
                        <button 
                          onClick={() => setDeleteConfirmId(booking.id)}
                          className="p-1.5 text-red-400 hover:bg-red-50 hover:text-red-500 rounded-lg transition-all"
                          title="Purge Booking"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-8 py-20 text-center">
                    <div className="flex flex-col items-center gap-3 text-slate-400">
                      <Megaphone size={48} className="opacity-20" />
                      <p className="text-sm font-bold">No advertisement bookings found</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {meta && meta.last_page > 1 && (
          <div className="px-8 py-6 border-t border-slate-100 flex items-center justify-between">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
              Page {meta.current_page} of {meta.last_page}
            </p>
            <div className="flex gap-2">
              <button 
                disabled={meta.current_page === 1}
                onClick={() => setPage(meta.current_page - 1)}
                className="px-4 py-2 bg-slate-50 rounded-xl text-xs font-black uppercase tracking-widest text-[#071275] disabled:opacity-30"
              >
                Prev
              </button>
              <button 
                disabled={meta.current_page === meta.last_page}
                onClick={() => setPage(meta.current_page + 1)}
                className="px-4 py-2 bg-[#071275] rounded-xl text-xs font-black uppercase tracking-widest text-white disabled:opacity-30 shadow-lg"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Image Preview Modal */}
      {previewCreativeUrl && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setPreviewCreativeUrl(null)} />
          <div className="relative bg-white max-w-4xl max-h-[85vh] rounded-[2rem] overflow-hidden shadow-2xl p-2 animate-in zoom-in-95 duration-200">
            <button 
              onClick={() => setPreviewCreativeUrl(null)}
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition-colors z-10"
            >
              <X size={20} />
            </button>
            <img 
              src={previewCreativeUrl} 
              alt="Larger Creative Preview" 
              className="max-w-full max-h-[80vh] rounded-[1.8rem] object-contain block"
            />
          </div>
        </div>
      )}

      {/* Moderation Form Modal (Approve / Reject Action) */}
      {activeActionBooking && actionType && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-6 py-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => { setActiveActionBooking(null); setActionType(null); }} />
          <div className="relative bg-white w-full max-w-md rounded-[2rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            
            {/* Header */}
            <div className="px-8 pt-8 pb-4 border-b border-slate-50 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-[#071275] flex items-center gap-2">
                  {actionType === 'approve' && <><CheckCircle2 className="text-emerald-500" size={20} /> Approve Advert Creative</>}
                  {actionType === 'reject' && <><XCircle className="text-rose-500" size={20} /> Reject Advert Creative</>}
                  {actionType === 'deactivate' && <><AlertCircle className="text-amber-500" size={20} /> Deactivate Advert Campaign</>}
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">Booking ID: #{activeActionBooking.id} &bull; Advertiser: {activeActionBooking.advertiser_name}</p>
              </div>
              <button 
                onClick={() => { setActiveActionBooking(null); setActionType(null); }}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleActionSubmit}>
              <div className="p-8 space-y-4">
                {/* Short review summary */}
                <div className="p-4 bg-slate-50 rounded-2xl space-y-2 border border-slate-100">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-slate-400">Slot Placement:</span>
                    <span className="text-[#071275] uppercase">{activeActionBooking.advert_slot?.placement} ({activeActionBooking.advert_slot?.dimensions})</span>
                  </div>
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-slate-400">Campaign Duration:</span>
                    <span className="text-[#071275]">{activeActionBooking.days_purchased} Days</span>
                  </div>
                  {activeActionBooking.media_url && (
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-slate-400">Redirect Link:</span>
                      <a href={activeActionBooking.media_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline truncate max-w-[200px]">
                        {activeActionBooking.media_url}
                      </a>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                    {actionType === 'approve' && 'Admin Approval Notes (Optional)'}
                    {actionType === 'reject' && 'Rejection Reason / Feedback (Required)'}
                    {actionType === 'deactivate' && 'Deactivation Reason / Notes (Optional)'}
                  </label>
                  <textarea
                    rows={4}
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    required={actionType === 'reject'}
                    placeholder={
                      actionType === 'approve' 
                        ? "e.g., Creative resolution verified. Starting campaign." 
                        : actionType === 'reject'
                          ? "e.g., The banner resolution does not match the required dimensions. Please resize and try again."
                          : "e.g., Campaign deactivated per customer request."
                    }
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 text-xs font-bold text-slate-700 placeholder-slate-400 focus:outline-none focus:border-blue-400 focus:bg-white transition-all resize-none"
                  />
                </div>

                {actionType === 'approve' && (
                  <div className="flex items-start gap-2.5 text-[10px] leading-normal font-medium text-emerald-800 bg-emerald-50 border border-emerald-100 p-3.5 rounded-xl">
                    <CheckCircle2 size={14} className="shrink-0 mt-0.5 text-emerald-500" />
                    <span>Confirming this will activate the advert instantly, resolve the campaign dates, and set the slot's vacancy to live status.</span>
                  </div>
                )}

                {actionType === 'deactivate' && (
                  <div className="flex items-start gap-2.5 text-[10px] leading-normal font-medium text-amber-800 bg-amber-50 border border-amber-100 p-3.5 rounded-xl">
                    <AlertCircle size={14} className="shrink-0 mt-0.5 text-amber-500" />
                    <span>Confirming this will end the campaign immediately, mark the advert booking status as completed, and make the slot vacant and available for new bookings.</span>
                  </div>
                )}
              </div>

              {/* Actions Footer */}
              <div className="px-8 py-6 bg-slate-50 border-t border-slate-100 flex gap-4">
                <button 
                  type="button"
                  onClick={() => { setActiveActionBooking(null); setActionType(null); }}
                  className="flex-1 py-3 bg-white border border-slate-200 text-slate-600 rounded-xl font-black uppercase tracking-widest text-xs hover:bg-slate-100 transition-all shadow-sm"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={actionSubmitting}
                  className={`flex-1 py-3 text-white rounded-xl font-black uppercase tracking-widest text-xs shadow-lg transition-all flex items-center justify-center gap-2 ${
                    actionType === 'approve' 
                      ? 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/10' 
                      : actionType === 'reject'
                        ? 'bg-rose-500 hover:bg-rose-600 shadow-rose-500/10'
                        : 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/10'
                  }`}
                >
                  {actionSubmitting ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    actionType === 'approve' 
                      ? 'Approve & Start' 
                      : actionType === 'reject' 
                        ? 'Reject Booking' 
                        : 'Deactivate Campaign'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-6 py-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setDeleteConfirmId(null)} />
          <div className="relative bg-white w-full max-w-sm rounded-[1rem] shadow-2xl p-8 animate-in zoom-in-95 duration-200 text-center">
            <div className="w-12 h-12 rounded-xl bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-3">
              <Trash2 size={25} />
            </div>
            <h2 className="text-xl font-black text-[#071275] mb-2">Delete Booking?</h2>
            <p className="text-slate-500 font-medium mb-8">
              This will permanently delete this advert campaign record. This action cannot be undone.
            </p>
            <div className="flex gap-4">
              <button 
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl font-black uppercase tracking-widest text-xs hover:bg-slate-200 transition-all"
              >
                Cancel
              </button>
              <button 
                onClick={handleDeleteBooking}
                disabled={isDeleting}
                className="flex-1 py-3 bg-red-500 text-white rounded-xl font-black uppercase tracking-widest text-xs shadow-xl shadow-red-500/20 hover:bg-red-600 transition-all disabled:opacity-50"
              >
                {isDeleting ? <Loader2 className="animate-spin mx-auto" size={18} /> : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
