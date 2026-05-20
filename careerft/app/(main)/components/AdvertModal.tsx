'use client';

/**
 * AdvertModal
 *
 * Opened when a user clicks on an empty AdUnit placeholder.
 *
 * Flow:
 *  1. Guest (not logged in)  → Auth gate: explains login is needed, shows
 *     Login / Register buttons, saves intended slot to sessionStorage so
 *     after login the slot can re-open automatically.
 *  2. Logged-in (any role)   → Booking form:
 *       - Advert name
 *       - Banner / flyer image upload (shows allowed dimensions)
 *       - Landing URL (optional)
 *       - Duration (days) with live total price
 *  3. Payment step           → Pay via gateway; on success admin receives
 *     email alert and approves the creative.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  X, Loader2, CheckCircle2, Upload, CreditCard, ArrowRight,
  LogIn, UserPlus, Info, Image as ImageIcon, AlertCircle, ExternalLink
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

interface AdvertModalProps {
  isOpen: boolean;
  onClose: () => void;
  /**
   * The slot placement identifier (e.g. "right_sidebar_top", "infeed").
   * Used to look up slot pricing and dimensions.
   */
  slotPlacement?: string;
  isGeneralBooking?: boolean;
}

type Step = 'auth-gate' | 'select-slot' | 'form' | 'payment' | 'success';

export default function AdvertModal({ 
  isOpen, 
  onClose, 
  slotPlacement = 'right_sidebar_top',
  isGeneralBooking = false
}: AdvertModalProps) {
  const [mounted, setMounted]     = useState(false);
  const [step, setStep]           = useState<Step>('auth-gate');
  const [user, setUser]           = useState<any>(null);
  const [slot, setSlot]           = useState<any>(null);
  const [loadingSlot, setLoadingSlot] = useState(false);

  // General Booking states
  const [allSlots, setAllSlots]   = useState<any[]>([]);
  const [vacantSlots, setVacantSlots] = useState<any[]>([]);
  const [loadingSlotsList, setLoadingSlotsList] = useState(false);

  // Form state
  const [advertName, setAdvertName]   = useState('');
  const [landingUrl, setLandingUrl]   = useState('');
  const [mediaFile, setMediaFile]     = useState<File | null>(null);
  const [preview, setPreview]         = useState<string | null>(null);
  const [days, setDays]               = useState(7);
  const [submitting, setSubmitting]   = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [transaction, setTransaction] = useState<any>(null);
  const [gateways, setGateways]       = useState<any[]>([]);
  const [selectedGateway, setSelectedGateway] = useState('paystack');
  const [paying, setPaying]           = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const router  = useRouter();

  // ─── Bootstrap ────────────────────────────────────────────────────────────
  useEffect(() => { setMounted(true); }, []);

  // Detect current user from localStorage (same pattern used elsewhere in app)
  useEffect(() => {
    if (!isOpen) return;
    const stored = localStorage.getItem('user');
    const parsed = stored ? JSON.parse(stored) : null;
    setUser(parsed);
    if (!parsed) {
      setStep('auth-gate');
    } else if (isGeneralBooking) {
      setStep('select-slot');
    } else {
      setStep('form');
    }
  }, [isOpen, isGeneralBooking]);

  // Fetch the advert slot info when modal opens
  useEffect(() => {
    if (!isOpen) return;
    setLoadingSlotsList(true);
    apiRequest('/advert-slots')
      .then((data: any) => {
        const slots: any[] = Array.isArray(data) ? data : [];
        setAllSlots(slots);
        
        // Filter to keep only vacant ones
        const vacant = slots.filter((s: any) => s.is_vacant === true || s.is_vacant === 1 || s.is_vacant === '1');
        setVacantSlots(vacant);

        if (!isGeneralBooking) {
          // 1. Try exact placement match
          let match = slots.find((s: any) => s.placement === slotPlacement);
          // 2. Fall back to first available slot so the form is never blocked
          if (!match && slots.length > 0) match = slots[0];
          setSlot(match || null);

          if (match) {
            // Load available gateways
            apiRequest('/employer/subscription').then((d: any) => {
              const gws = d?.gateways || [];
              setGateways(gws);
              if (gws.length > 0) setSelectedGateway(gws[0].identifier);
            }).catch(() => {});
          }
        }
      })
      .catch(() => {
        setAllSlots([]);
        setVacantSlots([]);
        setSlot(null);
      })
      .finally(() => setLoadingSlotsList(false));
  }, [isOpen, slotPlacement, isGeneralBooking]);

  const selectSlotAndProceed = (selected: any) => {
    setSlot(selected);
    setLoadingSlot(true);
    
    // Load available gateways
    apiRequest('/employer/subscription')
      .then((d: any) => {
        const gws = d?.gateways || [];
        setGateways(gws);
        if (gws.length > 0) setSelectedGateway(gws[0].identifier);
      })
      .catch(() => {})
      .finally(() => {
        setLoadingSlot(false);
        setStep('form');
      });
  };

  // Client-side dimension enforcement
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

  const totalPrice = useCallback((): string => {
    if (!slot) return '0.00';
    const perDay = parseFloat(slot.display_price_per_day || '0');
    return (perDay * days).toFixed(2);
  }, [slot, days]);

  const currencySymbol = () => (slot?.display_currency === 'USD' ? '$' : '₦');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;

    // Enforce dimensions immediately on pick
    const dimensionError = await validateImageDimensions(f);
    if (dimensionError) {
      toast.error(dimensionError, { duration: 6000 });
      // Clear input so user can re-pick
      if (fileRef.current) fileRef.current.value = '';
      return;
    }

    setMediaFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleClose = () => {
    // Reset state
    setStep('auth-gate');
    setAdvertName(''); setLandingUrl(''); setMediaFile(null);
    setPreview(null); setDays(7); setBookingError('');
    setTransaction(null);
    onClose();
  };

  // ─── Save slot intent to sessionStorage → redirect to auth ────────────────
  const handleGuestLogin = (route: '/login' | '/register') => {
    sessionStorage.setItem('advert_slot_return', slotPlacement);
    router.push(`${route}?redirect=/`);
  };

  // ─── Submit booking form ───────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slot) return;
    if (!mediaFile) { toast.error('Please upload your banner/flyer image.'); return; }
    if (!advertName.trim()) { toast.error('Please enter the name of your advert.'); return; }

    setSubmitting(true);
    setBookingError('');
    try {
      const form = new FormData();
      form.append('advert_slot_id', slot.id);
      form.append('advertiser_name', advertName.trim());
      // Always send the logged-in user's email — backend also auto-fills from auth
      if (user?.email) form.append('advertiser_email', user.email);
      form.append('media_file', mediaFile);
      if (landingUrl.trim()) form.append('media_url', landingUrl.trim());
      form.append('days_purchased', String(days));

      const res = await apiRequest('/advert-slots/book', { method: 'POST', body: form });

      if (res?.success && res.transaction) {
        setTransaction(res.transaction);
        // Use gateways returned by the booking response if available
        if (res.gateways?.length) {
          setGateways(res.gateways);
          setSelectedGateway(res.gateways[0].identifier);
        }
        setStep('payment');
      } else {
        const msg = res?.error || 'Booking failed — please try again.';
        setBookingError(msg);
        toast.error(msg);
      }
    } catch (err: any) {
      // Parse Laravel 422 validation errors object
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

  // ─── Pay pending transaction ───────────────────────────────────────────────
  const handlePay = async () => {
    if (!transaction) return;
    setPaying(true);
    try {
      const res = await apiRequest('/employer/payments/pay-pending', {
        method: 'POST',
        body: JSON.stringify({ transaction_id: transaction.id, gateway: selectedGateway }),
      });
      const url = res?.payment_data?.authorization_url
        || res?.payment_data?.checkout_url
        || res?.payment_data?.invoice_url;

      if (url) {
        window.location.href = url;
      } else {
        // No redirect URL — booking queued
        setStep('success');
      }
    } catch (err: any) {
      setBookingError(err.message || 'Payment initialization failed.');
    } finally {
      setPaying(false);
    }
  };

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-start justify-center p-4 overflow-y-auto pt-12 pb-16">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300"
        onClick={handleClose}
      />

      <div className="relative w-full max-w-lg bg-white rounded-[1.5rem] shadow-2xl animate-in zoom-in-95 duration-300 overflow-hidden">

        {/* Header */}
        <div className="px-8 pt-6 pb-4 border-b border-slate-50 flex items-start justify-between">
          <div>
            <h2 className="text-xl font-black tracking-tight text-slate-900">
              {step === 'auth-gate'   && 'Advertise Here'}
              {step === 'select-slot' && 'Select Available Slot'}
              {step === 'form'        && 'Book This Ad Slot'}
              {step === 'payment'     && 'Complete Payment'}
              {step === 'success'     && 'Booking Submitted!'}
            </h2>
            {slot && step !== 'select-slot' && (
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-0.5">
                {slot.name} · {currencySymbol()}{parseFloat(slot.display_price_per_day || 0).toLocaleString()}/day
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

        {/* ── STEP: Select Slot ─────────────────────────────────────── */}
        {step === 'select-slot' && (
          <div className="px-8 py-6 space-y-6 max-h-[60vh] overflow-y-auto custom-scrollbar">
            {loadingSlotsList && (
              <div className="flex flex-col items-center justify-center py-12 gap-3 text-slate-400">
                <Loader2 className="animate-spin text-blue-600" size={24} />
                <p className="text-xs font-bold uppercase tracking-wider">Checking available slots...</p>
              </div>
            )}

            {!loadingSlotsList && vacantSlots.length === 0 && (
              <div className="p-8 text-center space-y-5">
                <div className="w-16 h-16 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-500 mx-auto text-2xl animate-bounce">
                  ⚠️
                </div>
                <div className="space-y-2">
                  <h3 className="text-base font-black text-slate-800">All Slots Fully Booked</h3>
                  <p className="text-xs text-slate-500 leading-relaxed font-semibold">
                    We currently do not have any vacant advert slots. Every slot is actively running a sponsor campaign.
                  </p>
                  <p className="text-xs text-slate-400 font-bold leading-relaxed">
                    Please check back later, or contact us at <strong className="text-blue-600">sales@careerflow.com</strong> to get placed on the waiting list!
                  </p>
                </div>
                <button
                  onClick={handleClose}
                  className="px-6 py-3 bg-[#071275] text-white text-xs font-black uppercase tracking-widest rounded-xl hover:scale-[1.02] transition-all shadow-md"
                >
                  Close Window
                </button>
              </div>
            )}

            {!loadingSlotsList && vacantSlots.length > 0 && (
              <div className="space-y-4">
                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">
                  Choose an available vacant slot:
                </p>
                
                <div className="space-y-3">
                  {vacantSlots.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => selectSlotAndProceed(s)}
                      className="w-full text-left p-4 rounded-2xl border-2 border-slate-100 hover:border-blue-600 hover:bg-blue-50/10 shadow-sm transition-all flex items-center justify-between group"
                    >
                      <div className="space-y-1 min-w-0 flex-1 pr-4">
                        <p className="text-sm font-black text-slate-800 group-hover:text-blue-600 transition-colors">
                          {s.name}
                        </p>
                        <div className="flex flex-wrap gap-2 text-[9px] font-bold uppercase tracking-widest text-slate-400">
                          <span>Placement: <strong className="text-slate-600 font-bold">{s.placement}</strong></span>
                          <span>•</span>
                          <span>Size: <strong className="text-slate-600 font-bold">{s.dimensions}</strong></span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-black text-[#071275]">
                          {s.display_currency === 'USD' ? '$' : '₦'}{parseFloat(s.display_price_per_day || 0).toLocaleString()}
                        </p>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                          per day
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── STEP: Auth Gate ─────────────────────────────────────── */}
        {step === 'auth-gate' && (
          <div className="px-8 py-8 space-y-6">
            <div className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl border border-blue-100 space-y-3">
              <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white">
                <ImageIcon size={22} />
              </div>
              <h3 className="text-base font-black text-slate-800">Reach Thousands of Professionals</h3>
              <p className="text-xs font-medium text-slate-600 leading-relaxed">
                Place your banner or flyer in this premium slot and get seen by active job seekers and employers on CareerFlow. 
                Sign in to book this slot instantly.
              </p>
              {slot?.dimensions && (
                <div className="flex items-center gap-2 text-[10px] font-bold text-blue-700 bg-blue-100/60 px-3 py-1.5 rounded-lg w-fit">
                  <Info size={12} />
                  Recommended creative size: <strong>{slot.dimensions}</strong>
                </div>
              )}
              {slot?.display_price_per_day && (
                <div className="text-sm font-black text-slate-700">
                  From <span className="text-blue-700">{currencySymbol()}{parseFloat(slot.display_price_per_day).toLocaleString()}</span>
                  <span className="text-slate-400 font-medium"> / day</span>
                </div>
              )}
            </div>

            <p className="text-xs text-slate-500 font-semibold text-center">
              You must be signed in to book an advert slot. Both candidates and employers can advertise.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => handleGuestLogin('/login')}
                className="flex items-center justify-center gap-2 h-12 bg-[#071275] text-white font-black text-xs rounded-2xl hover:scale-[1.02] active:scale-95 transition-all shadow-lg"
              >
                <LogIn size={16} /> Sign In
              </button>
              <button
                onClick={() => handleGuestLogin('/register')}
                className="flex items-center justify-center gap-2 h-12 border-2 border-[#071275] text-[#071275] font-black text-xs rounded-2xl hover:bg-blue-50 transition-all"
              >
                <UserPlus size={16} /> Register
              </button>
            </div>
          </div>
        )}

        {/* ── STEP: Booking Form ──────────────────────────────────── */}
        {step === 'form' && (
          <form onSubmit={handleSubmit} className="px-8 py-6 space-y-5">
            {loadingSlot && (
              <div className="flex justify-center py-6">
                <Loader2 size={24} className="animate-spin text-blue-600" />
              </div>
            )}

            {!loadingSlot && !slot && (
              <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl flex items-start gap-3 text-xs text-amber-700 font-semibold">
                <AlertCircle size={16} className="shrink-0 mt-0.5 text-amber-500" />
                No advert slots are currently configured. Please contact us to set up your placement.
              </div>
            )}

            {!loadingSlot && slot && (
              <>
                {/* Slot info banner */}
                {slot.dimensions && (
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-100 px-4 py-3 rounded-2xl">
                    <div className="flex items-center gap-2">
                      <Info size={14} className="text-blue-500 shrink-0" />
                      <div>
                        <p>Required banner/flyer size: <strong className="underline text-blue-800">{slot.dimensions}</strong>.</p>
                        <p className="text-blue-600/70 font-medium">Use this exact resolution for best display quality.</p>
                      </div>
                    </div>
                    <a 
                      href="https://imageresizer.com" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 active:scale-95 shadow-sm transition-all self-start md:self-auto font-black uppercase tracking-wider text-[9px]"
                    >
                      Resize Image <ExternalLink size={10} />
                    </a>
                  </div>
                )}

                {/* Error */}
                {bookingError && (
                  <div className="p-3 bg-red-50 text-red-600 rounded-2xl text-xs font-bold border border-red-100 flex items-center gap-2">
                    <AlertCircle size={14} className="shrink-0" /> {bookingError}
                  </div>
                )}

                {/* Advert name */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Advert Name *</label>
                  <input
                    type="text"
                    required
                    value={advertName}
                    onChange={e => setAdvertName(e.target.value)}
                    placeholder="e.g. Summer Sale – Acme Corp"
                    className="w-full h-11 px-4 bg-slate-50 border-2 border-transparent focus:border-blue-200 rounded-2xl text-sm font-bold text-slate-900 placeholder:text-slate-300 outline-none transition-all"
                  />
                </div>

                {/* Creative upload */}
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
                        <p className="text-[10px] font-medium text-slate-400">PNG, JPG or GIF · Max 10MB</p>
                      </div>
                    )}
                  </button>
                </div>

                {/* Landing URL */}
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

                {/* Duration + price */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Duration (Days)</label>
                    <span className="text-sm font-black text-[#071275]">
                      {currencySymbol()}{Number(totalPrice()).toLocaleString()} total
                    </span>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex items-center gap-4">
                    <input
                      type="range" min="1" max="90" value={days}
                      onChange={e => setDays(parseInt(e.target.value))}
                      className="flex-1 accent-[#071275] h-1.5 rounded-lg cursor-pointer"
                    />
                    <input
                      type="number" min="1" max="365" value={days}
                      onChange={e => setDays(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-16 h-10 text-center bg-white border border-slate-200 rounded-xl text-sm font-black text-[#071275] focus:outline-none focus:border-blue-400 transition-all"
                    />
                  </div>
                  <div className="flex justify-between text-[9px] font-bold text-slate-300 px-1">
                    <span>1 day</span><span>30 days</span><span>60 days</span><span>90 days</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-13 py-3.5 bg-[#071275] text-white font-black text-xs uppercase tracking-widest rounded-2xl hover:scale-[1.01] active:scale-95 transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-60 disabled:pointer-events-none"
                >
                  {submitting ? <Loader2 size={18} className="animate-spin" /> : (
                    <><span>Proceed to Payment</span><ArrowRight size={16} /></>
                  )}
                </button>

                <p className="text-[10px] text-center text-slate-400 font-medium leading-relaxed">
                  After payment, our team will review your creative within 24 hours. Your paid days begin from approval.
                </p>
              </>
            )}
          </form>
        )}

        {/* ── STEP: Payment ───────────────────────────────────────── */}
        {step === 'payment' && transaction && (
          <div className="px-8 py-6 space-y-5">
            {/* Summary */}
            <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 space-y-3">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Order Summary</p>
              <div className="flex justify-between text-sm">
                <span className="font-bold text-slate-600">Advert Name</span>
                <span className="font-black text-slate-900">{advertName}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="font-bold text-slate-600">Slot</span>
                <span className="font-black text-slate-900">{slot?.name}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="font-bold text-slate-600">Duration</span>
                <span className="font-black text-slate-900">{days} Days</span>
              </div>
              <div className="flex justify-between items-baseline border-t border-slate-200 pt-3 mt-1">
                <span className="text-xs font-black text-slate-500 uppercase tracking-wider">Total</span>
                <span className="text-2xl font-black text-[#071275]">{currencySymbol()}{Number(totalPrice()).toLocaleString()}</span>
              </div>
            </div>

            {bookingError && (
              <div className="p-3 bg-red-50 text-red-600 rounded-xl text-xs font-bold border border-red-100">
                {bookingError}
              </div>
            )}

            {/* Gateway selection */}
            {gateways.length > 0 && (
              <div className="space-y-2">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Payment Gateway</p>
                <div className="space-y-2">
                  {gateways.map((gw: any) => (
                    <button
                      key={gw.identifier}
                      type="button"
                      onClick={() => setSelectedGateway(gw.identifier)}
                      className={`w-full text-left p-3.5 rounded-xl border-2 transition-all flex items-center justify-between ${
                        selectedGateway === gw.identifier
                          ? 'border-[#071275] bg-blue-50/30'
                          : 'border-slate-100 bg-white hover:border-slate-200'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-black text-slate-800">{gw.name}</p>
                        {gw.desc && <p className="text-[10px] text-slate-400 font-medium mt-0.5">{gw.desc}</p>}
                      </div>
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        selectedGateway === gw.identifier ? 'border-[#071275] bg-[#071275]' : 'border-slate-300'
                      }`}>
                        {selectedGateway === gw.identifier && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setStep('form')}
                className="flex-1 h-12 border border-slate-200 text-slate-600 font-black text-xs rounded-2xl hover:bg-slate-50 transition-all"
              >
                ← Back
              </button>
              <button
                onClick={handlePay}
                disabled={paying}
                className="flex-[2] h-12 bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-widest rounded-2xl flex items-center justify-center gap-2 transition-all shadow-lg disabled:opacity-50 disabled:pointer-events-none"
              >
                {paying ? <Loader2 size={18} className="animate-spin" /> : (
                  <><CreditCard size={16} /> Pay & Submit</>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ── STEP: Success ────────────────────────────────────────── */}
        {step === 'success' && (
          <div className="px-8 py-12 flex flex-col items-center text-center space-y-4">
            <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center animate-bounce">
              <CheckCircle2 size={40} />
            </div>
            <h3 className="text-xl font-black text-slate-900">Booking Submitted!</h3>
            <p className="text-sm text-slate-500 max-w-xs leading-relaxed font-medium">
              Your advert has been sent for review. Our team will approve and activate your creative within 24 hours. You'll receive an email confirmation.
            </p>
            <button
              onClick={handleClose}
              className="mt-2 px-8 py-3 bg-[#071275] text-white text-xs font-black rounded-2xl hover:scale-[1.02] transition-all shadow-lg"
            >
              Done
            </button>
          </div>
        )}

      </div>
    </div>,
    document.body
  );
}
