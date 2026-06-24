'use client';

import React, { useState, useEffect } from 'react';
import { 
  CreditCard, 
  Search, 
  Filter, 
  Download, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  ArrowUpRight,
  Loader2,
  Calendar,
  Plus,
  XCircle,
  Info,
  Shield,
  Zap,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { employerApi, apiRequest } from '@/lib/api';
import Link from 'next/link';

export default function BillingPage() {
  const [loading, setLoading] = useState(true);
  const [activeSubscription, setActiveSubscription] = useState<any | null>(null);
  const [currency, setCurrency] = useState<string>('NGN');
  const [gateways, setGateways] = useState<any[]>([]);
  const [usage, setUsage] = useState({
    jobs_posted: 0,
    max_jobs: 0,
    jobs_remaining: 0
  });

  const [pricingPlans, setPricingPlans] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [activePromotions, setActivePromotions] = useState<any[]>([]);
  const [meta, setMeta] = useState<any>(null);
  const [page, setPage] = useState(1);
  const [noCompanyProfile, setNoCompanyProfile] = useState(false);

  // Checkout modal states
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [checkoutPlan, setCheckoutPlan] = useState<any | null>(null);
  const [selectedGateway, setSelectedGateway] = useState<string>('paystack');
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  // Filters / Search
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);

  useEffect(() => {
    loadBillingData();
  }, [page]);

  const loadBillingData = async () => {
    setLoading(true);
    setNoCompanyProfile(false);
    try {
      // 1. Fetch active subscription details
      const subData = await apiRequest('/employer/subscription').catch(err => {
        if (err.status === 404) {
          setNoCompanyProfile(true);
        }
        throw err;
      });

      if (subData) {
        setActiveSubscription(subData.subscription);
        setCurrency(subData.currency || 'NGN');
        setGateways(subData.gateways || []);
        setUsage(subData.usage || { jobs_posted: 0, max_jobs: 0, jobs_remaining: 0 });
      }

      // 2. Fetch pricing plans list
      const plansData = await employerApi.getPricingPlans();
      setPricingPlans(plansData || []);

      // 3. Fetch transactions
      const txData = await employerApi.getTransactions(page);
      setTransactions(txData.data || txData || []);
      setMeta({
        current_page: txData.current_page,
        last_page: txData.last_page,
        total: txData.total
      });

      // 4. Fetch active promotions for the promotions panel
      try {
        const promoData = await employerApi.getActivePromotions();
        setActivePromotions(Array.isArray(promoData) ? promoData : []);
      } catch {
        setActivePromotions([]);
      }

    } catch (err) {
      console.error('Failed to load billing data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpgradeClick = (plan: any) => {
    setCheckoutPlan(plan);
    if (gateways && gateways.length > 0) {
      setSelectedGateway(gateways[0].identifier);
    } else {
      setSelectedGateway(currency === 'USD' ? 'nowpayments' : 'paystack');
    }
    setIsCheckoutModalOpen(true);
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutPlan || !selectedGateway) return;
    setCheckoutLoading(true);
    try {
      const payload = {
        pricing_plan_id: checkoutPlan.id,
        company_id: activeSubscription?.company_id || activeSubscription?.company?.id || 1,
        gateway: selectedGateway,
        page_type: 'subscription'
      };

      const res = await employerApi.initializePayment(payload);
      if (res && res.status === 'success') {
        const authorizationUrl = res.payment_data?.authorization_url || res.payment_data?.data?.authorization_url || res.payment_data?.invoice_url;
        if (authorizationUrl) {
          window.location.href = authorizationUrl;
        } else {
          alert('Upgrade initiated successfully! Re-routing...');
          setIsCheckoutModalOpen(false);
          loadBillingData();
        }
      } else {
        alert(res?.message || 'Payment initialization failed. Please try another gateway.');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to initialize payment.');
    } finally {
      setCheckoutLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case 'pending': return 'bg-amber-50 text-amber-600 border-amber-100';
      case 'failed': return 'bg-red-50 text-red-600 border-red-100';
      default: return 'bg-gray-50 text-gray-600 border-gray-100';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed': return <CheckCircle2 size={12} />;
      case 'pending': return <Clock size={12} />;
      case 'failed': return <AlertCircle size={12} />;
      default: return null;
    }
  };

  const formatPrice = (plan: any) => {
    const price = currency === 'USD' ? plan.price_usd : plan.price_ngn;
    if (parseFloat(price) === 0) return 'Free';
    return currency === 'USD' 
      ? `$${parseFloat(price).toLocaleString()}` 
      : `₦${parseFloat(price).toLocaleString()}`;
  };

  // Calculations
  const completedTxns = transactions.filter(t => t.status === 'completed');
  const spentNGN = completedTxns.filter(t => t.currency === 'NGN').reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);
  const spentUSD = completedTxns.filter(t => t.currency === 'USD').reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);

  const activePlan = activeSubscription?.pricing_plan;
  const isExpired = activeSubscription?.status === 'expired';

  const jobPercent = usage.max_jobs > 0 
    ? Math.min(100, Math.round((usage.jobs_posted / usage.max_jobs) * 100))
    : 0;

  // Filtered transactions
  const filteredTransactions = transactions.filter(txn => {
    const matchesSearch = txn.reference?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          txn.pricing_plan?.name?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = filterStatus === 'all' || txn.status.toLowerCase() === filterStatus.toLowerCase();
    
    return matchesSearch && matchesStatus;
  });

  if (noCompanyProfile) {
    return (
      <div className="py-16 text-center max-w-xl mx-auto space-y-6">
        <div className="w-20 h-20 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mx-auto shadow-md">
          <Shield size={44} />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-[var(--primary)]">Create Business Profile First</h2>
          <p className="text-soft font-medium">
            You must create your Company Profile under Settings before you can configure monetization plans, subscriptions, and promotes checkouts.
          </p>
        </div>
        <a 
          href="/company/settings" 
          className="inline-block px-8 py-3 bg-[var(--primary)] text-white font-bold rounded-xl shadow-premium hover:scale-[1.02] active:scale-[0.98] transition-all text-sm"
        >
          Go to Settings
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-[var(--primary)]">Billing & Plan Subscription</h1>
          <p className="text-soft mt-1 font-medium text-sm md:text-base">Manage your subscription quotas, geolocated pricing tiers, and direct transaction logs.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => {
              const csvContent = "data:text/csv;charset=utf-8," 
                + ["Reference,Plan,Amount,Currency,Gateway,Status,Date"]
                  .concat(transactions.map(t => `"${t.reference}","${t.pricing_plan?.name || 'N/A'}",${t.amount},"${t.currency}","${t.gateway}","${t.status}","${t.created_at}"`))
                  .join("\n");
              const encodedUri = encodeURI(csvContent);
              const link = document.createElement("a");
              link.setAttribute("href", encodedUri);
              link.setAttribute("download", `careerflow_transactions_${Date.now()}.csv`);
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
            }}
            className="flex items-center gap-2 px-6 py-2.5 bg-white border border-soft rounded-xl font-bold text-xs text-soft hover:bg-soft/30 transition-all shadow-sm"
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Total Spent */}
        <div className="px-6 pt-6 bg-white rounded-2xl shadow-premium border border-soft group hover:border-[var(--secondary)] transition-all">
          <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-[var(--secondary)] mb-4 group-hover:scale-110 transition-transform">
            <CreditCard size={22} />
          </div>
          <p className="text-[10px] font-black text-softer uppercase tracking-widest mb-1">Total Spent</p>
          <div className="space-y-0.5">
            {currency === 'USD' ? (
              <>
                <p className="text-2xl font-black text-[var(--primary)]">
                  ${spentUSD.toLocaleString()}
                </p>
                {spentNGN > 0 && (
                  <p className="text-xs font-bold text-soft">
                    ₦{spentNGN.toLocaleString()} (Local)
                  </p>
                )}
              </>
            ) : (
              <>
                <p className="text-2xl font-black text-[var(--primary)]">
                  ₦{spentNGN.toLocaleString()}
                </p>
                {spentUSD > 0 && (
                  <p className="text-xs font-bold text-soft">
                    ${spentUSD.toLocaleString()} (Crypto)
                  </p>
                )}
              </>
            )}
          </div>
        </div>
        
        {/* Job Quota Meter */}
        <div className="px-6 pt-6 bg-white rounded-2xl shadow-premium border border-soft">
          <div className="flex justify-between items-start mb-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <Zap size={22} />
            </div>
            <span className="text-[9px] font-black uppercase tracking-widest text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-md">
              Quota usage
            </span>
          </div>
          <p className="text-[10px] font-black text-softer uppercase tracking-widest mb-1">Job Postings Quota</p>
          <div className="flex justify-between items-baseline mb-2">
            <span className="text-2xl font-black text-[var(--primary)]">
              {usage.jobs_posted} <span className="text-sm text-soft font-bold">posted</span>
            </span>
            <span className="text-xs font-bold text-soft">
              of {usage.max_jobs >= 999 ? 'Unlimited' : `${usage.max_jobs} max`}
            </span>
          </div>
          {usage.max_jobs < 999 && (
            <div className="w-full bg-soft/30 h-2 rounded-full overflow-hidden">
              <div 
                className="bg-emerald-500 h-full rounded-full transition-all duration-1000"
                style={{ width: `${jobPercent}%` }}
              />
            </div>
          )}
        </div>

        {/* Renewal / Status */}
        <div className="p-6 bg-[var(--primary)] rounded-2xl shadow-premium border border-[var(--primary)] relative overflow-hidden text-white">
          <div className="absolute -top-6 -right-6 opacity-10">
            <Shield size={120} />
          </div>
          <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center text-white mb-6">
            <Calendar size={22} />
          </div>
          <p className="text-[10px] font-black text-white/60 uppercase tracking-widest mb-1">Active Plan Tier</p>
          <p className="text-2xl font-black">{activePlan?.name || 'Free Plan'}</p>
          <p className="text-[11px] font-bold text-white/70 mt-1">
            {activeSubscription?.expires_at 
              ? `Renews/Expires: ${new Date(activeSubscription.expires_at).toLocaleDateString()}` 
              : 'Lifetime Access (Never expires)'}
          </p>
        </div>
      </div>

      {/* Subscription Tiers Grid */}
      <div className="space-y-6">
        <div className="border-b border-soft pb-4">
          <h2 className="text-xl font-black text-[var(--primary)]">Select Subscription Plan</h2>
          <p className="text-xs text-soft font-semibold mt-1">Upgrade or scale your plan dynamically. Geolocation active: prices showing in <strong className="text-[var(--primary)]">{currency}</strong>.</p>
          
          <div className="mt-3.5 p-3 bg-blue-50/50 border border-blue-100 rounded-xl flex items-start gap-2.5 text-xs text-blue-700 font-semibold leading-relaxed">
            <Info size={16} className="shrink-0 text-blue-500 mt-0.5" />
            <div>
              <span>Pricing is localized based on your account's preferred currency (currently <strong>{currency}</strong>). If you want to pay using standard dollar rates via NowPayments Crypto or switches to local rates in Nigerian Naira, please go to your <a href="/company/settings" className="underline font-bold text-blue-800 hover:text-blue-900 transition-colors">Settings Page</a> to update your preference.</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {pricingPlans.map((plan) => {
            const isCurrent = activePlan?.id === plan.id;
            const features = plan.features || {};
            
            return (
              <div 
                key={plan.id} 
                className={`p-6 rounded-2xl shadow-premium bg-white border-2 flex flex-col relative ${
                  isCurrent ? 'border-[var(--secondary)]' : 'border-transparent'
                }`}
              >
                {isCurrent && (
                  <span className="absolute -top-3 left-6 px-3 py-1 bg-[var(--secondary)] text-white text-[8px] font-black uppercase tracking-widest rounded-full">
                    Current Active Plan
                  </span>
                )}

                <div className="mb-4">
                  <h3 className="text-lg font-black text-[var(--primary)]">{plan.name}</h3>
                  <p className="text-[11px] font-bold text-soft leading-relaxed mt-0.5">{plan.description}</p>
                </div>

                <div className="p-4 bg-soft/20 rounded-xl mb-6">
                  <span className="text-2xl font-black text-[var(--primary)]">
                    {formatPrice(plan)}
                  </span>
                  <span className="text-xs text-soft font-semibold"> / {plan.duration_days} Days</span>
                </div>

                {/* Features limits */}
                <div className="space-y-3.5 flex-1 mb-6">
                  <div className="flex justify-between items-center text-xs font-bold text-soft border-b border-gray-100 pb-2">
                    <span>Job Posting Cap:</span>
                    <span className="text-[var(--primary)] font-black px-2 py-0.5 bg-soft/40 rounded-lg">
                      {features.max_job_posts == -1 || features.max_job_posts >= 999999 ? 'Unlimited' : features.max_job_posts}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs font-bold text-soft border-b border-gray-100 pb-2">
                    <span>Applicants per post cap:</span>
                    <span className="text-[var(--primary)] font-black px-2 py-0.5 bg-soft/40 rounded-lg">
                      {features.max_applicants_per_job == -1 || features.max_applicants_per_job >= 999999 ? 'Unlimited' : features.max_applicants_per_job}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs font-bold text-soft border-b border-gray-100 pb-2">
                    <span>Question Bank Cap:</span>
                    <span className="text-[var(--primary)] font-black px-2 py-0.5 bg-soft/40 rounded-lg">
                      {features.max_question_bank == -1 || features.max_question_bank >= 999999 ? 'Unlimited' : features.max_question_bank}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs font-bold text-soft border-b border-gray-100 pb-2">
                    <span>Max Interviewers Cap:</span>
                    <span className="text-[var(--primary)] font-black px-2 py-0.5 bg-soft/40 rounded-lg">
                      {features.interviewer_limit == -1 || features.interviewer_limit >= 999999 ? 'Unlimited' : features.interviewer_limit}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs font-bold text-soft border-b border-gray-100 pb-2">
                    <span>AI Credits Cap:</span>
                    <span className="text-[var(--primary)] font-black px-2 py-0.5 bg-soft/40 rounded-lg">
                      {features.monthly_ai_credits == -1 || features.monthly_ai_credits >= 999999 ? 'Unlimited' : features.monthly_ai_credits}
                    </span>
                  </div>
                  
                  {[
                    { key: 'question_bank', label: 'Custom Question Bank' },
                    { key: 'technical_tests', label: 'Technical Testing Tools' },
                    { key: 'tab_monitoring', label: 'Tab Out Monitoring' },
                    { key: 'snapshot_proctoring', label: 'Photo Snapshot Proctoring' },
                    { key: 'video_proctoring', label: 'Continuous Video Proctoring' },
                    { key: 'advanced_analytics', label: 'Advanced ATS Analytics Dashboard' },
                    { key: 'priority_support', label: 'Priority 24/7 Dedicated Support' },
                    { key: 'instant_job_posting', label: 'Instant Job Posting (No Approval)' },
                    { key: 'offer_letters', label: 'Generate Offer Letters' },
                    { key: 'keyword_matching', label: 'Keyword Matching' },
                    { key: 'ai_scoring', label: 'AI Candidate Scoring' },
                  ].sort((a, b) => {
                    const aEnabled = features[a.key] ? 1 : 0;
                    const bEnabled = features[b.key] ? 1 : 0;
                    return bEnabled - aEnabled;
                  }).map((item, i) => (
                    <div key={item.key} className={`flex items-center gap-2.5 text-xs font-bold ${i === 0 ? 'pt-1' : ''}`}>
                      <CheckCircle2 size={14} className={features[item.key] ? "text-emerald-500" : "text-soft/45"} />
                      <span className={features[item.key] ? "text-soft font-bold" : "text-soft/45 line-through font-medium"}>{item.label}</span>
                    </div>
                  ))}
                </div>

                {isCurrent && parseFloat(currency === 'USD' ? plan.price_usd : plan.price_ngn) === 0 ? (
                  <button 
                    disabled 
                    className="w-full h-11 bg-soft/50 text-soft rounded-xl font-black text-xs uppercase tracking-widest cursor-not-allowed"
                  >
                    Active Tier
                  </button>
                ) : (
                  <button 
                    onClick={() => handleUpgradeClick(plan)}
                    className={`w-full h-11 rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-md ${isCurrent ? 'bg-[var(--secondary)] text-white hover:bg-[var(--secondary)]/90' : 'bg-[var(--primary)] text-white hover:scale-[1.02] active:scale-[0.98]'}`}
                  >
                    {isCurrent ? 'Extend Plan' : (parseFloat(currency === 'USD' ? plan.price_usd : plan.price_ngn) === 0 ? 'Downgrade to Free' : 'Upgrade Plan')}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Active Job Promotions Panel */}
      <div className="space-y-4">
        <div className="border-b border-soft pb-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-black text-[var(--primary)] flex items-center gap-2">
              <Sparkles size={20} className="text-secondary" />
              Active Job Promotions
            </h2>
            <p className="text-xs text-soft font-semibold mt-1">Jobs you've paid to promote across the platform. Each tier controls placement and visibility.</p>
          </div>
          <Link
            href="/company/jobs"
            className="flex items-center gap-1.5 text-xs font-black text-[var(--secondary)] hover:underline"
          >
            Manage Jobs <ArrowRight size={14} />
          </Link>
        </div>

        {activePromotions.length === 0 ? (
          <div className="p-8 rounded-2xl border-2 border-dashed border-slate-100 bg-slate-50/50 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-secondary/10 flex items-center justify-center mx-auto">
              <Sparkles size={22} className="text-secondary" />
            </div>
            <p className="text-sm font-black text-slate-600">No active promotions</p>
            <p className="text-xs text-slate-400 font-semibold">Sponsor a job to boost its visibility across the platform and attract top talent faster.</p>
            <Link
              href="/company/jobs"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-secondary hover:bg-primary text-white text-xs font-black rounded-xl transition-all shadow-sm"
            >
              <Sparkles size={13} className="fill-white" />
              Sponsor a Job
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {activePromotions.map((promo: any) => {
              const endsAt = promo.ends_at ? new Date(promo.ends_at) : null;
              const now = new Date();
              const daysLeft = endsAt ? Math.max(0, Math.ceil((endsAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))) : null;
              const isActive = promo.status === 'active' && daysLeft !== null && daysLeft > 0;
              const statusColor = isActive ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-slate-50 text-slate-400 border-slate-100';

              return (
                <div
                  key={promo.id}
                  className={`p-5 rounded-2xl border bg-white shadow-sm flex flex-col gap-4 relative overflow-hidden ${
                    isActive ? 'border-amber-200' : 'border-soft'
                  }`}
                >
                  {isActive && (
                    <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-amber-300 via-orange-400 to-amber-300" />
                  )}

                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-[9px] font-black uppercase tracking-widest text-soft mb-0.5">Package</p>
                      <p className="text-sm font-black text-[var(--primary)] truncate">
                        {promo.promotion_package?.name || 'Promotion Package'}
                      </p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider border shrink-0 ${statusColor}`}>
                      {isActive ? 'Active' : promo.status}
                    </span>
                  </div>

                  <div>
                    <p className="text-[9px] font-black uppercase tracking-widest text-soft mb-0.5">Job Posting</p>
                    <p className="text-xs font-bold text-slate-700 line-clamp-1">
                      {promo.job_posting?.title || 'Untitled Job'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-soft">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
                      <Calendar size={13} className="text-slate-300" />
                      {daysLeft !== null ? (
                        <span className={daysLeft <= 3 ? 'text-red-500 font-black' : ''}>
                          {daysLeft} day{daysLeft !== 1 ? 's' : ''} remaining
                        </span>
                      ) : 'No expiry'}
                    </div>
                    <Link
                      href="/company/jobs"
                      className="text-[10px] font-black text-amber-600 hover:text-amber-700 flex items-center gap-1 transition-colors"
                    >
                      <Sparkles size={11} className="fill-amber-500" />
                      Boost Again
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Transaction Table */}
      <div className="bg-white rounded-2xl shadow-premium border border-soft overflow-hidden">
        <div className="p-6 border-b border-soft flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-black text-[var(--primary)]">Transaction Log History</h2>
            <p className="text-xs text-soft font-semibold">Track historical upgrade checkout transactions and payments audits.</p>
          </div>
          
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-softer" size={16} />
              <input 
                type="text" 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search reference..." 
                className="pl-9 pr-4 py-2 rounded-xl border border-soft text-xs font-bold focus:outline-none focus:ring-1 focus:ring-[var(--secondary)] transition-all w-52"
              />
            </div>
            
            <div className="relative">
              <button 
                onClick={() => setIsFilterDropdownOpen(!isFilterDropdownOpen)}
                className="p-2.5 bg-soft/30 rounded-xl text-soft hover:bg-soft transition-all border border-soft"
              >
                <Filter size={16} />
              </button>
              
              {isFilterDropdownOpen && (
                <div className="absolute right-0 mt-2 w-40 bg-white border border-soft rounded-xl shadow-xl z-20 py-2 animate-in fade-in duration-200">
                  <span className="px-3.5 py-1.5 text-[9px] font-black uppercase tracking-wider text-softer block">Filter Status</span>
                  {['all', 'completed', 'pending', 'failed'].map((st) => (
                    <button
                      key={st}
                      onClick={() => {
                        setFilterStatus(st);
                        setIsFilterDropdownOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2 text-xs font-bold capitalize hover:bg-soft/40 ${
                        filterStatus === st ? 'text-[var(--secondary)]' : 'text-soft'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-soft/10">
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-softer">Reference / Date</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-softer">Purchased Plan</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-softer">Amount Charged</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-softer">Gateway</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-softer">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-300">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <Loader2 className="animate-spin text-[var(--secondary)] mx-auto mb-3" size={28} />
                    <p className="text-xs font-bold text-soft tracking-wider uppercase">Loading transactions...</p>
                  </td>
                </tr>
              ) : filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <p className="text-xs font-bold text-soft tracking-tight">No transactional records found matching filters.</p>
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((txn) => (
                  <tr key={txn.id} className="hover:bg-soft/10 transition-colors group">
                    <td className="px-6 py-5">
                      <p className="text-xs font-black text-[var(--primary)] group-hover:text-[var(--secondary)] transition-colors">{txn.reference}</p>
                      <p className="text-[9px] font-bold text-softer mt-0.5">
                        {new Date(txn.created_at).toLocaleDateString()} at {new Date(txn.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </td>
                    <td className="px-6 py-5">
                      <p className="text-xs font-bold text-[var(--primary)]">{txn.pricing_plan?.name || 'Subscription Tier'}</p>
                      <p className="text-[9px] font-semibold text-softer capitalize">{txn.metadata?.type || 'Plan Type'}</p>
                    </td>
                    <td className="px-6 py-5">
                      <p className="text-xs font-black text-[var(--primary)]">
                        {txn.currency === 'USD' ? '$' : '₦'}{parseFloat(txn.amount).toLocaleString()}
                      </p>
                    </td>
                    <td className="px-6 py-5">
                      <span className="text-[10px] font-black text-soft uppercase tracking-wider">{txn.gateway}</span>
                    </td>
                    <td className="px-6 py-5">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider border ${getStatusColor(txn.status)}`}>
                        {getStatusIcon(txn.status)}
                        {txn.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && meta && meta.last_page > 1 && (
          <div className="p-6 border-t border-soft flex items-center justify-between">
            <p className="text-[10px] font-black text-soft uppercase tracking-wider">Page {meta.current_page} of {meta.last_page}</p>
            <div className="flex gap-2">
              <button 
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
                className="px-4 py-1.5 rounded-lg border border-soft text-xs font-bold disabled:opacity-50 hover:bg-soft/20 transition-all"
              >
                Previous
              </button>
              <button 
                disabled={page === meta.last_page}
                onClick={() => setPage(p => p + 1)}
                className="px-4 py-1.5 rounded-lg border border-soft text-xs font-bold disabled:opacity-50 hover:bg-soft/20 transition-all"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* --- DRAWERS & MODALS --- */}

      {/* Dynamic Geolocation-filtered Checkout Overlay Modal */}
      {isCheckoutModalOpen && checkoutPlan && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-md animate-in fade-in duration-250" onClick={() => setIsCheckoutModalOpen(false)} />
          <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-250 border border-soft">
            <div className="px-8 py-5 border-b border-soft flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-[var(--primary)]">Upgrade to {checkoutPlan.name}</h3>
                <p className="text-xs text-soft font-semibold">Verify billing rates and checkout options based on detected geoip.</p>
              </div>
              <button onClick={() => setIsCheckoutModalOpen(false)} className="p-2 bg-soft/50 rounded-lg text-soft hover:bg-soft transition-all">
                <XCircle size={18} />
              </button>
            </div>

            <form onSubmit={handleCheckoutSubmit} className="px-8 py-4 space-y-6">
              {/* Summary card */}
              <div className="px-5 py-2 bg-soft/20 rounded-xl border border-soft space-y-2.5">
                <div className="flex justify-between items-baseline">
                  <span className="text-xs font-bold text-soft">Subscription Plan:</span>
                  <span className="text-sm font-black text-[var(--primary)]">{checkoutPlan.name}</span>
                </div>
                <div className="flex justify-between items-baseline pb-2.5 border-b border-gray-400">
                  <span className="text-xs font-bold text-soft">Billing Period:</span>
                  <span className="text-xs font-bold text-[var(--secondary)]">{checkoutPlan.duration_days} Days</span>
                </div>
                <div className="flex justify-between items-baseline pt-1">
                  <span className="text-xs font-bold text-soft">Total Due:</span>
                  <span className="text-xl font-black text-[var(--primary)]">{formatPrice(checkoutPlan)}</span>
                </div>
              </div>

              {/* Currency swap prompt banner */}
              <div className="px-4 py-2.5 bg-amber-50/50 border border-amber-100 rounded-xl flex items-start gap-2.5 text-[10px] text-amber-800 font-bold leading-relaxed">
                <Info size={14} className="shrink-0 text-amber-600 mt-0.5" />
                <span>
                  Paying in <strong>{currency}</strong>. If you want to pay with another currency or use different gateways (like USD Crypto vs NGN Local Gateways), close this modal and go to your <a href="/company/settings" className="underline text-amber-900 hover:text-amber-950">Settings Page</a> to switch.
                </span>
              </div>

              {/* Gateway selector */}
              <div className="space-y-3">
                <label className="text-[10px] font-black uppercase tracking-wider text-soft block">Available Payment Gateways</label>
                
                {gateways.length === 0 ? (
                  <div className="p-4 bg-amber-50 text-amber-700 rounded-xl text-xs font-bold flex items-center gap-2">
                    <Info size={16} />
                    <span>No active payment gateways available for {currency}.</span>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-48 overflow-y-auto custom-scrollbar">
                    {gateways.map((gate) => {
                      const isSelected = selectedGateway === gate.identifier;
                      return (
                        <div 
                          key={gate.identifier}
                          onClick={() => setSelectedGateway(gate.identifier)}
                          className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex flex-col text-left ${
                            isSelected ? 'border-[var(--secondary)] bg-blue-50/20' : 'border-soft bg-white hover:border-gray-300'
                          }`}
                        >
                          <div className="flex justify-between items-center">
                            <h4 className="text-xs font-black text-[var(--primary)]">{gate.name}</h4>
                            <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                              isSelected ? 'border-[var(--secondary)] bg-[var(--secondary)] text-white' : 'border-soft'
                            }`}>
                              {isSelected && <span className="w-1.5 h-1.5 bg-white rounded-full" />}
                            </div>
                          </div>
                          <p className="text-[10px] text-soft font-semibold leading-relaxed mt-1">{gate.desc}</p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Submit actions */}
              <div className="flex gap-3 pt-1">
                <button 
                  type="button" 
                  onClick={() => setIsCheckoutModalOpen(false)}
                  className="flex-1 h-12 rounded-xl font-bold text-soft border border-soft hover:bg-soft/10 transition-all text-xs"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={checkoutLoading || gateways.length === 0}
                  className="flex-[2] h-12 bg-[var(--primary)] hover:bg-[var(--primary)]/90 text-white rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center shadow-lg"
                >
                  {checkoutLoading ? <Loader2 className="animate-spin" size={18} /> : 'Pay & Initialize Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
