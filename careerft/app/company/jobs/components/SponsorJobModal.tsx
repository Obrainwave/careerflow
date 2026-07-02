'use client';

import React, { useState, useEffect } from 'react';
import { 
  X, 
  Sparkles, 
  Check, 
  Calendar, 
  DollarSign, 
  CreditCard, 
  ArrowRight, 
  Loader2,
  AlertCircle
} from 'lucide-react';
import { employerApi } from '@/lib/api';
import { isNairaAllowed } from '@/lib/util';
import toast from 'react-hot-toast';

interface SponsorJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  job: any | null;
}

export default function SponsorJobModal({ isOpen, onClose, job }: SponsorJobModalProps) {
  const [loading, setLoading] = useState(true);
  const [packages, setPackages] = useState<any[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<any | null>(null);
  
  // Customization
  const [days, setDays] = useState(7);
  const [gateway, setGateway] = useState('');
  const [availableGateways, setAvailableGateways] = useState<string[]>([]);
  
  // Checkout flow
  const [isInitiating, setIsInitiating] = useState(false);
  const [step, setStep] = useState<1 | 2>(1); // Step 1: Select Package & Days, Step 2: Gateway & Pay
  const [showBoostOptions, setShowBoostOptions] = useState(false);

  useEffect(() => {
    if (isOpen && job) {
      fetchPackages();
      setShowBoostOptions(false);
      setStep(1);
    }
  }, [isOpen, job]);

  const fetchPackages = async () => {
    setLoading(true);
    try {
      const res = await employerApi.getPromotionPackages();
      setPackages(res);
      if (res && res.length > 0) {
        setSelectedPackage(res[0]);
      }
    } catch (err) {
      console.error('Failed to fetch promotion packages:', err);
      toast.error('Failed to load job sponsorship packages.');
    } finally {
      setLoading(false);
    }
  };

  const getCurrencySymbol = (currency: string) => {
    return currency === 'NGN' ? '₦' : '$';
  };

  const calculateTotal = () => {
    if (!selectedPackage) return 0;
    const price = parseFloat(selectedPackage.display_price_per_day);
    return (price * days).toFixed(2);
  };

  const handleNextStep = async () => {
    if (!selectedPackage) {
      toast.error('Please select a promotion package.');
      return;
    }
    setStep(2);
    // Autofill gateways based on currency and location
    const currency = selectedPackage.display_currency || 'NGN';
    if (currency === 'USD' || !isNairaAllowed()) {
      setAvailableGateways(['nowpayments']);
      setGateway('nowpayments');
    } else {
      setAvailableGateways(['paystack']);
      setGateway('paystack');
    }
  };

  const handlePay = async () => {
    if (!gateway) {
      toast.error('Please select a payment gateway.');
      return;
    }

    setIsInitiating(true);
    try {
      // 1. Initiate job promotion
      const initRes = await employerApi.initiatePromotion({
        job_posting_id: job.id,
        job_promotion_package_id: selectedPackage.id,
        days_purchased: days
      });

      if (initRes && initRes.success) {
        // 2. Pay for the pending transaction
        const payRes = await employerApi.payPendingTransaction({
          transaction_id: initRes.transaction.id,
          gateway: gateway
        });

        const checkoutUrl = payRes.payment_data?.authorization_url || 
                            payRes.payment_data?.checkout_url || 
                            payRes.payment_data?.invoice_url;

        if (payRes && payRes.status === 'success' && checkoutUrl) {
          toast.success('Redirecting to checkout page...');
          // Redirect to checkout link
          window.location.href = checkoutUrl;
        } else {
          toast.error(payRes?.message || 'Failed to initialize payment gateway.');
        }
      } else {
        toast.error(initRes?.error || 'Failed to initiate job sponsorship.');
      }
    } catch (err: any) {
      toast.error(err.message || 'An error occurred during payment initiation.');
    } finally {
      setIsInitiating(false);
    }
  };

  if (!isOpen || !job) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Dark Blur Overlay */}
      <div 
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div className="relative bg-white rounded-3xl border border-soft shadow-premium max-w-2xl w-full max-h-[90vh] overflow-y-auto custom-scrollbar z-10 animate-scale">
        
        {/* Header */}
        <div className="p-6 border-b border-soft flex items-center justify-between sticky top-0 bg-white z-20">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[var(--accent)] flex items-center justify-center shadow-inner">
              <Sparkles size={20} className="animate-pulse" />
            </div>
            <div>
              <h2 className="text-xl font-black text-[var(--primary)]">Sponsor Job Posting</h2>
              <p className="text-[10px] font-black text-soft uppercase tracking-wider mt-0.5">Sponsor: <span className="text-slate-900 font-bold">{job.title}</span></p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-xl text-soft hover:bg-slate-50 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {loading ? (
          <div className="p-16 flex items-center justify-center">
            <Loader2 className="animate-spin text-[var(--accent)]" size={36} />
          </div>
        ) : (
          <div className="p-6 space-y-6">
            
            {job.is_promoted && !showBoostOptions ? (
              /* Active Sponsorship Details Screen */
              <div className="space-y-6 animate-scale">
                <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 rounded-3xl p-6 relative overflow-hidden shadow-sm">
                  {/* Background Sparkles */}
                  <div className="absolute right-0 top-0 opacity-10 pointer-events-none transform translate-x-4 -translate-y-4">
                    <Sparkles size={120} className="text-amber-500 fill-amber-500" />
                  </div>
                  
                  <div className="space-y-4 relative">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-amber-500 text-white shadow-sm">
                      <Sparkles size={10} className="fill-white animate-pulse" />
                      <span>Currently Sponsored</span>
                    </div>

                    <div>
                      <h3 className="text-xl font-black text-slate-800 leading-tight">
                        {job.active_promotions?.[0]?.promotion_package?.name || 'Active Boost'}
                      </h3>
                      <p className="text-xs font-semibold text-slate-500 mt-1">
                        {job.active_promotions?.[0]?.promotion_package?.description || 'Your job posting is currently being promoted at the top of the search results.'}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                      <div className="bg-white/80 backdrop-blur-sm border border-amber-100 p-4 rounded-2xl">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Promotion Active Since</p>
                        <p className="text-sm font-black text-slate-700 mt-0.5">
                          {job.active_promotions?.[0]?.starts_at ? new Date(job.active_promotions[0].starts_at).toLocaleDateString(undefined, { dateStyle: 'medium' }) : 'N/A'}
                        </p>
                      </div>
                      <div className="bg-white/80 backdrop-blur-sm border border-amber-100 p-4 rounded-2xl">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Promotion Ends On</p>
                        <p className="text-sm font-black text-slate-700 mt-0.5">
                          {job.active_promotions?.[0]?.ends_at ? new Date(job.active_promotions[0].ends_at).toLocaleDateString(undefined, { dateStyle: 'medium' }) : 'N/A'}
                        </p>
                      </div>
                    </div>

                    {job.active_promotions?.[0]?.promotion_package?.features && (
                      <div className="space-y-2 pt-2 border-t border-amber-100">
                        <p className="text-[9px] font-black text-amber-800 uppercase tracking-wider">Included Premium Features</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {Object.entries(job.active_promotions[0].promotion_package.features).map(([key, val]) => {
                            if (!val) return null;
                            return (
                              <div key={key} className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                                <Check className="text-emerald-500 shrink-0" size={14} />
                                <span className="capitalize">{key.replace(/_/g, ' ')}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Boost again action */}
                <div className="bg-slate-50 border border-slate-100 rounded-3xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="space-y-1 text-center sm:text-left">
                    <h4 className="text-sm font-black text-slate-800">Want to extend or purchase more?</h4>
                    <p className="text-xs text-slate-500 font-semibold">Sponsor again to boost visibility and attract top talent faster.</p>
                  </div>
                  <button
                    onClick={() => {
                      setShowBoostOptions(true);
                      setStep(1);
                    }}
                    className="w-full sm:w-auto h-12 px-6 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition-all shadow-md"
                  >
                    <Sparkles size={16} className="fill-white" />
                    <span>Boost again</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Step Wizard Bar */}
                <div className="flex items-center gap-2 pb-2">
                  <div className={`flex-1 h-1.5 rounded-full transition-all ${step >= 1 ? 'bg-blue-600' : 'bg-slate-100'}`} />
                  <div className={`flex-1 h-1.5 rounded-full transition-all ${step >= 2 ? 'bg-blue-600' : 'bg-slate-100'}`} />
                </div>

                {step === 1 ? (
                  /* Step 1: Select Package and Days */
                  <div className="space-y-6">
                    <div className="space-y-3">
                      <label className="text-[10px] font-black text-soft uppercase tracking-wider">1. Select a Promotion Package</label>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {packages.map((pkg) => {
                          const isSelected = selectedPackage?.id === pkg.id;
                          const featuresList = Object.entries(pkg.features || {});
                          return (
                            <div
                              key={pkg.id}
                              onClick={() => setSelectedPackage(pkg)}
                              className={`p-5 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between h-full relative overflow-hidden group ${
                                isSelected 
                                  ? 'border-blue-600 bg-blue-50/10 shadow-md ring-1 ring-blue-600' 
                                  : 'border-soft bg-white hover:border-gray-300 hover:shadow-sm'
                              }`}
                            >
                              {isSelected && (
                                <div className="absolute top-0 right-0 bg-blue-600 text-white pl-4 pr-3 py-1 rounded-bl-xl flex items-center justify-center">
                                  <Check size={12} className="stroke-[3]" />
                                </div>
                              )}

                              <div className="space-y-3">
                                <div>
                                  <h3 className="font-black text-base text-[var(--primary)]">{pkg.name}</h3>
                                  <p className="text-xs text-soft mt-1 leading-relaxed">{pkg.description}</p>
                                </div>

                                {/* Features list */}
                                <div className="space-y-2 pt-2">
                                  {featuresList.map(([key, val]) => {
                                    if (!val) return null;
                                    return (
                                      <div key={key} className="flex items-start gap-2 text-[11px] font-medium text-slate-700">
                                        <Check className="text-emerald-500 shrink-0 mt-0.5" size={12} />
                                        <span className="capitalize">{key.replace(/_/g, ' ')}</span>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>

                              <div className="pt-5 border-t border-soft mt-4 flex items-baseline justify-between">
                                <span className="text-[10px] font-black text-soft uppercase tracking-wider">Price / Day</span>
                                <span className="text-lg font-black text-slate-900">
                                  {getCurrencySymbol(pkg.display_currency)}
                                  {pkg.display_price_per_day}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Duration select */}
                    <div className="space-y-3 pt-2">
                      <label className="text-[10px] font-black text-soft uppercase tracking-wider">2. Customize Duration (Days)</label>
                      <div className="flex items-center gap-4 bg-slate-50 border border-soft p-4 rounded-2xl">
                        <div className="flex-1 space-y-2">
                          <input 
                            type="range" 
                            min="1" 
                            max="90" 
                            value={days}
                            onChange={(e) => setDays(parseInt(e.target.value))}
                            className="w-full accent-blue-600 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
                          />
                          <div className="flex justify-between text-[10px] font-black text-soft">
                            <span>1 DAY</span>
                            <span>30 DAYS</span>
                            <span>60 DAYS</span>
                            <span>90 DAYS</span>
                          </div>
                        </div>
                        <div className="w-24 shrink-0 text-center">
                          <div className="relative">
                            <input 
                              type="number" 
                              min="1"
                              max="365"
                              value={days}
                              onChange={(e) => setDays(Math.max(1, parseInt(e.target.value) || 1))}
                              className="w-full h-11 text-center bg-white border border-soft rounded-xl text-sm font-black text-[var(--primary)] outline-none focus:border-blue-600 transition-all"
                            />
                            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-slate-50 px-1 text-[8px] font-black text-soft uppercase tracking-widest">Days</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Summary footer */}
                    <div className="bg-slate-50 border border-soft p-5 rounded-2xl flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                          <Calendar size={18} />
                        </div>
                        <div>
                          <p className="text-xs text-soft font-bold">Total Duration</p>
                          <h4 className="text-sm font-black text-[var(--primary)]">{days} Days Promotion</h4>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-soft font-bold">Grand Total</p>
                        <h3 className="text-2xl font-black text-slate-900">
                          {selectedPackage && getCurrencySymbol(selectedPackage.display_currency)}
                          {calculateTotal()}
                        </h3>
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t border-soft">
                      <button
                        onClick={onClose}
                        className="h-12 px-6 bg-slate-100 text-slate-600 font-bold rounded-xl flex items-center justify-center hover:bg-slate-200 active:scale-95 transition-all"
                      >
                        No, Thanks
                      </button>
                      <button
                        onClick={handleNextStep}
                        className="h-12 px-8 bg-[var(--primary)] text-white font-bold rounded-xl flex items-center gap-2 hover:scale-[1.02] active:scale-95 transition-all shadow-md"
                      >
                        <span>Proceed to Gateway</span>
                        <ArrowRight size={16} />
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Step 2: Gateway & Pay */
                  <div className="space-y-6 animate-fade-in">
                    
                    {/* Back button */}
                    <button
                      onClick={() => setStep(1)}
                      className="text-xs font-black text-blue-600 uppercase tracking-widest hover:underline flex items-center gap-1"
                    >
                      ← Modify Package or Duration
                    </button>

                    {/* Summary Info */}
                    <div className="p-5 border border-dashed border-soft rounded-2xl bg-slate-50/50 space-y-4">
                      <h4 className="text-[10px] font-black text-soft uppercase tracking-widest">Sponsorship Details Summary</h4>
                      <div className="grid grid-cols-2 gap-4 text-xs font-bold text-slate-700">
                        <div>
                          <p className="text-[9px] font-black text-soft uppercase tracking-wider">Selected Package</p>
                          <p className="text-sm text-[var(--primary)] font-black mt-0.5">{selectedPackage.name}</p>
                        </div>
                        <div>
                          <p className="text-[9px] font-black text-soft uppercase tracking-wider">Duration</p>
                          <p className="text-sm text-[var(--primary)] font-black mt-0.5">{days} Days</p>
                        </div>
                        <div>
                          <p className="text-[9px] font-black text-soft uppercase tracking-wider">Target Currency</p>
                          <p className="text-sm text-[var(--primary)] font-black mt-0.5">{selectedPackage.display_currency}</p>
                        </div>
                        <div>
                          <p className="text-[9px] font-black text-soft uppercase tracking-wider">Total Charge</p>
                          <p className="text-base text-slate-900 font-black mt-0.5">
                            {getCurrencySymbol(selectedPackage.display_currency)}
                            {calculateTotal()}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Gateway Selection */}
                    <div className="space-y-3">
                      <label className="text-[10px] font-black text-soft uppercase tracking-wider">Select Payment Gateway</label>
                      
                      {(selectedPackage.display_currency === 'USD' || !isNairaAllowed()) ? (
                        <div className="bg-blue-50/20 border border-blue-100 rounded-2xl p-4 flex items-start gap-3">
                          <AlertCircle className="text-blue-600 shrink-0 mt-0.5" size={16} />
                          <div>
                            <h4 className="text-xs font-black text-blue-900">USD International Payment</h4>
                            <p className="text-[11px] text-blue-700 font-medium mt-0.5 leading-relaxed">
                              Since the package currency is set to USD, this checkout will be completed securely using <strong>NowPayments</strong> via crypto. If you prefer paying in NGN via card, please close this and change your settings currency.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-blue-50/20 border border-blue-100 rounded-2xl p-4 flex items-start gap-3">
                          <AlertCircle className="text-blue-600 shrink-0 mt-0.5" size={16} />
                          <div>
                            <h4 className="text-xs font-black text-blue-900">NGN Local Payment</h4>
                            <p className="text-[11px] text-blue-700 font-medium mt-0.5 leading-relaxed">
                              Since the package currency is set to NGN, this checkout will be completed securely using <strong>Paystack</strong> via Card or Bank Transfer.
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-3 pt-2">
                        {availableGateways.map((gw) => {
                          const isChosen = gateway === gw;
                          return (
                            <div
                              key={gw}
                              onClick={() => setGateway(gw)}
                              className={`p-4 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                                isChosen 
                                  ? 'border-blue-600 bg-blue-50/10 shadow-sm ring-1 ring-blue-600' 
                                  : 'border-soft bg-white hover:border-gray-300'
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-slate-50 border border-soft flex items-center justify-center">
                                  <CreditCard size={15} className="text-slate-400" />
                                </div>
                                <span className="text-xs font-black text-slate-800 uppercase tracking-widest">{gw}</span>
                              </div>
                              {isChosen && <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center"><Check size={10} className="stroke-[3]" /></div>}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                      <button
                        onClick={onClose}
                        disabled={isInitiating}
                        className="h-12 px-6 bg-slate-100 text-slate-600 font-bold rounded-xl flex items-center justify-center hover:bg-slate-200 active:scale-95 transition-all disabled:opacity-50 disabled:pointer-events-none"
                      >
                        No, Thanks
                      </button>
                      <button
                        onClick={handlePay}
                        disabled={isInitiating}
                        className="h-12 px-8 bg-blue-600 text-white font-bold rounded-xl flex items-center gap-2 hover:scale-[1.02] active:scale-95 transition-all shadow-md disabled:opacity-50 disabled:pointer-events-none"
                      >
                        {isInitiating ? (
                          <>
                            <Loader2 className="animate-spin" size={18} />
                            Initializing secure checkout...
                          </>
                        ) : (
                          <>
                            <span>Secure Checkout</span>
                            <CreditCard size={16} />
                          </>
                        )}
                      </button>
                    </div>

                  </div>
                )}
              </>
            )}

          </div>
        )}

      </div>
    </div>
  );
}
