import React from 'react';
import { Rocket, Target, Users, Zap } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="animate-in fade-in duration-1000">
      {/* Hero Section */}
      <section className="py-20 relative overflow-hidden bg-[var(--primary)]">
        <div 
          className="absolute inset-0 opacity-20 bg-cover bg-center bg-no-repeat mix-blend-overlay"
          style={{ backgroundImage: "url('/about-hero-bg.png')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[var(--secondary)]/20 to-transparent opacity-50" />
        <div className="max-w-6xl mx-auto px-6 relative z-10 text-center">
          <h1 className="text-3xl md:text-5xl font-black text-white tracking-tighter mb-8 leading-none">
            Empowering the <br />
            <span className="text-[var(--secondary)]">Next-Gen Workforce</span>
          </h1>
          <p className="text-xl text-white/60 max-w-2xl mx-auto font-medium">
            CareerFlow is more than a job board. We're a technology platform designed to bridge the gap between top talent and the world's most innovative companies.
          </p>
        </div>
      </section>

      {/* Mission Section */}
      <section className="py-32 bg-white">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-20 items-center">
            <div>
              <h2 className="text-4xl font-black text-[var(--primary)] mb-8 tracking-tight">Our Mission</h2>
              <p className="text-lg text-soft font-medium leading-relaxed mb-6">
                We believe that the right opportunity can change a life. Our mission is to make the career journey seamless, data-driven, and accessible to everyone, regardless of where they are in the world.
              </p>
              <p className="text-lg text-soft font-medium leading-relaxed">
                By leveraging AI and deep industry insights, we help candidates build better resumes, find more relevant jobs, and help companies discover the talent that will drive their future.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-6">
              <div className="p-8 bg-soft/20 rounded-[2rem] space-y-4">
                <Rocket className="text-[var(--secondary)]" size={32} />
                <h3 className="font-black text-[var(--primary)]">Innovation</h3>
                <p className="text-xs text-soft font-bold uppercase tracking-widest leading-tight">Pushing boundaries in career tech.</p>
              </div>
              <div className="p-8 bg-soft/20 rounded-[2rem] space-y-4">
                <Target className="text-blue-500" size={32} />
                <h3 className="font-black text-[var(--primary)]">Precision</h3>
                <p className="text-xs text-soft font-bold uppercase tracking-widest leading-tight">Matching based on true potential.</p>
              </div>
              <div className="p-8 bg-soft/20 rounded-[2rem] space-y-4">
                <Users className="text-emerald-500" size={32} />
                <h3 className="font-black text-[var(--primary)]">Community</h3>
                <p className="text-xs text-soft font-bold uppercase tracking-widest leading-tight">Built by talent, for talent.</p>
              </div>
              <div className="p-8 bg-soft/20 rounded-[2rem] space-y-4">
                <Zap className="text-amber-500" size={32} />
                <h3 className="font-black text-[var(--primary)]">Speed</h3>
                <p className="text-xs text-soft font-bold uppercase tracking-widest leading-tight">Fast-tracking your career growth.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Story Section */}
      <section className="py-32 bg-soft/10">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-4xl font-black text-[var(--primary)] mb-10 tracking-tight">The CareerFlow Story</h2>
          <div className="space-y-6 text-lg text-soft font-medium leading-relaxed italic">
            <p>"CareerFlow started in 2024 with a simple observation: the job market was broken. Resumes were outdated, job boards were noisy, and the human element was lost in the noise."</p>
            <p>"We set out to build a platform that actually works. Today, CareerFlow helps thousands of professionals navigate their next big move with confidence."</p>
          </div>
        </div>
      </section>
    </div>
  );
}
