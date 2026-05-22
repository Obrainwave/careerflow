'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'next/navigation';
import { jobBoardApi } from '@/lib/api';
import { getImageUrl } from '@/lib/util';
import { 
  Loader2, 
  ArrowLeft, 
  Calendar, 
  User, 
  Globe, 
  Share2, 
  Clock, 
  Bookmark,
  MessageSquare,
  Link as LinkIcon,
  Check
} from 'lucide-react';
import { FaFacebook, FaLinkedin, FaXTwitter, FaWhatsapp, FaReddit } from "react-icons/fa6";
import toast from 'react-hot-toast';
import Link from 'next/link';
import { AdUnit, LiveAdvertBanner } from '../../components/Cards';
import BlogComments from '../../components/BlogComments';

export interface BlogPost {
  id: number;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  source_url: string | null;
  author_name: string | null;
  source_type: string;
  created_at: string;
  reading_time?: number;
  category?: { id?: number; name: string };
  image?: string;
  tags?: string[];
  metadata?: {
    thumbnail?: string;
  };
}

export default function BlogClientPage({ slug, initialPost }: { slug: string, initialPost: BlogPost | null }) {
  
  const [post, setPost] = useState<BlogPost | null>(initialPost);
  const [relatedPosts, setRelatedPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [isSubscribing, setIsSubscribing] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const sessionIdRef = useRef<string | null>(null);

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (initialPost?.category?.id) {
      jobBoardApi.getBlogPosts({ category_id: initialPost.category.id, page: 1 })
        .then(relatedRes => {
          const filtered = (relatedRes.data || []).filter((p: BlogPost) => p.id !== initialPost.id).slice(0, 3);
          setRelatedPosts(filtered);
        })
        .catch(err => console.error('Failed to fetch related posts:', err));
    }
  }, [initialPost]);

  // Telemetry: track view and heartbeat logs
  useEffect(() => {
    if (!post) return;

    if (!sessionIdRef.current) {
      sessionIdRef.current = Math.random().toString(36).substring(2) + Date.now().toString(36);
    }

    const referrer = typeof document !== 'undefined' ? document.referrer : '';
    
    // Log the initial view page view
    jobBoardApi.trackBlogEngagement(slug, {
      session_id: sessionIdRef.current,
      action: 'view',
      referrer: referrer
    }).catch(err => console.error('Failed to log blog page view:', err));

    // Send heartbeat every 10 seconds to update read duration
    const interval = setInterval(() => {
      if (!sessionIdRef.current) return;
      jobBoardApi.trackBlogEngagement(slug, {
        session_id: sessionIdRef.current,
        action: 'heartbeat',
        duration: 10
      }).catch(err => console.error('Failed to log blog heartbeat:', err));
    }, 10000);

    return () => clearInterval(interval);
  }, [post, slug]);

  const handleAdClick = () => {
    if (!sessionIdRef.current) return;
    const randomRevenue = parseFloat((0.20 + Math.random() * 0.80).toFixed(2)); // estimated $0.20 - $1.00 EPMV share
    jobBoardApi.trackBlogEngagement(slug, {
      session_id: sessionIdRef.current,
      action: 'ad_click',
      revenue: randomRevenue
    })
    .then(() => toast.success('Ad interaction tracked!'))
    .catch(err => console.error('Failed to track ad click:', err));
  };

  const handleShareClick = () => {
    if (!sessionIdRef.current) return;
    // Log small revenue for sharing interactions
    jobBoardApi.trackBlogEngagement(slug, {
      session_id: sessionIdRef.current,
      action: 'ad_click',
      revenue: 0.15
    }).catch(err => {});
  };

  useEffect(() => {
    const handleScroll = () => {
      const totalScroll = document.documentElement.scrollTop;
      const windowHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const scroll = totalScroll / windowHeight;
      setScrollProgress(scroll);
    };

    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail) return;
    setIsSubscribing(true);
    try {
      const res = await jobBoardApi.subscribeNewsletter({ email: newsletterEmail });
      toast.success(res.message || 'Successfully subscribed!');
      setNewsletterEmail('');
    } catch (error: any) {
      toast.error(error.message || 'Failed to subscribe');
    } finally {
      setIsSubscribing(false);
    }
  };

  const [isCopied, setIsCopied] = useState(false);
  const shareUrl = mounted && typeof window !== 'undefined' ? window.location.href : '';
  const shareText = post ? encodeURIComponent(post.title) : '';

  const handleCopyLink = () => {
    if (typeof window === 'undefined') return;
    navigator.clipboard.writeText(shareUrl);
    setIsCopied(true);
    toast.success('Link copied to clipboard!');
    handleShareClick();
    setTimeout(() => setIsCopied(false), 2000);
  };

  const shareLinks = {
    twitter: `https://twitter.com/intent/tweet?text=${shareText}&url=${encodeURIComponent(shareUrl)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
    whatsapp: `https://api.whatsapp.com/send?text=${shareText}%20${encodeURIComponent(shareUrl)}`,
    reddit: `https://www.reddit.com/submit?url=${encodeURIComponent(shareUrl)}&title=${shareText}`,
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-48 gap-4">
        <Loader2 size={32} className="animate-spin text-secondary" />
        <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Loading Insight...</p>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="text-center py-48 px-6">
        <div className="text-6xl mb-6">🔍</div>
        <h1 className="text-3xl font-black text-slate-900 mb-4 tracking-tight">Article not found</h1>
        <p className="text-slate-500 mb-8 max-w-sm mx-auto">This piece may have been moved or archived. Check our latest insights instead.</p>
        <Link href="/blog" className="inline-flex items-center gap-2 px-8 py-4 bg-primary text-white font-bold rounded-2xl shadow-xl hover:scale-105 transition-all">
          <ArrowLeft size={18} />
          Browse Blog
        </Link>
      </div>
    );
  }

  const thumbnailRaw = post.image || post.metadata?.thumbnail;
  const thumbnail = thumbnailRaw ? getImageUrl(thumbnailRaw) : `https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?auto=format&fit=crop&q=80&w=1200&sig=${post.id}`;

  return (
    <div className="min-h-screen bg-white">
      {/* Reading Progress Bar */}
      <div className="fixed top-0 left-0 w-full h-1 z-[100] bg-slate-100">
        <div 
          className="h-full bg-secondary transition-all duration-150 ease-out shadow-[0_0_10px_rgba(37,99,235,0.5)]" 
          style={{ width: `${scrollProgress * 100}%` }}
        />
      </div>

      {/* Hero Section */}
      <div className="bg-slate-50 pt-2 pb-24 px-4">
        <div className="max-w-4xl mx-auto">
          <Link href="/blog" className="inline-flex items-center gap-2 mb-6 text-xs font-black uppercase tracking-widest text-slate-400 hover:text-secondary transition-colors group">
            <div className="p-2 rounded-xl bg-white border border-slate-200 group-hover:border-secondary group-hover:translate-x-[-4px] transition-all">
              <ArrowLeft size={14} />
            </div>
            Back to Editorial
          </Link>

          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <span className="px-4 py-1.5 rounded-full bg-white border border-slate-200 text-[10px] font-black uppercase tracking-widest text-secondary shadow-sm">
                {post.category?.name || 'Perspective'}
              </span>
              <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                <Clock size={12} />
                <span>{post.reading_time || 5} MIN READ</span>
              </div>
            </div>

            <h1 className="text-xl md:text-4xl font-black text-primary leading-[1.05] tracking-tight">
              {post.title}
            </h1>

            {post.tags && post.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {post.tags.map((tag) => (
                  <span 
                    key={tag} 
                    className="inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold bg-blue-50/80 text-blue-600 border border-blue-100/50 shadow-sm"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-row items-center gap-8 pt-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 md:w-12 md:h-12 rounded-2xl bg-secondary/10 flex items-center justify-center text-secondary">
                  <User size={20} />
                </div>
                <div>
                  <p className="text-[8px] md:text-[10px] font-black uppercase tracking-widest text-slate-400">Written by</p>
                  <p className="text-xs md:text-sm font-bold text-primary">{post.author_name || 'Editorial Team'}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-8 h-8 md:w-12 md:h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-500">
                  <Calendar size={20} />
                </div>
                <div>
                  <p className="text-[8px] md:text-[10px] font-black uppercase tracking-widest text-slate-400">Published</p>
                  <p className="text-xs md:text-sm font-bold text-primary">
                    {mounted 
                      ? new Date(post.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
                      : new Date(post.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
                    }
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 -mt-16 relative z-10">
        <div className="w-full aspect-[21/9] rounded-3xl overflow-hidden shadow-2xl border-4 border-white">
          <img src={thumbnail} alt={post.title} className="w-full h-full object-cover" />
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 py-8 md:py-20 flex flex-col lg:flex-row gap-16">
        {/* Sticky Sidebar (Left) */}
        <aside className="lg:w-16 shrink-0 lg:sticky lg:top-32 self-start hidden lg:flex flex-col items-center gap-6">
          <div className="p-3 rounded-2xl bg-slate-50 text-slate-400 hover:text-secondary hover:bg-secondary/5 transition-all cursor-pointer" title="Bookmark">
            <Bookmark size={20} />
          </div>
          <div className="w-px h-8 bg-slate-100" />
          <div className="flex flex-col gap-4">
             <a 
               href={shareLinks.twitter} 
               target="_blank" 
               rel="noopener noreferrer" 
               onClick={handleShareClick}
               className="p-3 rounded-2xl bg-slate-50 text-slate-400 hover:text-[#000000] hover:bg-slate-100 transition-all cursor-pointer" 
               title="Share on X (Twitter)"
             >
               <FaXTwitter size={18} />
             </a>
             <a 
               href={shareLinks.facebook} 
               target="_blank" 
               rel="noopener noreferrer" 
               onClick={handleShareClick}
               className="p-3 rounded-2xl bg-slate-50 text-slate-400 hover:text-[#1877F2] hover:bg-blue-50 transition-all cursor-pointer" 
               title="Share on Facebook"
             >
               <FaFacebook size={18} />
             </a>
             <a 
               href={shareLinks.linkedin} 
               target="_blank" 
               rel="noopener noreferrer" 
               onClick={handleShareClick}
               className="p-3 rounded-2xl bg-slate-50 text-slate-400 hover:text-[#0A66C2] hover:bg-blue-50 transition-all cursor-pointer" 
               title="Share on LinkedIn"
             >
               <FaLinkedin size={18} />
             </a>
             <a 
               href={shareLinks.whatsapp} 
               target="_blank" 
               rel="noopener noreferrer" 
               onClick={handleShareClick}
               className="p-3 rounded-2xl bg-slate-50 text-slate-400 hover:text-[#25D366] hover:bg-emerald-50 transition-all cursor-pointer" 
               title="Share on WhatsApp"
             >
               <FaWhatsapp size={18} />
             </a>
             <a 
               href={shareLinks.reddit} 
               target="_blank" 
               rel="noopener noreferrer" 
               onClick={handleShareClick}
               className="p-3 rounded-2xl bg-slate-50 text-slate-400 hover:text-[#FF4500] hover:bg-orange-50 transition-all cursor-pointer" 
               title="Share on Reddit"
             >
               <FaReddit size={18} />
             </a>
             <button 
               onClick={handleCopyLink}
               className="p-3 rounded-2xl bg-slate-50 text-slate-400 hover:text-secondary hover:bg-secondary/5 transition-all cursor-pointer" 
               title="Copy Link"
             >
               {isCopied ? <Check size={18} className="text-emerald-500" /> : <LinkIcon size={18} />}
             </button>
          </div>
        </aside>

        {/* Article Body */}
        <div className="flex-1 min-w-0 overflow-hidden" ref={contentRef}>
          <div className="prose prose-slate max-w-none prose-lg [&_table]:block [&_table]:w-full [&_table]:overflow-x-auto [&_tbody]:table [&_tbody]:w-full">
            {/* The actual HTML content from the editor */}
            <div dangerouslySetInnerHTML={{ __html: post.content }} />
          </div>

          <div className="mt-10 pt-12 border-t border-slate-100 cursor-pointer" onClick={handleAdClick}>
             <LiveAdvertBanner placement="inblog-details" fallbackSlot="inblog-details" />
          </div>
          
          {/* Engagement Footer */}
          <div className="mt-10 flex flex-col md:flex-row items-center justify-between gap-8 p-6 md:p-12 rounded-2xl md:rounded-[1.5rem] bg-primary text-white overflow-hidden relative shadow-2xl">
            <div className="absolute top-0 right-0 w-64 h-64 bg-secondary/10 rounded-full blur-3xl translate-x-1/2 translate-y-[-50%]" />
            <div className="relative z-10 text-center md:text-left">
              <h3 className="text-xl md:text-2xl font-black mb-2 leading-tight">Think this could help someone?</h3>
              <p className="text-sm md:text-base text-white/60 font-medium">Share this perspective with your professional circle.</p>
            </div>
            <div className="flex items-center gap-1.5 md:gap-3 relative z-10 over">
              <a 
                href={shareLinks.twitter} 
                target="_blank" 
                rel="noopener noreferrer" 
                onClick={handleShareClick}
                className="w-10 h-10 md:w-12 md:h-12 rounded-md md:rounded-xl bg-white/10 flex items-center justify-center hover:bg-white/20 transition-all"
                title="Share on X"
              >
                <FaXTwitter size={20} />
              </a>
              <a 
                href={shareLinks.linkedin} 
                target="_blank" 
                rel="noopener noreferrer" 
                onClick={handleShareClick}
                className="w-10 md:w-12 h-10 md:h-12 rounded-md md:rounded-xl bg-white/10 flex items-center justify-center hover:bg-white/20 transition-all"
                title="Share on LinkedIn"
              >
                <FaLinkedin size={20} />
              </a>
              <a 
                href={shareLinks.whatsapp} 
                target="_blank" 
                rel="noopener noreferrer" 
                onClick={handleShareClick}
                className="w-10 md:w-12 h-10 md:h-12 rounded-md md:rounded-xl bg-white/10 flex items-center justify-center hover:bg-white/20 transition-all"
                title="Share on WhatsApp"
              >
                <FaWhatsapp size={20} />
              </a>
              <a 
                href={shareLinks.facebook} 
                target="_blank" 
                rel="noopener noreferrer" 
                onClick={handleShareClick}
                className="w-10 md:w-12 h-10 md:h-12 rounded-md md:rounded-xl bg-white/10 flex items-center justify-center hover:bg-white/20 transition-all"
                title="Share on Facebook"
              >
                <FaFacebook size={20} />
              </a>
              <a 
                href={shareLinks.reddit} 
                target="_blank" 
                rel="noopener noreferrer" 
                onClick={handleShareClick}
                className="w-10 md:w-12 h-10 md:h-12 rounded-md md:rounded-xl bg-white/10 flex items-center justify-center hover:bg-white/20 transition-all"
                title="Share on Reddit"
              >
                <FaReddit size={20} />
              </a>
              <button 
                onClick={handleCopyLink}
                className={`w-10 md:w-12 h-10 md:h-12 rounded-md md:rounded-xl flex items-center justify-center transition-all shadow-xl ${isCopied ? 'bg-emerald-500 text-white' : 'bg-white text-primary hover:scale-105 active:scale-95'}`}
                title="Copy Link"
              >
                {isCopied ? <Check size={20} /> : <LinkIcon size={20} />}
              </button>
            </div>
          </div>

          <BlogComments slug={slug} />

        </div>

        {/* Right Sidebar (Read Next) */}
        <aside className="lg:w-80 shrink-0 space-y-12">
          <div>
            <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-6">Read Next</h3>
            <div className="space-y-8">
              {relatedPosts.length > 0 ? relatedPosts.map((rpost) => (
                <Link href={`/blog/${rpost.slug}`} key={rpost.id} className="block group cursor-pointer">
                  <p className="text-[10px] font-black text-secondary uppercase tracking-widest mb-2">{rpost.category?.name || 'Perspective'}</p>
                  <h4 className="font-bold text-slate-900 leading-snug group-hover:text-secondary transition-colors">{rpost.title}</h4>
                </Link>
              )) : (
                <p className="text-sm font-medium text-slate-400">More coming soon.</p>
              )}
            </div>
          </div>

          <form onSubmit={handleNewsletterSubmit} className="p-8 rounded-[2rem] bg-slate-900 text-white space-y-4">
             <MessageSquare className="text-secondary" size={32} />
             <h4 className="text-xl font-black leading-tight">Join the conversation.</h4>
             <p className="text-white/50 text-sm font-medium leading-relaxed">Get weekly career signals and editorial deep-dives delivered to your inbox.</p>
             <input 
                type="email" 
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Email address" 
                required
                className="w-full h-12 px-5 rounded-xl bg-white/10 border border-white/10 outline-none focus:border-secondary transition-all text-sm font-medium" 
             />
             <button 
                type="submit" 
                disabled={isSubscribing}
                className="w-full py-3 bg-secondary text-white font-bold rounded-xl shadow-lg hover:brightness-110 transition-all flex justify-center items-center gap-2 disabled:opacity-70"
             >
               {isSubscribing ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
               {isSubscribing ? 'Subscribing...' : 'Subscribe'}
             </button>
          </form>
        </aside>
      </main>
    </div>
  );
}
