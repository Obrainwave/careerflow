'use client';

import React, { useState, useEffect } from 'react';
import {
  Search, Briefcase, UploadCloud, Compass, FileText,
  Sparkles, Star, ChevronRight, ArrowRight, UserPlus,
  Send, ShieldCheck, TrendingUp, Users, CheckCircle2, Bookmark,
  Loader2,
  BriefcaseBusiness,
  LayoutDashboard,
  MessageCircle
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { jobBoardApi } from '@/lib/api';
import { getImageUrl } from '@/lib/util';
import toast from 'react-hot-toast';
import { useAuth } from '@/lib/hooks/useAuth';

const PROFESSIONAL_FEATURES = [
  {
    icon: Briefcase,
    title: 'Curated Job Board',
    desc: 'Discover and apply to thousands of verified remote and local career opportunities.',
    bgColor: 'bg-blue-50 text-blue-600',
    href: '/jobs',
  },
  {
    icon: FileText,
    title: 'Career Insights Blog',
    desc: 'Level up your skills with expert negotiation tips, interview prep, and industry updates.',
    bgColor: 'bg-emerald-50 text-emerald-600',
    href: '/blog',
  },
  {
    icon: UploadCloud,
    title: 'Resume Builder',
    desc: 'Build an ATS-optimized, high-performance professional resume inside our interactive editor.',
    bgColor: 'bg-indigo-50 text-indigo-600',
    href: '/resume-builder',
  },
];

const EMPLOYER_FEATURES = [
  {
    icon: BriefcaseBusiness,
    title: 'Job Posting & Reach',
    desc: 'Publish jobs instantly and tap into our vibrant marketplace of ambition professionals.',
    bgColor: 'bg-slate-50 text-slate-600',
    href: '/register',
    employerHref: '/company/jobs/create',
  },
  {
    icon: LayoutDashboard,
    title: 'Built-in ATS',
    desc: 'Track and manage candidates through customizable hiring stages.',
    bgColor: 'bg-blue-50 text-blue-600',
    href: '/register',
    employerHref: '/company',
  },
  {
    icon: Users,
    title: 'Candidate Pipelines',
    desc: 'Collaborate with your team, evaluate candidates, and make hiring decisions fast.',
    bgColor: 'bg-indigo-50 text-indigo-600',
    href: '/register',
    employerHref: '/company/pipelines',
  },
];

const STATS = [
  { value: '85K+', label: 'Jobs Post Daily', desc: 'New job openings added hourly.' },
  { value: '81K+', label: 'Total Jobs Filled', desc: 'Successful professional placements.' },
  { value: '97%', label: 'Company Alliance', desc: 'Partnership with industry leaders.' },
];

const HERO_IMAGES = [
  {
    src: '/images/hero_woman0.png',
    alt: 'Professional woman using laptop in blue blazer',
    className: 'object-contain -scale-x-100',
  },
  // {
  //   src: '/images/hero_corporate_duo_trans.png',
  //   alt: 'Two corporate professionals smiling and holding a tablet',
  //   className: 'object-contain w-50 h-50',
  // },
  {
    src: '/images/hero_man1.png',
    alt: 'Professional young man smiling and holding a laptop',
    className: 'object-contain',
  },
  {
    src: '/images/hero_lady.png',
    alt: 'Smiling young man traveling carrying a backpack',
    className: 'object-contain',
  },
  {
    src: '/images/hero_guy.png',
    alt: 'Professional young woman smiling and holding tablet',
    className: 'object-contain -scale-x-100',
  },
];
export default function LandingPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'tech' | 'finance' | 'marketing' | 'others'>('tech');
  const [currentTestimonial, setCurrentTestimonial] = useState(0);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % HERO_IMAGES.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);
  const [testimonials, setTestimonials] = useState<any[]>([]);
  const [latestPosts, setLatestPosts] = useState<any[]>([]);
  const [groupedJobs, setGroupedJobs] = useState<{
    tech: any[];
    finance: any[];
    marketing: any[];
    others: any[];
  }>({
    tech: [],
    finance: [],
    marketing: [],
    others: [],
  });
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [destinations, setDestinations] = useState<any[]>([]);
  const [loadingDestinations, setLoadingDestinations] = useState(true);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [isSubscribing, setIsSubscribing] = useState(false);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail) return;
    setIsSubscribing(true);
    try {
      const res = await jobBoardApi.subscribeNewsletter({ email: newsletterEmail });
      toast.success(res.message || 'Successfully subscribed!');
      setNewsletterEmail('');
    } catch (error: any) {
      toast.error(error.message || 'Failed to subscribe');
    } finally {
      setIsSubscribing(false);
    }
  };

  useEffect(() => {
    jobBoardApi.getFeaturedGroupedJobs()
      .then((res) => {
        if (res && typeof res === 'object') {
          setGroupedJobs({
            tech: Array.isArray(res.tech) ? res.tech : [],
            finance: Array.isArray(res.finance) ? res.finance : [],
            marketing: Array.isArray(res.marketing) ? res.marketing : [],
            others: Array.isArray(res.others) ? res.others : [],
          });
        }
        setLoadingJobs(false);
      })
      .catch((err) => {
        console.error('Failed to fetch featured jobs:', err);
        setLoadingJobs(false);
      });

    jobBoardApi.getTestimonials()
      .then((res) => {
        if (Array.isArray(res)) {
          setTestimonials(res);
        }
      })
      .catch((err) => {
        console.error('Failed to fetch testimonials:', err);
      });

    jobBoardApi.getDestinations({ per_page: 10 })
      .then((res: any) => {
        if (res && res.data && Array.isArray(res.data.data)) {
          setDestinations(res.data.data);
        } else if (res && Array.isArray(res.data)) {
          setDestinations(res.data);
        } else if (Array.isArray(res)) {
          setDestinations(res.slice(0, 5));
        }
        setLoadingDestinations(false);
      })
      .catch((err) => {
        console.error('Failed to fetch destinations:', err);
        setLoadingDestinations(false);
      });

    jobBoardApi.getBlogPosts({ page: 1 })
      .then((res) => {
        const posts = Array.isArray(res) ? res : (res?.data ?? []);
        setLatestPosts(posts.slice(0, 10));
      })
      .catch((err) => {
        console.error('Failed to fetch blog posts:', err);
      });
  }, []);

  const formatSalary = (meta: any) => {
    if (!meta) return 'Salary not listed';
    const currencySymbols: Record<string, string> = {
      USD: '$', EUR: '€', GBP: '£', NGN: '₦', JPY: '¥', CAD: 'C$', AUD: 'A$',
    };
    const symbol = currencySymbols[meta.currency?.trim().toUpperCase()] || meta.currency || '$';
    const formatNum = (num: number) => num >= 1000 ? `${(num / 1000).toFixed(0)}k` : num.toString();
    const min = meta.min ? `${symbol}${formatNum(meta.min)}` : null;
    const max = meta.max ? `${symbol}${formatNum(meta.max)}` : null;
    const t = String(meta.period || meta.type || '').toLowerCase();
    const suffix = t.includes('hour') ? '/hr' : t.includes('month') ? '/mo' : t.includes('year') ? '/yr' : '';
    if (min && max) return `${min}–${max}${suffix}`;
    if (min) return `${min}+${suffix}`;
    if (max) return `Up to ${max}${suffix}`;
    return 'Salary not listed';
  };

  const timeAgo = (dateStr: string) => {
    if (!dateStr) return 'Just now';
    const diff = Date.now() - new Date(dateStr).getTime();
    const h = Math.floor(diff / 3600000);
    if (h < 24) return `${Math.max(1, h)}h ago`;
    const d = Math.floor(h / 24);
    return `${d}d ago`;
  };

  const activeTestimonials = testimonials;
  const validIndex = currentTestimonial < activeTestimonials.length ? currentTestimonial : 0;
  const currentItem = activeTestimonials[validIndex] || null;

  const avatarSrc = currentItem?.avatar
    ? (currentItem.avatar.startsWith('/') || currentItem.avatar.startsWith('http')
      ? currentItem.avatar
      : getImageUrl(currentItem.avatar))
    : '/images/collaboration.jpg';

  const GRADIENTS = [
    'from-blue-500 to-indigo-600',
    'from-emerald-500 to-teal-600',
    'from-purple-500 to-pink-600',
    'from-orange-500 to-amber-600',
    'from-sky-500 to-blue-600'
  ];

  const activePosts = latestPosts.map((post, idx) => ({
    id: post.id,
    slug: post.slug,
    date: post.created_at ? new Date(post.created_at).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : 'May 2026',
    category: post.category?.name || 'Career Insight',
    title: post.title,
    desc: post.excerpt || (post.content ? post.content.replace(/<[^>]*>/g, '').slice(0, 150) + '...' : 'Read our latest career insights and remote work guides.'),
    imageBg: GRADIENTS[idx % GRADIENTS.length],
    image: post.image ? getImageUrl(post.image) : null
  }));

  return (
    <div className="w-full bg-[#fcfdfe] overflow-x-hidden text-slate-800 antialiased font-sans">

      {/* ========================================================================= */}
      {/* 1. HERO SECTION */}
      {/* ========================================================================= */}
      <section className="relative w-full pb-10 md:pb-18 py-4 lg:py-2 overflow-hidden bg-gradient-to-br from-blue-50/50 via-white to-sky-50/30">

        {/* Abstract Background Accents */}
        <div className="absolute right-0 top-0 w-[550px] h-[550px] bg-blue-400/10 rounded-full blur-[100px] -z-10 pointer-events-none" />
        <div className="absolute left-[-10%] bottom-[-10%] w-[350px] h-[350px] bg-[#2563EB]/5 rounded-full blur-[80px] -z-10 pointer-events-none" />

        {/* Radial Backdrop Graphics centered behind the lady but above backgrounds for visibility */}
        <div className="hidden md:block absolute top-[52%] left-[71%] -translate-x-1/2 -translate-y-1/2 w-[280px] h-[280px] sm:w-[380px] sm:h-[380px] lg:w-[580px] lg:h-[580px] flex items-center justify-center z-10 pointer-events-none opacity-100">
          {/* Glow backdrop */}
          <div className="absolute w-[110%] h-[110%] rounded-full bg-blue-500/5 blur-3xl" />

          {/* Main spinning ring */}
          <div className="absolute w-[90%] h-[90%] rounded-full border-[2px] border-blue-400/60 animate-spin-slow shadow-[0_0_60px_rgba(59,130,246,0.25)]" />

          {/* Secondary dashed ring */}
          <div className="absolute w-[70%] h-[70%] rounded-full border border-dashed border-blue-500/40" />

          {/* Core glow */}
          <div className="absolute w-[50%] h-[50%] rounded-full bg-gradient-to-tr from-blue-500/10 to-indigo-500/10 blur-3xl" />
        </div>



        {/* Floating Sparkles Icons */}
        <div className="absolute top-[20%] left-[8%] animate-pulse text-blue-300">
          <Sparkles size={20} strokeWidth={1.5} />
        </div>
        <div className="absolute bottom-[20%] left-[38%] animate-pulse text-indigo-300">
          <Sparkles size={24} strokeWidth={1.5} />
        </div>

        <div className="max-w-[1280px] mx-auto px-3 lg:px-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">

            {/* Left Column: Heading and Form */}
            <div className="lg:col-span-6 space-y-6 text-left max-w-2xl">

              {/* Promo tag */}
              {/* Promo tag */}
              <div className="inline-flex items-center mx-4 md:mx-0 mt-4 md:mt-0 gap-2 px-4 py-2 rounded-full bg-blue-50 border border-blue-100/50 text-[#1a45d0] text-[9px] md:text-xs font-bold uppercase tracking-wider">
                <Sparkles size={14} className="fill-current" />
                <span>The #1 Hiring & Career Platform</span>
              </div>
              <h1 className="text-3xl md:text-5xl lg:text-[54px] font-black tracking-tight text-[#071275] leading-[1.12]">
                Hire <span className="text-[#1a45d0] relative">Better</span>. Grow <span className="text-[#1a45d0] relative">Faster</span>.
              </h1>

              <p className="text-sm sm:text-base text-slate-500 font-medium leading-relaxed max-w-lg">
                The recruiting platform for modern companies and ambitious professionals. Post jobs, manage candidates with our built-in ATS, discover top talent, and access career opportunities - all in one place.
              </p>

              {/* CTA Buttons Container */}
              <div className="flex flex-col sm:flex-row items-center gap-4 max-w-xl">
                <Link
                  href="/register"
                  className="w-full sm:w-auto bg-primary text-white hover:border hover:border-secondary hover:bg-secondary hover:text-white px-7 py-4 md:py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all active:scale-95 shadow-lg hover:shadow-xl shadow-blue-200 shrink-0 flex items-center justify-center gap-2 group"
                >
                  <BriefcaseBusiness size={16} className="fill-current" />
                  <span>Start Hiring Free</span>
                  <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
                </Link>
                <Link
                  href="/jobs"
                  className="w-full sm:w-auto bg-white border border-primary text-primary hover:bg-secondary hover:border-secondary hover:text-white px-6 py-4 md:py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all active:scale-95 shadow-sm hover:shadow-md shrink-0 flex items-center justify-center gap-2 group"
                >
                  <Briefcase size={16} />
                  <span>Find Jobs</span>
                  <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>

              {/* Stats row */}
              <div className="flex flex-wrap items-center gap-6 sm:gap-10 pt-2">
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-3 overflow-hidden">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className={`w-9 h-9 rounded-full ring-2 ring-white flex items-center justify-center text-[10px] font-black text-white shrink-0 ${i === 1 ? 'bg-indigo-400' : i === 2 ? 'bg-emerald-400' : 'bg-rose-400'}`}
                      >
                        {String.fromCharCode(64 + i * 3)}
                      </div>
                    ))}
                  </div>
                  <div>
                    <div className="text-sm font-black text-[#071275]">20,000+</div>
                    <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Professionals</div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <Briefcase size={16} />
                  </div>
                  <div>
                    <div className="text-sm font-black text-[#071275]">250+</div>
                    <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Active Jobs</div>
                  </div>
                </div>
              </div>

            </div>

            {/* Right Column: Hero Visual Image */}
            <div className="lg:col-span-6 flex justify-center items-center relative">

              {/* Floating Stat Card */}
              <div className="absolute top-[12%] left-[-2%] sm:left-[5%] bg-white/95 backdrop-blur-md px-5 py-4 rounded-2xl shadow-xl border border-slate-100/50 flex items-center gap-3.5 z-20 animate-bounce-slow">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 shadow-inner">
                  <LayoutDashboard size={18} className="fill-current" />
                </div>
                <div>
                  <div className="text-sm font-black text-[#071275]">ATS-Powered</div>
                  <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Hiring System</div>
                </div>
              </div>

              {/* Decorative sparkle */}
              <div className="absolute right-[5%] bottom-[12%] animate-pulse text-indigo-400 z-20">
                <Sparkles size={28} className="fill-current" />
              </div>

              {/* Image Frame */}
              <div className="hidden md:block relative w-[360px] sm:w-[520px] lg:w-[530px] aspect-[4/5] sm:aspect-[4.5/5] flex justify-center items-center transform transition-transform hover:scale-[1.03] duration-500 z-10 drop-shadow-2xl">
                {HERO_IMAGES.map((img, index) => (
                  <div
                    key={img.src}
                    className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${index === currentImageIndex ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                      }`}
                  >
                    <Image
                      src={getImageUrl(img.src)}
                      alt={img.alt}
                      priority={index === 0}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className={`${img.className} -ml-7 -mt-5`}
                    />
                  </div>
                ))}
              </div>
              <div className="relative min-h-[50px] flex justify-items-center align-center hover:scale-[1.01] duration-300 z-10">
                <div />
              </div>

            </div>

          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 2. ATS EMPLOYER SHOWCASE SECTION */}
      {/* ========================================================================= */}
      <section className="py-12 md:py-16 bg-gradient-to-r from-primary to-secondary text-white overflow-hidden relative">
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none -translate-y-1/2 translate-x-1/3" />
        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <span className="px-3 py-1.5 rounded-lg bg-white/20 backdrop-blur-md text-xs font-black text-white uppercase tracking-wider border border-white/10">
                For Employers
              </span>
              <h2 className="text-3xl md:text-5xl font-black leading-tight text-white">
                Streamline Your Hiring with Our <span className="text-blue-300">Advanced ATS</span>
              </h2>
              <p className="text-blue-100 text-lg leading-relaxed max-w-lg">
                Manage your entire candidate pipeline from one powerful dashboard. Integrate messaging, schedule interviews seamlessly, and make data-driven hiring decisions effortlessly.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                <Link href="/register" className="px-8 py-3 bg-white text-[#1a45d0] font-bold rounded-xl text-center shadow-lg hover:bg-slate-50 transition-all hover:-translate-y-0.5">
                  Start Hiring Free
                </Link>
                <Link href="/login" className="px-8 py-3 bg-secondary text-white font-bold rounded-xl text-center hover:bg-[#112d8a] transition-all">
                  Go to Dashboard
                </Link>
              </div>
            </div>

            <div className="relative hidden lg:block">
              <div className="aspect-[4/3] rounded-2xl shadow-2xl overflow-hidden border border-white/10 flex items-center justify-center relative bg-white/5">
                <Image
                  src={getImageUrl('/images/hero_marketplace.png')}
                  alt="ATS Dashboard Interface"
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* ========================================================================= */}
      {/* 4. FEATURED JOB OFFER SECTION */}
      {/* ========================================================================= */}
      <section className="py-6 md:py-8 bg-white">
        <div className="max-w-[1280px] mx-auto px-3 lg:px-4 space-y-8">

          {/* Header & Tabs */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-slate-100 pb-4">
            <div className="space-y-3 text-left">
              <span className="text-xs font-black uppercase tracking-[0.2em] text-[#1a45d0]">Featured Positions</span>
              <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#071275]">
                Featured Job Offer
              </h2>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5 p-1 bg-slate-50 border border-slate-100 rounded-2xl self-start overflow-x-auto max-w-full">
              {(['tech', 'finance', 'marketing', 'others'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap ${activeTab === tab
                    ? 'bg-[#1a45d0] text-white shadow-md shadow-blue-100'
                    : 'text-slate-400 hover:text-slate-700'
                    }`}
                >
                  {tab === 'tech' ? 'Tech' : tab === 'finance' ? 'Finance' : tab === 'marketing' ? 'Marketing' : 'Others'}
                </button>
              ))}
            </div>
          </div>
          {/* Job Grid / Horizontal Scroll Container (Live backend fetched render) */}
          <style dangerouslySetInnerHTML={{
            __html: `
            .scrollbar-hide::-webkit-scrollbar {
              display: none;
            }
            .scrollbar-hide {
              -ms-overflow-style: none;
              scrollbar-width: none;
            }
          `}} />

          {loadingJobs ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="col-span-full py-20 flex flex-col items-center justify-center gap-3">
                <Loader2 size={32} className="animate-spin text-[#1a45d0]" />
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Loading Featured Roles...</p>
              </div>
            </div>
          ) : groupedJobs[activeTab].length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="col-span-full py-16 text-center bg-slate-50/50 rounded-[32px] border border-dashed border-slate-200/60 flex flex-col items-center justify-center space-y-3">
                <div className="text-4xl">💼</div>
                <h4 className="text-sm font-black text-[#071275] uppercase tracking-wider">No Featured Jobs</h4>
                <p className="text-xs text-slate-400 font-bold">Check back soon for featured roles in this category.</p>
              </div>
            </div>
          ) : (
            <div className="flex flex-row overflow-x-auto gap-6 pb-3.5 pt-2 scrollbar-hide scroll-smooth snap-x snap-mandatory -mx-6 px-6 md:-mx-12 md:px-12 lg:-mx-16 lg:px-16">
              {groupedJobs[activeTab].map((job) => {
                const logoLetter = job.company?.name?.[0] || 'C';
                const jobLogo = job.company?.logo ? getImageUrl(job.company.logo) : null;
                const jobTags = [job.category?.name, job.type].filter(Boolean);

                return (
                  <Link
                    key={job.id}
                    href={`/jobs/${job.slug}`}
                    className="group bg-[#fcfdfe] p-6 rounded-3xl border border-slate-100 shadow-sm transition-all duration-300 hover:shadow-xl hover:-translate-y-1.5 hover:bg-white text-left flex flex-col justify-between h-[340px] w-[280px] sm:w-[310px] shrink-0 snap-start relative overflow-hidden"
                  >

                    {/* Floating Bookmark (Dummy CTA) */}
                    {user && (
                      <button
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); toast.success('Job saved successfully!'); }}
                        className="absolute top-5 right-5 text-slate-300 hover:text-[#1a45d0] transition-colors p-1.5 rounded-xl bg-slate-50/50 hover:bg-slate-50"
                      >
                        <Bookmark size={16} />
                      </button>
                    )}

                    {/* Company & Date */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        {jobLogo ? (
                          <div className="relative w-9 h-9 md:w-11 md:h-11 rounded-xl bg-white border border-slate-100 overflow-hidden flex items-center justify-center p-1.5 shadow-sm shrink-0">
                            <Image src={getImageUrl(jobLogo)} alt={job.company?.name ?? 'Company'} fill sizes="44px" unoptimized className="object-contain p-1.5" />
                          </div>
                        ) : (
                          <div className="w-9 h-9 md:w-11 md:h-11 rounded-xl bg-blue-500 text-white flex items-center justify-center font-black text-base shadow-sm shrink-0">
                            {logoLetter}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <h4 className="text-sm font-black text-[#071275] truncate">{job.company?.name ?? 'Company'}</h4>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{timeAgo(job.created_at)}</p>
                        </div>
                      </div>

                      {/* Job Title & Tags */}
                      <div className="space-y-3">
                        <h3 className="text-base md:text-xl font-black text-gray-600 leading-snug group-hover:text-[#1a45d0] transition-colors line-clamp-2">
                          {job.title}
                        </h3>

                        <div className="flex flex-wrap gap-1.5">
                          {jobTags.map((tag, i) => (
                            <span
                              key={i}
                              className="px-2.5 py-1 rounded-lg bg-slate-100/70 border border-slate-200/20 text-[10px] font-bold text-slate-500"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Details and Apply Button */}
                    <div className="border-t border-slate-100/50 pt-4 mt-1 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Avg. Salary</div>
                          <div className="text-xs font-black text-emerald-600 truncate max-w-[120px]">{formatSalary(job.salary_metadata)}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Location</div>
                          <div className="text-xs font-bold text-slate-500 truncate max-w-[120px]">{job.location ?? 'Remote'}</div>
                        </div>
                      </div>

                      <button className="w-full py-3 rounded-xl bg-blue-50 text-[#1a45d0] group-hover:bg-[#1a45d0] group-hover:text-white font-bold text-xs uppercase tracking-wider transition-all duration-300 flex items-center justify-center gap-1.5 shadow-sm group-hover:shadow-md group-hover:shadow-blue-100 active:scale-95">
                        <span>Apply Now</span>
                        <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                      </button>
                    </div>

                  </Link>
                );
              })}
            </div>
          )}

          {/* Bottom Call to Action */}
          <div className="text-center">
            <Link
              href="/jobs"
              className="inline-flex items-center justify-content-center gap-2 px-8 py-3 rounded-xl bg-primary text-white hover:bg-secondary transition-all font-bold text-xs uppercase tracking-wider shadow-lg shadow-blue-900/10 active:scale-95 group"
            >
              <span>Explore More Jobs</span>
              <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

        </div>
      </section>


      {/* ========================================================================= */}
      {/* 6. TRAVEL DESTINATIONS SECTION */}
      {/* ========================================================================= */}
      {destinations.length > 0 && (
        <section className="py-6 md:pt-12 md:pb-4 bg-slate-50 border-t border-slate-100">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 space-y-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl md:text-3xl font-black text-slate-800">
                  Career Path <span className="text-[#1a45d0]">Destinations</span>
                </h2>
                <p className="text-sm md:text-base text-slate-500 mt-2 font-medium">
                  Top remote-friendly cities for professionals.
                </p>
              </div>
              <Link
                href="/travel"
                className="hidden sm:inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white border border-slate-200 text-slate-700 text-sm font-bold rounded-xl hover:bg-slate-50 hover:text-[#1a45d0] transition-colors shadow-sm"
              >
                View All
              </Link>
            </div>

            <div className="flex flex-row overflow-x-auto gap-4 pb-2 pt-2 scrollbar-hide snap-x snap-mandatory">
              {destinations.map((dest) => (
                <Link
                  href={`/travel/${dest.slug}`}
                  key={dest.id}
                  className="group bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1.5 flex flex-col h-[360px] w-[300px] shrink-0 snap-start"
                >
                  <div className="h-40 w-full bg-slate-100 relative overflow-hidden shrink-0">
                    {dest.thumbnail ? (
                      <Image
                        src={getImageUrl(dest.thumbnail)}
                        alt={dest.name}
                        fill
                        unoptimized
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full bg-slate-200" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent z-10" />
                    <div className="absolute bottom-3 left-4 z-20 flex flex-col">
                      <span className="text-white font-black text-sm drop-shadow-md">{dest.country}</span>
                    </div>
                  </div>
                  <div className="p-5 flex flex-col justify-between flex-grow">
                    <div className="space-y-3">
                      <h3 className="text-base font-black text-slate-800 line-clamp-2 leading-snug group-hover:text-[#1a45d0] transition-colors">
                        {dest.name}
                      </h3>
                      {(dest.excerpt || dest.description) && (
                        <p className="text-sm text-slate-500 line-clamp-2 leading-relaxed">
                          {dest.excerpt || (dest.description ? dest.description.replace(/<[^>]*>?/gm, '') : '')}
                        </p>
                      )}

                    </div>
                    <div className="mt-auto pt-1 flex items-center text-sm font-bold text-[#1a45d0]" aria-label={`Read more about ${dest.name}`}>
                      <span className="border-b border-transparent group-hover:border-[#1a45d0] transition-colors">Read More</span>
                      <span className="ml-1 group-hover:translate-x-1 transition-transform duration-300">→</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            <div className="sm:hidden pt-2 flex justify-center">
              <Link
                href="/travel"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white border border-slate-200 text-slate-700 text-sm font-bold rounded-xl hover:bg-slate-50 transition-colors shadow-sm w-full"
              >
                View All Destinations
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* 2.5 EMPLOYER BENEFITS SECTION */}
      {/* ========================================================================= */}
      <section className="py-12 md:py-16 bg-white border-y border-slate-50">
        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 space-y-8">
          <div className="max-w-2xl text-left">
            <h2 className="text-3xl md:text-5xl font-black text-[#071275]">
              Hiring Doesn't Have to Be <span className="text-[#1a45d0]">Complicated</span>
            </h2>
            <p className="mt-4 text-lg text-slate-500 font-medium">
              Built for hiring teams and growing companies. From job posting to candidate selection, CareerFlow helps you manage hiring efficiently.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="flex items-start gap-4 p-6 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="mt-1 shrink-0"><CheckCircle2 className="text-green-500" size={24} /></div>
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Post jobs for free</h3>
                <p className="text-slate-500 text-sm mt-1">Get your open roles in front of thousands of active professionals immediately.</p>
              </div>
            </div>
            <div className="flex items-start gap-4 p-6 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="mt-1 shrink-0"><CheckCircle2 className="text-green-500" size={24} /></div>
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Track candidates</h3>
                <p className="text-slate-500 text-sm mt-1">Move candidates through custom hiring stages with our drag-and-drop pipeline.</p>
              </div>
            </div>
            <div className="flex items-start gap-4 p-6 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="mt-1 shrink-0"><CheckCircle2 className="text-green-500" size={24} /></div>
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Collaborate with team</h3>
                <p className="text-slate-500 text-sm mt-1">Leave internal notes, scorecards, and feedback directly on applicant profiles.</p>
              </div>
            </div>
            <div className="flex items-start gap-4 p-6 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="mt-1 shrink-0"><CheckCircle2 className="text-green-500" size={24} /></div>
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Assess applicants</h3>
                <p className="text-slate-500 text-sm mt-1">Quickly view resumes, portfolios, and answers to screening questions.</p>
              </div>
            </div>
            <div className="flex items-start gap-4 p-6 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="mt-1 shrink-0"><CheckCircle2 className="text-green-500" size={24} /></div>
              <div>
                <h3 className="font-bold text-slate-800 text-lg">One dashboard</h3>
                <p className="text-slate-500 text-sm mt-1">Manage all your active job postings and candidate communications in one place.</p>
              </div>
            </div>
            <div className="flex items-start gap-4 p-6 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="mt-1 shrink-0"><CheckCircle2 className="text-green-500" size={24} /></div>
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Custom offer letters</h3>
                <p className="text-slate-500 text-sm mt-1">Create rich, printable, and customizable offer letter cards to secure top talent.</p>
              </div>
            </div>
          </div>

          <div className="flex justify-center">
            <Link href="/register" className="inline-flex items-center gap-2 px-8 py-3 bg-[#1a45d0] text-white font-bold rounded-xl hover:bg-[#1436a3] transition-colors shadow-lg shadow-blue-200">
              <BriefcaseBusiness size={20} />
              Start Hiring Free
            </Link>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. CORE FEATURES SECTION */}
      {/* ========================================================================= */}
      <section className="py-8 md:py-12 bg-white border-y border-slate-50">
        <div className="max-w-[1280px] mx-auto px-3 lg:px-4 space-y-12">

          {/* Header */}
          <div className="space-y-4 max-w-2xl mx-auto text-center">
            <span className="text-xs font-black uppercase tracking-[0.2em] text-[#1a45d0]">Core Features</span>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#071275]">
              Everything Employers and Professionals Need in One Platform
            </h2>
            <div className="w-12 h-1 bg-[#1a45d0] mx-auto rounded-full" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">

            {/* For Professionals */}
            <div className="space-y-6">
              <h3 className="text-xl font-black text-slate-800 border-b border-slate-100 pb-3">For Professionals</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 !text-right">
                {PROFESSIONAL_FEATURES.map((step, idx) => {
                  const Icon = step.icon;
                  return (
                    <Link
                      key={idx}
                      href={step.href}
                      className="group bg-[#fcfdfe] p-6 rounded-3xl border border-slate-100 shadow-sm transition-all duration-300 hover:shadow-xl hover:-translate-y-1.5 hover:bg-white text-left relative overflow-hidden block cursor-pointer"
                    >
                      <div className="absolute right-0 top-0 w-24 h-24 bg-gradient-to-bl from-slate-50/50 to-transparent -z-10 rounded-full" />
                      <div className={`w-12 h-12 rounded-xl ${step.bgColor} flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform`}>
                        <Icon size={20} />
                      </div>
                      <h4 className="text-base font-black text-[#071275] mb-2 group-hover:text-[#1a45d0] transition-colors">
                        {step.title}
                      </h4>
                      <p className="text-xs text-slate-500 font-medium leading-relaxed">
                        {step.desc}
                      </p>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* For Employers */}
            <div className="space-y-6">
              <h3 className="text-xl font-black text-slate-800 border-b border-slate-100 pb-3">For Employers</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-left">
                {EMPLOYER_FEATURES.map((step, idx) => {
                  const Icon = step.icon;
                  return (
                    <Link
                      key={idx}
                      href={user?.role === 'company' ? step.employerHref : step.href}
                      className="group bg-[#fcfdfe] p-6 rounded-3xl border border-slate-100 shadow-sm transition-all duration-300 hover:shadow-xl hover:-translate-y-1.5 hover:bg-white text-left relative overflow-hidden block cursor-pointer"
                    >
                      <div className="absolute right-0 top-0 w-24 h-24 bg-gradient-to-bl from-slate-50/50 to-transparent -z-10 rounded-full" />
                      <div className={`w-12 h-12 rounded-xl ${step.bgColor} flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform`}>
                        <Icon size={20} />
                      </div>
                      <h4 className="text-base font-black text-[#071275] mb-2 group-hover:text-[#1a45d0] transition-colors">
                        {step.title}
                      </h4>
                      <p className="text-xs text-slate-500 font-medium leading-relaxed">
                        {step.desc}
                      </p>
                    </Link>
                  );
                })}
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* ========================================================================= */}
      {/* 7. ARTICLES & NEWSLETTER */}
      {/* ========================================================================= */}
      <section className="py-8 md:py-12 bg-white border-t border-slate-50">
        <div className="max-w-7xl mx-auto px-3 lg:px-4 space-y-8">

          {/* Header & Scroll Container */}
          {activePosts.length > 0 && (
            <>
              <div className="space-y-3 text-center">
                <span className="text-xs font-black uppercase tracking-[0.2em] text-[#1a45d0]">Expert Insights</span>
                <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#071275] max-w-xl mx-auto">
                  Read Our Articles That Will Help You To Secure A Great Job
                </h2>
                <div className="w-12 h-1 bg-[#1a45d0] mx-auto rounded-full" />
              </div>

              {/* Articles Scroll Container */}
              <div className="flex flex-row overflow-x-auto gap-8 pb-6 pt-2 scrollbar-hide scroll-smooth snap-x snap-mandatory -mx-6 px-6 md:-mx-12 md:px-12 lg:-mx-16 lg:px-16">
                {activePosts.map((article) => (
                  <div
                    key={article.id}
                    className="group bg-[#fcfdfe] rounded-2xl border border-slate-100 shadow-sm overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1.5 flex flex-col justify-between h-[420px] w-[280px] sm:w-[340px] shrink-0 snap-start"
                  >

                    {/* Visual Image Cover Banner / Gradient Fallback */}
                    <div className={`h-48 w-full ${article.image ? 'bg-slate-100' : `bg-gradient-to-tr ${article.imageBg}`} p-6 flex flex-col justify-between relative overflow-hidden shrink-0`}>
                      {article.image && (
                        <Image
                          src={getImageUrl(article.image)}
                          alt={article.title}
                          fill
                          unoptimized
                          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      )}
                      <div className="absolute inset-0 bg-black/25 mix-blend-multiply z-10" />
                      <div className="absolute right-0 top-0 w-24 h-24 bg-white/10 rounded-full blur-xl pointer-events-none z-10" />

                      <span className="px-3 py-1.5 rounded-lg bg-white/20 backdrop-blur-md text-[10px] font-black text-white uppercase tracking-wider self-start border border-white/10 z-20">
                        {article.category}
                      </span>

                      <div className="text-white font-bold text-xs uppercase tracking-wider z-20">
                        {article.date}
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-6 flex-1 flex flex-col justify-between text-left">
                      <div className="space-y-3">
                        <h3 className="text-base font-black text-slate-800 leading-snug group-hover:text-[#1a45d0] transition-colors line-clamp-2">
                          {article.title}
                        </h3>
                        <p className="text-xs text-slate-500 font-medium leading-relaxed line-clamp-3">
                          {article.desc}
                        </p>
                      </div>

                      <div className="border-t border-slate-100/50 pt-4">
                        <Link
                          href={article.slug ? `/blog/${article.slug}` : '/blog'}
                          aria-label={`Read more about: ${article.title}`}
                          className="inline-flex items-center gap-1.5 text-xs font-black text-[#1a45d0] uppercase tracking-wider group-hover:text-[#1538a8] transition-colors"
                        >
                          <span>Read More</span>
                          <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                        </Link>
                      </div>
                    </div>

                  </div>
                ))}
              </div>
              <div className="text-center">
                <Link
                  href="/blog"
                  className="inline-flex items-center gap-2 px-8 py-3 rounded-xl bg-primary text-white hover:bg-secondary transition-all font-bold text-xs uppercase tracking-wider shadow-lg shadow-blue-900/10 active:scale-95 group"
                >
                  <span>See More Articles</span>
                  <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </>
          )}

          {/* ========================================================================= */}
          {/* 5. TESTIMONIALS SECTION */}
          {/* ========================================================================= */}
          {activeTestimonials.length > 0 && currentItem && (
            <section className="py-8 md:py-12 bg-[#fcfdfe] border-t border-slate-50">
              <div className="max-w-[1280px] mx-auto px-3 lg:px-4">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">

                  {/* Left Column: Testimonial details */}
                  <div className="lg:col-span-7 space-y-8 text-left">
                    <div className="space-y-4">
                      <span className="text-xs font-black uppercase tracking-[0.2em] text-[#1a45d0]">What People Say</span>
                      <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#071275]">
                        What People Say About Us
                      </h2>
                    </div>

                    {/* Quote block */}
                    <div className="space-y-6">
                      <div className="text-xl sm:text-2xl font-black text-[#071275] leading-relaxed italic relative pl-4 border-l-4 border-[#1a45d0]">
                        "{currentItem.quote}"
                      </div>

                      <p className="text-sm text-slate-500 font-medium leading-relaxed max-w-lg">
                        "{currentItem.content}"
                      </p>

                      {/* Rating & Author details */}
                      <div className="flex items-center gap-4 pt-4">
                        <div>
                          <div className="font-black text-slate-800 text-base">{currentItem.name}</div>
                          <div className="text-xs text-[#1a45d0] font-bold uppercase tracking-wider">{currentItem.title}</div>
                        </div>
                        <div className="w-px h-8 bg-slate-200" />
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              size={14}
                              className={`${i < (currentItem.rating || 5)
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-200 fill-slate-100'
                                }`}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Carousel Controls */}
                      <div className="flex items-center gap-2 pt-4">
                        {activeTestimonials.map((_, idx) => (
                          <button
                            key={idx}
                            onClick={() => setCurrentTestimonial(idx)}
                            className={`w-3.5 h-3.5 rounded-full border transition-all ${validIndex === idx
                              ? 'bg-[#1a45d0] border-[#1a45d0] w-6'
                              : 'bg-slate-200 border-slate-200 hover:bg-slate-300'
                              }`}
                          />
                        ))}
                      </div>

                    </div>
                  </div>

                  {/* Right Column: Large Photo */}
                  <div className="lg:col-span-5 flex justify-center">
                    <div className="relative w-[300px] sm:w-[360px] aspect-[4/5] rounded-[48px] overflow-hidden shadow-2xl border-4 border-white transition-transform hover:scale-[1.01]">
                      <Image
                        src={getImageUrl(avatarSrc)}
                        alt={currentItem.name || "Smiling professional user"}
                        fill
                        unoptimized
                        sizes="(max-width: 1024px) 100vw, 33vw"
                        className="object-cover"
                      />
                    </div>
                  </div>

                </div>
              </div>
            </section>
          )}

          {/* Newsletter Box */}
          <div className="relative rounded-[40px] bg-[#071275] px-8 sm:px-12 md:px-16 py-10 overflow-hidden shadow-2xl text-center flex flex-col items-center justify-center space-y-6 border border-white/5">
            {/* Background elements */}
            <div className="absolute right-[-10%] top-[-20%] w-[400px] h-[400px] bg-blue-500/10 rounded-full blur-[80px] pointer-events-none" />
            <div className="absolute left-[-10%] bottom-[-20%] w-[350px] h-[350px] bg-[#2563EB]/10 rounded-full blur-[60px] pointer-events-none" />

            <div className="space-y-3 z-10 max-w-xl">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#38BDF8]">Daily Notifications</span>
              <h3 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
                Subscribe Our Newsletter To Get Daily Job Alert
              </h3>
              <p className="text-xs sm:text-sm text-blue-100/70 font-medium leading-relaxed">
                Stay updated with remote job listings, trending salary guides, and expert interview strategies sent directly to your inbox.
              </p>
            </div>

            {/* Email form */}
            <form
              onSubmit={handleNewsletterSubmit}
              className="w-full max-w-lg px-2 py-1 bg-white/10 backdrop-blur-md rounded-xl sm:rounded-[24px] border border-white/10 flex flex-col sm:flex-row items-center gap-2 z-10 shadow-inner"
            >
              <div className="flex items-center gap-3 flex-1 w-full pl-3">
                <Send className="text-blue-300 shrink-0" size={16} />
                <input
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your professional email address..."
                  required
                  className="w-full h-11 outline-none text-white bg-transparent font-medium placeholder:text-blue-200/50 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={isSubscribing}
                className="w-full sm:w-auto bg-white text-[#071275] px-8 py-3 rounded-md sm:rounded-2xl font-bold text-xs uppercase tracking-wider transition-all hover:bg-blue-50 active:scale-95 shadow-lg shrink-0 flex justify-center items-center gap-2 disabled:opacity-70"
              >
                {isSubscribing ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                <span>{isSubscribing ? 'Subscribing...' : 'Subscribe'}</span>
              </button>
            </form>

          </div>

        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. OUR SERVICES SECTION */}
      {/* ========================================================================= */}
      <section className="py-8 md:py-12 bg-gradient-to-tr from-slate-50 via-[#fcfdfe] to-blue-50/20">
        <div className="max-w-[1280px] mx-auto px-3 lg:px-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">

            {/* Left Column: Image */}
            <div className="lg:col-span-6 relative flex justify-center">
              {/* Graphic accents */}
              <div className="absolute w-[90%] aspect-square rounded-[36px] bg-[#1a45d0]/5 -bottom-4 -left-4 -z-10" />
              <div className="absolute w-24 h-24 bg-blue-200/40 rounded-full blur-xl -top-6 -right-6 -z-10" />

              <div className="relative w-[320px] md:w-[440px] aspect-[5/4] md:aspect-[4.5/5] rounded-[36px] overflow-hidden shadow-2xl border-4 border-white transition-transform hover:scale-[1.01] duration-300">
                <Image
                  src="/images/hero_corporate_duo.png"
                  alt="Colleagues collaborating on a digital tablet"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover object-center"
                />
              </div>
            </div>

            {/* Right Column: Copy & Stats */}
            <div className="lg:col-span-6 space-y-6 text-left">
              <div className="space-y-4">
                <span className="text-xs font-black uppercase tracking-[0.2em] text-[#1a45d0]">Premium Hiring Services</span>
                <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#071275] leading-tight">
                  We Help Companies Find and Hire the Right Talent
                </h2>
                <div className="space-y-3">
                  <p className="text-sm text-slate-500 font-medium leading-relaxed">
                    Don't have the time or resources to manage recruitment yourself? CareerFlow can help. Our team works with employers to set up hiring campaigns, manage applications, screen candidates, and deliver qualified talent directly to your hiring team.
                  </p>
                  <p className="text-sm text-slate-500 font-medium leading-relaxed">
                    From startups to growing businesses, we provide hands-on recruitment support designed to save time and improve hiring outcomes.
                  </p>
                </div>
              </div>

              {/* Bullet Points */}
              <div className="space-y-3">
                {[
                  'Dedicated company onboarding',
                  'Professional job listing creation',
                  'Candidate sourcing and screening',
                  'ATS setup and pipeline management',
                  'Interview scheduling and recruitment assistance'
                ].map((txt, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <CheckCircle2 size={18} className="text-[#1a45d0] shrink-0 mt-0.5" />
                    <span className="text-xs sm:text-sm font-semibold text-slate-600 leading-relaxed">{txt}</span>
                  </div>
                ))}
              </div>

              <div className="text-sm font-black text-[#1a45d0] pt-2">
                Focus on your business. We'll help you build the team.
              </div>

              {/* Action Buttons Row */}
              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                <Link href="/contact" className="px-8 py-3 bg-[#1a45d0] text-white font-bold rounded-xl text-center shadow-lg hover:bg-[#1436a3] transition-all hover:-translate-y-0.5">
                  Contact Us
                </Link>
                <a href="https://wa.me/2348123725243?text=Hi%20CareerFlow%2C%20I%27m%20interested%20in%20your%20Premium%20Hiring%20Services%20and%20would%20like%20to%20learn%20more." target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 px-8 py-3 bg-[#25D366] text-white font-bold rounded-xl text-center shadow-lg hover:bg-[#20b858] transition-all hover:-translate-y-0.5">
                  <MessageCircle size={20} />
                  WhatsApp
                </a>
              </div>

            </div>

          </div>
        </div>
      </section>

      {/* JSON-LD Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "Organization",
                "name": "CareerFlow",
                "url": "https://zuqolab.com",
                "logo": "https://zuqolab.com/images/hero_woman_transparent.png"
              },
              {
                "@type": "WebSite",
                "name": "CareerFlow",
                "url": "https://zuqolab.com",
                "potentialAction": {
                  "@type": "SearchAction",
                  "target": "https://zuqolab.com/jobs?q={search_term_string}",
                  "query-input": "required name=search_term_string"
                }
              }
            ]
          })
        }}
      />
    </div>
  );
}
