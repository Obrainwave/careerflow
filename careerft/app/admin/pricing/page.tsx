'use client';

import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  CheckCircle2, 
  XCircle, 
  Zap, 
  Briefcase, 
  CreditCard,
  Loader2,
  AlertCircle,
  Shield,
  Layers,
  Image as ImageIcon,
  DollarSign,
  Maximize2,
  ThumbsUp,
  ThumbsDown,
  Info,
  Calendar
} from 'lucide-react';
import { adminApi, apiRequest } from '@/lib/api';
import toast from 'react-hot-toast';

export default function AdminPricingPage() {
  const [activeTab, setActiveTab] = useState<'subscriptions' | 'promotions' | 'advert_slots' | 'bookings'>('subscriptions');
  const [loading, setLoading] = useState(true);

  // States
  const [plans, setPlans] = useState<any[]>([]);
  const [packages, setPackages] = useState<any[]>([]);
  const [slots, setSlots] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);

  // Drawer / Modal triggers
  const [isPlanDrawerOpen, setIsPlanDrawerOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<any | null>(null);
  
  const [isPkgDrawerOpen, setIsPkgDrawerOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState<any | null>(null);

  const [isSlotDrawerOpen, setIsSlotDrawerOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<any | null>(null);

  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<any | null>(null);
  const [rejectionNotes, setRejectionNotes] = useState('');

  // Delete modal state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteType, setDeleteType] = useState<'subscription' | 'promotion' | 'advert_slot' | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteName, setDeleteName] = useState('');

  // Form states
  const [planForm, setPlanForm] = useState({
    name: '',
    price_ngn: '0',
    price_usd: '0',
    duration_days: '30',
    is_active: true,
    is_default: false,
    sort_order: '0',
    description: '',
    max_job_posts: '5',
    max_applicants_per_job: '50',
    technical_tests: false,
    job_analytics: false,
    priority_support: false,
    instant_job_posting: false,
    tab_monitoring: false,
    snapshot_proctoring: false,
    video_proctoring: false,
    question_bank: false,
    max_question_bank: '5',
    interviewer_limit: '5',
    offer_letters: false,
    advanced_analytics: false,
    keyword_matching: false,
    ai_scoring: false,
    monthly_ai_credits: '0'
  });

  const [pkgForm, setPkgForm] = useState({
    name: '',
    price_ngn_per_day: '1000',
    price_usd_per_day: '1.50',
    description: '',
    email_blast_to_candidates: false,
    homepage_featured: true,
    advert_slot_placement: false,
    is_active: true,
    sort_order: '0'
  });

  const [slotForm, setSlotForm] = useState({
    name: '',
    placement: 'homepage_banner',
    dimensions: '728x90',
    price_ngn_per_day: '5000',
    price_usd_per_day: '7.50',
    description: '',
    is_active: true,
    is_vacant: true
  });

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'subscriptions') {
        const data = await apiRequest('/admin/pricing-plans?plan_type=subscription');
        setPlans(data || []);
      } else if (activeTab === 'promotions') {
        const data = await apiRequest('/admin/job-promotion-packages');
        setPackages(data || []);
      } else if (activeTab === 'advert_slots') {
        const data = await apiRequest('/admin/advert-slots');
        setSlots(data || []);
      } else if (activeTab === 'bookings') {
        const res = await apiRequest('/admin/advert-bookings');
        setBookings(res.data || res || []);
      }
    } catch (err) {
      console.error('Failed to load data:', err);
    } finally {
      setLoading(false);
    }
  };

  // --- Subscription Plan Handlers ---
  const handleOpenPlanDrawer = (plan: any | null = null) => {
    if (plan) {
      setEditingPlan(plan);
      const features = plan.features || {};
      setPlanForm({
        name: plan.name,
        price_ngn: plan.price_ngn?.toString() || '0',
        price_usd: plan.price_usd?.toString() || '0',
        duration_days: plan.duration_days?.toString() || '30',
        is_active: plan.is_active ?? true,
        is_default: plan.is_default ?? false,
        sort_order: plan.sort_order?.toString() || '0',
        description: plan.description || '',
        max_job_posts: (features.max_job_posts ?? '5').toString(),
        max_applicants_per_job: (features.max_applicants_per_job ?? '50').toString(),
        technical_tests: !!features.technical_tests,
        job_analytics: !!features.job_analytics,
        priority_support: !!features.priority_support,
        instant_job_posting: !!features.instant_job_posting,
        tab_monitoring: !!features.tab_monitoring,
        snapshot_proctoring: !!features.snapshot_proctoring,
        video_proctoring: !!features.video_proctoring,
        question_bank: !!features.question_bank,
        max_question_bank: (features.max_question_bank ?? '5').toString(),
        interviewer_limit: (features.interviewer_limit ?? '5').toString(),
        offer_letters: !!features.offer_letters,
        advanced_analytics: !!features.advanced_analytics,
        keyword_matching: !!features.keyword_matching,
        ai_scoring: !!features.ai_scoring,
        monthly_ai_credits: (features.monthly_ai_credits ?? '0').toString()
      });
    } else {
      setEditingPlan(null);
      setPlanForm({
        name: '',
        price_ngn: '0',
        price_usd: '0',
        duration_days: '30',
        is_active: true,
        is_default: false,
        sort_order: '0',
        description: '',
        max_job_posts: '5',
        max_applicants_per_job: '50',
        technical_tests: false,
        job_analytics: false,
        priority_support: false,
        instant_job_posting: false,
        tab_monitoring: false,
        snapshot_proctoring: false,
        video_proctoring: false,
        question_bank: false,
        max_question_bank: '5',
        interviewer_limit: '5',
        offer_letters: false,
        advanced_analytics: false,
        keyword_matching: false,
        ai_scoring: false,
        monthly_ai_credits: '0'
      });
    }
    setIsPlanDrawerOpen(true);
  };

  const handlePlanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        name: planForm.name,
        type: 'subscription',
        plan_type: 'subscription',
        price_ngn: parseFloat(planForm.price_ngn),
        price_usd: parseFloat(planForm.price_usd),
        duration_days: parseInt(planForm.duration_days),
        is_active: planForm.is_active,
        is_default: planForm.is_default,
        sort_order: parseInt(planForm.sort_order),
        description: planForm.description,
        features: {
          max_job_posts: parseInt(planForm.max_job_posts),
          max_applicants_per_job: parseInt(planForm.max_applicants_per_job),
          technical_tests: planForm.technical_tests,
          job_analytics: planForm.job_analytics,
          priority_support: planForm.priority_support,
          instant_job_posting: planForm.instant_job_posting,
          tab_monitoring: planForm.tab_monitoring,
          snapshot_proctoring: planForm.snapshot_proctoring,
          video_proctoring: planForm.video_proctoring,
          question_bank: planForm.question_bank,
          max_question_bank: parseInt(planForm.max_question_bank) || 0,
          interviewer_limit: parseInt(planForm.interviewer_limit) || 0,
          offer_letters: planForm.offer_letters,
          advanced_analytics: planForm.advanced_analytics,
          keyword_matching: planForm.keyword_matching,
          ai_scoring: planForm.ai_scoring,
          monthly_ai_credits: parseInt(planForm.monthly_ai_credits) || 0
        }
      };

      if (editingPlan) {
        await apiRequest(`/admin/pricing-plans/${editingPlan.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
      } else {
        await apiRequest('/admin/pricing-plans', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }
      setIsPlanDrawerOpen(false);
      loadData();
    } catch (err) {
      toast.error('Failed to save subscription plan');
    } finally {
      setLoading(false);
    }
  };

  const handleSetDefaultPlan = async (id: number) => {
    try {
      await apiRequest(`/admin/pricing-plans/${id}/set-default`, { method: 'POST' });
      loadData();
    } catch (err) {
      alert('Failed to mark plan as default.');
    }
  };

  const handleDeletePlan = (id: number) => {
    const item = plans.find(p => p.id === id);
    if (!item) return;
    setDeleteId(id);
    setDeleteName(item.name);
    setDeleteType('subscription');
    setIsDeleteModalOpen(true);
  };

  // --- Job Boost Packages Handlers ---
  const handleOpenPkgDrawer = (pkg: any | null = null) => {
    if (pkg) {
      setEditingPkg(pkg);
      const features = pkg.features || {};
      setPkgForm({
        name: pkg.name,
        price_ngn_per_day: pkg.price_ngn_per_day?.toString() || '1000',
        price_usd_per_day: pkg.price_usd_per_day?.toString() || '1.50',
        description: pkg.description || '',
        email_blast_to_candidates: !!features.email_blast_to_candidates,
        homepage_featured: !!features.homepage_featured,
        advert_slot_placement: !!features.advert_slot_placement,
        is_active: pkg.is_active ?? true,
        sort_order: pkg.sort_order?.toString() || '0'
      });
    } else {
      setEditingPkg(null);
      setPkgForm({
        name: '',
        price_ngn_per_day: '1000',
        price_usd_per_day: '1.50',
        description: '',
        email_blast_to_candidates: false,
        homepage_featured: true,
        advert_slot_placement: false,
        is_active: true,
        sort_order: '0'
      });
    }
    setIsPkgDrawerOpen(true);
  };

  const handlePkgSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        name: pkgForm.name,
        price_ngn_per_day: parseFloat(pkgForm.price_ngn_per_day),
        price_usd_per_day: parseFloat(pkgForm.price_usd_per_day),
        description: pkgForm.description,
        is_active: pkgForm.is_active,
        sort_order: parseInt(pkgForm.sort_order),
        features: {
          email_blast_to_candidates: pkgForm.email_blast_to_candidates,
          homepage_featured: pkgForm.homepage_featured,
          advert_slot_placement: pkgForm.advert_slot_placement
        }
      };

      if (editingPkg) {
        await apiRequest(`/admin/job-promotion-packages/${editingPkg.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
      } else {
        await apiRequest('/admin/job-promotion-packages', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }
      setIsPkgDrawerOpen(false);
      loadData();
    } catch (err) {
      alert('Failed to save boost package');
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePkg = (id: number) => {
    const item = packages.find(p => p.id === id);
    if (!item) return;
    setDeleteId(id);
    setDeleteName(item.name);
    setDeleteType('promotion');
    setIsDeleteModalOpen(true);
  };

  // --- Advert Placements Handlers ---
  const handleOpenSlotDrawer = (slot: any | null = null) => {
    if (slot) {
      setEditingSlot(slot);
      setSlotForm({
        name: slot.name,
        placement: slot.placement,
        dimensions: slot.dimensions,
        price_ngn_per_day: slot.price_ngn_per_day?.toString() || '5000',
        price_usd_per_day: slot.price_usd_per_day?.toString() || '7.50',
        description: slot.description || '',
        is_active: slot.is_active ?? true,
        is_vacant: slot.is_vacant ?? true
      });
    } else {
      setEditingSlot(null);
      setSlotForm({
        name: '',
        placement: 'homepage_banner',
        dimensions: '728x90',
        price_ngn_per_day: '5000',
        price_usd_per_day: '7.50',
        description: '',
        is_active: true,
        is_vacant: true
      });
    }
    setIsSlotDrawerOpen(true);
  };

  const handleSlotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...slotForm,
        price_ngn_per_day: parseFloat(slotForm.price_ngn_per_day),
        price_usd_per_day: parseFloat(slotForm.price_usd_per_day)
      };

      if (editingSlot) {
        await apiRequest(`/admin/advert-slots/${editingSlot.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
      } else {
        await apiRequest('/admin/advert-slots', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }
      setIsSlotDrawerOpen(false);
      loadData();
    } catch (err) {
       toast.error('Failed to save advert slot');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSlot = (id: number) => {
    const item = slots.find(s => s.id === id);
    if (!item) return;
    setDeleteId(id);
    setDeleteName(item.name);
    setDeleteType('advert_slot');
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteId || !deleteType) return;
    setLoading(true);
    try {
      if (deleteType === 'subscription') {
        await apiRequest(`/admin/pricing-plans/${deleteId}`, { method: 'DELETE' });
      } else if (deleteType === 'promotion') {
        await apiRequest(`/admin/job-promotion-packages/${deleteId}`, { method: 'DELETE' });
      } else if (deleteType === 'advert_slot') {
        await apiRequest(`/admin/advert-slots/${deleteId}`, { method: 'DELETE' });
      }
      setIsDeleteModalOpen(false);
      setDeleteId(null);
      setDeleteType(null);
      setDeleteName('');
      loadData();
    } catch (err: any) {
       toast.error(err.message || `Failed to delete ${deleteType}`);
    } finally {
      setLoading(false);
    }
  };

  // --- Creative Approvals Queue Handlers ---
  const handleApproveBooking = async (id: number) => {
    if (!confirm('Are you sure you want to approve this advert layout and go live immediately?')) return;
    setLoading(true);
    try {
      await apiRequest(`/admin/advert-bookings/${id}/approve`, { method: 'POST' });
      loadData();
    } catch (err) {      
       toast.error('Failed to approve creative.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenRejectModal = (booking: any) => {
    setSelectedBooking(booking);
    setRejectionNotes('');
    setIsRejectModalOpen(true);
  };

  const handleRejectBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectionNotes.trim()) return;
    setLoading(true);
    try {
      await apiRequest(`/admin/advert-bookings/${selectedBooking.id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ admin_notes: rejectionNotes })
      });
      setIsRejectModalOpen(false);
      loadData();
    } catch (err) {
      toast.error('Failed to reject creative.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-16">
      
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <h1 className="text-xl md:text-2xl font-black tracking-tight text-[var(--primary)] flex items-center gap-3">
            <Shield className="text-[var(--secondary)] shrink-0" size={36} />
            Platform Monetization Suite
          </h1>
          <p className="text-soft mt-2 font-medium">Configure subscription tiers, job listing promotional boosters, and vacant flyer advertising placeholders.</p>
        </div>

        {/* Global Tab actions */}
        {activeTab !== 'bookings' && (
          <button 
            onClick={() => {
              if (activeTab === 'subscriptions') handleOpenPlanDrawer();
              if (activeTab === 'promotions') handleOpenPkgDrawer();
              if (activeTab === 'advert_slots') handleOpenSlotDrawer();
            }}
            className="flex items-center justify-center gap-2 px-8 py-2 bg-[var(--secondary)] text-white rounded-xl font-black shadow-premium hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <Plus size={20} />
            {activeTab === 'subscriptions' && 'Create Plan'}
            {activeTab === 'promotions' && 'Create Boost'}
            {activeTab === 'advert_slots' && 'Create Placement'}
          </button>
        )}
      </div>

      {/* Modern Curated Tabs */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-soft/30 rounded-2xl w-max border border-soft">
        <button
          onClick={() => setActiveTab('subscriptions')}
          className={`flex items-center gap-2.5 px-6 py-2 rounded-xl text-[8px] md:text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'subscriptions' ? 'bg-white text-[var(--primary)] shadow-md' : 'text-soft hover:text-[var(--primary)]'}`}
        >
          <CreditCard size={16} />
          Subscriptions ({plans.length})
        </button>
        <button
          onClick={() => setActiveTab('promotions')}
          className={`flex items-center gap-2.5 px-6 py-2 rounded-xl text-[8px] md:text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'promotions' ? 'bg-white text-[var(--primary)] shadow-md' : 'text-soft hover:text-[var(--primary)]'}`}
        >
          <Zap size={16} />
          Job Boost Packages ({packages.length})
        </button>
        <button
          onClick={() => setActiveTab('advert_slots')}
          className={`flex items-center gap-2.5 px-6 py-2 rounded-xl text-[8px] md:text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'advert_slots' ? 'bg-white text-[var(--primary)] shadow-md' : 'text-soft hover:text-[var(--primary)]'}`}
        >
          <Layers size={16} />
          Ad Slots Placements ({slots.length})
        </button>
        <button
          onClick={() => setActiveTab('bookings')}
          className={`flex items-center gap-2.5 px-6 py-2 rounded-xl text-[8px] md:text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'bookings' ? 'bg-white text-[var(--primary)] shadow-md' : 'text-soft hover:text-[var(--primary)]'}`}
        >
          <ImageIcon size={16} />
          Creative Approval Queue
        </button>
      </div>

      {/* Loading overlay indicator */}
      {loading && (
        <div className="py-20 text-center flex flex-col items-center">
          <Loader2 className="animate-spin text-[var(--secondary)] mb-4" size={44} />
          <p className="font-bold text-soft uppercase tracking-widest text-xs">Fetching monetization entries...</p>
        </div>
      )}

      {!loading && (
        <>
          {/* TAB 1: SUBSCRIPTION PLANS */}
          {activeTab === 'subscriptions' && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {plans.length === 0 ? (
                <div className="col-span-full text-center py-16 bg-white rounded-2xl border-2 border-dashed border-soft">
                  <AlertCircle className="mx-auto text-soft mb-3" size={40} />
                  <h3 className="font-bold text-lg text-[var(--primary)]">No Subscriptions Available</h3>
                  <p className="text-soft text-sm mt-1">Please create a plan or run database seeders to begin.</p>
                </div>
              ) : (
                plans.map((plan) => (
                  <div key={plan.id} className={`p-8 bg-white rounded-[2rem] shadow-premium border-2 transition-all flex flex-col relative group ${plan.is_default ? 'border-[var(--secondary)]' : 'border-transparent'}`}>
                    {plan.is_default && (
                      <span className="absolute -top-3 left-8 px-4 py-1.5 bg-[var(--secondary)] text-white text-[9px] font-black uppercase tracking-widest rounded-full shadow-md">
                        Default Plan
                      </span>
                    )}

                    <div className="flex justify-between items-start mb-2">
                      <span className="text-[10px] font-black text-softer uppercase tracking-widest">Sort: #{plan.sort_order}</span>
                      <div className="flex gap-1.5">
                        {!plan.is_default && (
                          <button
                            onClick={() => handleSetDefaultPlan(plan.id)}
                            className="px-2.5 py-1.5 bg-soft/50 rounded-xl text-[9px] font-black uppercase tracking-wider text-soft hover:text-[var(--secondary)] transition-all"
                            title="Set Default"
                          >
                            Set Default
                          </button>
                        )}
                        <button 
                          onClick={() => handleOpenPlanDrawer(plan)}
                          className="p-2 bg-soft/50 rounded-xl text-soft hover:text-[var(--secondary)] transition-all"
                        >
                          <Edit2 size={14} />
                        </button>
                        {!plan.is_default && (
                          <button 
                            onClick={() => handleDeletePlan(plan.id)}
                            className="p-2 bg-soft/50 rounded-xl text-soft hover:text-red-500 transition-all"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>

                    <h3 className="text-2xl font-black text-[var(--primary)] mb-1">{plan.name}</h3>
                    <p className="text-xs font-bold text-soft mt-1 leading-relaxed mb-1">{plan.description}</p>

                    <div className="p-5 bg-soft/20 rounded-2xl mb-1 space-y-2">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-soft">NGN Pricing:</span>
                        <span className="text-[var(--primary)] font-black">₦{parseFloat(plan.price_ngn).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-soft">USD Pricing:</span>
                        <span className="text-[var(--primary)] font-black">${parseFloat(plan.price_usd).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-[10px] font-black uppercase tracking-wider pt-2 border-t border-gray-300">
                        <span className="text-soft">Duration:</span>
                        <span className="text-[var(--secondary)]">{plan.duration_days} Days</span>
                      </div>
                    </div>

                    {/* Features Limits */}
                    <div className="space-y-3.5 flex-1 mb-4">
                      <div className="flex justify-between items-center text-xs font-bold text-soft border-b border-gray-300 pb-2.5">
                        <span>Max Job Posts limit:</span>
                        <span className="text-[var(--primary)] font-black px-2 py-0.5 bg-soft/40 rounded-lg">{plan.features?.max_job_posts || 0}</span>
                      </div>
                      <div className="flex justify-between items-center text-xs font-bold text-soft border-b border-gray-300 pb-2.5">
                        <span>Applicants per post limit:</span>
                        <span className="text-[var(--primary)] font-black px-2 py-0.5 bg-soft/40 rounded-lg">{plan.features?.max_applicants_per_job || 0}</span>
                      </div>
                      <div className="flex justify-between items-center text-xs font-bold text-soft border-b border-gray-300 pb-2.5">
                        <span>Custom Questions limit:</span>
                        <span className="text-[var(--primary)] font-black px-2 py-0.5 bg-soft/40 rounded-lg">{plan.features?.max_question_bank || 0}</span>
                      </div>
                      <div className="flex justify-between items-center text-xs font-bold text-soft border-b border-gray-300 pb-2.5">
                        <span>Max Interviewers limit:</span>
                        <span className="text-[var(--primary)] font-black px-2 py-0.5 bg-soft/40 rounded-lg">{plan.features?.interviewer_limit || 0}</span>
                      </div>
                      <div className="flex justify-between items-center text-xs font-bold text-soft border-b border-gray-300 pb-2.5">
                        <span>AI Scoring Credits limit:</span>
                        <span className="text-[var(--primary)] font-black px-2 py-0.5 bg-soft/40 rounded-lg">{plan.features?.monthly_ai_credits || 0}</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-bold">
                        <CheckCircle2 size={16} className={plan.features?.instant_job_posting ? "text-emerald-500" : "text-soft/45"} />
                        <span className={plan.features?.instant_job_posting ? "text-soft font-bold" : "text-soft/45 line-through font-medium"}>Instant Job Posting (No Approval)</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-bold">
                        <CheckCircle2 size={16} className={plan.features?.technical_tests ? "text-emerald-500" : "text-soft/45"} />
                        <span className={plan.features?.technical_tests ? "text-soft font-bold" : "text-soft/45 line-through font-medium"}>Technical Testing Tools</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-bold">
                        <CheckCircle2 size={16} className={plan.features?.question_bank ? "text-emerald-500" : "text-soft/45"} />
                        <span className={plan.features?.question_bank ? "text-soft font-bold" : "text-soft/45 line-through font-medium"}>Custom Question Bank</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-bold">
                        <CheckCircle2 size={16} className={plan.features?.priority_support ? "text-emerald-500" : "text-soft/45"} />
                        <span className={plan.features?.priority_support ? "text-soft font-bold" : "text-soft/45 line-through font-medium"}>Priority Dedicated Support</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-bold">
                        <CheckCircle2 size={16} className={plan.features?.tab_monitoring ? "text-emerald-500" : "text-soft/45"} />
                        <span className={plan.features?.tab_monitoring ? "text-soft font-bold" : "text-soft/45 line-through font-medium"}>Tabs Monitoring</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-bold">
                        <CheckCircle2 size={16} className={plan.features?.snapshot_proctoring ? "text-emerald-500" : "text-soft/45"} />
                        <span className={plan.features?.snapshot_proctoring ? "text-soft font-bold" : "text-soft/45 line-through font-medium"}>Snapshot Proctoring</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-bold">
                        <CheckCircle2 size={16} className={plan.features?.video_proctoring ? "text-emerald-500" : "text-soft/45"} />
                        <span className={plan.features?.video_proctoring ? "text-soft font-bold" : "text-soft/45 line-through font-medium"}>Video Proctoring</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-bold">
                        <CheckCircle2 size={16} className={plan.features?.offer_letters ? "text-emerald-500" : "text-soft/45"} />
                        <span className={plan.features?.offer_letters ? "text-soft font-bold" : "text-soft/45 line-through font-medium"}>Offer Letters</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-bold">
                        <CheckCircle2 size={16} className={plan.features?.advanced_analytics ? "text-emerald-500" : "text-soft/45"} />
                        <span className={plan.features?.advanced_analytics ? "text-soft font-bold" : "text-soft/45 line-through font-medium"}>Advanced ATS Analytics Dashboard</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-bold">
                        <CheckCircle2 size={16} className={plan.features?.keyword_matching ? "text-emerald-500" : "text-soft/45"} />
                        <span className={plan.features?.keyword_matching ? "text-soft font-bold" : "text-soft/45 line-through font-medium"}>Keyword Matching</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-bold">
                        <CheckCircle2 size={16} className={plan.features?.ai_scoring ? "text-emerald-500" : "text-soft/45"} />
                        <span className={plan.features?.ai_scoring ? "text-soft font-bold" : "text-soft/45 line-through font-medium"}>AI Candidate Scoring</span>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-gray-300 flex items-center justify-between text-[10px] font-black text-softer uppercase tracking-widest">
                      <span>Status: {plan.is_active ? 'Active' : 'Hidden'}</span>
                      <span>ID: #{plan.id}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 2: JOB BOOST PACKAGES */}
          {activeTab === 'promotions' && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {packages.length === 0 ? (
                <div className="col-span-full text-center py-16 bg-white rounded-2xl border-2 border-dashed border-soft">
                  <AlertCircle className="mx-auto text-soft mb-3" size={40} />
                  <h3 className="font-bold text-lg text-[var(--primary)]">No Promotion Tiers Defined</h3>
                  <p className="text-soft text-sm mt-1">Add a package to let employers promote postings.</p>
                </div>
              ) : (
                packages.map((pkg) => (
                  <div key={pkg.id} className="p-8 bg-white rounded-[2rem] shadow-premium border border-soft hover:border-[var(--secondary)] transition-all flex flex-col group relative">
                    
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-[10px] font-black text-softer uppercase tracking-widest">Sort order: {pkg.sort_order}</span>
                      <div className="flex gap-1.5">
                        <button 
                          onClick={() => handleOpenPkgDrawer(pkg)}
                          className="p-2 bg-soft/50 rounded-xl text-soft hover:text-[var(--secondary)] transition-all"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button 
                          onClick={() => handleDeletePkg(pkg.id)}
                          className="p-2 bg-soft/50 rounded-xl text-soft hover:text-red-500 transition-all"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <h3 className="text-lg font-bold text-[var(--primary)] mb-1 flex items-center gap-2">
                      <Zap size={20} className="text-amber-500 shrink-0" />
                      {pkg.name}
                    </h3>
                    <p className="text-[11px] text-soft font-semibold leading-relaxed mb-1">{pkg.description}</p>

                    <div className="p-5 bg-soft/20 rounded-2xl mb-1 space-y-2">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-soft">NGN price / day:</span>
                        <span className="text-[var(--primary)] font-black">₦{parseFloat(pkg.price_ngn_per_day).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-soft">USD price / day:</span>
                        <span className="text-[var(--primary)] font-black">${parseFloat(pkg.price_usd_per_day).toLocaleString()}</span>
                      </div>
                    </div>

                    {/* Features checklist */}
                    <div className="space-y-3.5 flex-1 mb-8">
                      <div className="flex items-center gap-3 text-xs font-bold">
                        <CheckCircle2 size={16} className={pkg.features?.homepage_featured ? "text-emerald-500" : "text-soft/45"} />
                        <span className={pkg.features?.homepage_featured ? "text-soft font-bold" : "text-soft/45 line-through font-medium"}>Featured on search home-list</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-bold">
                        <CheckCircle2 size={16} className={pkg.features?.email_blast_to_candidates ? "text-emerald-500" : "text-soft/45"} />
                        <span className={pkg.features?.email_blast_to_candidates ? "text-soft font-bold" : "text-soft/45 line-through font-medium"}>Email candidates database campaign</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-bold">
                        <CheckCircle2 size={16} className={pkg.features?.advert_slot_placement ? "text-emerald-500" : "text-soft/45"} />
                        <span className={pkg.features?.advert_slot_placement ? "text-soft font-bold" : "text-soft/45 line-through font-medium"}>Featured inside banner ads placeholder</span>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-soft flex items-center justify-between text-[10px] font-black text-softer uppercase tracking-widest">
                      <span>Status: {pkg.is_active ? 'Active' : 'Inactive'}</span>
                      <span>ID: #{pkg.id}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 3: AD SLOTS PLACEMENTS */}
          {activeTab === 'advert_slots' && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {slots.length === 0 ? (
                <div className="col-span-full text-center py-16 bg-white rounded-2xl border-2 border-dashed border-soft">
                  <AlertCircle className="mx-auto text-soft mb-3" size={40} />
                  <h3 className="font-bold text-lg text-[var(--primary)]">No Placements Inventory</h3>
                  <p className="text-soft text-sm mt-1">Create ad slot specs to sell banner placeholders.</p>
                </div>
              ) : (
                slots.map((slot) => (
                  <div key={slot.id} className="p-8 bg-white rounded-[2rem] shadow-premium border border-soft hover:border-[var(--secondary)] transition-all flex flex-col group relative">
                    
                    <div className="flex justify-between items-start mb-3">
                      <span className="text-[9px] font-black px-2.5 py-1 bg-soft/60 rounded-lg text-soft uppercase tracking-widest">{slot.dimensions}</span>
                      <div className="flex gap-1.5">
                        <button 
                          onClick={() => handleOpenSlotDrawer(slot)}
                          className="p-2 bg-soft/50 rounded-xl text-soft hover:text-[var(--secondary)] transition-all"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button 
                          onClick={() => handleDeleteSlot(slot.id)}
                          className="p-2 bg-soft/50 rounded-xl text-soft hover:text-red-500 transition-all"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <h3 className="text-lg font-bold text-[var(--primary)] mb-1 flex items-center gap-2">
                      <Layers size={18} className="text-blue-500 shrink-0" />
                      {slot.name}
                    </h3>
                    <p className="text-xs text-soft font-medium leading-relaxed mb-1">{slot.description}</p>

                    <div className="p-5 bg-soft/20 rounded-2xl mb-3 space-y-2 flex-1">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-soft">NGN rate / day:</span>
                        <span className="text-[var(--primary)] font-black">₦{parseFloat(slot.price_ngn_per_day).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-soft">USD rate / day:</span>
                        <span className="text-[var(--primary)] font-black">${parseFloat(slot.price_usd_per_day).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-xs font-bold pt-2.5 border-t border-gray-400">
                        <span className="text-soft">Placement tag:</span>
                        <span className="text-[var(--secondary)] font-black uppercase text-[10px] tracking-wide">{slot.placement.replace('_', ' ')}</span>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-soft flex items-center justify-between text-[10px] font-black text-softer uppercase tracking-widest mt-1">
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${slot.is_vacant ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                        {slot.is_vacant ? 'Vacant' : 'Occupied'}
                      </div>
                      <span>ID: #{slot.id}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 4: AD BOOKINGS APPROVALS QUEUE */}
          {activeTab === 'bookings' && (
            <div className="space-y-6">
              {bookings.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-[3rem] border-2 border-dashed border-soft">
                  <ImageIcon className="mx-auto text-soft/50 mb-3" size={48} />
                  <h3 className="font-bold text-xl text-[var(--primary)]">Queue is Completely Clean!</h3>
                  <p className="text-soft text-sm mt-1">There are no pending banner layout submissions for review.</p>
                </div>
              ) : (
                <div className="bg-white rounded-[3rem] border border-soft shadow-premium overflow-hidden">
                  <div className="p-8 border-b border-soft">
                    <h3 className="text-xl font-black text-[var(--primary)]">Uploaded Banner Layout Review Queue</h3>
                    <p className="text-soft text-xs mt-1">Carefully verify uploaded employer flyers/banners before approving to render live.</p>
                  </div>
                  <div className="divide-y divide-soft">
                    {bookings.map((booking) => (
                      <div key={booking.id} className="p-8 flex flex-col xl:flex-row gap-8 items-start hover:bg-soft/10 transition-all">
                        
                        {/* Creative Media Preview */}
                        <div className="w-full xl:w-72 aspect-video bg-soft/30 rounded-2xl overflow-hidden border border-soft relative group flex items-center justify-center shrink-0">
                          {booking.media_file ? (
                            <>
                              <img 
                                src={booking.media_file.startsWith('http') ? booking.media_file : `http://localhost:8000${booking.media_file}`} 
                                alt="Ad Creative Creative" 
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform" 
                              />
                              <a 
                                href={booking.media_file.startsWith('http') ? booking.media_file : `http://localhost:8000${booking.media_file}`} 
                                target="_blank" rel="noreferrer"
                                className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-black uppercase tracking-wider gap-1.5"
                              >
                                <Maximize2 size={14} />
                                View Full
                              </a>
                            </>
                          ) : (
                            <ImageIcon size={32} className="text-soft" />
                          )}
                        </div>

                        {/* Booking & Ad details */}
                        <div className="flex-1 space-y-4">
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="px-3 py-1 bg-blue-50 border border-blue-100 text-blue-600 rounded-full text-[10px] font-black uppercase tracking-wider">
                              Slot: {booking.advert_slot?.name || 'Deleted Slot'}
                            </span>
                            <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                              booking.status === 'pending_review' ? 'bg-amber-50 border-amber-100 text-amber-600 animate-pulse' :
                              booking.status === 'active' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' :
                              'bg-soft border-soft text-soft'
                            }`}>
                              Status: {booking.status.replace('_', ' ')}
                            </span>
                          </div>

                          <h4 className="text-lg font-black text-[var(--primary)]">{booking.advertiser_name}</h4>
                          
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-bold text-soft pt-1">
                            <div className="space-y-1">
                              <span className="text-[10px] font-black uppercase tracking-wider text-softer">Contact Email:</span>
                              <p className="text-[var(--primary)]">{booking.advertiser_email}</p>
                            </div>
                            <div className="space-y-1">
                              <span className="text-[10px] font-black uppercase tracking-wider text-softer">Redirect Link:</span>
                              <p className="text-blue-500 hover:underline truncate max-w-xs">
                                <a href={booking.media_url} target="_blank" rel="noreferrer">{booking.media_url || 'No redirect URL provided'}</a>
                              </p>
                            </div>
                            <div className="space-y-1">
                              <span className="text-[10px] font-black uppercase tracking-wider text-softer">Campaign Duration:</span>
                              <p className="text-[var(--secondary)]">{booking.days_purchased} Days ({booking.currency_paid} {parseFloat(booking.amount_paid).toLocaleString()})</p>
                            </div>
                          </div>

                          {booking.admin_notes && (
                            <div className="p-3 bg-amber-50/50 border border-amber-100/50 rounded-xl text-xs text-amber-700 font-bold flex items-start gap-2">
                              <Info size={16} className="shrink-0 mt-0.5" />
                              <span>Admin notes: {booking.admin_notes}</span>
                            </div>
                          )}
                        </div>

                        {/* Approval actions */}
                        <div className="flex xl:flex-col gap-2.5 w-full xl:w-auto shrink-0 justify-end">
                          {booking.status === 'pending_review' && (
                            <>
                              <button 
                                onClick={() => handleApproveBooking(booking.id)}
                                className="flex-1 xl:flex-none flex items-center justify-center gap-2 px-6 h-12 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-black text-xs uppercase tracking-wider transition-all"
                              >
                                <ThumbsUp size={14} />
                                Approve Ad
                              </button>
                              <button 
                                onClick={() => handleOpenRejectModal(booking)}
                                className="flex-1 xl:flex-none flex items-center justify-center gap-2 px-6 h-12 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-xl font-black text-xs uppercase tracking-wider transition-all"
                              >
                                <ThumbsDown size={14} />
                                Reject creative
                              </button>
                            </>
                          )}
                        </div>

                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* --- DRAWERS & MODALS --- */}

      {/* 1. Subscription Plan Create/Edit Drawer */}
      {isPlanDrawerOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[var(--primary)]/30 backdrop-blur-md" onClick={() => setIsPlanDrawerOpen(false)} />
          <div className="relative w-full max-w-2xl bg-white rounded-[1.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="px-8 py-4 border-b border-soft flex items-center justify-between">
              <div>
                <h2 className="text-xl mdtext-2xl font-black text-[var(--primary)]">{editingPlan ? 'Configure Subscription Plan' : 'Create Subscription Plan'}</h2>
                <p className="text-soft text-sm mt-1">Set limit variables, technical tool accesses, and dual USD/NGN rates.</p>
              </div>
              <button onClick={() => setIsPlanDrawerOpen(false)} className="p-3 bg-soft/50 rounded-2xl text-soft hover:bg-soft transition-all">
                <XCircle size={24} />
              </button>
            </div>

            <form onSubmit={handlePlanSubmit} className="px-10 py-8 max-h-[60vh] overflow-y-auto custom-scrollbar space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest text-[var(--primary)] px-1">Plan Name</label>
                  <input 
                    type="text" required
                    value={planForm.name}
                    onChange={e => setPlanForm({...planForm, name: e.target.value})}
                    placeholder="e.g. Free Plan"
                    className="w-full h-12 px-6 rounded-xl bg-soft/50 border border-secondary/20 focus:border-secondary/50 outline-none text-sm transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest text-[var(--primary)] px-1">Duration Tiers (Days)</label>
                  <input 
                    type="number" required
                    value={planForm.duration_days}
                    onChange={e => setPlanForm({...planForm, duration_days: e.target.value})}
                    className="w-full h-12 px-6 rounded-xl bg-soft/50 border border-secondary/20 focus:border-secondary/50 outline-none text-sm transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest text-[var(--primary)] px-1">Price NGN (₦)</label>
                  <input 
                    type="number" required
                    value={planForm.price_ngn}
                    onChange={e => setPlanForm({...planForm, price_ngn: e.target.value})}
                    className="w-full h-12 px-6 rounded-xl bg-soft/50 border border-secondary/20 focus:border-secondary/50 outline-none text-sm transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest text-[var(--primary)] px-1">Price USD ($)</label>
                  <input 
                    type="number" step="0.01" required
                    value={planForm.price_usd}
                    onChange={e => setPlanForm({...planForm, price_usd: e.target.value})}
                    className="w-full h-12 px-6 rounded-xl bg-soft/50 border border-secondary/20 focus:border-secondary/50 outline-none text-sm transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest text-[var(--primary)] px-1">Sort Order</label>
                  <input 
                    type="number" required
                    value={planForm.sort_order}
                    onChange={e => setPlanForm({...planForm, sort_order: e.target.value})}
                    className="w-full h-12 px-6 rounded-xl bg-soft/50 border border-secondary/20 focus:border-secondary/50 outline-none text-sm transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest text-[var(--primary)] px-1">Description</label>
                <textarea 
                  value={planForm.description}
                  onChange={e => setPlanForm({...planForm, description: e.target.value})}
                  rows={2}
                  className="w-full p-5 rounded-xl bg-soft/50 border border-secondary/20 focus:border-secondary/50 outline-none text-sm transition-all resize-none"
                />
              </div>

              {/* Limits and Feature Accesses */}
              <div className="p-6 bg-soft/20 rounded-[2rem] space-y-6">
                <h4 className="text-xs font-black uppercase tracking-widest text-[var(--primary)] border-b border-soft pb-2">Plan Limits & Feature Enforcements</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-wider text-soft">Max Job Posts allowed</label>
                    <input 
                      type="number" required
                      value={planForm.max_job_posts}
                      onChange={e => setPlanForm({...planForm, max_job_posts: e.target.value})}
                      className="w-full h-12 px-5 rounded-xl bg-white border border-soft outline-none font-bold text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-wider text-soft">Max Applicants per post</label>
                    <input 
                      type="number" required
                      value={planForm.max_applicants_per_job}
                      onChange={e => setPlanForm({...planForm, max_applicants_per_job: e.target.value})}
                      className="w-full h-12 px-5 rounded-xl bg-white border border-soft outline-none font-bold text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-wider text-soft">Max Custom Questions</label>
                    <input 
                      type="number" required
                      value={planForm.max_question_bank}
                      onChange={e => setPlanForm({...planForm, max_question_bank: e.target.value})}
                      className="w-full h-12 px-5 rounded-xl bg-white border border-soft outline-none font-bold text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-wider text-soft">Max Interviewers</label>
                    <input 
                      type="number" required
                      value={planForm.interviewer_limit}
                      onChange={e => setPlanForm({...planForm, interviewer_limit: e.target.value})}
                      className="w-full h-12 px-5 rounded-xl bg-white border border-soft outline-none font-bold text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-4 pt-2">
                  <div className="flex items-center gap-3">
                    <input 
                      type="checkbox" id="technical_tests"
                      checked={planForm.technical_tests}
                      onChange={e => setPlanForm({...planForm, technical_tests: e.target.checked})}
                      className="w-5 h-5 accent-accent rounded"
                    />
                    <label htmlFor="technical_tests" className="text-xs font-bold text-[var(--primary)] cursor-pointer">Can use online Technical Test & ATS Tools</label>
                  </div>
                  <div className="flex items-center gap-3">
                    <input 
                      type="checkbox" id="question_bank"
                      checked={planForm.question_bank}
                      onChange={e => setPlanForm({...planForm, question_bank: e.target.checked})}
                      className="w-5 h-5 accent-accent rounded"
                    />
                    <label htmlFor="question_bank" className="text-xs font-bold text-[var(--primary)] cursor-pointer">Can create custom screening questions</label>
                  </div>
                  <div className="flex items-center gap-3">
                    <input 
                      type="checkbox" id="instant_job_posting"
                      checked={planForm.instant_job_posting}
                      onChange={e => setPlanForm({...planForm, instant_job_posting: e.target.checked})}
                      className="w-5 h-5 accent-accent rounded"
                    />
                    <label htmlFor="instant_job_posting" className="text-xs font-bold text-[var(--primary)] cursor-pointer">Instant job posting without admin approval</label>
                  </div>
                  <div className="flex items-center gap-3">
                    <input 
                      type="checkbox" id="priority_support"
                      checked={planForm.priority_support}
                      onChange={e => setPlanForm({...planForm, priority_support: e.target.checked})}
                      className="w-5 h-5 accent-accent rounded"
                    />
                    <label htmlFor="priority_support" className="text-xs font-bold text-[var(--primary)] cursor-pointer">Has priority 24/7 dedicated support</label>
                  </div>
                  <div className="flex items-center gap-3">
                    <input 
                      type="checkbox" id="tab_monitoring"
                      checked={planForm.tab_monitoring}
                      onChange={e => setPlanForm({...planForm, tab_monitoring: e.target.checked})}
                      className="w-5 h-5 accent-accent rounded"
                    />
                    <label htmlFor="tab_monitoring" className="text-xs font-bold text-[var(--primary)] cursor-pointer">Has Tabs Monitoring</label>
                  </div>
                  <div className="flex items-center gap-3">
                    <input 
                      type="checkbox" id="snapshot_proctoring"
                      checked={planForm.snapshot_proctoring}
                      onChange={e => setPlanForm({...planForm, snapshot_proctoring: e.target.checked})}
                      className="w-5 h-5 accent-accent rounded"
                    />
                    <label htmlFor="snapshot_proctoring" className="text-xs font-bold text-[var(--primary)] cursor-pointer">Has Snapshot Proctoring</label>
                  </div>
                  <div className="flex items-center gap-3">
                    <input 
                      type="checkbox" id="video_proctoring"
                      checked={planForm.video_proctoring}
                      onChange={e => setPlanForm({...planForm, video_proctoring: e.target.checked})}
                      className="w-5 h-5 accent-accent rounded"
                    />
                    <label htmlFor="video_proctoring" className="text-xs font-bold text-[var(--primary)] cursor-pointer">Has Video Proctoring</label>
                  </div>
                  <div className="flex items-center gap-3">
                    <input 
                      type="checkbox" id="offer_letters"
                      checked={planForm.offer_letters}
                      onChange={e => setPlanForm({...planForm, offer_letters: e.target.checked})}
                      className="w-5 h-5 accent-accent rounded"
                    />
                    <label htmlFor="offer_letters" className="text-xs font-bold text-[var(--primary)] cursor-pointer">Can issue Official Offer Letters</label>
                  </div>
                  <div className="flex items-center gap-3">
                    <input 
                      type="checkbox" id="advanced_analytics"
                      checked={planForm.advanced_analytics}
                      onChange={e => setPlanForm({...planForm, advanced_analytics: e.target.checked})}
                      className="w-5 h-5 accent-accent rounded"
                    />
                    <label htmlFor="advanced_analytics" className="text-xs font-bold text-[var(--primary)] cursor-pointer">Advanced ATS Analytics Dashboard</label>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <input 
                  type="checkbox" id="is_active_plan"
                  checked={planForm.is_active}
                  onChange={e => setPlanForm({...planForm, is_active: e.target.checked})}
                  className="w-5 h-5 accent-accent rounded"
                />
                <label htmlFor="is_active_plan" className="text-xs font-bold text-[var(--primary)] cursor-pointer">This plan is active and displayable on checkout panel</label>
              </div>
            </form>

            <div className="p-10 border-t border-soft bg-soft/10 flex gap-4">
              <button 
                type="button" onClick={() => setIsPlanDrawerOpen(false)}
                className="flex-1 h-12 rounded-xl font-bold text-soft border border-soft hover:bg-white transition-all"
              >
                Cancel
              </button>
              <button 
                onClick={handlePlanSubmit}
                disabled={loading}
                className="flex-[2] h-12 bg-[var(--secondary)] text-white rounded-xl font-black shadow-premium hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center"
              >
                {loading ? <Loader2 className="animate-spin" size={24} /> : editingPlan ? 'Update Plan' : 'Create Plan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Job Boost Package Create/Edit Drawer */}
      {isPkgDrawerOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[var(--primary)]/30 backdrop-blur-md" onClick={() => setIsPkgDrawerOpen(false)} />
          <div className="relative w-full max-w-2xl bg-white rounded-[1.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="px-8 py-5 border-b border-soft flex items-center justify-between">
              <div>
                <h2 className="text-xl md:text-2xl font-black text-[var(--primary)]">{editingPkg ? 'Edit Promotion Package' : 'Create Promotion Package'}</h2>
                <p className="text-xs md:text-sm font-medium mt-1">Configure daily promo boost charges and enabled candidate search triggers.</p>
              </div>
              <button onClick={() => setIsPkgDrawerOpen(false)} className="p-3 bg-soft/50 rounded-2xl text-soft hover:bg-soft transition-all">
                <XCircle size={24} />
              </button>
            </div>

            <form onSubmit={handlePkgSubmit} className="p-8 max-h-[60vh] overflow-y-auto custom-scrollbar space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest text-[var(--primary)] px-1">Package Name</label>
                  <input 
                    type="text" required
                    value={pkgForm.name}
                    onChange={e => setPkgForm({...pkgForm, name: e.target.value})}
                    placeholder="e.g. Basic Boost Plan"
                    className="w-full h-12 px-6 rounded-xl bg-soft/50 border border-secondary/10 focus:border-secondary/20 outline-none text-sm transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest text-[var(--primary)] px-1">Sort Order</label>
                  <input 
                    type="number" required
                    value={pkgForm.sort_order}
                    onChange={e => setPkgForm({...pkgForm, sort_order: e.target.value})}
                    className="w-full h-12 px-6 rounded-xl bg-soft/50 border border-secondary/10 focus:border-secondary/20 outline-none text-sm transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest text-[var(--primary)] px-1">Rate NGN / Day (₦)</label>
                  <input 
                    type="number" required
                    value={pkgForm.price_ngn_per_day}
                    onChange={e => setPkgForm({...pkgForm, price_ngn_per_day: e.target.value})}
                    className="w-full h-12 px-6 rounded-xl bg-soft/50 border border-secondary/10 focus:border-secondary/20 outline-none text-sm transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest text-[var(--primary)] px-1">Rate USD / Day ($)</label>
                  <input 
                    type="number" step="0.01" required
                    value={pkgForm.price_usd_per_day}
                    onChange={e => setPkgForm({...pkgForm, price_usd_per_day: e.target.value})}
                    className="w-full h-12 px-6 rounded-xl bg-soft/50 border border-secondary/10 focus:border-secondary/20 outline-none text-sm transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest text-[var(--primary)] px-1">Description</label>
                <textarea 
                  value={pkgForm.description}
                  onChange={e => setPkgForm({...pkgForm, description: e.target.value})}
                  rows={2}
                  className="w-full p-5 rounded-xl bg-soft/50 border border-secondary/10 focus:border-secondary/20 outline-none text-sm transition-all resize-none"
                />
              </div>

              <div className="p-6 bg-soft/20 rounded-[2rem] space-y-3">
                <h4 className="text-xs font-black uppercase tracking-widest text-[var(--primary)] border-b border-soft pb-2">Boost Feature Activations</h4>
                
                <div className="flex items-center gap-3">
                  <input 
                    type="checkbox" id="homepage_featured"
                    checked={pkgForm.homepage_featured}
                    onChange={e => setPkgForm({...pkgForm, homepage_featured: e.target.checked})}
                    className="w-5 h-5 accent-accent rounded"
                  />
                  <label htmlFor="homepage_featured" className="text-xs font-bold text-[var(--primary)] cursor-pointer">Place job at the top highlighted section of Homepage</label>
                </div>
                <div className="flex items-center gap-3">
                  <input 
                    type="checkbox" id="email_blast_to_candidates"
                    checked={pkgForm.email_blast_to_candidates}
                    onChange={e => setPkgForm({...pkgForm, email_blast_to_candidates: e.target.checked})}
                    className="w-5 h-5 accent-accent rounded"
                  />
                  <label htmlFor="email_blast_to_candidates" className="text-xs font-bold text-[var(--primary)] cursor-pointer">Trigger automated email blasts to matching candidates in DB</label>
                </div>
                <div className="flex items-center gap-3">
                  <input 
                    type="checkbox" id="advert_slot_placement"
                    checked={pkgForm.advert_slot_placement}
                    onChange={e => setPkgForm({...pkgForm, advert_slot_placement: e.target.checked})}
                    className="w-5 h-5 accent-accent rounded"
                  />
                  <label htmlFor="advert_slot_placement" className="text-xs font-bold text-[var(--primary)] cursor-pointer">Display job banner inside vacant banner ads placeholders</label>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <input 
                  type="checkbox" id="is_active_pkg"
                  checked={pkgForm.is_active}
                  onChange={e => setPkgForm({...pkgForm, is_active: e.target.checked})}
                  className="w-5 h-5 accent-accent rounded"
                />
                <label htmlFor="is_active_pkg" className="text-xs font-bold text-[var(--primary)] cursor-pointer">This booster package is active and purchaseable</label>
              </div>
            </form>

            <div className="px-8 py-6 border-t border-soft bg-soft/10 flex gap-4">
              <button 
                type="button" onClick={() => setIsPkgDrawerOpen(false)}
                className="flex-1 h-12 rounded-xl font-bold text-soft border border-soft hover:bg-white transition-all"
              >
                Cancel
              </button>
              <button 
                onClick={handlePkgSubmit}
                disabled={loading}
                className="flex-[2] h-12 bg-[var(--secondary)] text-white rounded-xl font-black shadow-premium hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center"
              >
                {loading ? <Loader2 className="animate-spin" size={24} /> : editingPkg ? 'Update Boost' : 'Create Boost'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Advert Slot Placements Spec Create/Edit Drawer */}
      {isSlotDrawerOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[var(--primary)]/30 backdrop-blur-md" onClick={() => setIsSlotDrawerOpen(false)} />
          <div className="relative w-full max-w-2xl bg-white rounded-[1.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="px-8 py-6 border-b border-soft flex items-center justify-between">
              <div>
                <h2 className="text-xl md:text-2xl font-bold text-[var(--primary)]">{editingSlot ? 'Configure Placements Slot' : 'Create Placements Slot'}</h2>
                <p className="text-[8px] md:text-[10px] font-semibold mt-1">Configure slot dimensions, rendering position, and NGN/USD day rates.</p>
              </div>
              <button onClick={() => setIsSlotDrawerOpen(false)} className="p-3 bg-soft/50 rounded-2xl text-soft hover:bg-soft transition-all">
                <XCircle size={24} />
              </button>
            </div>

            <form onSubmit={handleSlotSubmit} className="px-8 py-6 max-h-[60vh] overflow-y-auto custom-scrollbar space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest text-[var(--primary)] px-1">Placement Name</label>
                  <input 
                    type="text" required
                    value={slotForm.name}
                    onChange={e => setSlotForm({...slotForm, name: e.target.value})}
                    placeholder="e.g. Homepage Top Leaderboard"
                    className="w-full h-12 px-6 rounded-xl bg-soft/50 border border-secondary/10 focus:border-secondary/20 outline-none text-sm transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest text-[var(--primary)] px-1">Layout Position Tag</label>
                  <select 
                    value={slotForm.placement}
                    onChange={e => setSlotForm({...slotForm, placement: e.target.value})}
                    className="w-full h-12 px-6 rounded-xl bg-soft/50 border border-secondary/10 focus:border-secondary/20 outline-none text-sm transition-all appearance-none cursor-pointer"
                  >
                    <option value="homepage_banner">Homepage banner ads</option>
                    <option value="sidebar">Sidebar rectangle ads</option>
                    <option value="footer">Footer leaderboard ads</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2 col-span-1">
                  <label className="text-[11px] font-black uppercase tracking-widest text-[var(--primary)] px-1">Dimensions (px)</label>
                  <input 
                    type="text" required
                    value={slotForm.dimensions}
                    onChange={e => setSlotForm({...slotForm, dimensions: e.target.value})}
                    placeholder="e.g. 728x90"
                    className="w-full h-12 px-6 rounded-xl bg-soft/50 border border-secondary/10 focus:border-secondary/20 outline-none text-sm transition-all"
                  />
                </div>
                <div className="space-y-2 col-span-1">
                  <label className="text-[11px] font-black uppercase tracking-widest text-[var(--primary)] px-1">Price NGN / day (₦)</label>
                  <input 
                    type="number" required
                    value={slotForm.price_ngn_per_day}
                    onChange={e => setSlotForm({...slotForm, price_ngn_per_day: e.target.value})}
                    className="w-full h-12 px-6 rounded-xl bg-soft/50 border border-secondary/10 focus:border-secondary/20 outline-none text-sm transition-all"
                  />
                </div>
                <div className="space-y-2 col-span-1">
                  <label className="text-[11px] font-black uppercase tracking-widest text-[var(--primary)] px-1">Price USD / day ($)</label>
                  <input 
                    type="number" step="0.01" required
                    value={slotForm.price_usd_per_day}
                    onChange={e => setSlotForm({...slotForm, price_usd_per_day: e.target.value})}
                    className="w-full h-12 px-6 rounded-xl bg-soft/50 border border-secondary/10 focus:border-secondary/20 outline-none text-sm transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest text-[var(--primary)] px-1">Placement Spec Description</label>
                <textarea 
                  value={slotForm.description}
                  onChange={e => setSlotForm({...slotForm, description: e.target.value})}
                  rows={2}
                  className="w-full p-5 rounded-xl bg-soft/50 border border-secondary/10 focus:border-secondary/20 outline-none text-sm transition-all resize-none"
                />
              </div>

              <div className="flex items-center gap-6 p-5 bg-soft/20 rounded-xl">
                <div className="flex items-center gap-3">
                  <input 
                    type="checkbox" id="is_active_slot"
                    checked={slotForm.is_active}
                    onChange={e => setSlotForm({...slotForm, is_active: e.target.checked})}
                    className="w-5 h-5 accent-[var(--secondary)] rounded"
                  />
                  <label htmlFor="is_active_slot" className="text-xs font-bold text-[var(--primary)] cursor-pointer">Slot is active</label>
                </div>
                <div className="flex items-center gap-3">
                  <input 
                    type="checkbox" id="is_vacant"
                    checked={slotForm.is_vacant}
                    onChange={e => setSlotForm({...slotForm, is_vacant: e.target.checked})}
                    className="w-5 h-5 accent-[var(--secondary)] rounded"
                  />
                  <label htmlFor="is_vacant" className="text-xs font-bold text-[var(--primary)] cursor-pointer">Slot is vacant (Rentable)</label>
                </div>
              </div>
            </form>

            <div className="px-8 py-6 border-t border-soft bg-soft/10 flex gap-4">
              <button 
                type="button" onClick={() => setIsSlotDrawerOpen(false)}
                className="flex-1 h-12 rounded-xl font-bold text-soft border border-soft hover:bg-white transition-all"
              >
                Cancel
              </button>
              <button 
                onClick={handleSlotSubmit}
                disabled={loading}
                className="flex-[2] h-12 bg-[var(--secondary)] text-white rounded-xl font-black shadow-premium hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center"
              >
                {loading ? <Loader2 className="animate-spin" size={24} /> : editingSlot ? 'Update Slot' : 'Create Slot'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Creative Rejection notes explanation Prompt Modal */}
      {isRejectModalOpen && selectedBooking && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-md" onClick={() => setIsRejectModalOpen(false)} />
          <div className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 border-b border-soft flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-black text-[var(--primary)]">Reject Ad layout</h3>
                <p className="text-soft text-xs mt-1">Specify detailed reasons so the advertiser can revise their layout.</p>
              </div>
              <button onClick={() => setIsRejectModalOpen(false)} className="p-2.5 bg-soft/50 rounded-xl text-soft hover:bg-soft transition-all">
                <XCircle size={20} />
              </button>
            </div>

            <form onSubmit={handleRejectBookingSubmit} className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-wider text-soft block">Rejection Feedback Notes</label>
                <textarea 
                  required
                  value={rejectionNotes}
                  onChange={e => setRejectionNotes(e.target.value)}
                  placeholder="e.g. Dimensions of uploaded flyer do not match slot requirement (728x90px). Please re-upload with correct sizing."
                  rows={4}
                  className="w-full p-4 rounded-xl bg-soft/40 border border-soft outline-none font-medium text-xs resize-none"
                />
              </div>

              <div className="flex gap-3">
                <button 
                  type="button" onClick={() => setIsRejectModalOpen(false)}
                  className="flex-1 h-12 rounded-xl font-bold text-soft border border-soft hover:bg-soft/10 transition-all text-xs"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={loading || !rejectionNotes.trim()}
                  className="flex-[2] h-12 bg-red-500 hover:bg-red-600 text-white rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center"
                >
                  {loading ? <Loader2 className="animate-spin" size={18} /> : 'Confirm Rejection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Dynamic Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-md animate-in fade-in duration-200" onClick={() => setIsDeleteModalOpen(false)} />
          <div className="relative w-full max-w-md bg-white rounded-[1.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 text-center space-y-4">
              <div className="mx-auto w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center animate-pulse">
                <AlertCircle size={36} />
              </div>

              <div className="space-y-2">
                <h3 className="text-xl md:text-2xl font-black text-[var(--primary)]">Confirm Deletion</h3>
                <p className="text-soft text-xs leading-relaxed px-2">
                  Are you sure you want to permanently delete <strong className="text-[var(--primary)] font-black">"{deleteName}"</strong>? This action cannot be undone.
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="flex-1 h-10 rounded-xl font-bold text-soft border border-soft hover:bg-soft/10 transition-all text-xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  disabled={loading}
                  className="flex-[2] h-10 bg-red-500 hover:bg-red-600 text-white rounded-lg font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center shadow-lg shadow-red-500/10"
                >
                  {loading ? <Loader2 className="animate-spin" size={18} /> : 'Delete Permanently'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
