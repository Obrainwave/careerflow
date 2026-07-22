import React from 'react';
import Link from 'next/link';
import {
  PenTool,
  Sparkles,
  ArrowRight,
  DollarSign,
  Users,
  TrendingUp,
  BookOpen,
  CheckCircle2,
  Award
} from 'lucide-react';

const AUTHOR_BENEFITS = [
  {
    icon: DollarSign,
    title: 'Monetize Your Expertise',
    desc: 'Earn competitive payouts for every published career guide and qualified article view.',
    accent: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
  },
  {
    icon: Users,
    title: 'Reach 20,000+ Professionals',
    desc: 'Build your personal brand and authority directly in front of active job seekers and recruiters.',
    accent: 'bg-blue-500/10 text-blue-400 border-blue-500/20'
  },
  {
    icon: TrendingUp,
    title: 'Flexible Writing Topics',
    desc: 'Write on trending topics—from interview tips and resume design to industry salary insights.',
    accent: 'bg-purple-500/10 text-purple-400 border-purple-500/20'
  },
  {
    icon: Award,
    title: 'Dedicated Creator Suite',
    desc: 'Access your custom dashboard to submit articles, track earnings, and view detailed analytics.',
    accent: 'bg-amber-500/10 text-amber-400 border-amber-500/20'
  }
];

export default function AuthorCtaSection() {
  return (
    <section className="py-12 md:py-20 relative overflow-hidden bg-gradient-to-br from-[#040b49] via-[#071275] to-[#1436a3] text-white">
      {/* Background Decorative Lighting & Grids */}
      <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-blue-500/15 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 left-10 w-[350px] h-[350px] bg-indigo-500/15 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:24px_24px] opacity-[0.03] pointer-events-none" />

      <div className="max-w-[1280px] mx-auto px-4 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Left Column: Heading & Value Proposition */}
          <div className="lg:col-span-6 space-y-6 text-left">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-blue-200 text-xs font-bold uppercase tracking-wider">
              <PenTool size={14} className="text-blue-300" />
              <span>CareerFlow Creator Program</span>
              <Sparkles size={14} className="text-amber-300 animate-pulse" />
            </div>

            <h2 className="text-3xl md:text-5xl font-black leading-tight tracking-tight text-white">
              Share Your Expertise. <br className="hidden sm:inline" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-300 via-sky-200 to-indigo-200">
                Earn as a CareerFlow Author.
              </span>
            </h2>

            <p className="text-blue-100/90 text-base sm:text-lg leading-relaxed font-medium max-w-xl">
              Are you an experienced recruiter, career coach, or industry professional? Join our creator community to publish high-impact guides, expand your reach, and get rewarded for your insights.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="flex items-center gap-3 bg-white/5 backdrop-blur-sm p-3.5 rounded-xl border border-white/10">
                <CheckCircle2 className="text-emerald-400 shrink-0" size={20} />
                <span className="text-sm font-semibold text-slate-100">Simple Online Application</span>
              </div>
              <div className="flex items-center gap-3 bg-white/5 backdrop-blur-sm p-3.5 rounded-xl border border-white/10">
                <CheckCircle2 className="text-emerald-400 shrink-0" size={20} />
                <span className="text-sm font-semibold text-slate-100">Transparent Earnings & Analytics</span>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-4">
              <Link
                href="/register/author"
                className="px-8 py-4 bg-white text-[#071275] hover:bg-blue-50 font-black rounded-xl text-xs uppercase tracking-wider transition-all duration-300 shadow-xl shadow-blue-950/40 hover:-translate-y-0.5 active:scale-95 flex items-center justify-center gap-2 group shrink-0"
              >
                <PenTool size={16} className="text-[#071275]" />
                <span>Apply as an Author</span>
                <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform text-[#071275]" />
              </Link>
              
              <Link
                href="/blog"
                className="px-7 py-4 bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all duration-300 backdrop-blur-md flex items-center justify-center gap-2 shrink-0"
              >
                <BookOpen size={16} />
                <span>Explore Articles</span>
              </Link>
            </div>
          </div>

          {/* Right Column: Benefit Cards Grid */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {AUTHOR_BENEFITS.map((benefit, idx) => {
              const Icon = benefit.icon;
              return (
                <div
                  key={idx}
                  className="bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/15 hover:bg-white/[0.14] hover:border-white/25 transition-all duration-300 flex flex-col justify-between space-y-4 group shadow-lg"
                >
                  <div className={`w-12 h-12 rounded-xl border flex items-center justify-center ${benefit.accent} transition-transform group-hover:scale-110 duration-300`}>
                    <Icon size={22} />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-white mb-1.5 group-hover:text-blue-200 transition-colors">
                      {benefit.title}
                    </h3>
                    <p className="text-xs text-blue-100/80 font-medium leading-relaxed">
                      {benefit.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

        </div>
      </div>
    </section>
  );
}
