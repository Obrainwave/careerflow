'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/hooks/useAuth';
import { jobBoardApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, User, MessageCircle, Clock } from 'lucide-react';
import { getImageUrl } from '@/lib/util';
import moment from 'moment';

interface Comment {
  id: number;
  content: string;
  is_approved: boolean;
  created_at: string;
  display_name: string;
  display_avatar: string | null;
}

export default function BlogComments({ slug }: { slug: string }) {
  const { user, isAuthenticated } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [content, setContent] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  useEffect(() => {
    fetchComments();
    
    // Load remember me data
    if (!isAuthenticated) {
      const savedName = localStorage.getItem('guest_comment_name');
      const savedEmail = localStorage.getItem('guest_comment_email');
      if (savedName && savedEmail) {
        setName(savedName);
        setEmail(savedEmail);
        setRememberMe(true);
      }
    }
  }, [slug, isAuthenticated]);

  const fetchComments = async () => {
    try {
      const data = await jobBoardApi.getBlogComments(slug);
      setComments(data);
    } catch (err) {
      console.error('Failed to load comments', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    if (!isAuthenticated && (!name.trim() || !email.trim())) {
      toast.error('Please provide your name and email.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = isAuthenticated 
        ? { content } 
        : { content, name, email };

      const res = await jobBoardApi.submitBlogComment(slug, payload);

      if (res && res.success) {
        toast.success(res.message);
        setContent('');
        
        if (!isAuthenticated && rememberMe) {
          localStorage.setItem('guest_comment_name', name);
          localStorage.setItem('guest_comment_email', email);
        } else if (!isAuthenticated && !rememberMe) {
          localStorage.removeItem('guest_comment_name');
          localStorage.removeItem('guest_comment_email');
        }

        // Optimistically add to list if approved (or if auth user)
        if (res.comment) {
          setComments(prev => [res.comment, ...prev]);
        }
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit comment');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-16 border-t border-slate-100 pt-10">
      <h3 className="text-2xl font-black text-primary mb-8 flex items-center gap-3">
        <MessageCircle className="text-secondary" />
        Comments ({comments.filter(c => c.is_approved).length})
      </h3>

      {/* Comment Form */}
      <div className="bg-slate-50 rounded-2xl p-6 md:p-8 mb-10 border border-slate-100">
        <h4 className="text-lg font-black text-primary mb-4">Leave a Reply</h4>
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {!isAuthenticated && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Full Name</label>
                <input 
                  type="text" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required 
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-secondary/20 focus:border-secondary outline-none transition-all"
                  placeholder="John Doe"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Email Address</label>
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required 
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-secondary/20 focus:border-secondary outline-none transition-all"
                  placeholder="john@example.com"
                />
              </div>
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Your Comment</label>
            <textarea 
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required 
              rows={4}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-secondary/20 focus:border-secondary outline-none transition-all resize-none"
              placeholder="What are your thoughts?"
            />
          </div>

          {!isAuthenticated && (
            <div className="flex items-center gap-2">
              <input 
                type="checkbox" 
                id="rememberMe" 
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded text-secondary focus:ring-secondary"
              />
              <label htmlFor="rememberMe" className="text-sm font-medium text-slate-500 cursor-pointer">
                Save my name and email in this browser for the next time I comment.
              </label>
            </div>
          )}

          <div className="pt-2">
            <button 
              type="submit" 
              disabled={submitting}
              className="px-6 py-3 bg-secondary text-white rounded-xl font-bold text-sm hover:bg-secondary/90 transition-all flex items-center justify-center gap-2 disabled:opacity-70"
            >
              {submitting ? <Loader2 size={18} className="animate-spin" /> : 'Post Comment'}
            </button>
          </div>
        </form>
      </div>

      {/* Comments List */}
      <div className="space-y-6">
        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="animate-spin text-slate-300" size={32} />
          </div>
        ) : comments.length > 0 ? (
          comments.map(comment => (
            <div key={comment.id} className={`flex gap-4 p-5 rounded-2xl ${!comment.is_approved ? 'bg-amber-50/50 border border-amber-100' : 'bg-white border border-slate-100'}`}>
              <div className="shrink-0">
                {comment.display_avatar ? (
                  <img 
                    src={getImageUrl(comment.display_avatar)} 
                    alt={comment.display_name} 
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
                  <h5 className="font-bold text-primary">{comment.display_name}</h5>
                  <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                    <Clock size={12} />
                    {moment(comment.created_at).fromNow()}
                  </span>
                </div>
                {!comment.is_approved && (
                  <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-700 mb-2">Awaiting Moderation</span>
                )}
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {comment.content}
                </p>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-10 text-slate-500 font-medium bg-slate-50 rounded-2xl border border-slate-100 border-dashed">
            No comments yet. Be the first to share your thoughts!
          </div>
        )}
      </div>
    </div>
  );
}
