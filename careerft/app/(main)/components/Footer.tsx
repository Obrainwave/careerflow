import React from 'react';
import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="bg-[var(--primary)] border-t border-white/5 py-10 mt-5">
      <div className="max-w-[1440px] mx-auto px-6 grid grid-cols-1 md:grid-cols-9 gap-12">
        <div className="col-span-1 md:col-span-3 space-y-4">
          <Link href="/" className="inline-block group">
            <img
              src="/logos/logo.png"
              alt="CareerFlow Logo"
              className="h-12 w-auto transition-transform group-hover:scale-105 duration-300"
              style={{ filter: 'brightness(0) invert(1)' }}
            />
          </Link>
          <p className="text-white/40 text-sm font-medium leading-relaxed">
            Empowering professionals to find opportunities, grow their careers, and connect with innovative employers worldwide. CareerFlow is more than a job board.
            We're a technology platform designed to bridge the gap between top talent and the world's most innovative companies.
          </p>
        </div>

        <div className="col-span-1 md:col-span-2 space-y-4">
          <h4 className="text-white font-black uppercase text-xs tracking-widest mb-6">Platform</h4>
          <ul className="space-y-4">
            <li><Link href="/jobs" className="text-white/60 hover:text-white text-sm font-medium transition-colors">Job Board</Link></li>
            <li><Link href="/resume-builder" className="text-white/60 hover:text-white text-sm font-medium transition-colors">Resume Builder</Link></li>
            <li><Link href="/blog" className="text-white/60 hover:text-white text-sm font-medium transition-colors">Expert Insights</Link></li>
          </ul>
        </div>

        <div className="col-span-1 md:col-span-2 space-y-4">
          <h4 className="text-white font-black uppercase text-xs tracking-widest mb-6">Legal</h4>
          <ul className="space-y-4">
            <li><Link href="/privacy" className="text-white/60 hover:text-white text-sm font-medium transition-colors">Privacy Policy</Link></li>
            <li><Link href="/terms" className="text-white/60 hover:text-white text-sm font-medium transition-colors">Terms of Service</Link></li>
            <li><Link href="/cookies" className="text-white/60 hover:text-white text-sm font-medium transition-colors">Cookie Policy</Link></li>
          </ul>
        </div>

        <div className="col-span-1 md:col-span-2 space-y-4">
          <h4 className="text-white font-black uppercase text-xs tracking-widest mb-6">Company</h4>
          <ul className="space-y-4">
            <li><Link href="/about" className="text-white/60 hover:text-white text-sm font-medium transition-colors">About Us</Link></li>
            <li><Link href="/contact" className="text-white/60 hover:text-white text-sm font-medium transition-colors">Contact</Link></li>
            <li><Link href="/faq" className="text-white/60 hover:text-white text-sm font-medium transition-colors">FAQ &amp; Help</Link></li>
            <li><Link href="/jobs" className="text-white/60 hover:text-white text-sm font-medium transition-colors">Join Our Team</Link></li>
          </ul>
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto px-6 mt-10 pt-5 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
        <p className="text-white/20 text-[10px] font-black uppercase tracking-widest">
          © {new Date().getFullYear()} ZuqoLab CareerFlow. All Rights Reserved.
        </p>
        <div className="flex gap-8">
          <a href="https://x.com/thebrainwave1" target="_blank" className="text-white/20 hover:text-white transition-colors"><span className="text-[10px] font-black uppercase tracking-widest">Twitter</span></a>
          <a href="https://www.linkedin.com/company/zuqolabcareerflow/" target="_blank" className="text-white/20 hover:text-white transition-colors"><span className="text-[10px] font-black uppercase tracking-widest">LinkedIn</span></a>
          <a href="https://web.facebook.com/zuqolabcareerflow" target="_blank" className="text-white/20 hover:text-white transition-colors"><span className="text-[10px] font-black uppercase tracking-widest">Facebook</span></a>
        </div>
      </div>
    </footer>
  );
}
