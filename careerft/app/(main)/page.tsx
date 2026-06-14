'use client';

import React, { useState, useEffect } from 'react';
import {
  Search, Briefcase, UploadCloud, Compass, FileText,
  Sparkles, Star, ChevronRight, ArrowRight, UserPlus,
  Send, ShieldCheck, TrendingUp, Users, CheckCircle2, Bookmark,
  Loader2,
  BriefcaseBusiness
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { jobBoardApi } from '@/lib/api';
import { getImageUrl } from '@/lib/util';
import toast from 'react-hot-toast';
import { useAuth } from '@/lib/hooks/useAuth';

// --- DUMMY DATA ---
const HOW_IT_WORKS = [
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
    icon: Compass,
    title: 'Nomad Travel Guide',
    desc: 'Explore the best remote hubs, visa-friendly countries, and cost-of-living breakdowns.',
    bgColor: 'bg-amber-50 text-amber-600',
    href: '/travel',
  },
  {
    icon: UploadCloud,
    title: 'Resume Builder',
    desc: 'Build an ATS-optimized, high-performance professional resume inside our interactive editor.',
    bgColor: 'bg-indigo-50 text-indigo-600',
    href: '/resume-builder',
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
              <div className="inline-flex items-center mx-4 md:mx-0 mt-4 md:mt-0 gap-2 px-4 py-2 rounded-full bg-blue-50 border border-blue-100/50 text-[#1a45d0] text-[9px] md:text-xs font-bold uppercase tracking-wider animate-bounce">
                <Sparkles size={14} className="fill-current" />
                <span>Find Your Next Career Breakthrough</span>
              </div>
              <h1 className="text-3xl md:text-[40px] font-black tracking-tight text-[#071275] leading-[1.12]">
                Find <span className="text-[#1a45d0] relative">Jobs</span>, and Grow Your <span className="text-[#1a45d0] relative">Career</span> to
                new <span className="text-[#1a45d0] relative">Horizons</span>
              </h1>

              <p className="text-sm sm:text-base text-slate-500 font-medium leading-relaxed max-w-lg">
                Discover top jobs, expert career insights, inspiring
                travel opportunities, and create a professional resume
                that helps you stand out and reach your next milestone.
              </p>

              {/* CTA Buttons Container */}
              <div className="flex flex-col sm:flex-row items-center gap-4 max-w-xl">
                <Link
                  href="/jobs"
                  className="w-full sm:w-auto bg-primary text-white hover:border hover:border-secondary hover:bg-secondary hover:text-white px-7 py-4 md:py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all active:scale-95 shadow-lg hover:shadow-xl shadow-blue-200 shrink-0 flex items-center justify-center gap-2 group"
                >
                  <Briefcase size={16} className="fill-current" />
                  <span>Find a Job</span>
                  <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
                </Link>
                <Link
                  href="/company/jobs/create"
                  className="w-full sm:w-auto bg-white border border-primary text-primary hover:bg-secondary hover:border-secondary hover:text-white px-6 py-4 md:py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all active:scale-95 shadow-sm hover:shadow-md shrink-0 flex items-center justify-center gap-2 group"
                >
                  <BriefcaseBusiness size={16} />
                  <span>Post a Job</span>
                  <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>

              {/* Daily Active Users and Quick Stats */}
              <div className="flex items-center gap-4 pt-2">
                <div className="flex -space-x-3 overflow-hidden">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className={`w-9 h-9 rounded-full ring-2 ring-white flex items-center justify-center text-[10px] font-black text-white shrink-0 ${i === 1 ? 'bg-indigo-400' : i === 2 ? 'bg-emerald-400' : i === 3 ? 'bg-amber-400' : 'bg-rose-400'
                        }`}
                    >
                      {String.fromCharCode(64 + i * 3)}
                    </div>
                  ))}
                  <div className="w-9 h-9 rounded-full bg-blue-600 ring-2 ring-white flex items-center justify-center text-[10px] font-black text-white shrink-0">
                    +
                  </div>
                </div>
                <div>
                  <div className="text-sm font-black text-[#071275]">20k+</div>
                  <div className="text-xs text-slate-400 font-bold uppercase tracking-wider">Daily Active Users</div>
                </div>
              </div>

            </div>

            {/* Right Column: Hero Visual Image */}
            <div className="lg:col-span-6 flex justify-center items-center relative">

              {/* Floating Stat Card */}
              <div className="absolute top-[12%] left-[-2%] sm:left-[5%] bg-white/95 backdrop-blur-md px-5 py-4 rounded-2xl shadow-xl border border-slate-100/50 flex items-center gap-3.5 z-20 animate-bounce-slow">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 shadow-inner">
                  <Briefcase size={18} className="fill-current" />
                </div>
                <div>
                  <div className="text-sm font-black text-[#071275]">250+ Jobs</div>
                  <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Post Daily</div>
                </div>
              </div>

              {/* Decorative sparkle */}
              <div className="absolute right-[5%] bottom-[12%] animate-pulse text-indigo-400 z-20">
                <Sparkles size={28} className="fill-current" />
              </div>

              {/* Image Frame */}
              <div className="hidden md:block relative w-[340px] sm:w-[480px] aspect-[4/5] sm:aspect-[4.5/5] flex justify-center items-center transform transition-transform hover:scale-[1.01] duration-300 z-10">
                {HERO_IMAGES.map((img, index) => (
                  <div
                    key={img.src}
                    className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${index === currentImageIndex ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                      }`}
                  >
                    <Image
                      src={img.src}
                      alt={img.alt}
                      priority={index === 0}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className={img.className}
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
      {/* 2. HOW IT WORKS SECTION */}
      {/* ========================================================================= */}
      <section className="py-6 md:py-8 bg-white border-y border-slate-50">
        <div className="max-w-[1280px] mx-auto px-3 lg:px-4 text-center space-y-10">

          {/* Header */}
          <div className="space-y-4 max-w-xl mx-auto">
            <span className="text-xs font-black uppercase tracking-[0.2em] text-[#1a45d0]">Our Core Features</span>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#071275]">
              Four Pillars Built to Accelerate Your Career Success
            </h2>
            <div className="w-12 h-1 bg-[#1a45d0] mx-auto rounded-full" />
          </div>

          {/* Grid of Steps */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {HOW_IT_WORKS.map((step, idx) => {
              const Icon = step.icon;
              return (
                <Link
                  key={idx}
                  href={step.href}
                  className="group bg-[#fcfdfe] p-8 rounded-[32px] border border-slate-100 shadow-sm transition-all duration-300 hover:shadow-xl hover:-translate-y-2 hover:bg-white text-left relative overflow-hidden block cursor-pointer"
                >
                  <div className="absolute right-0 top-0 w-24 h-24 bg-gradient-to-bl from-slate-50/50 to-transparent -z-10 rounded-full" />

                  {/* Step number badge */}
                  <span className="absolute right-6 top-6 text-slate-100 font-black text-6xl select-none group-hover:text-slate-200 transition-colors">
                    {String(idx + 1).padStart(2, '0')}
                  </span>

                  <div className={`w-14 h-14 rounded-2xl ${step.bgColor} flex items-center justify-center mb-8 shadow-sm group-hover:scale-110 transition-transform`}>
                    <Icon size={24} />
                  </div>

                  <h3 className="text-lg font-black text-[#071275] mb-3 group-hover:text-[#1a45d0] transition-colors">
                    {step.title}
                  </h3>

                  <p className="text-xs text-slate-500 font-medium leading-relaxed">
                    {step.desc}
                  </p>
                </Link>
              );
            })}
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
                            <Image src={jobLogo} alt={job.company?.name ?? 'Company'} fill sizes="44px" className="object-contain p-1.5" />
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
      {/* 3. OUR SERVICES SECTION */}
      {/* ========================================================================= */}
      <section className="py-8 md:py-12 bg-gradient-to-tr from-slate-50 via-[#fcfdfe] to-blue-50/20">
        <div className="max-w-[1280px] mx-auto px-3 lg:px-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">

            {/* Left Column: Image */}
            <div className="lg:col-span-6 relative flex justify-center">
              {/* Graphic accents */}
              <div className="absolute w-[90%] aspect-square rounded-[36px] bg-[#1a45d0]/5 -bottom-4 -left-4 -z-10" />
              <div className="absolute w-24 h-24 bg-amber-200/40 rounded-full blur-xl -top-6 -right-6 -z-10" />

              <div className="relative w-[340px] sm:w-[480px] aspect-[4/3] sm:aspect-[4.5/3.5] rounded-[36px] overflow-hidden shadow-2xl border-4 border-white transition-transform hover:scale-[1.01] duration-300">
                <Image
                  src="/images/collaboration.jpg"
                  alt="Colleagues collaborating on a digital tablet"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover object-center"
                />
              </div>
            </div>

            {/* Right Column: Copy & Stats */}
            <div className="lg:col-span-6 space-y-8 text-left">
              <div className="space-y-4">
                <span className="text-xs font-black uppercase tracking-[0.2em] text-[#1a45d0]">Premium Services</span>
                <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#071275] leading-tight">
                  Our Services Is To Help You To Get Hired By Great Company
                </h2>
                <p className="text-sm text-slate-500 font-medium leading-relaxed">
                  We bridge the gap between elite remote talent and high-growth companies. Our advanced pipelines matching interest, salary constraints, and technical fit make onboarding smoother than ever.
                </p>
              </div>

              {/* Bullet Points */}
              <div className="space-y-3">
                {[
                  'Direct application tracking pipelines with high response rate.',
                  'Comprehensive matching based on skills, values, and location filters.',
                  'Professional growth resources and advanced resume review tools.'
                ].map((txt, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <CheckCircle2 size={18} className="text-[#1a45d0] shrink-0 mt-0.5" />
                    <span className="text-xs sm:text-sm font-semibold text-slate-600 leading-relaxed">{txt}</span>
                  </div>
                ))}
              </div>

              {/* Stats Cards Row */}
              <div className="grid grid-cols-3 gap-4 pt-4">
                {STATS.map((stat, idx) => (
                  <div
                    key={idx}
                    className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm text-center space-y-1 transition-all hover:shadow-md hover:border-blue-100"
                  >
                    <div className="text-lg sm:text-2xl font-black text-[#1a45d0]">
                      {stat.value}
                    </div>
                    <div className="text-[10px] font-black text-[#071275] uppercase tracking-wider">
                      {stat.label}
                    </div>
                    <div className="text-[9px] text-slate-400 font-medium leading-tight hidden sm:block">
                      {stat.desc}
                    </div>
                  </div>
                ))}
              </div>

            </div>

          </div>
        </div>
      </section>


      {/* ========================================================================= */}
      {/* 6. ARTICLES & NEWSLETTER */}
      {/* ========================================================================= */}
      <section className="py-8 md:py-12 bg-white border-t border-slate-50">
        <div className="max-w-[1280px] mx-auto px-3 lg:px-4 space-y-8">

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
                          src={article.image}
                          alt={article.title}
                          fill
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
                        src={avatarSrc}
                        alt={currentItem.name || "Smiling professional user"}
                        fill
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
