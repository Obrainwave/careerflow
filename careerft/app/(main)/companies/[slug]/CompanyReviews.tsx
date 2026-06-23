'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/hooks/useAuth';
import { jobBoardApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, User, Star, Clock } from 'lucide-react';
import { getImageUrl } from '@/lib/util';
import moment from 'moment';

interface Review {
  id: number;
  rating: number;
  comment: string;
  created_at: string;
  user: {
    id: number;
    name: string;
    avatar: string | null;
  };
}

export default function CompanyReviews({ slug }: { slug: string }) {
  const { user, isAuthenticated } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  useEffect(() => {
    fetchReviews();
  }, [slug]);

  const existingReview = React.useMemo(() => {
    if (!user || !reviews.length) return null;
    return reviews.find(r => r.user.id === user.id) || null;
  }, [user, reviews]);

  useEffect(() => {
    if (existingReview) {
      setRating(existingReview.rating);
      setComment(existingReview.comment || '');
    }
  }, [existingReview]);

  const fetchReviews = async () => {
    try {
      const data = await jobBoardApi.getCompanyReviews(slug);
      setReviews(data.reviews.data);
    } catch (err) {
      console.error('Failed to load reviews', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error('You must be logged in to leave a review.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await jobBoardApi.submitCompanyReview(slug, { rating, comment });
      if (res && res.message) {
        toast.success(res.message);
        fetchReviews(); // Re-fetch to update list
        setComment('');
        setRating(5);
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-8 border-t border-slate-100 pt-5">
      <h3 className="text-2xl font-black text-primary mb-3 flex items-center gap-3">
        <Star className="text-amber-500" />
        Reviews
      </h3>

      {/* Review Form */}
      {isAuthenticated ? (
        <div className="bg-slate-50 rounded-[1.5rem] p-6 md:p-8 mb-10 border border-slate-100">
          <h4 className="text-lg font-black text-primary mb-3">{existingReview ? 'Update Your Review' : 'Leave a Review'}</h4>
          <form onSubmit={handleSubmit} className="space-y-4">

            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Rating</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map(star => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="focus:outline-none transition-transform hover:scale-110"
                  >
                    <Star
                      size={28}
                      className={star <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300"}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Your Review (Optional)</label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={4}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-secondary/20 focus:border-secondary outline-none transition-all resize-none"
                placeholder="Share your experience working here..."
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 bg-secondary text-white rounded-xl font-bold text-sm hover:bg-secondary/90 transition-all flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {submitting ? <Loader2 size={18} className="animate-spin" /> : (existingReview ? 'Update Review' : 'Submit Review')}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="bg-slate-50 rounded-[1.5rem] p-6 md:p-8 mb-10 border border-slate-100 text-center">
          <p className="text-sm font-medium text-slate-600 mb-4">You must be logged in to leave a review for this company.</p>
        </div>
      )}

      {/* Reviews List */}
      <div className="space-y-4">
        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="animate-spin text-slate-300" size={32} />
          </div>
        ) : reviews.length > 0 ? (
          reviews.map(review => (
            <div key={review.id} className="flex gap-2 p-5 rounded-2xl bg-white border border-slate-100 shadow-sm">
              <div className="shrink-0">
                {review.user?.avatar ? (
                  <img
                    src={getImageUrl(review.user.avatar)}
                    alt={review.user.name}
                    className="w-12 h-12 rounded-full object-cover border-2 border-slate-100"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center border-2 border-slate-50">
                    <User className="text-slate-400" size={20} />
                  </div>
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <h5 className="font-bold text-primary flex items-center gap-2">
                    {review.user?.name || 'Anonymous'}
                    {user?.id === review.user?.id && (
                      <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-black uppercase tracking-wider">You</span>
                    )}
                  </h5>
                  <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                    <Clock size={12} />
                    {moment(review.created_at).fromNow()}
                  </span>
                </div>

                <div className="flex items-center gap-1 mb-2">
                  {[1, 2, 3, 4, 5].map(star => (
                    <Star
                      key={star}
                      size={14}
                      className={star <= review.rating ? "fill-amber-400 text-amber-400" : "text-slate-200"}
                    />
                  ))}
                </div>

                {review.comment && (
                  <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {review.comment}
                  </p>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-10 text-slate-500 font-medium bg-slate-50 rounded-2xl border border-slate-100 border-dashed">
            No reviews yet. Be the first to review this company!
          </div>
        )}
      </div>
    </div>
  );
}
