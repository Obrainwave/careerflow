'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { 
  CreditCard, 
  CheckCircle2, 
  ArrowRight, 
  ShieldCheck, 
  Zap, 
  Loader2,
  AlertCircle,
  Building2,
  Briefcase,
  Info
} from 'lucide-react';
import { employerApi } from '@/lib/api';
import { isNairaAllowed } from '@/lib/util';

function CheckoutContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [plans, setPlans] = useState<any[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<any>(null);
  const [selectedGateway, setSelectedGateway] = useState('paystack');
  const [error, setError] = useState('');

  // Automatically adjust gateway based on plan's currency and location
  useEffect(() => {
    if (selectedPlan) {
      if (selectedPlan.currency === 'USD' || !isNairaAllowed()) {
        setSelectedGateway('nowpayments');
      } else {
        setSelectedGateway('paystack');
      }
    }
  }, [selectedPlan]);

  const jobId = searchParams.get('job_id');
  const companyId = searchParams.get('company_id');

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const data = await employerApi.getPricingPlans();
      setPlans(data);
      
      // Auto-select plan from URL if present, else first plan
      const planIdFromUrl = searchParams.get('plan_id');
      if (planIdFromUrl) {
        const found = data.find((p: any) => p.id.toString() === planIdFromUrl);
        if (found) setSelectedPlan(found);
      } else if (data.length > 0) {
        setSelectedPlan(data[0]);
      }
    } catch (err) {
      setError('Failed to load pricing plans. Please refresh.');
    } finally {
      setLoading(false);
    }
  };

  const handlePay = async () => {
    if (!selectedPlan || !companyId) {
      setError('Missing selection or company context.');
      return;
    }

    setProcessing(true);
    setError('');

    try {
      const response = await employerApi.initializePayment({
        pricing_plan_id: selectedPlan.id,
        company_id: parseInt(companyId),
        job_posting_id: jobId ? parseInt(jobId) : undefined,
        gateway: selectedGateway
      });

      if (response.payment_data?.authorization_url) {
        // Redirect to Paystack/Gateway checkout
        window.location.href = response.payment_data.authorization_url;
      } else {
        throw new Error('Payment initialization failed: No redirect URL provided.');
      }
    } catch (err: any) {
      setError(err.message || 'Payment failed to initialize.');
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-soft/30">
        <Loader2 className="animate-spin text-[var(--secondary)]" size={40} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-soft/30 py-12 px-4 md:py-20">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-10">
        
        {/* Left: Plan Selection */}
        <div className="lg:col-span-2 space-y-8">
          <div>
            <h1 className="text-4xl font-black tracking-tight text-[var(--primary)] mb-2">Complete Your Purchase</h1>
            <p className="text-soft font-medium">Select a plan that works best for your hiring needs.</p>
          </div>

          {error && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-100 flex items-center gap-3 text-red-700">
              <AlertCircle size={20} />
              <p className="text-sm font-bold">{error}</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {plans.map((plan) => (
              <div 
                key={plan.id}
                onClick={() => setSelectedPlan(plan)}
                className={`p-6 rounded-[2rem] border-2 transition-all cursor-pointer relative overflow-hidden group ${
                  selectedPlan?.id === plan.id 
                    ? 'border-[var(--secondary)] bg-white shadow-premium' 
                    : 'border-transparent bg-white/50 hover:bg-white hover:shadow-xl'
                }`}
              >
                {plan.type === 'promotion' && (
                  <div className="absolute top-0 right-0 p-3 bg-amber-100 rounded-bl-2xl text-amber-600">
                    <Zap size={16} fill="currentColor" />
                  </div>
                )}
                
                <h3 className="text-xl font-black text-[var(--primary)] mb-1">{plan.name}</h3>
                <div className="flex items-baseline gap-1 mb-4">
                  <span className="text-3xl font-black text-[var(--secondary)]">{plan.currency} {plan.price}</span>
                  <span className="text-xs font-bold text-softer uppercase tracking-widest">/ one-time</span>
                </div>

                <div className="space-y-3">
                  {plan.features?.map((feature: string, idx: number) => (
                    <div key={idx} className="flex items-start gap-2">
                      <CheckCircle2 size={16} className="text-emerald-500 mt-0.5 shrink-0" />
                      <span className="text-sm font-medium text-[var(--primary)]/70">{feature}</span>
                    </div>
                  ))}
                </div>

                {selectedPlan?.id === plan.id && (
                  <div className="mt-6 flex items-center justify-center py-3 bg-[var(--secondary)]/10 text-[var(--secondary)] rounded-xl font-black text-xs uppercase tracking-widest">
                    Selected Plan
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Payment Gateway */}
          <div className="p-8 bg-white rounded-[2rem] shadow-premium border border-soft space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-soft pb-4">
              <h3 className="text-lg font-black text-[var(--primary)] flex items-center gap-2">
                <CreditCard size={20} className="text-[var(--secondary)]" />
                Choose Payment Method
              </h3>
              <span className="text-[10px] font-black uppercase tracking-widest text-[var(--secondary)] bg-blue-50 px-3 py-1 rounded-lg">
                Billing Currency: {selectedPlan?.currency || 'NGN'}
              </span>
            </div>

            {/* Currency swap prompt banner */}
            <div className="p-3 bg-amber-50/50 border border-amber-100 rounded-xl flex items-start gap-2.5 text-xs text-amber-800 font-bold leading-relaxed">
              <Info size={16} className="shrink-0 text-amber-600 mt-0.5" />
              <span>
                To pay with a different currency or use other gateways (e.g. USD Crypto via NowPayments vs local NGN rates via Paystack/Monnify), go to your <a href="/company/settings" className="underline text-amber-900 hover:text-amber-950 transition-colors">Settings Page</a> to update your preference.
              </span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              {(selectedPlan?.currency === 'USD' || !isNairaAllowed()) ? (
                <div 
                  onClick={() => setSelectedGateway('nowpayments')}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col items-center gap-2 text-center select-none md:col-span-3 ${
                    selectedGateway === 'nowpayments' 
                      ? 'border-[var(--secondary)] bg-[var(--secondary)]/5 shadow-sm' 
                      : 'border-soft bg-white hover:bg-soft/30'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
                    <span className="text-amber-600 font-black text-xs">₿</span>
                  </div>
                  <span className="font-bold text-sm text-slate-800">NowPayments (Cryptocurrency)</span>
                </div>
              ) : (
                <>
                  <div 
                    onClick={() => setSelectedGateway('paystack')}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col items-center gap-2 text-center select-none ${
                      selectedGateway === 'paystack' 
                        ? 'border-[var(--secondary)] bg-[var(--secondary)]/5 shadow-sm' 
                        : 'border-soft bg-white hover:bg-soft/30'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                      <span className="text-emerald-600 font-black text-xs">P</span>
                    </div>
                    <span className="font-bold text-sm text-slate-800">Paystack</span>
                  </div>

                  <div 
                    onClick={() => setSelectedGateway('flutterwave')}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col items-center gap-2 text-center select-none ${
                      selectedGateway === 'flutterwave' 
                        ? 'border-[var(--secondary)] bg-[var(--secondary)]/5 shadow-sm' 
                        : 'border-soft bg-white hover:bg-soft/30'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                      <span className="text-blue-600 font-black text-xs">F</span>
                    </div>
                    <span className="font-bold text-sm text-slate-800">Flutterwave</span>
                  </div>

                  <div 
                    onClick={() => setSelectedGateway('monnify')}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col items-center gap-2 text-center select-none ${
                      selectedGateway === 'monnify' 
                        ? 'border-[var(--secondary)] bg-[var(--secondary)]/5 shadow-sm' 
                        : 'border-soft bg-white hover:bg-soft/30'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                      <span className="text-purple-600 font-black text-xs">M</span>
                    </div>
                    <span className="font-bold text-sm text-slate-800">Monnify</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-1">
          <div className="sticky top-12 p-8 bg-white rounded-[2rem] shadow-premium border border-soft space-y-8">
            <h3 className="text-lg font-black text-[var(--primary)] border-b border-soft pb-4">Order Summary</h3>
            
            {selectedPlan ? (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs font-black text-softer uppercase tracking-widest mb-1">Selected Plan</p>
                    <p className="font-bold text-[var(--primary)]">{selectedPlan.name}</p>
                  </div>
                  <p className="font-black text-[var(--secondary)]">{selectedPlan.currency} {selectedPlan.price}</p>
                </div>

                {jobId && (
                  <div className="p-4 rounded-2xl bg-soft/50 flex items-start gap-3">
                    <Briefcase size={18} className="text-soft mt-0.5" />
                    <div>
                      <p className="text-[10px] font-black text-softer uppercase tracking-widest">Applying to Job</p>
                      <p className="text-xs font-bold text-[var(--primary)]">ID: #{jobId}</p>
                    </div>
                  </div>
                )}

                <div className="p-4 rounded-2xl bg-soft/50 flex items-start gap-3">
                  <Building2 size={18} className="text-soft mt-0.5" />
                  <div>
                    <p className="text-[10px] font-black text-softer uppercase tracking-widest">Hiring Entity</p>
                    <p className="text-xs font-bold text-[var(--primary)]">Company ID: #{companyId}</p>
                  </div>
                </div>

                <div className="pt-6 border-t border-soft space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-bold text-soft">Subtotal</span>
                    <span className="text-sm font-bold text-[var(--primary)]">{selectedPlan.currency} {selectedPlan.price}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-bold text-soft">VAT (0%)</span>
                    <span className="text-sm font-bold text-[var(--primary)]">0.00</span>
                  </div>
                  <div className="flex justify-between items-center pt-2">
                    <span className="text-lg font-black text-[var(--primary)]">Total</span>
                    <span className="text-2xl font-black text-[var(--secondary)]">{selectedPlan.currency} {selectedPlan.price}</span>
                  </div>
                </div>

                <button 
                  onClick={handlePay}
                  disabled={processing}
                  className="w-full h-16 bg-[var(--primary)] text-white rounded-2xl font-black shadow-premium hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 group disabled:opacity-70 disabled:scale-100"
                >
                  {processing ? (
                    <Loader2 className="animate-spin" size={24} />
                  ) : (
                    <>
                      Proceed to Secure Payment
                      <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>

                <div className="flex items-center justify-center gap-2 text-softer">
                  <ShieldCheck size={16} />
                  <span className="text-[10px] font-bold uppercase tracking-widest">Secure 256-bit SSL Payment</span>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center space-y-4">
                <Loader2 className="animate-spin text-soft mx-auto" size={32} />
                <p className="text-sm font-bold text-soft">Please select a plan...</p>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-soft/30">
        <Loader2 className="animate-spin text-[var(--secondary)]" size={40} />
      </div>
    }>
      <CheckoutContent />
    </Suspense>
  );
}
