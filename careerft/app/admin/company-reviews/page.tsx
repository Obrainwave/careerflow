import React from 'react';
import CompanyReviewListClient from './CompanyReviewListClient';
import { Star } from 'lucide-react';

export const metadata = {
  title: 'Company Reviews | Admin Dashboard',
};

export default function AdminCompanyReviewsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight" style={{ color: 'var(--primary)' }}>
            Company Reviews
          </h1>
          <p className="text-sm font-medium mt-1" style={{ color: 'color-mix(in srgb, var(--primary) 60%, transparent)' }}>
            Manage and moderate reviews left by users for companies.
          </p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl border bg-white/5" style={{ borderColor: 'color-mix(in srgb, var(--primary) 10%, transparent)' }}>
          <Star size={16} className="text-amber-500" />
          <span className="text-sm font-bold" style={{ color: 'var(--primary)' }}>Review Moderation</span>
        </div>
      </div>

      <CompanyReviewListClient />
    </div>
  );
}
