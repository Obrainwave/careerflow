'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/hooks/useAuth';
import { BriefcaseBusiness, LayoutDashboard, Users } from 'lucide-react';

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

export default function EmployerFeaturesClient() {
  const { user } = useAuth();

  return (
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
  );
}
