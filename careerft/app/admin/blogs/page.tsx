'use client';

import React, { useState, useEffect } from 'react';
import { adminApi } from '@/lib/api';
import { getImageUrl, getCategoryTaxonomy, getCategoryTaxonomyArray } from '@/lib/util';
import { 
  FileText, 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  CheckCircle,
  Clock,
  Globe,
  Loader2,
  Play,
  Sparkles,
  BarChart2,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  XCircle,
  Eye
} from 'lucide-react';
import AdminBlogDrawer from './AdminBlogDrawer';
import BlogFetchDrawer from './BlogFetchDrawer';
import BlogFetchStatusIndicator from './BlogFetchStatusIndicator';
import AiRewriteModal from './AiRewriteModal';
import SocialShareModal from '../components/SocialShareModal';
import CancelScheduleModal from '../components/CancelScheduleModal';
import { Share2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface Blog {
  visits_count: number;
  visits_sum_views?: number;
  id: number;
  title: string;
  slug: string;
  source_type: string;
  status: string;
  author_name: string | null;
  image?: string | null;
  content?: string | null;
  created_at: string;
  category?: { id?: number; name: string; parent_id?: number | null };
  category_id?: number;
  tags?: string[];
  excerpt?: string;
  social_posts?: any[];
}

export default function AdminBlogsPage() {
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [categoryIdFilter, setCategoryIdFilter] = useState('');
  const [sortFilter, setSortFilter] = useState('');
  const [categories, setCategories] = useState<any[]>([]);

  // Debounce search — reset to page 1 on new search/filter
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  // UI State
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isScraperOpen, setIsScraperOpen] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [editingBlog, setEditingBlog] = useState<Blog | null>(null);
  const [selectedBlogId, setSelectedBlogId] = useState<number | null>(null);
  
  // Social Share State
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [shareData, setShareData] = useState<{ id: number; text: string; image: string | null }>({ id: 0, text: '', image: null });
  
  // Cancel Schedule State
  const [cancelScheduleId, setCancelScheduleId] = useState<number | null>(null);
  const [isCancelingSchedule, setIsCancelingSchedule] = useState(false);

  const fetchCategories = async () => {
    try {
      // Get a large number to ensure we have all categories for the tree
      const res = await adminApi.getCategories({ type: 'blog', per_page: 'all' });
      const rawCategories = Array.isArray(res) ? res : (res?.data ?? []);
      
      // Build hierarchy
      const map: Record<number, any> = {};
      rawCategories.forEach((cat: any) => {
        map[cat.id] = { ...cat, children: [] };
      });

      const roots: any[] = [];
      rawCategories.forEach((cat: any) => {
        if (cat.parent_id && map[cat.parent_id]) {
          map[cat.parent_id].children.push(map[cat.id]);
        } else {
          roots.push(map[cat.id]);
        }
      });

      // Flatten with indentation
      const flattened: any[] = [];
      const recurse = (node: any, level: number) => {
        flattened.push({ ...node, level });
        node.children.forEach((child: any) => recurse(child, level + 1));
      };

      roots.forEach(root => recurse(root, 0));
      setCategories(flattened);
    } catch (err) {
      console.error('Failed to fetch categories:', err);
    }
  };

  const fetchBlogs = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getBlogs({ 
        search: debouncedSearch, 
        status: statusFilter,
        source_type: sourceFilter,
        category_id: categoryIdFilter,
        sort: sortFilter,
        page,
      });
      setBlogs(res.data || []);
      setMeta(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
    if (typeof window !== 'undefined' && window.location.search.includes('new=true')) {
      handleOpenDrawer();
    }
  }, []);

  useEffect(() => {
    fetchBlogs();
  }, [page, debouncedSearch, statusFilter, sourceFilter, categoryIdFilter, sortFilter]);

  const confirmCancelSchedule = async () => {
    if (!cancelScheduleId) return;
    setIsCancelingSchedule(true);
    try {
      await adminApi.deleteSocialSchedule(cancelScheduleId);
      toast.success('Schedule cancelled');
      fetchBlogs();
      setCancelScheduleId(null);
    } catch (err: any) {
      toast.error(err.message || 'Failed to cancel schedule');
    } finally {
      setIsCancelingSchedule(false);
    }
  };

  const handleOpenDrawer = (blog: Blog | null = null) => {
    setEditingBlog(blog);
    setIsDrawerOpen(true);
  };

  const handleOpenAiModal = (id: number) => {
    setSelectedBlogId(id);
    setIsAiModalOpen(true);
  };

  const handleOpenShareModal = (blog: Blog) => {
    let textToShare = blog.title;
    if (blog.content) {
      const plainText = blog.content.replace(/<[^>]+>/g, '').trim();
      const halfLength = Math.floor(plainText.length / 2);
      let cutoff = plainText.lastIndexOf(' ', halfLength);
      if (cutoff === -1) cutoff = halfLength;
      textToShare = plainText.substring(0, cutoff) + '...';
    } else if (blog.excerpt) {
      textToShare = blog.excerpt;
    }
    
    setShareData({
      id: blog.id,
      text: textToShare,
      image: blog.image || null
    });
    setIsShareModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this blog post?')) return;
    try {
      await adminApi.deleteBlog(id);
      fetchBlogs();
    } catch (err) {
      console.error(err);
    }
  };

  const handleStatusChange = async (id: number, newStatus: string) => {
    try {
      await adminApi.updateBlog(id, { status: newStatus });
      fetchBlogs();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-primary">Blog Moderation</h1>
          <p className="text-sm mt-1 text-slate-500">
            Manage internal posts and approve Guardian articles.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsScraperOpen(true)}
            className="flex items-center gap-2 px-6 py-2 bg-white text-slate-600 border border-slate-200 font-bold rounded-xl shadow-sm hover:bg-slate-50 active:scale-95 transition-all"
          >
            <Globe size={16} className="text-blue-500" />
            <span>Fetch from API</span>
          </button>
          <button 
            onClick={() => handleOpenDrawer()}
            className="flex items-center gap-2 px-6 py-2 bg-[var(--secondary)] text-white font-bold rounded-xl shadow-lg hover:scale-105 active:scale-95 transition-all"
          >
            <Plus size={18} />
            <span>New Post</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      {(() => {
        // Use meta totals (full dataset) — never the current page slice
        const total     = meta?.total ?? 0;
        const published = meta?.stats?.published ?? 0;
        const drafts    = meta?.stats?.drafts ?? 0;
        const guardian  = meta?.stats?.guardian ?? 0;

        const cards = [
          {
            label: 'Total Posts',
            value: loading ? '—' : total,
            icon: <BarChart2 size={20} />,
            gradient: 'from-blue-500 to-indigo-600',
            bg: 'bg-blue-50',
            text: 'text-blue-600',
            border: 'border-blue-100',
            sub: meta?.last_page > 1 ? `Across ${meta.last_page} pages` : 'All sources combined',
          },
          {
            label: 'Published',
            value: loading ? '—' : published,
            icon: <CheckCircle size={20} />,
            gradient: 'from-emerald-500 to-teal-600',
            bg: 'bg-emerald-50',
            text: 'text-emerald-600',
            border: 'border-emerald-100',
            sub: 'Across all pages',
          },
          {
            label: 'Drafts',
            value: loading ? '—' : drafts,
            icon: <Clock size={20} />,
            gradient: 'from-amber-400 to-orange-500',
            bg: 'bg-amber-50',
            text: 'text-amber-600',
            border: 'border-amber-100',
            sub: 'Across all pages',
          },
          {
            label: 'Guardian',
            value: loading ? '—' : guardian,
            icon: <Globe size={20} />,
            gradient: 'from-violet-500 to-purple-600',
            bg: 'bg-violet-50',
            text: 'text-violet-600',
            border: 'border-violet-100',
            sub: 'Across all pages',
          },
        ];

        return (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {cards.map((card) => (
              <div
                key={card.label}
                className={`relative overflow-hidden rounded-2xl bg-white border ${card.border} shadow-sm p-5 flex flex-col gap-3 group hover:shadow-md transition-all duration-300`}
              >
                {/* Gradient accent bar */}
                <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${card.gradient} rounded-t-2xl`} />

                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-widest text-slate-400">
                    {card.label}
                  </span>
                  <span className={`${card.bg} ${card.text} ${card.border} border p-2 rounded-xl group-hover:scale-110 transition-transform`}>
                    {card.icon}
                  </span>
                </div>

                <div>
                  <div className="text-3xl font-black text-slate-900 tabular-nums">
                    {card.value}
                  </div>
                  <div className="text-xs font-medium text-slate-400 mt-0.5">{card.sub}</div>
                </div>
              </div>
            ))}
          </div>
        );
      })()}

      <BlogFetchStatusIndicator onCompleted={fetchBlogs} />

      {/* Main Layout Card */}
      <div className="rounded-3xl border border-gray-200 shadow-sm overflow-hidden bg-white">
        <div className="p-6 border-b border-gray-100 bg-slate-50/50 flex flex-col sm:flex-row items-center gap-4">
          <div className="relative flex-1 group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors" size={18} />
            <input 
              type="text" 
              placeholder="Search posts..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-12 pl-12 pr-6 rounded-2xl outline-none font-medium text-sm transition-all border-2 border-transparent focus:border-blue-100 bg-white text-slate-900"
            />
          </div>
          <select
            value={categoryIdFilter}
            onChange={(e) => { setCategoryIdFilter(e.target.value); setPage(1); }}
            className="h-12 px-6 rounded-2xl outline-none font-bold text-xs uppercase tracking-widest appearance-none transition-all cursor-pointer border-2 border-transparent hover:border-blue-50 bg-white text-slate-900 min-w-[200px]"
          >
            <option value="">All Categories</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>
                {cat.level > 0 ? `${'\u00A0'.repeat(cat.level * 2)}── ` : ''}
                {cat.name}
              </option>
            ))}
          </select>
          <select
            value={sourceFilter}
            onChange={(e) => { setSourceFilter(e.target.value); setPage(1); }}
            className="h-12 px-6 rounded-2xl outline-none font-bold text-xs uppercase tracking-widest appearance-none transition-all cursor-pointer border-2 border-transparent hover:border-blue-50 bg-white text-slate-900 min-w-[160px]"
          >
            <option value="">All Sources</option>
            <option value="internal">Internal</option>
            <option value="guardian">Guardian</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="h-12 px-6 rounded-2xl outline-none font-bold text-xs uppercase tracking-widest appearance-none transition-all cursor-pointer border-2 border-transparent hover:border-blue-50 bg-white text-slate-900 min-w-[160px]"
          >
            <option value="">All Statuses</option>
            <option value="draft">Drafts</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
          <select
            value={sortFilter}
            onChange={(e) => { setSortFilter(e.target.value); setPage(1); }}
            className="h-12 px-6 rounded-2xl outline-none font-bold text-xs uppercase tracking-widest appearance-none transition-all cursor-pointer border-2 border-transparent hover:border-blue-50 bg-white text-slate-900 min-w-[160px]"
          >
            <option value="">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="views">Most Viewed</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/30 border-b border-gray-100">
              <th className=""></th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Title</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Source</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Status</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Date</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                 
                  <td colSpan={5} className="px-8 py-20 text-center">
                    <Loader2 className="animate-spin mx-auto text-blue-600 mb-4" size={32} />
                    <span className="text-sm font-medium text-slate-400">Fetching blog posts...</span>
                  </td>
                </tr>
              ) : blogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center">
                    <div className="w-16 h-16 bg-slate-50 rounded-3xl flex items-center justify-center mx-auto mb-4">
                       <FileText size={24} className="text-slate-300" />
                    </div>
                    <p className="text-slate-400 font-bold italic">No blog posts found.</p>
                  </td>
                </tr>
              ) : (
                blogs.map((blog) => (
                  <tr key={blog.id} className="group hover:bg-slate-50 transition-colors">
                     <td className="pl-4 py-5">
                      <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center border border-gray-100 shadow-sm group-hover:scale-110 transition-transform overflow-hidden">
                          {blog.image ? (
                            <img src={getImageUrl(blog.image)} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <FileText className="text-blue-600" size={18} />
                          )}
                        </div>
                     </td>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-4">
                        <div>
                          <div className="text-[15px] font-bold text-slate-900">{blog.title}</div>
                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            <span className="inline-flex items-center text-[8px] font-black uppercase tracking-wider text-slate-400">
                              {getCategoryTaxonomyArray(blog.category_id || (blog.category as any)?.id, categories).length > 0 ? (
                                getCategoryTaxonomyArray(blog.category_id || (blog.category as any)?.id, categories).map((name, idx) => (
                                  <React.Fragment key={name}>
                                    {idx > 0 && <ChevronRight size={8} className="mx-1 shrink-0 text-slate-300" />}
                                    <span>{name}</span>
                                  </React.Fragment>
                                ))
                              ) : (
                                blog.category?.name || 'Uncategorized'
                              )}
                            </span>
                            {blog.tags && blog.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1 items-center">
                                <span className="text-[8px] font-bold text-slate-300">•</span>
                                {blog.tags.slice(0, 3).map((t: string) => (
                                  <span key={t} className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                                    #{t}
                                  </span>
                                ))}
                                {blog.tags.length > 3 && (
                                  <span className="text-[8px] font-black text-slate-400">
                                    +{blog.tags.length - 3}
                                  </span>
                                )}
                              </div>
                            )}
                            {blog.social_posts && blog.social_posts.some((p: any) => p.status === 'pending' || p.status === 'processing') && (
                              <div className="flex items-center gap-1">
                                <span className="text-[8px] font-bold text-slate-300">•</span>
                                <span 
                                  className="text-[8px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded flex items-center gap-1 cursor-help"
                                  title={blog.social_posts.filter((p: any) => p.status === 'pending' || p.status === 'processing').map((p: any) => `Scheduled for ${p.platforms?.map((pl: any) => pl.platform).join(', ')} at ${new Date(p.scheduled_at || p.created_at).toLocaleString()}`).join('\n')}
                                >
                                  <Share2 size={8} /> Scheduled
                                </span>
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const pendingPost = blog.social_posts?.find((p: any) => p.status === 'pending' || p.status === 'processing');
                                    if (pendingPost) setCancelScheduleId(pendingPost.id);
                                  }}
                                  className="text-red-400 hover:text-red-600 transition-colors ml-0.5"
                                  title="Cancel Schedule"
                                >
                                  <XCircle size={10} />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex flex-col">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                          {blog.source_type === 'guardian' ? (
                            <Globe size={14} className="text-blue-500" />
                          ) : blog.source_type === 'ai_rewrite' ? (
                            <Sparkles size={14} className="text-purple-500" />
                          ) : (
                            <FileText size={14} className="text-green-500" />
                          )}
                          {blog.source_type === 'guardian' ? 'Guardian' : blog.source_type === 'ai_rewrite' ? 'AI Rewritten' : 'Internal'}
                        </span>
                        {blog.author_name && (
                          <span className="text-[10px] font-medium text-slate-400 mt-0.5">By {blog.author_name}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex flex-col gap-2">
                        <span className={`w-fit inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border transition-all ${
                          blog.status === 'published' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                          blog.status === 'draft' ? 'bg-amber-50 text-amber-600 border-amber-100' :
                          'bg-slate-50 text-slate-600 border-gray-200'
                        }`}>
                          {blog.status === 'published' ? <CheckCircle size={12} /> : <Clock size={12} />}
                          {blog.status}
                        </span>
                        <div className="flex flex-col gap-0.5 items-center justify-center text-[10px] font-bold text-slate-400">
                          <div className="flex items-center gap-1">
                            <Eye size={12} className="text-slate-300" />
                            {blog.visits_sum_views || 0} Views
                          </div>
                          <div className="text-[9px] text-slate-400 font-medium">
                            {blog.visits_count || 0} Unique
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5 text-sm font-bold text-slate-400">
                      {new Date(blog.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-8 py-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          onClick={() => handleOpenAiModal(blog.id)}
                          className="p-2.5 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 hover:bg-blue-600 hover:text-white hover:shadow-lg transition-all"
                          title="AI Rewrite Assist"
                        >
                          <Sparkles size={16} />
                        </button>
                        <button 
                          onClick={() => handleOpenShareModal(blog)}
                          className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 hover:bg-indigo-600 hover:text-white hover:shadow-lg transition-all"
                          title="Share to Social Media"
                        >
                          <Share2 size={16} />
                        </button>
                        {blog.status === 'draft' && (
                          <button 
                            onClick={() => handleStatusChange(blog.id, 'published')}
                            className="p-2.5 rounded-xl bg-white border border-gray-100 text-emerald-500 hover:bg-emerald-50 hover:shadow-md transition-all"
                            title="Approve & Publish"
                          >
                            <CheckCircle size={16} />
                          </button>
                        )}
                        <button 
                          onClick={() => handleOpenDrawer(blog)}
                          className="p-2.5 rounded-xl bg-white border border-gray-100 text-slate-400 hover:text-blue-600 hover:shadow-md transition-all" 
                          title="Edit"
                        >
                          <Edit size={16} />
                        </button>
                        <button onClick={() => handleDelete(blog.id)} className="p-2.5 rounded-xl bg-white border border-gray-100 text-slate-400 hover:text-red-500 hover:shadow-md transition-all" title="Delete">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {meta && meta.last_page > 1 && (
          <div className="p-6 border-t border-gray-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">
              Showing <span className="text-slate-900">{meta.from || 0}–{meta.to || 0}</span> of <span className="text-slate-900">{meta.total}</span> posts
            </p>
            <div className="flex items-center gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
                className="p-2 rounded-xl border border-gray-200 bg-white text-slate-600 disabled:opacity-50 transition-all hover:bg-slate-50"
              >
                <ChevronLeft size={18} />
              </button>
              <div className="flex items-center gap-1">
                {[...Array(meta.last_page)].map((_, i) => {
                  const pageNum = i + 1;
                  // Only show current, first, last, and pages around current
                  if (
                    pageNum === 1 || 
                    pageNum === meta.last_page || 
                    (pageNum >= page - 1 && pageNum <= page + 1)
                  ) {
                    return (
                      <button 
                        key={pageNum}
                        onClick={() => setPage(pageNum)}
                        className={`w-10 h-10 rounded-xl font-bold text-xs transition-all ${
                          page === pageNum 
                            ? 'bg-blue-600 text-white shadow-md' 
                            : 'bg-white border border-gray-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  } else if (
                    pageNum === page - 2 || 
                    pageNum === page + 2
                  ) {
                    return <span key={pageNum} className="px-1 text-slate-400">...</span>;
                  }
                  return null;
                })}
              </div>
              <button
                disabled={page === meta.last_page}
                onClick={() => setPage(p => p + 1)}
                className="p-2 rounded-xl border border-gray-200 bg-white text-slate-600 disabled:opacity-50 transition-all hover:bg-slate-50"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>

      <AdminBlogDrawer 
        isOpen={isDrawerOpen} 
        onClose={() => setIsDrawerOpen(false)} 
        onSuccess={fetchBlogs} 
        blog={editingBlog} 
      />

      <BlogFetchDrawer 
        isOpen={isScraperOpen}
        onClose={() => setIsScraperOpen(false)}
        onSuccess={fetchBlogs}
      />

      <AiRewriteModal 
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        onSuccess={fetchBlogs}
        blogId={selectedBlogId}
        categories={categories}
      />

      <SocialShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        onSuccess={fetchBlogs}
        entityType="Blog"
        entityId={shareData.id}
        defaultText={shareData.text}
        defaultImage={shareData.image}
      />
      <CancelScheduleModal
        isOpen={cancelScheduleId !== null}
        onClose={() => setCancelScheduleId(null)}
        onConfirm={confirmCancelSchedule}
        loading={isCancelingSchedule}
      />
    </div>
  );
}
