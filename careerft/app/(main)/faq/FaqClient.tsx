'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Search,
  ChevronDown,
  HelpCircle,
  Briefcase,
  FileText,
  ShieldCheck,
  CreditCard,
  Users,
  MessageSquare,
  Sparkles,
  X,
  ArrowRight,
} from 'lucide-react';

import { FAQ_DATA } from './faqData';

const CATEGORIES = [
  { id: 'all', label: 'All Questions', icon: HelpCircle },
  { id: 'jobseekers', label: 'Job Seekers', icon: Briefcase },
  { id: 'employers', label: 'Employers & Hiring', icon: Users },
  { id: 'resumebuilder', label: 'AI Resume Builder', icon: FileText },
  { id: 'account', label: 'Account & Security', icon: ShieldCheck },
  { id: 'billing', label: 'Billing & Support', icon: CreditCard },
];

export default function FaqClient() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [openItems, setOpenItems] = useState<Record<string, boolean>>({
    'js-1': true, // Open first item by default for great UX
  });

  const toggleAccordion = (id: string) => {
    setOpenItems((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const filteredFaqs = useMemo(() => {
    return FAQ_DATA.filter((faq) => {
      const matchesCategory =
        selectedCategory === 'all' || faq.category === selectedCategory;
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        query === '' ||
        faq.question.toLowerCase().includes(query) ||
        faq.answer.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, selectedCategory]);

  return (
    <div className="max-w-5xl mx-auto px-6 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Hero Header */}
      <div className="text-center max-w-3xl mx-auto mb-12">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 text-[var(--primary)] text-xs font-bold uppercase tracking-widest mb-4 border border-blue-100">
          <Sparkles className="w-4 h-4" /> Help Center &amp; Support
        </div>
        <h1 className="text-4xl md:text-5xl font-black text-[var(--primary)] mb-4 tracking-tight">
          Frequently Asked Questions
        </h1>
        <p className="text-lg text-slate-600 font-medium">
          Have questions about job search, employer postings, AI resume tools, or account settings? Find quick answers right here.
        </p>

        {/* Live Search Input */}
        <div className="relative max-w-xl mx-auto mt-8">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
            <Search className="w-5 h-5" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search questions (e.g. apply, resume, post a job)..."
            className="w-full pl-12 pr-10 py-4 rounded-2xl bg-white border border-slate-200 text-slate-900 placeholder-slate-400 font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600"
              aria-label="Clear search"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap justify-center gap-3 mb-10">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isActive = selectedCategory === cat.id;
          const count =
            cat.id === 'all'
              ? FAQ_DATA.length
              : FAQ_DATA.filter((item) => item.category === cat.id).length;

          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold transition-all duration-200 border ${
                isActive
                  ? 'bg-[var(--primary)] text-white border-[var(--primary)] shadow-md shadow-blue-900/10 scale-105'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{cat.label}</span>
              <span
                className={`ml-1 px-2 py-0.5 rounded-full text-xs font-extrabold ${
                  isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* FAQs List Accordion */}
      {filteredFaqs.length > 0 ? (
        <div className="space-y-4">
          {filteredFaqs.map((faq) => {
            const isOpen = !!openItems[faq.id];
            return (
              <div
                key={faq.id}
                className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300"
              >
                <button
                  onClick={() => toggleAccordion(faq.id)}
                  className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 font-bold text-lg text-slate-900 focus:outline-none"
                  aria-expanded={isOpen}
                >
                  <span className="leading-snug">{faq.question}</span>
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-slate-100 transition-transform duration-300 ${
                      isOpen ? 'rotate-180 bg-blue-50 text-[var(--primary)]' : 'text-slate-500'
                    }`}
                  >
                    <ChevronDown className="w-5 h-5" />
                  </div>
                </button>

                {isOpen && (
                  <div className="px-6 pb-6 pt-2 text-slate-600 font-medium text-base leading-relaxed border-t border-slate-100 animate-in fade-in duration-300">
                    <p>{faq.answer}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* Empty State */
        <div className="text-center py-16 bg-white border border-slate-200 rounded-3xl p-8">
          <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4 text-slate-400">
            <HelpCircle className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">No matching questions found</h3>
          <p className="text-slate-500 max-w-md mx-auto mb-6 font-medium">
            We couldn&apos;t find any questions matching &quot;{searchQuery}&quot;. Try adjusting your search query or browse a category above.
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
            }}
            className="px-6 py-3 rounded-xl bg-slate-900 text-white font-bold text-sm hover:bg-slate-800 transition-colors"
          >
            Reset Search &amp; Filters
          </button>
        </div>
      )}

      {/* Still Have Questions CTA */}
      <div className="mt-16 bg-gradient-to-br from-blue-900 via-[var(--primary)] to-slate-900 rounded-3xl p-8 md:p-12 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="space-y-3 text-center md:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white text-xs font-bold uppercase tracking-widest backdrop-blur-md">
            <MessageSquare className="w-4 h-4" /> Need Personal Help?
          </div>
          <h2 className="text-2xl md:text-3xl font-black">Still have questions?</h2>
          <p className="text-white/80 max-w-xl font-medium">
            Can&apos;t find the answer you&apos;re looking for? Reach out directly to our support team and we will get back to you within 24 hours.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 shrink-0">
          <Link
            href="/contact"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white text-[var(--primary)] font-black text-sm hover:bg-blue-50 transition-colors shadow-lg"
          >
            <span>Contact Support</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <a
            href="mailto:info@zuqolab.com"
            className="inline-flex items-center justify-center px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm transition-colors border border-white/20"
          >
            Email Support
          </a>
        </div>
      </div>
    </div>
  );
}
