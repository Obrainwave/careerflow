'use client';

import React, { useState, useEffect } from 'react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { 
  Loader2, 
  Search, 
  Trash2,
  Star,
  Building2,
  User,
  Clock
} from 'lucide-react';
import moment from 'moment';

interface Review {
  id: number;
  rating: number;
  comment: string;
  created_at: string;
  company: {
    id: number;
    name: string;
    slug: string;
  };
  user: {
    id: number;
    name: string;
    email: string;
  };
}

export default function CompanyReviewListClient() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<number | null>(null);
  
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  useEffect(() => {
    fetchReviews();
  }, [page]);

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getCompanyReviewsAdmin({ page, search });
      setReviews(res.data);
      setTotalPages(res.last_page || 1);
      setTotalRecords(res.total || 0);
    } catch (error) {
      toast.error('Failed to load company reviews');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this review?')) return;
    
    setDeleting(id);
    try {
      await adminApi.deleteCompanyReviewAdmin(id);
      toast.success('Review deleted successfully');
      fetchReviews();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete review');
    } finally {
      setDeleting(null);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchReviews();
  };

  return (
    <div className="space-y-6">
      {/* Filters Bar */}
      <div 
        className="rounded-2xl p-4 border flex flex-col md:flex-row gap-4 items-center justify-between transition-all"
        style={{ 
          background: 'var(--admin-card-bg)',
          borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)',
        }}
      >
        <form onSubmit={handleSearch} className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Search reviews..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium focus:ring-2 outline-none transition-all"
            style={{ 
              background: 'var(--background)',
              borderColor: 'color-mix(in srgb, var(--primary) 10%, transparent)',
              color: 'var(--foreground)'
            }}
          />
        </form>
        <div className="text-sm font-bold px-4 py-2 rounded-lg bg-slate-50 text-slate-500 border shrink-0">
          Total: {totalRecords}
        </div>
      </div>

      {/* Table */}
      <div 
        className="rounded-[1.5rem] border overflow-hidden transition-all"
        style={{ 
          background: 'var(--admin-card-bg)',
          borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)'
        }}
      >
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr style={{ background: 'color-mix(in srgb, var(--primary) 2%, transparent)' }}>
                <th className="p-4 text-xs font-black uppercase tracking-wider" style={{ color: 'color-mix(in srgb, var(--primary) 50%, transparent)' }}>Reviewer</th>
                <th className="p-4 text-xs font-black uppercase tracking-wider" style={{ color: 'color-mix(in srgb, var(--primary) 50%, transparent)' }}>Company</th>
                <th className="p-4 text-xs font-black uppercase tracking-wider" style={{ color: 'color-mix(in srgb, var(--primary) 50%, transparent)' }}>Rating & Comment</th>
                <th className="p-4 text-xs font-black uppercase tracking-wider" style={{ color: 'color-mix(in srgb, var(--primary) 50%, transparent)' }}>Date</th>
                <th className="p-4 text-xs font-black uppercase tracking-wider text-right" style={{ color: 'color-mix(in srgb, var(--primary) 50%, transparent)' }}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)' }}>
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center">
                    <Loader2 className="animate-spin mx-auto text-slate-300" size={24} />
                  </td>
                </tr>
              ) : reviews.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-sm font-bold text-slate-400">
                    No reviews found.
                  </td>
                </tr>
              ) : (
                reviews.map((review) => (
                  <tr key={review.id} className="group hover:bg-slate-50/50 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center border text-slate-500 shrink-0">
                          <User size={14} />
                        </div>
                        <div>
                          <p className="text-sm font-bold" style={{ color: 'var(--primary)' }}>{review.user?.name || 'Unknown'}</p>
                          <p className="text-xs font-medium text-slate-500">{review.user?.email || 'N/A'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center border border-indigo-100 text-indigo-500 shrink-0">
                          <Building2 size={14} />
                        </div>
                        <span className="text-sm font-bold" style={{ color: 'var(--primary)' }}>{review.company?.name || 'Unknown'}</span>
                      </div>
                    </td>
                    <td className="p-4 max-w-xs">
                      <div className="flex items-center gap-1 mb-1">
                        {[1, 2, 3, 4, 5].map(star => (
                          <Star 
                            key={star} 
                            size={12} 
                            className={star <= review.rating ? "fill-amber-400 text-amber-400" : "text-slate-200"} 
                          />
                        ))}
                      </div>
                      {review.comment ? (
                        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed" title={review.comment}>{review.comment}</p>
                      ) : (
                        <p className="text-xs italic text-slate-400">No comment provided.</p>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
                        <Clock size={12} />
                        {moment(review.created_at).format('MMM D, YYYY')}
                      </div>
                    </td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => handleDelete(review.id)}
                        disabled={deleting === review.id}
                        className="p-2 rounded-lg text-red-500 hover:bg-red-50 hover:text-red-600 transition-colors disabled:opacity-50"
                        title="Delete Review"
                      >
                        {deleting === review.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t flex justify-center gap-2" style={{ borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)' }}>
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-1 text-xs font-bold rounded-lg border hover:bg-slate-50 disabled:opacity-50"
            >
              Previous
            </button>
            <span className="px-3 py-1 text-xs font-bold text-slate-500">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-3 py-1 text-xs font-bold rounded-lg border hover:bg-slate-50 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
