import Link from 'next/link';
import { Search, Compass, FileText, ArrowRight, PlaneIcon } from 'lucide-react';
import React from 'react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#fcfdfe] flex flex-col items-center justify-center p-4">
      <div className="max-w-xl w-full text-center space-y-8">

        {/* Error Header */}
        <div className="space-y-4">
          <div className="text-[120px] font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600 leading-none select-none">
            404
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-[#071275]">
            Lost in the Career Cosmos?
          </h1>
          <p className="text-slate-500 font-medium max-w-md mx-auto">
            We couldn't find the page you're looking for. It might have been moved, deleted, or never existed in the first place.
          </p>
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8">
          <Link href="/jobs" className="flex items-center gap-4 p-4 rounded-2xl bg-white border border-slate-100 shadow-sm hover:shadow-md hover:border-blue-200 transition-all group text-left">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Compass size={20} />
            </div>
            <div>
              <div className="text-sm font-black text-[#071275] group-hover:text-blue-600">Explore Jobs</div>
              <div className="text-xs text-slate-400 font-medium">Browse our latest listings</div>
            </div>
          </Link>

          <Link href="/blog" className="flex items-center gap-4 p-4 rounded-2xl bg-white border border-slate-100 shadow-sm hover:shadow-md hover:border-blue-200 transition-all group text-left">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <FileText size={20} />
            </div>
            <div>
              <div className="text-sm font-black text-[#071275] group-hover:text-emerald-600">Career Blog</div>
              <div className="text-xs text-slate-400 font-medium">Read expert insights</div>
            </div>
          </Link>
          <Link href="/travel" className="flex items-center gap-4 p-4 rounded-2xl bg-white border border-slate-100 shadow-sm hover:shadow-md hover:border-blue-200 transition-all group text-left">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <PlaneIcon size={20} />
            </div>
            <div>
              <div className="text-sm font-black text-[#071275] group-hover:text-emerald-600">Career Path</div>
              <div className="text-xs text-slate-400 font-medium">Explore our latest career paths</div>
            </div>
          </Link>
        </div>

        {/* Back Home Button */}
        <div className="pt-6">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl bg-[#071275] text-white hover:bg-[#1a45d0] transition-all font-bold text-sm uppercase tracking-wider shadow-lg active:scale-95 group"
          >
            <span>Return Home</span>
            <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

      </div>
    </div>
  );
}
