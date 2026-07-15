import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight, Search, Clock, Eye, List } from 'lucide-react';
import InterviewPackList from './InterviewPackList'; // We'll extract client logic here to keep metadata exportable

export const metadata: Metadata = {
  title: "Interview Questions & Answers | CareerFlow",
  description: "Browse interview questions and expert answers across HR, customer service, sales, marketing, project management, and more."
};

export default function InterviewsPage() {
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-6">
        <Link href="/" className="hover:text-secondary transition-colors">Home</Link>
        <ChevronRight size={10} strokeWidth={3} className="text-slate-300" />
        <span className="text-slate-600">Interview Hub</span>
      </div>

      {/* Hero */}
      <div className="mb-8 border-b border-slate-100 pb-4 text-center">
        <h1 className="text-3xl md:text-5xl font-black tracking-tight text-[#071275] mb-4 leading-[1.1]">
          Ace your next <span className="text-secondary">interview.</span>
        </h1>
        <p className="text-sm md:text-base text-slate-400 font-medium max-w-2xl mx-auto leading-relaxed">
          Expert-curated interview questions, expected responses, and in-depth explanations for top roles across all industries.
        </p>
      </div>

      <InterviewPackList />
    </div>
  );
}
