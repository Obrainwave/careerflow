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
  type?: 'job' | 'travel' | 'post';
}

export default function ShareButtons({ title, type = 'post' }: ShareButtonsProps) {
  const [mounted, setMounted] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const shareUrl = mounted && typeof window !== 'undefined' ? window.location.href : '';
  const shareText = encodeURIComponent(title);

  const handleCopyLink = () => {
    if (typeof window === 'undefined') return;
    navigator.clipboard.writeText(shareUrl);
    setIsCopied(true);
    toast.success('Link copied to clipboard!');
    setTimeout(() => setIsCopied(false), 2000);
  };

  const shareLinks = {
    twitter: `https://twitter.com/intent/tweet?text=${shareText}&url=${encodeURIComponent(shareUrl)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
    whatsapp: `https://api.whatsapp.com/send?text=${shareText}%20${encodeURIComponent(shareUrl)}`,
    reddit: `https://www.reddit.com/submit?url=${encodeURIComponent(shareUrl)}&title=${shareText}`,
  };

  const labelText = type === 'job' 
    ? 'Share this job opportunity:' 
    : type === 'travel' 
      ? 'Share this destination:' 
      : 'Share this post:';

  return (
    <div className="mt-8 pt-8 border-t border-slate-100 flex items-center gap-3 flex-wrap md:no-wrap">
      <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 mr-4">{labelText}</span>
      <div className="flex items-center gap-2 flex-wrap">
        <a href={shareLinks.twitter} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-slate-50 text-[#000000] flex items-center justify-center hover:bg-blue-50 hover:text-blue-500 transition-all" title="Share on X"><FaXTwitter size={18} /></a>
        <a href={shareLinks.linkedin} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-slate-50 text-[#0077B5] flex items-center justify-center hover:bg-blue-50 hover:text-blue-600 transition-all" title="Share on LinkedIn"><FaLinkedin size={18} /></a>
        <a href={shareLinks.whatsapp} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-slate-50 text-[#25D366] flex items-center justify-center hover:bg-emerald-50 hover:text-emerald-500 transition-all" title="Share on WhatsApp"><FaWhatsapp size={18} /></a>
        <a href={shareLinks.facebook} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-slate-50 text-[#1877F2] flex items-center justify-center hover:bg-blue-50 hover:text-[#1877F2] transition-all" title="Share on Facebook"><FaFacebook size={18} /></a>
        <a href={shareLinks.reddit} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-slate-50 text-[#ff4501] flex items-center justify-center hover:bg-orange-50 hover:text-[#FF4500] transition-all" title="Share on Reddit"><FaReddit size={18} /></a>
        <button onClick={handleCopyLink} className="w-10 h-10 rounded-full bg-slate-50 text-purple-700 flex items-center justify-center hover:bg-slate-100 hover:text-purple-600 transition-all shadow-sm" title="Copy Link">
          {isCopied ? <Check size={18} className="text-emerald-500" /> : <LinkIcon size={18} />}
        </button>
      </div>
    </div>
  );
}
