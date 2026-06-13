'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  X, Loader2, Upload, ExternalLink, Image as ImageIcon, AlertCircle
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import toast from 'react-hot-toast';

interface AdminAdvertModalProps {
  isOpen: boolean;
  onClose: () => void;
  slotPlacement: string;
}

export default function AdminAdvertModal({
  isOpen,
  onClose,
  slotPlacement
}: AdminAdvertModalProps) {
  const [mounted, setMounted] = useState(false);
  const [slot, setSlot] = useState<any>(null);
  const [loadingSlot, setLoadingSlot] = useState(false);

  // Form state
  const [advertiserName, setAdvertiserName] = useState('');
  const [landingUrl, setLandingUrl] = useState('');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [days, setDays] = useState(30);
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');

  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setMounted(true); }, []);

  // Fetch the advert slot info when modal opens
  useEffect(() => {
    if (!isOpen) return;
    setLoadingSlot(true);
    apiRequest('/admin/advert-slots')
      .then((data: any) => {
        const slots: any[] = Array.isArray(data) ? data : (data?.data || []);
        let match = slots.find((s: any) => s.placement === slotPlacement);
        if (!match && slots.length > 0) match = slots[0];
        setSlot(match || null);
      })
      .catch(() => {
        setSlot(null);
      })
      .finally(() => setLoadingSlot(false));
  }, [isOpen, slotPlacement]);

  const validateImageDimensions = useCallback((file: File): Promise<string | null> => {
    return new Promise((resolve) => {
      if (!slot?.dimensions) return resolve(null);
      const [reqWStr, reqHStr] = slot.dimensions.toLowerCase().split('x');
      const reqW = parseInt(reqWStr);
      const reqH = parseInt(reqHStr);
      if (!reqW || !reqH) return resolve(null);

      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        if (img.naturalWidth !== reqW || img.naturalHeight !== reqH) {
          resolve(
            `Image must be exactly ${reqW}×${reqH}px. ` +
            `Your image is ${img.naturalWidth}×${img.naturalHeight}px. ` +
            `Please resize it and try again.`
          );
        } else {
          resolve(null);
        }
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve('Could not read the image file.'); };
      img.src = url;
    });
  }, [slot]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;

    const dimensionError = await validateImageDimensions(f);
    if (dimensionError) {
      toast.error(dimensionError, { duration: 6000 });
      if (fileRef.current) fileRef.current.value = '';
      return;
    }

    setMediaFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleClose = () => {
    setAdvertiserName(''); setLandingUrl(''); setMediaFile(null);
    setPreview(null); setDays(30); setBookingError('');
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slot) return;
    if (!mediaFile) { toast.error('Please upload your banner/flyer image.'); return; }
    if (!advertiserName.trim()) { toast.error('Please enter the name of the advertiser.'); return; }

    setSubmitting(true);
    setBookingError('');
    try {
      const form = new FormData();
      form.append('advert_slot_id', slot.id);
      form.append('advertiser_name', advertiserName.trim());
      form.append('media_file', mediaFile);
      if (landingUrl.trim()) form.append('media_url', landingUrl.trim());
      form.append('days_purchased', String(days));

      const res = await apiRequest('/admin/advert-bookings', { method: 'POST', body: form });

      if (res?.success) {
        toast.success('Advert placed successfully!');
        window.location.reload(); // Refresh to show the new banner immediately
      } else {
        const msg = res?.error || 'Booking failed — please try again.';
        setBookingError(msg);
        toast.error(msg);
      }
    } catch (err: any) {
      if (err?.errors && typeof err.errors === 'object') {
        const messages = Object.values(err.errors).flat() as string[];
        messages.forEach((msg) => toast.error(msg, { duration: 6000 }));
        setBookingError(messages[0]);
      } else {
        const msg = err.message || 'Something went wrong.';
        toast.error(msg);
        setBookingError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-start justify-center p-4 overflow-y-auto pt-12 pb-16">
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300"
        onClick={handleClose}
      />

      <div className="relative w-full max-w-lg bg-white rounded-[1.5rem] shadow-2xl animate-in zoom-in-95 duration-300 overflow-hidden">
        <div className="px-8 pt-6 pb-4 border-b border-slate-50 flex items-start justify-between">
          <div>
            <h2 className="text-xl font-black tracking-tight text-primary flex items-center gap-2">
              <span className="bg-amber-100 text-amber-700 text-[10px] px-2 py-0.5 rounded-md uppercase tracking-widest font-black">Admin</span>
              Place Advert Manually
            </h2>
            {slot && (
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-1">
                {slot.name} · {slot.placement}
              </p>
            )}
          </div>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-slate-50 rounded-xl transition-colors text-slate-400 shrink-0 ml-4"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-8 py-6 space-y-5">
          {loadingSlot && (
            <div className="flex justify-center py-6">
              <Loader2 size={24} className="animate-spin text-blue-600" />
            </div>
          )}

          {!loadingSlot && !slot && (
            <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl flex items-start gap-3 text-xs text-amber-700 font-semibold">
              <AlertCircle size={16} className="shrink-0 mt-0.5 text-amber-500" />
              Advert slot not found.
            </div>
          )}

          {!loadingSlot && slot && (
            <>
              {slot.dimensions && (
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-100 px-4 py-3 rounded-2xl">
                  <div className="flex items-center gap-2">
                    <ImageIcon size={14} className="text-blue-500 shrink-0" />
                    <div>
                      <p>Required banner/flyer size: <strong className="underline text-blue-800">{slot.dimensions}</strong>.</p>
                      <p className="text-blue-600/70 font-medium">Use this exact resolution for best display quality.</p>
                    </div>
                  </div>
                </div>
              )}

              {bookingError && (
                <div className="p-3 bg-red-50 text-red-600 rounded-2xl text-xs font-bold border border-red-100 flex items-center gap-2">
                  <AlertCircle size={14} className="shrink-0" /> {bookingError}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Advertiser Name *</label>
                <input
                  type="text"
                  required
                  value={advertiserName}
                  onChange={e => setAdvertiserName(e.target.value)}
                  placeholder="e.g. Acme Corp"
                  className="w-full h-11 px-4 bg-slate-50 border-2 border-transparent focus:border-blue-200 rounded-2xl text-sm font-bold text-slate-900 placeholder:text-slate-300 outline-none transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Banner / Flyer Image *</label>
                <input ref={fileRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className={`w-full rounded-2xl border-2 border-dashed flex flex-col items-center justify-center py-7 transition-all cursor-pointer ${
                    preview
                      ? 'border-emerald-300 bg-emerald-50/30 hover:bg-emerald-50/50'
                      : 'border-slate-200 bg-slate-50/60 hover:border-blue-300 hover:bg-blue-50/20'
                  }`}
                >
                  {preview ? (
                    <div className="flex flex-col items-center gap-2">
                      <img src={preview} alt="preview" className="max-h-28 max-w-full rounded-xl object-contain shadow-sm border border-slate-100" />
                      <span className="text-[10px] font-black text-emerald-600 uppercase tracking-wider">✓ Uploaded · Click to replace</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-slate-400">
                      <div className="w-12 h-12 bg-white rounded-2xl shadow-sm flex items-center justify-center">
                        <Upload size={20} />
                      </div>
                      <p className="text-xs font-black text-slate-600">Click to upload banner</p>
                      <p className="text-[10px] font-medium text-slate-400">PNG, JPG or GIF</p>
                    </div>
                  )}
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                  Landing URL <span className="text-slate-400 normal-case font-medium">(optional)</span>
                </label>
                <div className="relative">
                  <ExternalLink size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="url"
                    value={landingUrl}
                    onChange={e => setLandingUrl(e.target.value)}
                    placeholder="https://yoursite.com"
                    className="w-full h-11 pl-10 pr-4 bg-slate-50 border-2 border-transparent focus:border-blue-200 rounded-2xl text-sm font-bold text-slate-900 placeholder:text-slate-300 outline-none transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Duration (Days)</label>
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex items-center gap-4">
                  <input
                    type="range" min="1" max="365" value={days}
                    onChange={e => setDays(parseInt(e.target.value))}
                    className="flex-1 accent-[#071275] h-1.5 rounded-lg cursor-pointer"
                  />
                  <input
                    type="number" min="1" max="365" value={days}
                    onChange={e => setDays(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-16 h-10 text-center bg-white border border-slate-200 rounded-xl text-sm font-black text-[#071275] focus:outline-none focus:border-blue-400 transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-13 py-3.5 bg-[#071275] text-white font-black text-xs uppercase tracking-widest rounded-2xl hover:scale-[1.01] active:scale-95 transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-60 disabled:pointer-events-none"
              >
                {submitting ? <Loader2 size={18} className="animate-spin" /> : 'Place Advert Immediately'}
              </button>
            </>
          )}
        </form>
      </div>
    </div>,
    document.body
  );
}
