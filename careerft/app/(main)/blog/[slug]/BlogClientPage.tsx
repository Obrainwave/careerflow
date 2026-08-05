'use client';

import React, { useEffect, useState, useRef } from 'react';
import { createLowlight, common } from 'lowlight';

// Lowlight instance for client-side code highlighting on post pages
const lowlight = createLowlight(common);

/** Convert a lowlight hast node to an HTML string */
function hastToHtml(node: any): string {
  if (!node) return '';
  if (node.type === 'text') {
    return (node.value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
  if (node.type === 'element') {
    // some hast versions use `class` instead of `className` or store strings
    let clsStr = '';
    const props = node.properties || {};
    if (Array.isArray(props.className)) {
      clsStr = props.className.join(' ');
    } else if (typeof props.className === 'string') {
      clsStr = props.className;
    } else if (Array.isArray(props.class)) {
      clsStr = props.class.join(' ');
    } else if (typeof props.class === 'string') {
      clsStr = props.class;
    }

    const tag = clsStr ? `<span class="${clsStr}">` : '<span>';
    const inner = (node.children ?? []).map(hastToHtml).join('');
    return `${tag}${inner}</span>`;
  }
  if (node.type === 'root') {
    return (node.children ?? []).map(hastToHtml).join('');
  }
  return '';
}
/** Unescape basic HTML entities */
function unescapeHtml(text: string): string {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function getPublicShareUrl(currentUrl: string): string {
  if (!currentUrl) return '';
  try {
    const urlObj = new URL(currentUrl);
    const isLocal =
      urlObj.hostname === 'localhost' ||
      urlObj.hostname === '127.0.0.1' ||
      urlObj.hostname.endsWith('.local') ||
      urlObj.hostname.endsWith('.test');

    if (isLocal) {
      urlObj.protocol = 'https:';
      urlObj.host = 'careerflow.io';
    }
    return urlObj.toString();
  } catch {
    return currentUrl;
  }
}

/** Pre-process HTML string to highlight code blocks synchronously */
function highlightCodeBlocks(html: string): string {
  if (!html) return '';

  return html.replace(/<pre[^>]*><code(?:\s+class="language-([^"]+)")?[^>]*>([\s\S]*?)<\/code><\/pre>/g, (match, lang, codeContent) => {
    try {
      const unescaped = unescapeHtml(codeContent);
      let result;

      if (lang && lowlight.registered(lang)) {
        result = lowlight.highlight(lang, unescaped);
      } else {
        // highlightAuto can throw a SyntaxError when the code content
        // contains an invalid regex range (e.g. /[z-a]/). Wrap it in its
        // own guard so we silently fall back to the raw match instead of
        // surfacing a console SyntaxError.
        try {
          result = lowlight.highlightAuto(unescaped);
        } catch {
          return match;
        }
      }

      const highlightedHtml = hastToHtml(result);
      const langClass = lang ? ` class="language-${lang}"` : '';

      return `<pre><code${langClass}>${highlightedHtml}</code></pre>`;
    } catch {
      return match; // fallback to original
    }
  });
}

import { useParams } from 'next/navigation';
import { jobBoardApi } from '@/lib/api';
import { getImageUrl, getCategoryTaxonomy, getCategoryTaxonomyArray } from '@/lib/util';
import {
  Loader2,
  ArrowLeft,
  Calendar,
  User,
  Globe,
  Share2,
  Clock,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Link as LinkIcon,
  Check
} from 'lucide-react';
import { FaFacebook, FaLinkedin, FaXTwitter, FaWhatsapp, FaReddit, FaInstagram, FaQuora, FaMedium, FaTiktok, FaPinterest } from "react-icons/fa6";
import toast from 'react-hot-toast';
import Link from 'next/link';
import Image from 'next/image';
import { AdUnit, LiveAdvertBanner } from '../../components/Cards';
import AdSlot from '../../components/AdSlot';
import BlogComments from '../components/BlogComments';
import BlogTracker from '../../components/BlogTracker';

export interface BlogPost {
  id: number;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  source_url: string | null;
  author_name: string | null;
  author?: {
    name: string;
    avatar?: string;
    title?: string;
    specialty?: string;
    about?: string;
    website?: string;
    social_media?: Array<{ platform: string; url: string }>;
  } | null;
  source_type: string;
  created_at: string;
  reading_time?: number;
  category?: { id?: number; name: string; parent_id?: number | null };
  category_id?: number;
  image?: string;
  tags?: string[];
  metadata?: {
    thumbnail?: string;
  };
}

export default function BlogClientPage({ slug, initialPost }: { slug: string, initialPost: BlogPost | null }) {

  const [post, setPost] = useState<BlogPost | null>(initialPost);
  const [relatedPosts, setRelatedPosts] = useState<BlogPost[]>([]);
  const [adjacentPosts, setAdjacentPosts] = useState<{ previous: BlogPost | null; next: BlogPost | null }>({ previous: null, next: null });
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



  const [categories, setCategories] = useState<any[]>([]);
  useEffect(() => {
    jobBoardApi.getCategories({ type: 'blog', per_page: 'all' })
      .then(res => {
        const data = res?.data ?? res;
        setCategories(Array.isArray(data) ? data : []);
      })
      .catch(err => console.error('Failed to load categories:', err));
  }, []);

  // Telemetry: track view and heartbeat logs
  useEffect(() => {
    if (!post) return;

    if (!sessionIdRef.current) {
      let sessionId = sessionStorage.getItem('careerflow_session_id');
      if (!sessionId) {
        sessionId = Math.random().toString(36).substring(2) + Date.now().toString(36);
        sessionStorage.setItem('careerflow_session_id', sessionId);
      }
      sessionIdRef.current = sessionId;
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

  useEffect(() => {
    if (post) {
      jobBoardApi.getRelatedBlogPosts(post.slug)
        .then(relatedRes => {
          setRelatedPosts(relatedRes);
        })
        .catch(err => console.error('Failed to fetch related posts:', err));

      jobBoardApi.getAdjacentBlogPosts(post.slug)
        .then(res => {
          setAdjacentPosts({ previous: res.previous ?? null, next: res.next ?? null });
        })
        .catch(err => console.error('Failed to fetch adjacent posts:', err));
    }
  }, [post]);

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
    }).catch(err => { });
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
  const publicUrl = getPublicShareUrl(shareUrl);
  const baseText = post ? (post.excerpt || post.title) : '';
  const textWithUrl = `${baseText} ${publicUrl}`;

  const handleCopyLink = () => {
    if (typeof window === 'undefined') return;
    navigator.clipboard.writeText(publicUrl);
    setIsCopied(true);
    toast.success('Link copied to clipboard!');
    handleShareClick();
    setTimeout(() => setIsCopied(false), 2000);
  };

  function openPopup(url: string) {
    const width = 600;
    const height = 520;
    const left = Math.round((window.screen.width - width) / 2);
    const top = Math.round((window.screen.height - height) / 2);
    window.open(
      url,
      'share_popup',
      `width=${width},height=${height},left=${left},top=${top},toolbar=no,menubar=no,scrollbars=yes,resizable=yes`
    );
  }

  function buildProxyUrl(shareUrl: string, shareTitle: string, shareDesc?: string) {
    const base = `${window.location.protocol}//${window.location.host}`;
    const params = new URLSearchParams({ url: shareUrl, title: shareTitle });
    if (shareDesc) params.set('description', shareDesc);
    return `${base}/api/share?${params.toString()}`;
  }

  // Twitter: text param works natively
  const shareTwitter = () => openPopup(`https://twitter.com/intent/tweet?text=${encodeURIComponent(textWithUrl)}`);
  // Facebook: scrapes OG tags — route through proxy so content always appears
  const shareFacebook = () => { if (publicUrl) openPopup(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(buildProxyUrl(publicUrl, post!.title, baseText))}`); };
  // LinkedIn: scrapes OG tags — route through proxy so content always appears
  const shareLinkedin = () => { if (publicUrl) openPopup(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(buildProxyUrl(publicUrl, post!.title, baseText))}`); };
  const shareWhatsapp = () => openPopup(`https://api.whatsapp.com/send?text=${encodeURIComponent(textWithUrl)}`);
  const shareReddit = () => { if (publicUrl) openPopup(`https://www.reddit.com/submit?url=${encodeURIComponent(publicUrl)}&title=${encodeURIComponent(baseText)}`); };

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
    <div className="min-h-screen">
      {post && <BlogTracker blogTitle={post.title} categoryName={post.category?.name} />}
      {/* Reading Progress Bar */}
      <div className="fixed top-0 left-0 w-full h-1 z-[100] bg-slate-100">
        <div
          className="h-full bg-secondary transition-all duration-150 ease-out shadow-[0_0_10px_rgba(37,99,235,0.5)]"
          style={{ width: `${scrollProgress * 100}%` }}
        />
      </div>

      {/* Hero Section */}
      <div className="bg-slate-50 pt-0 pb-24 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-1 gap-3">
            <Link href="/blog" className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-slate-400 hover:text-secondary transition-colors group">
              <div className="p-2 rounded-xl bg-white border border-slate-200 group-hover:border-secondary group-hover:translate-x-[-4px] transition-all">
                <ArrowLeft size={14} />
              </div>
              Back to Blog Posts
            </Link>
          </div>

          <div className="space-y-4">

            <div className="grid grid-cols-1 md:grid-cols-2 md:items-center justify-between gap-4 pt-2 space-y-3 md:space-y-0">
              <div className="flex flex-col md:flex-row justify-between md:justify-start gap-4 md:gap-6">
                <span className="inline-flex py-2 items-center justify-center px-4 py-1.5 rounded-full bg-white border border-slate-200 text-[10px] font-black uppercase tracking-widest text-secondary shadow-sm">
                  {getCategoryTaxonomyArray(post.category_id || post.category?.id, categories).length > 0 ? (
                    getCategoryTaxonomyArray(post.category_id || post.category?.id, categories).map((name, idx) => (
                      <React.Fragment key={name}>
                        {idx > 0 && <ChevronRight size={15} className="mx-1.5 shrink-0 font-bold" />}
                        <span>{name}</span>
                      </React.Fragment>
                    ))
                  ) : (
                    post.category?.name || 'Perspective'
                  )}
                </span>
                <div className="flex items-center justify-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  <Clock size={12} />
                  <span>{post.reading_time || 5} MIN READ</span>
                </div>
              </div>
              <div className="flex justify-between md:justify-end gap-4 md:gap-6">
                <div className="flex items-center gap-2 md:gap-3">
                  <div className="w-8 h-8 md:w-12 md:h-12 rounded-2xl bg-secondary/10 flex items-center justify-center text-secondary">
                    <User size={20} />
                  </div>
                  <div>
                    <p className="text-[8px] md:text-[10px] font-black uppercase tracking-widest text-slate-400">Written by</p>
                    <p className="text-xs md:text-sm font-bold text-primary">{post.author ? post.author.name : 'Editorial Team'}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 md:gap-3">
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
      </div>

      <div className="max-w-6xl mx-auto px-4 -mt-20 mb:-mt-16 relative z-10">
        <div className="w-full min-h-[280px] md:min-h-[450px] lg:min-h-[500px] flex items-end rounded-2xl overflow-hidden shadow-2xl border-4 border-white relative group">
          <Image src={thumbnail} alt={post.title} fill className="object-cover" priority />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/40 to-transparent" />
          <div className="relative z-10 p-6 md:p-12 w-full mt-24 md:mt-40">
            <h1 className="text-2xl md:text-4xl lg:text-5xl font-black text-white leading-[1.1] tracking-tight max-w-4xl drop-shadow-md">
              {post.title}
            </h1>
          </div>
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
            <button
              onClick={() => { shareTwitter(); handleShareClick(); }}
              className="p-3 rounded-2xl bg-slate-50 text-slate-400 hover:text-[#000000] hover:bg-slate-100 transition-all cursor-pointer"
              title="Share on X (Twitter)"
            >
              <FaXTwitter size={18} />
            </button>
            <button
              onClick={() => { shareFacebook(); handleShareClick(); }}
              className="p-3 rounded-2xl bg-slate-50 text-slate-400 hover:text-[#1877F2] hover:bg-blue-50 transition-all cursor-pointer"
              title="Share on Facebook"
            >
              <FaFacebook size={18} />
            </button>
            <button
              onClick={() => { shareLinkedin(); handleShareClick(); }}
              className="p-3 rounded-2xl bg-slate-50 text-slate-400 hover:text-[#0A66C2] hover:bg-blue-50 transition-all cursor-pointer"
              title="Share on LinkedIn"
            >
              <FaLinkedin size={18} />
            </button>
            <button
              onClick={() => { shareWhatsapp(); handleShareClick(); }}
              className="p-3 rounded-2xl bg-slate-50 text-slate-400 hover:text-[#25D366] hover:bg-emerald-50 transition-all cursor-pointer"
              title="Share on WhatsApp"
            >
              <FaWhatsapp size={18} />
            </button>
            <button
              onClick={() => { shareReddit(); handleShareClick(); }}
              className="p-3 rounded-2xl bg-slate-50 text-slate-400 hover:text-[#FF4500] hover:bg-orange-50 transition-all cursor-pointer"
              title="Share on Reddit"
            >
              <FaReddit size={18} />
            </button>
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
          {/* Code block styles for rendered Tiptap HTML */}
          <style>{`
            .blog-content pre {
              background: #0f172a;
              color: #e2e8f0;
              border-radius: 1rem;
              padding: 1.25rem 1.5rem;
              margin: 1.5rem 0;
              overflow-x: auto;
              font-family: 'Fira Code', 'Cascadia Code', 'Consolas', monospace;
              font-size: 0.9rem;
              line-height: 1.7;
              border: 1px solid #1e293b;
              box-shadow: 0 4px 24px rgba(0,0,0,0.18);
            }
            .blog-content pre code {
              background: none !important;
              color: inherit !important;
              padding: 0 !important;
              font-size: inherit !important;
              border-radius: 0 !important;
              border: none !important;
              font-weight: normal !important;
            }
            .blog-content code:not(pre code) {
              background: #f1f5f9;
              color: #7c3aed;
              padding: 0.15em 0.45em;
              border-radius: 0.4em;
              font-family: 'Fira Code', 'Cascadia Code', 'Consolas', monospace;
              font-size: 0.875em;
              font-weight: 600;
              border: 1px solid #e2e8f0;
            }
            /* Lowlight / hljs syntax token colors */
            .blog-content .hljs-keyword,
            .blog-content .hljs-selector-tag,
            .blog-content .hljs-built_in { color: #c084fc; font-weight: 600; }
            .blog-content .hljs-string,
            .blog-content .hljs-attr { color: #86efac; }
            .blog-content .hljs-number,
            .blog-content .hljs-literal,
            .blog-content .hljs-boolean { color: #fbbf24; }
            .blog-content .hljs-comment,
            .blog-content .hljs-quote { color: #94a3b8; font-style: italic; }
            .blog-content .hljs-function,
            .blog-content .hljs-title,
            .blog-content .hljs-title.function_ { color: #60a5fa; font-weight: 600; }
            .blog-content .hljs-variable,
            .blog-content .hljs-params { color: #f9a8d4; }
            .blog-content .hljs-type,
            .blog-content .hljs-class,
            .blog-content .hljs-title.class_ { color: #34d399; font-weight: 600; }
            .blog-content .hljs-tag { color: #fb923c; }
            .blog-content .hljs-attribute { color: #a78bfa; }
            .blog-content .hljs-operator,
            .blog-content .hljs-punctuation { color: #94a3b8; }
            .blog-content .hljs-meta,
            .blog-content .hljs-selector-id,
            .blog-content .hljs-selector-class { color: #fb923c; }
            .blog-content .hljs-deletion { color: #f87171; background: rgba(248,113,113,0.1); }
            .blog-content .hljs-addition { color: #86efac; background: rgba(134,239,172,0.1); }
          `}</style>
          <div className="blog-content prose prose-slate max-w-none prose-lg [&_table]:block [&_table]:w-full [&_table]:overflow-x-auto [&_tbody]:table [&_tbody]:w-full">
            {/* The actual HTML content from the editor */}
            <div dangerouslySetInnerHTML={{ __html: mounted ? highlightCodeBlocks(post.content) : post.content }} />
            {post.tags && post.tags.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold bg-blue-50/80 text-blue-600 border border-blue-100/50 shadow-sm"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : (
              <div />
            )}
          </div>

          {/* Social Media Share Buttons */}
          <div className="mt-8 pt-8 border-t border-slate-100 flex items-center gap-3 flex-wrap md:no-wrap">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 mr-4">Share this post:</span>
            <div className="flex items-center gap-2">
              <button onClick={() => { shareTwitter(); handleShareClick(); }} className="w-10 h-10 rounded-full bg-slate-50 text-[#000000] flex items-center justify-center hover:bg-blue-50 hover:text-blue-500 transition-all" title="Share on X"><FaXTwitter size={18} /></button>
              <button onClick={() => { shareLinkedin(); handleShareClick(); }} className="w-10 h-10 rounded-full bg-slate-50 text-[#0077B5] flex items-center justify-center hover:bg-blue-50 hover:text-blue-600 transition-all" title="Share on LinkedIn"><FaLinkedin size={18} /></button>
              <button onClick={() => { shareWhatsapp(); handleShareClick(); }} className="w-10 h-10 rounded-full bg-slate-50 text-[#25D366] flex items-center justify-center hover:bg-emerald-50 hover:text-emerald-500 transition-all" title="Share on WhatsApp"><FaWhatsapp size={18} /></button>
              <button onClick={() => { shareFacebook(); handleShareClick(); }} className="w-10 h-10 rounded-full bg-slate-50 text-[#1877F2] flex items-center justify-center hover:bg-blue-50 hover:text-[#1877F2] transition-all" title="Share on Facebook"><FaFacebook size={18} /></button>
              <button onClick={() => { shareReddit(); handleShareClick(); }} className="w-10 h-10 rounded-full bg-slate-50 text-[#ff4501] flex items-center justify-center hover:bg-orange-50 hover:text-[#FF4500] transition-all" title="Share on Reddit"><FaReddit size={18} /></button>
              <button onClick={handleCopyLink} className="w-10 h-10 rounded-full bg-slate-50 text-purple-700 flex items-center justify-center hover:bg-slate-100 hover:text-purple-600 transition-all shadow-sm">
                {isCopied ? <Check size={18} className="text-emerald-500" /> : <LinkIcon size={18} />}
              </button>
            </div>
          </div>

          {/* About Author Card */}
          {post.author && (
            <div className="mt-12">
              <h2 className="text-2xl md:text-3xl font-bold text-primary mb-4 w-full">The Author</h2>
              <div className="px-4 py-6 rounded-[1.5rem] bg-slate-50 border border-slate-100 flex flex-col sm:flex-row gap-6 items-center md:items-start">

                {post.author.avatar ? (
                  <div className="relative w-20 h-20 shrink-0 shadow-md rounded-2xl overflow-hidden">
                    <Image src={getImageUrl(post.author.avatar)} alt={post.author.name} fill className="object-cover" />
                  </div>
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 font-bold text-2xl uppercase shrink-0 shadow-sm">
                    {post.author.name[0]}
                  </div>
                )}
                <div className="flex-1">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2">
                    <div>
                      <h3 className="text-xl font-black text-slate-900 text-center md:text-left">{post.author.name}</h3>
                      {(post.author.title || post.author.specialty) && (
                        <p className="text-sm font-bold text-slate-500 text-center md:text-left">
                          {post.author.title} {post.author.title && post.author.specialty ? ' • ' : ''} {post.author.specialty}
                        </p>
                      )}
                    </div>
                    {(post.author.website || (post.author.social_media && post.author.social_media.length > 0)) && (
                      <div className="flex items-center justify-center md:justify-end flex-wrap gap-2 mt-4 sm:mt-0">
                        {post.author.website && (
                          <a href={post.author.website} target="_blank" rel="noopener noreferrer" className="p-2 rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-secondary hover:border-secondary transition-all" title="Website">
                            <Globe size={16} />
                          </a>
                        )}
                        {post.author.social_media?.map((social: any, idx: number) => {
                          const plat = social.platform.toLowerCase();
                          let Icon: React.ElementType = LinkIcon;
                          if (plat.includes('linkedin')) Icon = FaLinkedin;
                          else if (plat.includes('twitter') || plat.includes('x')) Icon = FaXTwitter;
                          else if (plat.includes('facebook')) Icon = FaFacebook;
                          else if (plat.includes('instagram')) Icon = FaInstagram;
                          else if (plat.includes('reddit')) Icon = FaReddit;
                          else if (plat.includes('quora')) Icon = FaQuora;
                          else if (plat.includes('medium')) Icon = FaMedium;
                          else if (plat.includes('tiktok')) Icon = FaTiktok;
                          else if (plat.includes('pinterest')) Icon = FaPinterest;

                          return (
                            <a key={idx} href={social.url} target="_blank" rel="noopener noreferrer" className="p-2 rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-secondary hover:border-secondary transition-all" title={social.platform}>
                              <Icon size={16} />
                            </a>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  <p className="text-slate-600 text-sm leading-relaxed font-medium mt-3 text-center md:text-left">{post.author.about}</p>
                </div>
              </div>
            </div>
          )}

          <div className="pt-6 border-t border-slate-100 cursor-pointer" onClick={handleAdClick}>
            <AdSlot page="blog_post" position="below_header" />
            <AdSlot page="blog_post" position="in_feed" /><br />
            <LiveAdvertBanner placement="inblog-details" fallbackSlot="inblog-details" />
          </div>

          {/* Previous / Next Navigation */}
          {(adjacentPosts.previous || adjacentPosts.next) && (
            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Previous */}
              {adjacentPosts.previous ? (
                <Link
                  href={`/blog/${adjacentPosts.previous.slug}`}
                  className="group flex flex-col gap-2 p-5 rounded-2xl border border-slate-100 bg-slate-50 hover:border-secondary/40 hover:bg-secondary/5 transition-all duration-200 shadow-sm"
                >
                  <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400 group-hover:text-secondary transition-colors">
                    <ChevronLeft size={13} />
                    Previous
                  </span>
                  <p className="text-sm font-bold text-slate-800 leading-snug group-hover:text-secondary transition-colors line-clamp-2">
                    {adjacentPosts.previous.title}
                  </p>
                  {adjacentPosts.previous.category?.name && (
                    <span className="text-[10px] font-semibold text-slate-400">{adjacentPosts.previous.category.name}</span>
                  )}
                </Link>
              ) : (
                <div />
              )}

              {/* Next */}
              {adjacentPosts.next ? (
                <Link
                  href={`/blog/${adjacentPosts.next.slug}`}
                  className="group flex flex-col gap-2 p-5 rounded-2xl border border-slate-100 bg-slate-50 hover:border-secondary/40 hover:bg-secondary/5 transition-all duration-200 shadow-sm sm:items-end text-left sm:text-right"
                >
                  <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400 group-hover:text-secondary transition-colors sm:flex-row-reverse">
                    <ChevronRight size={13} />
                    Next
                  </span>
                  <p className="text-sm font-bold text-slate-800 leading-snug group-hover:text-secondary transition-colors line-clamp-2">
                    {adjacentPosts.next.title}
                  </p>
                  {adjacentPosts.next.category?.name && (
                    <span className="text-[10px] font-semibold text-slate-400">{adjacentPosts.next.category.name}</span>
                  )}
                </Link>
              ) : (
                <div />
              )}
            </div>
          )}

          <BlogComments slug={slug} />

        </div>

        {/* Right Sidebar (Read Next) */}
        <aside className="lg:w-80 shrink-0 space-y-12">
          <AdSlot page="blog_post" position="right_sidebar" />
          <div>
            <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4">Read Next</h3>
            <div className="space-y-8">
              {relatedPosts.length > 0 ? relatedPosts.map((rpost) => (
                <Link href={`/blog/${rpost.slug}`} key={rpost.id} className="block group cursor-pointer">
                  <p className="inline-flex items-center text-[10px] font-black text-secondary uppercase tracking-widest mb-2">{getCategoryTaxonomyArray(rpost.category_id || rpost.category?.id, categories).length > 0 ? (
                    getCategoryTaxonomyArray(rpost.category_id || rpost.category?.id, categories).map((name, idx) => (
                      <React.Fragment key={name}>
                        {idx > 0 && <ChevronRight size={8} className="mx-1 shrink-0" />}
                        <span>{name}</span>
                      </React.Fragment>
                    ))
                  ) : (
                    rpost.category?.name || 'Perspective'
                  )}</p>
                  <h4 className="font-bold text-slate-800 leading-snug group-hover:text-secondary transition-colors">{rpost.title}</h4>
                </Link>
              )) : (
                <p className="text-sm font-medium text-slate-400">More coming soon.</p>
              )}
            </div>
          </div>

          <form onSubmit={handleNewsletterSubmit} className="p-8 rounded-[2rem] bg-primary text-white space-y-4">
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
