'use client';

import React, { useEffect, useState } from 'react';
import {
  Check,
  Link as LinkIcon
} from 'lucide-react';
import { FaFacebook, FaLinkedin, FaXTwitter, FaWhatsapp, FaReddit } from "react-icons/fa6";
import toast from 'react-hot-toast';

interface ShareButtonsProps {
  title: string;
  excerpt?: string;
  type?: 'job' | 'travel' | 'blog';
  image?: string;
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
      urlObj.host = 'zuqolab.com';
    }
    return urlObj.toString();
  } catch {
    return currentUrl;
  }
}

/**
 * Build a URL to our /api/share proxy page.
 * Facebook and LinkedIn scrape OG tags from the URL passed to their sharer,
 * not from URL params. By pointing them at this proxy (which embeds OG tags
 * as HTML meta tags and then JS-redirects humans to the real page) we ensure
 * share dialogs always show correct title, description and image.
 */
function buildProxyUrl({
  url,
  title,
  description,
  image,
}: {
  url: string;
  title: string;
  description?: string;
  image?: string;
}): string {
  const base = typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.host}`
    : 'https://zuqolab.com';

  const params = new URLSearchParams({ url, title });
  if (description) params.set('description', description);
  if (image)       params.set('image', image);

  return `${base}/api/share?${params.toString()}`;
}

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

export default function ShareButtons({ title, excerpt = '', type = 'blog', image }: ShareButtonsProps) {
  const [mounted, setMounted] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const shareUrl = mounted && typeof window !== 'undefined' ? window.location.href : '';
  const publicUrl = getPublicShareUrl(shareUrl);

  const getBaseText = () => {
    if (type === 'job') return `We are hiring: ${title}`;
    if (type === 'blog') return excerpt || title;
    return title;
  };

  const baseText = getBaseText();
  const textWithUrl = `${baseText} ${publicUrl}`;

  const handleCopyLink = () => {
    if (typeof window === 'undefined') return;
    navigator.clipboard.writeText(publicUrl);
    setIsCopied(true);
    toast.success('Link copied to clipboard!');
    setTimeout(() => setIsCopied(false), 2000);
  };

  // ─── Per-platform share handlers ────────────────────────────────────────────
  // Twitter: text param works natively
  const handleTwitter = () => {
    openPopup(`https://twitter.com/intent/tweet?text=${encodeURIComponent(textWithUrl)}`);
  };

  // Facebook: scrapes OG tags from the shared URL — route through our proxy
  const handleFacebook = () => {
    if (!publicUrl) { toast.error('URL not ready, please try again.'); return; }
    const proxyUrl = buildProxyUrl({ url: publicUrl, title, description: baseText, image });
    openPopup(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(proxyUrl)}`);
  };

  // LinkedIn: scrapes OG tags from the shared URL — route through our proxy
  const handleLinkedin = () => {
    if (!publicUrl) { toast.error('URL not ready, please try again.'); return; }
    const proxyUrl = buildProxyUrl({ url: publicUrl, title, description: baseText, image });
    openPopup(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(proxyUrl)}`);
  };

  // WhatsApp: supports pre-filled text
  const handleWhatsapp = () => {
    openPopup(`https://api.whatsapp.com/send?text=${encodeURIComponent(textWithUrl)}`);
  };

  // Reddit: supports title param alongside URL
  const handleReddit = () => {
    if (!publicUrl) { toast.error('URL not ready, please try again.'); return; }
    openPopup(`https://www.reddit.com/submit?url=${encodeURIComponent(publicUrl)}&title=${encodeURIComponent(baseText)}`);
  };

  const labelText = type === 'job'
    ? 'Share this job opportunity:'
    : type === 'travel'
      ? 'Share this career path:'
      : 'Share this post:';

  return (
    <div className="mt-8 pt-8 border-t border-slate-100 flex items-center gap-3 flex-wrap md:no-wrap">
      <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 mr-4">{labelText}</span>
      <div className="flex items-center gap-2 flex-wrap">
        <button onClick={handleTwitter} className="w-10 h-10 rounded-full bg-slate-50 text-[#000000] flex items-center justify-center hover:bg-blue-50 hover:text-blue-500 transition-all" title="Share on X"><FaXTwitter size={18} /></button>
        <button onClick={handleLinkedin} className="w-10 h-10 rounded-full bg-slate-50 text-[#0077B5] flex items-center justify-center hover:bg-blue-50 hover:text-blue-600 transition-all" title="Share on LinkedIn"><FaLinkedin size={18} /></button>
        <button onClick={handleWhatsapp} className="w-10 h-10 rounded-full bg-slate-50 text-[#25D366] flex items-center justify-center hover:bg-emerald-50 hover:text-emerald-500 transition-all" title="Share on WhatsApp"><FaWhatsapp size={18} /></button>
        <button onClick={handleFacebook} className="w-10 h-10 rounded-full bg-slate-50 text-[#1877F2] flex items-center justify-center hover:bg-blue-50 hover:text-[#1877F2] transition-all" title="Share on Facebook"><FaFacebook size={18} /></button>
        <button onClick={handleReddit} className="w-10 h-10 rounded-full bg-slate-50 text-[#ff4501] flex items-center justify-center hover:bg-orange-50 hover:text-[#FF4500] transition-all" title="Share on Reddit"><FaReddit size={18} /></button>
        <button onClick={handleCopyLink} className="w-10 h-10 rounded-full bg-slate-50 text-purple-700 flex items-center justify-center hover:bg-slate-100 hover:text-purple-600 transition-all shadow-sm" title="Copy Link">
          {isCopied ? <Check size={18} className="text-emerald-500" /> : <LinkIcon size={18} />}
        </button>
      </div>
    </div>
  );
}
