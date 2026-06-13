import React, { useState } from 'react';
import { apiRequest } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, Trash2, Edit2, Star } from 'lucide-react';
import { useAuth } from '@/lib/hooks/useAuth';
import { formatDayMonthDate } from '@/lib/formatDate';

interface RatingsTabProps {
  applicationId: number;
  ratings: any[];
  onUpdate: () => void;
  baseEndpoint: '/employer/applications' | '/interviewer/candidates';
}

export default function RatingsTab({ applicationId, ratings, onUpdate, baseEndpoint }: RatingsTabProps) {
  const { user } = useAuth();
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(false);

  const existingMyRating = ratings.find(r => r.rated_by === user?.id);

  const handleSaveRating = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) return toast.error('Please select a star rating');
    
    setLoading(true);
    try {
      await apiRequest(`${baseEndpoint}/${applicationId}/ratings`, {
        method: 'POST',
        body: JSON.stringify({ rating, feedback })
      });
      onUpdate();
      toast.success('Rating saved');
      if (!existingMyRating) {
        setRating(0);
        setFeedback('');
      }
    } catch (error) {
      toast.error('Failed to save rating');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteRating = async (id: number) => {
    if (!confirm('Remove your rating?')) return;
    try {
      await apiRequest(`${baseEndpoint}/${applicationId}/ratings/${id}`, {
        method: 'DELETE'
      });
      setRating(0);
      setFeedback('');
      onUpdate();
      toast.success('Rating removed');
    } catch (error) {
      toast.error('Failed to remove rating');
    }
  };

  const calculateAverage = () => {
    if (!ratings.length) return 0;
    return (ratings.reduce((acc, curr) => acc + curr.rating, 0) / ratings.length).toFixed(1);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Overall Score Card */}
      <div className="bg-[var(--primary)] text-white rounded-2xl p-6 shadow-premium flex items-center justify-between">
        <div>
          <h3 className="text-sm font-black uppercase tracking-widest text-slate-300">Overall Score</h3>
          <p className="text-xs text-slate-400 mt-1">Based on {ratings.length} review(s)</p>
        </div>
        <div className="flex items-center gap-2 text-4xl font-black">
          <Star className="text-amber-400 fill-amber-400" size={36} />
          {calculateAverage()} <span className="text-lg text-slate-400 font-bold">/ 5</span>
        </div>
      </div>

      <form onSubmit={handleSaveRating} className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
        <h3 className="text-sm font-black uppercase tracking-widest text-slate-700 mb-4">
          {existingMyRating ? 'Update Your Rating' : 'Rate Candidate'}
        </h3>
        
        <div className="flex gap-2 mb-4">
          {[1, 2, 3, 4, 5].map(star => (
            <button
              type="button"
              key={star}
              onMouseEnter={() => setHoverRating(star)}
              onMouseLeave={() => setHoverRating(0)}
              onClick={() => setRating(star)}
              className="focus:outline-none transition-transform hover:scale-110"
            >
              <Star 
                size={32} 
                className={`${(hoverRating || rating) >= star ? 'text-amber-400 fill-amber-400' : 'text-slate-200'}`} 
              />
            </button>
          ))}
        </div>

        <textarea
          value={feedback}
          onChange={e => setFeedback(e.target.value)}
          placeholder="Brief feedback to support your rating (Optional)"
          rows={2}
          className="w-full p-4 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:border-[var(--primary)] resize-none text-sm font-medium mb-3"
        />
        <div className="flex justify-end gap-3">
          {existingMyRating && (
            <button
              type="button"
              onClick={() => handleDeleteRating(existingMyRating.id)}
              className="px-6 py-2 bg-red-50 text-red-600 font-bold rounded-xl text-sm hover:bg-red-100 transition-all"
            >
              Remove
            </button>
          )}
          <button
            type="submit"
            disabled={loading || rating === 0}
            className="px-6 py-2 bg-[var(--primary)] text-white font-bold rounded-xl text-sm hover:bg-[var(--secondary)] transition-all disabled:opacity-50"
          >
            {loading ? <Loader2 size={18} className="animate-spin mx-auto" /> : existingMyRating ? 'Update Rating' : 'Save Rating'}
          </button>
        </div>
      </form>

      <div className="space-y-4">
        {ratings.map(r => (
          <div key={r.id} className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
            <div className="flex justify-between items-start mb-2">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-bold text-xs uppercase">
                  {r.rater?.name?.substring(0, 2) || 'U'}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800">{r.rater?.name}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    {formatDayMonthDate(r.created_at)}
                  </p>
                </div>
              </div>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map(star => (
                  <Star key={star} size={14} className={r.rating >= star ? 'text-amber-400 fill-amber-400' : 'text-slate-200'} />
                ))}
              </div>
            </div>
            {r.feedback && (
              <p className="text-sm text-slate-700 mt-2 italic border-l-2 border-slate-200 pl-3">"{r.feedback}"</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
