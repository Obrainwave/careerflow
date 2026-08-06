import React from 'react';
import {
  Briefcase, UploadCloud, FileText,
  Sparkles, ArrowRight, LayoutDashboard,
  MessageCircle, CheckCircle2
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { getImageUrl } from '@/lib/util';
import HeroSlideshowClient from './components/home/HeroSlideshowClient';
import FeaturedJobsClient from './components/home/FeaturedJobsClient';
import TestimonialsClient from './components/home/TestimonialsClient';
import NewsletterClient from './components/home/NewsletterClient';
import EmployerFeaturesClient from './components/home/EmployerFeaturesClient';
import AuthorCtaSection from './components/home/AuthorCtaSection';
import HomepageInterviewPacks from './components/home/HomepageInterviewPacks';
import {
  HomepageAdSlotBelowHeader,
  HomepageAdSlotAboveFooter,
  HomepageAdSlotAfterJobs,
  HomepageAdSlotAfterInterviews,
  HomepageAdSlotAfterTravel,
  HomepageAdSlotAfterFeatures,
  HomepageAdSlotAfterBlog,
} from './components/home/HomepageAdSlots';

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

const GRADIENTS = [
  'from-blue-500 to-indigo-600',
  'from-emerald-500 to-teal-600',
  'from-purple-500 to-pink-600',
  'from-orange-500 to-amber-600',
  'from-sky-500 to-blue-600'
];

async function fetchSafe(url: string) {
  try {
    const res = await fetch(url, { next: { revalidate: 60 } });
    if (!res.ok || res.status === 204) return null;
    return await res.json();
  } catch (e) {
    return null;
  }
}

export default async function HomePage() {
  const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8300/api';

  const [featuredJobsRes, testimonialsRes, destinationsRes, blogPostsRes, statsRes] = await Promise.all([
    fetchSafe(`${API_BASE}/jobs/latest-grouped`),
    fetchSafe(`${API_BASE}/testimonials`),
    fetchSafe(`${API_BASE}/destinations?per_page=10`),
    fetchSafe(`${API_BASE}/blog?page=1&sort=popular`),
    fetchSafe(`${API_BASE}/jobs/stats`)
  ]);

  const groupedJobs = {
    tech: Array.isArray(featuredJobsRes?.tech) ? featuredJobsRes.tech : [],
    finance: Array.isArray(featuredJobsRes?.finance) ? featuredJobsRes.finance : [],
    marketing: Array.isArray(featuredJobsRes?.marketing) ? featuredJobsRes.marketing : [],
    others: Array.isArray(featuredJobsRes?.others) ? featuredJobsRes.others : [],
  };

  const testimonials = Array.isArray(testimonialsRes) ? testimonialsRes : [];

  let rawDestinations = destinationsRes?.data?.data || destinationsRes?.data || destinationsRes || [];
  const destinations = Array.isArray(rawDestinations) ? rawDestinations.slice(0, 5) : [];

  let rawPosts = blogPostsRes?.data || blogPostsRes || [];
  const latestPosts = Array.isArray(rawPosts) ? rawPosts.slice(0, 10) : [];

  const activePosts = latestPosts.map((post: any, idx: number) => ({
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
      {/* <HomepageAdSlotBelowHeader /> */}

      {/* 1. HERO SECTION */}
      <section className="relative w-full pb-10 md:pb-18 py-4 lg:py-2 overflow-hidden bg-gradient-to-br from-blue-50/50 via-white to-sky-50/30">
        <div className="absolute right-0 top-0 w-[550px] h-[550px] bg-blue-400/10 rounded-full blur-[100px] -z-10 pointer-events-none" />
        <div className="absolute left-[-10%] bottom-[-10%] w-[350px] h-[350px] bg-[#2563EB]/5 rounded-full blur-[80px] -z-10 pointer-events-none" />

        <div className="hidden md:block absolute top-[52%] left-[71%] -translate-x-1/2 -translate-y-1/2 w-[280px] h-[280px] sm:w-[380px] sm:h-[380px] lg:w-[580px] lg:h-[580px] flex items-center justify-center z-10 pointer-events-none opacity-100">
          <div className="absolute w-[110%] h-[110%] rounded-full bg-blue-500/5 blur-3xl" />
          <div className="absolute w-[90%] h-[90%] rounded-full border-[2px] border-blue-400/60 animate-spin-slow shadow-[0_0_60px_rgba(59,130,246,0.25)]" />
          <div className="absolute w-[70%] h-[70%] rounded-full border border-dashed border-blue-500/40" />
          <div className="absolute w-[50%] h-[50%] rounded-full bg-gradient-to-tr from-blue-500/10 to-indigo-500/10 blur-3xl" />
        </div>

        <div className="absolute top-[20%] left-[8%] animate-pulse text-blue-300">
          <Sparkles size={20} strokeWidth={1.5} />
        </div>
        <div className="absolute bottom-[20%] left-[38%] animate-pulse text-indigo-300">
          <Sparkles size={24} strokeWidth={1.5} />
        </div>

        <div className="max-w-[1280px] mx-auto px-3 lg:px-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            <div className="lg:col-span-6 space-y-6 text-left max-w-2xl">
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

              <div className="flex flex-col sm:flex-row items-center gap-4 max-w-xl">
                <Link
                  href="/register"
                  className="w-full sm:w-auto bg-[#1a45d0] text-white hover:bg-secondary px-7 py-4 md:py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all active:scale-95 shadow-lg shadow-blue-200 shrink-0 flex items-center justify-center gap-2 group"
                >
                  <Briefcase size={16} className="fill-current" />
                  <span>Start Hiring Free</span>
                  <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
                </Link>
                <Link
                  href="/jobs"
                  className="w-full sm:w-auto bg-white border border-[#1a45d0] text-[#1a45d0] hover:bg-[#1a45d0] hover:text-white px-6 py-4 md:py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all active:scale-95 shadow-sm shrink-0 flex items-center justify-center gap-2 group"
                >
                  <Briefcase size={16} />
                  <span>Find Jobs</span>
                  <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>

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
                    <div className="text-sm font-black text-[#071275]">{statsRes?.total ? `${(Math.floor(statsRes.total / 10) * 10).toLocaleString()}+` : '550+'}</div>
                    <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Active Jobs</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 flex justify-center items-center relative">
              <div className="absolute top-[12%] left-[-2%] sm:left-[5%] bg-white/95 backdrop-blur-md px-5 py-4 rounded-2xl shadow-xl border border-slate-100/50 flex items-center gap-3.5 z-20 animate-bounce-slow">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 shadow-inner">
                  <LayoutDashboard size={18} className="fill-current" />
                </div>
                <div>
                  <div className="text-sm font-black text-[#071275]">ATS-Powered</div>
                  <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Hiring System</div>
                </div>
              </div>

              <div className="absolute right-[5%] bottom-[12%] animate-pulse text-indigo-400 z-20">
                <Sparkles size={28} className="fill-current" />
              </div>

              <HeroSlideshowClient />

              <div className="relative min-h-[50px] flex justify-items-center align-center hover:scale-[1.01] duration-300 z-10">
                <div />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ATS EMPLOYER SHOWCASE SECTION */}
      <section className="py-12 md:py-16 bg-gradient-to-r from-[#1a45d0] to-[#112d8a] text-white overflow-hidden relative">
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
                <Link href="/login" className="px-8 py-3 bg-[#112d8a] border border-[#1a45d0] text-white font-bold rounded-xl text-center hover:bg-[#0c1f5e] transition-all">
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

      {/* 4. LATEST JOBS SECTION */}
      <section className="py-6 md:py-8 bg-white">
        <div className="max-w-[1280px] mx-auto px-3 lg:px-4 space-y-8">
          <FeaturedJobsClient groupedJobs={groupedJobs} />
        </div>
      </section>

      {/* AD SLOT: After Jobs */}
      <HomepageAdSlotAfterJobs />

      {/* 5. INTERVIEW QUESTION PACKS SECTION */}
      <HomepageInterviewPacks />

      {/* AD SLOT: After Interviews */}
      <HomepageAdSlotAfterInterviews />

      {/* 6. TRAVEL DESTINATIONS SECTION */}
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
              {destinations.map((dest: any) => (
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

      {/* AD SLOT: After Travel */}
      <HomepageAdSlotAfterTravel />

      {/* 2.5 EMPLOYER BENEFITS SECTION */}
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
            {[
              { title: 'Post jobs for free', desc: 'Get your open roles in front of thousands of active professionals immediately.' },
              { title: 'Track candidates', desc: 'Move candidates through custom hiring stages with our drag-and-drop pipeline.' },
              { title: 'Collaborate with team', desc: 'Leave internal notes, scorecards, and feedback directly on applicant profiles.' },
              { title: 'Assess applicants', desc: 'Quickly view resumes, portfolios, and answers to screening questions.' },
              { title: 'One dashboard', desc: 'Manage all your active job postings and candidate communications in one place.' },
              { title: 'Custom offer letters', desc: 'Create rich, printable, and customizable offer letter cards to secure top talent.' }
            ].map((item, idx) => (
              <div key={idx} className="flex items-start gap-4 p-6 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="mt-1 shrink-0"><CheckCircle2 className="text-green-500" size={24} /></div>
                <div>
                  <h3 className="font-bold text-slate-800 text-lg">{item.title}</h3>
                  <p className="text-slate-500 text-sm mt-1">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-center">
            <Link href="/register" className="inline-flex items-center gap-2 px-8 py-3 bg-[#1a45d0] text-white font-bold rounded-xl hover:bg-[#1436a3] transition-colors shadow-lg shadow-blue-200">
              <Briefcase size={20} />
              Start Hiring Free
            </Link>
          </div>
        </div>
      </section>

      {/* AD SLOT: After Employer Benefits */}
      <HomepageAdSlotAfterFeatures />

      {/* 3. CORE FEATURES SECTION */}
      <section className="py-8 md:py-12 bg-white border-y border-slate-50">
        <div className="max-w-[1280px] mx-auto px-3 lg:px-4 space-y-12">
          <div className="space-y-4 max-w-2xl mx-auto text-center">
            <span className="text-xs font-black uppercase tracking-[0.2em] text-[#1a45d0]">Core Features</span>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#071275]">
              Everything Employers and Professionals Need in One Platform
            </h2>
            <div className="w-12 h-1 bg-[#1a45d0] mx-auto rounded-full" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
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

            <div className="space-y-6">
              <h3 className="text-xl font-black text-slate-800 border-b border-slate-100 pb-3">For Employers</h3>
              <EmployerFeaturesClient />
            </div>
          </div>
        </div>
      </section>

      {/* 7. ARTICLES & NEWSLETTER */}
      <section className="py-8 md:py-12 bg-white border-t border-slate-50">
        <div className="max-w-7xl mx-auto px-3 lg:px-4 space-y-8">
          {activePosts.length > 0 && (
            <>
              <div className="space-y-3 text-center">
                <span className="text-xs font-black uppercase tracking-[0.2em] text-[#1a45d0]">Expert Insights</span>
                <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#071275] max-w-xl mx-auto">
                  Read Our Articles That Will Help You To Secure A Great Job
                </h2>
                <div className="w-12 h-1 bg-[#1a45d0] mx-auto rounded-full" />
              </div>

              <div className="flex flex-row overflow-x-auto gap-8 pb-6 pt-2 scrollbar-hide scroll-smooth snap-x snap-mandatory -mx-6 px-6 md:-mx-12 md:px-12 lg:-mx-16 lg:px-16">
                {activePosts.map((article: any) => (
                  <Link
                    key={article.id}
                    href={`/blog/${article.slug}`}
                    aria-label={`Read article: ${article.title}`}
                    className="group bg-[#fcfdfe] rounded-2xl border border-slate-100 shadow-sm overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1.5 flex flex-col justify-between h-[420px] w-[280px] sm:w-[340px] shrink-0 snap-start"
                  >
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
                        <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#1a45d0] uppercase tracking-wider group-hover:text-[#1538a8] transition-colors">
                          <span>Read More</span>
                          <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              <div className="text-center">
                <Link
                  href="/blog"
                  className="inline-flex items-center gap-2 px-8 py-3 rounded-xl bg-[#1a45d0] text-white hover:bg-[#1538a8] transition-all font-bold text-xs uppercase tracking-wider shadow-lg shadow-blue-900/10 active:scale-95 group"
                >
                  <span>See More Articles</span>
                  <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </>
          )}

          <TestimonialsClient testimonials={testimonials} />
          <NewsletterClient />

        </div>
      </section>

      {/* AD SLOT: After Blog/Articles */}
      <HomepageAdSlotAfterBlog />

      {/* AUTHOR REGISTRATION CTA SECTION */}
      <AuthorCtaSection />

      {/* 3. OUR SERVICES SECTION */}
      <section className="py-8 md:py-12 bg-gradient-to-tr from-slate-50 via-[#fcfdfe] to-blue-50/20">
        <div className="max-w-[1280px] mx-auto px-3 lg:px-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
            <div className="lg:col-span-6 relative flex justify-center">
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

      <HomepageAdSlotAboveFooter />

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
