'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, ArrowLeft, Trash2, CheckCircle, Clock, ExternalLink, Image as ImageIcon, MessageSquare, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { getImageUrl } from '@/lib/util';
import moment from 'moment';
import Image from 'next/image';

interface BlogPost {
  id: number;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  source_url: string | null;
  author_name: string | null;
  source_type: string;
  created_at: string;
  category?: { name: string };
  image?: string;
  tags?: string[];
}

interface Comment {
  id: number;
  content: string;
  is_approved: boolean;
  created_at: string;
  display_name: string;
  display_avatar: string | null;
  email: string | null;
}

export default function AdminBlogView() {
  const params = useParams();
  const router = useRouter();
  const id = Number(params.id);
  
  const [post, setPost] = useState<BlogPost | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'details' | 'comments'>('details');
  const [approving, setApproving] = useState<number | null>(null);
  
  // Delete Modal State
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [commentToDelete, setCommentToDelete] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [postRes, commentsRes] = await Promise.all([
        adminApi.getBlog(id),
        adminApi.getBlogCommentsAdmin({ post_id: id })
      ]);
      setPost(postRes);
      setComments(commentsRes.data || commentsRes); // Depending on pagination structure
    } catch (err: any) {
      toast.error('Failed to load blog post data');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (commentId: number) => {
    setApproving(commentId);
    try {
      await adminApi.approveBlogComment(commentId);
      toast.success('Comment approved!');
      setComments(comments.map(c => c.id === commentId ? { ...c, is_approved: true } : c));
    } catch (err: any) {
      toast.error(err.message || 'Failed to approve comment');
    } finally {
      setApproving(null);
    }
  };

  const confirmDelete = (commentId: number) => {
    setCommentToDelete(commentId);
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    if (!commentToDelete) return;
    setDeleting(true);
    try {
      await adminApi.deleteBlogComment(commentToDelete);
      toast.success('Comment deleted!');
      setComments(comments.filter(c => c.id !== commentToDelete));
      setShowDeleteModal(false);
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete comment');
    } finally {
      setDeleting(false);
      setCommentToDelete(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="flex flex-col justify-center items-center h-64">
        <h2 className="text-xl font-bold mb-4">Post not found</h2>
        <Link href="/admin/blogs" className="text-secondary font-medium flex items-center gap-2">
          <ArrowLeft size={16} /> Back to Blogs
        </Link>
      </div>
    );
  }

  const pendingComments = comments.filter(c => !c.is_approved).length;

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button 
          onClick={() => router.back()} 
          className="p-2 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors text-slate-600"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 line-clamp-1">{post.title}</h1>
          <div className="flex items-center gap-3 text-xs font-medium text-slate-500 mt-1">
            <span>Posted {moment(post.created_at).format('MMM D, YYYY')}</span>
            <span>•</span>
            <span className="capitalize">{post.source_type} Source</span>
            <Link href={`/blog/${post.slug}`} target="_blank" className="text-secondary flex items-center gap-1 hover:underline">
              View on live site <ExternalLink size={12} />
            </Link>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 border-b border-slate-200 mb-6">
        <button
          onClick={() => setActiveTab('details')}
          className={`pb-3 px-2 text-sm font-bold border-b-2 transition-colors ${
            activeTab === 'details' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Post Details
        </button>
        <button
          onClick={() => setActiveTab('comments')}
          className={`pb-3 px-2 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'comments' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Comments
          <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full text-[10px]">
            {comments.length}
          </span>
          {pendingComments > 0 && (
            <span className="bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full text-[10px]">
              {pendingComments} Pending
            </span>
          )}
        </button>
      </div>

      {/* Tab Content: Details */}
      {activeTab === 'details' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-4">Content Preview</h2>
              <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: post.content }} />
            </div>
          </div>
          
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <h3 className="text-xs font-bold uppercase text-slate-400 mb-3 tracking-widest">Metadata</h3>
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Author</p>
                  <p className="text-sm font-medium text-slate-900">{post.author_name || 'System / Auto'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1">Category</p>
                  <p className="text-sm font-medium text-slate-900">{post.category?.name || 'Uncategorized'}</p>
                </div>
                {post.source_url && (
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Source URL</p>
                    <a href={post.source_url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-secondary truncate block hover:underline">
                      {post.source_url}
                    </a>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <h3 className="text-xs font-bold uppercase text-slate-400 mb-3 tracking-widest">Featured Image</h3>
              {post.image ? (
                <div className="relative aspect-video rounded-xl overflow-hidden border border-slate-100">
                  <Image src={getImageUrl(post.image)} alt="Thumbnail" fill className="object-cover" />
                </div>
              ) : (
                <div className="aspect-video bg-slate-50 rounded-xl border border-slate-100 flex flex-col items-center justify-center text-slate-400">
                  <ImageIcon size={32} className="mb-2 opacity-50" />
                  <span className="text-xs font-medium">No Image</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab Content: Comments */}
      {activeTab === 'comments' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {comments.length === 0 ? (
            <div className="p-10 text-center flex flex-col items-center text-slate-500">
              <MessageSquare size={40} className="mb-4 text-slate-300" />
              <h3 className="text-lg font-bold text-slate-900 mb-1">No Comments Yet</h3>
              <p className="text-sm">There are no comments on this post.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {comments.map(comment => (
                <div key={comment.id} className={`p-5 flex gap-4 ${!comment.is_approved ? 'bg-amber-50/30' : ''}`}>
                  {/* Avatar */}
                  <div className="shrink-0 pt-1">
                    {comment.display_avatar ? (
                      <img src={getImageUrl(comment.display_avatar)} alt={comment.display_name} className="w-10 h-10 rounded-full object-cover border border-slate-200" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-slate-500">
                        {comment.display_name.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                  
                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4 mb-1">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-sm text-slate-900 truncate">{comment.display_name}</h4>
                          {!comment.is_approved && (
                            <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-[9px] font-bold uppercase tracking-wider rounded-sm">Pending</span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                          {comment.email && <span>{comment.email}</span>}
                          {comment.email && <span>•</span>}
                          <span className="flex items-center gap-1">
                            <Clock size={10} /> {moment(comment.created_at).format('MMM D, YYYY h:mm A')}
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 shrink-0">
                        {!comment.is_approved && (
                          <button
                            onClick={() => handleApprove(comment.id)}
                            disabled={approving === comment.id}
                            className="p-1.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded transition-colors"
                            title="Approve Comment"
                          >
                            {approving === comment.id ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} />}
                          </button>
                        )}
                        <button
                          onClick={() => confirmDelete(comment.id)}
                          className="p-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded transition-colors"
                          title="Delete Comment"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                    
                    <div className="mt-3 text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                      {comment.content}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-6">
              <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4">
                <AlertCircle size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Delete Comment?</h3>
              <p className="text-sm text-slate-500">
                Are you sure you want to permanently delete this comment? This action cannot be undone.
              </p>
            </div>
            <div className="px-6 py-4 bg-slate-50 flex items-center gap-3 justify-end">
              <button 
                onClick={() => {
                  setShowDeleteModal(false);
                  setCommentToDelete(null);
                }}
                disabled={deleting}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleDelete}
                disabled={deleting}
                className="px-4 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors flex items-center gap-2"
              >
                {deleting && <Loader2 size={14} className="animate-spin" />}
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
