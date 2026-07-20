'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Calendar,
  Image as ImageIcon,
  RefreshCw,
  Loader2,
  Send,
  Sparkles
} from 'lucide-react';
import { FaFacebook, FaLinkedin, FaXTwitter, FaInstagram } from "react-icons/fa6";
import toast from 'react-hot-toast';
import { adminApi } from '@/lib/api';
import { getImageUrl } from '@/lib/util';

interface SocialShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  entityType: 'Blog' | 'Job' | 'Destination' | 'InterviewPack';
  entityId: number;
  defaultText: string;
  defaultImage: string | null;
  entityDescription?: string;
}

function formatDefaultText(input: string): string {
  if (!input) return '';

  // 1. Convert block tags and break tags to actual newlines
  let formatted = input
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>\s*<p[^>]*>/gi, '\n\n')
    .replace(/<\/li>\s*<li[^>]*>/gi, '\n- ')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<\/div>\s*<div[^>]*>/gi, '\n')
    .replace(/<\/h[1-6]>\s*<h[1-6][^>]*>/gi, '\n\n');

  // 2. Strip any other HTML tags
  formatted = formatted.replace(/<[^>]*>/g, '');

  // 3. Unescape HTML entities
  formatted = formatted
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

  // 4. Truncate to 3000 characters
  if (formatted.length > 3000) {
    formatted = formatted.substring(0, 3000) + '...';
  }

  // 5. Extract top 10 most frequent words as hashtags
  const stopWords = new Set([
    'this', 'that', 'with', 'from', 'your', 'their', 'them', 'they', 'have',
    'about', 'would', 'could', 'should', 'there', 'their', 'these', 'those',
    'which', 'where', 'when', 'who', 'what', 'some', 'other', 'many', 'more',
    'most', 'very', 'only', 'also', 'than', 'then', 'into', 'over', 'under',
    'above', 'below', 'been', 'were', 'does', 'doing', 'done', 'will', 'just',
    'each', 'both', 'once', 'here', 'there', 'every', 'through', 'about', 'being'
  ]);

  const words = formatted.toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter(word => word.length > 3 && !stopWords.has(word));

  const freqMap: Record<string, number> = {};
  words.forEach(w => {
    freqMap[w] = (freqMap[w] || 0) + 1;
  });

  const topKeywords = Object.entries(freqMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(entry => entry[0]);

  if (topKeywords.length > 0) {
    const hashtagStr = '\n\n' + topKeywords.map(k => `#${k}`).join(' ');
    formatted += hashtagStr;
  }

  return formatted;
}

export default function SocialShareModal({
  isOpen,
  onClose,
  onSuccess,
  entityType,
  entityId,
  defaultText,
  defaultImage,
  entityDescription
}: SocialShareModalProps) {
  const [platforms, setPlatforms] = useState({
    facebook: false,
    instagram: false,
    twitter: false,
    linkedin: false,
  });
  const [content, setContent] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [scheduledAt, setScheduledAt] = useState('');
  const [includeUrl, setIncludeUrl] = useState(true);

  // Page selections
  const [socialAccounts, setSocialAccounts] = useState<any[]>([]);
  const [selectedPages, setSelectedPages] = useState<Record<string, string[]>>({});

  const [loading, setLoading] = useState(false);
  const [fetchingPages, setFetchingPages] = useState(false);
  const [syncing, setSyncing] = useState<string | null>(null);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      let textToFormat = defaultText;
      if (entityDescription && (entityType === 'Job' || entityType === 'Destination' || entityType === 'InterviewPack')) {
        const halfLength = Math.floor(entityDescription.length / 2);
        textToFormat += `\n\n${entityDescription.substring(0, halfLength)}`;
      }

      setContent(formatDefaultText(textToFormat));
      setImagePreview(defaultImage);
      setImageFile(null);
      setScheduledAt('');
      setIncludeUrl(true);
      setPlatforms({ facebook: false, instagram: false, twitter: false, linkedin: false });
      setSelectedPages({});
      setAiPrompt('');
      fetchAccounts();
    }
  }, [isOpen, defaultText, defaultImage, entityDescription, entityType]);

  const fetchAccounts = async () => {
    setFetchingPages(true);
    try {
      const res = await adminApi.getSocialAccounts();
      setSocialAccounts(res.data || []);
    } catch (err: any) {
      toast.error('Failed to fetch social accounts');
    } finally {
      setFetchingPages(false);
    }
  };

  const handleSync = async (platform: string) => {
    setSyncing(platform);
    try {
      await adminApi.syncSocialAccounts(platform);
      toast.success(`${platform} accounts synced successfully!`);
      fetchAccounts();
    } catch (err: any) {
      toast.error(err.message || `Failed to sync ${platform}`);
    } finally {
      setSyncing(null);
    }
  };

  const togglePageSelection = (platform: string, pageId: string) => {
    setSelectedPages(prev => {
      const current = prev[platform] || [];
      if (current.includes(pageId)) {
        return { ...prev, [platform]: current.filter(id => id !== pageId) };
      } else {
        return { ...prev, [platform]: [...current, pageId] };
      }
    });
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAiRewrite = async () => {
    if (!content.trim()) return toast.error('Add some content first before using AI.');

    setIsGeneratingAi(true);

    try {
      const res = await adminApi.socialAiRewrite({ content, prompt: aiPrompt });
      if (res && res.content) {
        setContent(res.content);
        setAiPrompt('');
        toast.success('Content rewritten successfully!');
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to rewrite content');
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const selectedPlatformsData: any[] = [];
    if (platforms.facebook) {
      if (!selectedPages.facebook || selectedPages.facebook.length === 0) return toast.error('Please select at least one Facebook page');
      selectedPages.facebook.forEach(page_id => {
        selectedPlatformsData.push({ platform: 'facebook', page_id });
      });
    }
    if (platforms.linkedin) {
      if (!selectedPages.linkedin || selectedPages.linkedin.length === 0) return toast.error('Please select at least one LinkedIn page');
      selectedPages.linkedin.forEach(page_id => {
        selectedPlatformsData.push({ platform: 'linkedin', page_id });
      });
    }
    if (platforms.twitter) selectedPlatformsData.push({ platform: 'twitter' });
    if (platforms.instagram) selectedPlatformsData.push({ platform: 'instagram' });

    if (selectedPlatformsData.length === 0) {
      return toast.error('Please select at least one platform to share to.');
    }

    if (!content.trim()) {
      return toast.error('Post content cannot be empty.');
    }

    setLoading(true);
    try {
      const formData = new FormData();
      const modelName = entityType === 'Destination' ? 'Destination' : (entityType === 'Blog' ? 'BlogPost' : (entityType === 'Job' ? 'JobPosting' : 'InterviewPack'));
      formData.append('entity_type', `App\\Models\\${modelName}`);
      formData.append('entity_id', String(entityId));
      formData.append('platforms', JSON.stringify(selectedPlatformsData));
      formData.append('content', content);
      formData.append('include_url', String(includeUrl));

      if (imageFile) {
        formData.append('image', imageFile);
      } else if (defaultImage && imagePreview === defaultImage) {
        formData.append('image', defaultImage);
      }

      if (scheduledAt) {
        formData.append('scheduled_at', new Date(scheduledAt).toISOString());
      }

      await adminApi.shareToSocial(formData);
      toast.success(`Post ${scheduledAt ? 'scheduled' : 'published'} successfully!`);
      onSuccess?.();
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to share post');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const fbAccount = socialAccounts.find(a => a.platform === 'facebook');
  const liAccount = socialAccounts.find(a => a.platform === 'linkedin');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-slate-50">
          <h2 className="text-xl font-black text-slate-900">Share to Social Media</h2>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-200 text-slate-500 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          <form id="social-share-form" onSubmit={handleSubmit} className="space-y-6">

            {/* Platform Selection */}
            <div>
              <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-3">Select Platforms</label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() => setPlatforms(p => ({ ...p, facebook: !p.facebook }))}
                  className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all ${platforms.facebook ? 'border-[#1877F2] bg-blue-50 text-[#1877F2]' : 'border-slate-100 bg-white text-slate-400 hover:border-slate-200'}`}
                >
                  <FaFacebook size={24} />
                  <span className="text-xs font-bold">Facebook</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPlatforms(p => ({ ...p, instagram: !p.instagram }))}
                  className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all ${platforms.instagram ? 'border-[#E4405F] bg-pink-50 text-[#E4405F]' : 'border-slate-100 bg-white text-slate-400 hover:border-slate-200'}`}
                >
                  <FaInstagram size={24} />
                  <span className="text-xs font-bold">Instagram</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPlatforms(p => ({ ...p, twitter: !p.twitter }))}
                  className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all ${platforms.twitter ? 'border-[#1DA1F2] bg-sky-50 text-[#1DA1F2]' : 'border-slate-100 bg-white text-slate-400 hover:border-slate-200'}`}
                >
                  <FaXTwitter size={24} />
                  <span className="text-xs font-bold">X (Twitter)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPlatforms(p => ({ ...p, linkedin: !p.linkedin }))}
                  className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all ${platforms.linkedin ? 'border-[#0A66C2] bg-blue-50 text-[#0A66C2]' : 'border-slate-100 bg-white text-slate-400 hover:border-slate-200'}`}
                >
                  <FaLinkedin size={24} />
                  <span className="text-xs font-bold">LinkedIn</span>
                </button>
              </div>
            </div>

            {/* Page Selectors for FB / LI */}
            {(platforms.facebook || platforms.linkedin) && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-4">
                {platforms.facebook && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-bold text-slate-700">Facebook Pages</label>
                      <button
                        type="button"
                        onClick={() => handleSync('facebook')}
                        disabled={syncing === 'facebook'}
                        className="text-[10px] font-bold text-blue-600 flex items-center gap-1 hover:underline disabled:opacity-50"
                      >
                        <RefreshCw size={10} className={syncing === 'facebook' ? 'animate-spin' : ''} />
                        Sync Pages
                      </button>
                    </div>
                    {fbAccount?.pages_data?.length > 0 ? (
                      <div className="max-h-40 overflow-y-auto space-y-2 pr-2">
                        {fbAccount.pages_data.map((p: any) => (
                          <label key={p.id} className="flex items-center gap-3 p-3 rounded-xl border border-gray-200 bg-white cursor-pointer hover:border-blue-300 transition-colors">
                            <input
                              type="checkbox"
                              checked={(selectedPages.facebook || []).includes(p.id)}
                              onChange={() => togglePageSelection('facebook', p.id)}
                              className="w-4 h-4 rounded text-blue-600 border-gray-300 focus:ring-blue-500"
                            />
                            <span className="text-sm font-medium text-slate-700">{p.name}</span>
                          </label>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500 italic p-3 border border-dashed border-gray-200 rounded-xl bg-white">No pages found. Please sync pages.</p>
                    )}
                  </div>
                )}
                {platforms.linkedin && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-bold text-slate-700">LinkedIn Pages</label>
                      <button
                        type="button"
                        onClick={() => handleSync('linkedin')}
                        disabled={syncing === 'linkedin'}
                        className="text-[10px] font-bold text-blue-600 flex items-center gap-1 hover:underline disabled:opacity-50"
                      >
                        <RefreshCw size={10} className={syncing === 'linkedin' ? 'animate-spin' : ''} />
                        Sync Pages
                      </button>
                    </div>
                    {liAccount?.pages_data?.length > 0 ? (
                      <div className="max-h-40 overflow-y-auto space-y-2 pr-2">
                        {liAccount.pages_data.map((p: any) => (
                          <label key={p.id} className="flex items-center gap-3 p-3 rounded-xl border border-gray-200 bg-white cursor-pointer hover:border-blue-300 transition-colors">
                            <input
                              type="checkbox"
                              checked={(selectedPages.linkedin || []).includes(p.id)}
                              onChange={() => togglePageSelection('linkedin', p.id)}
                              className="w-4 h-4 rounded text-blue-600 border-gray-300 focus:ring-blue-500"
                            />
                            <span className="text-sm font-medium text-slate-700">{p.name}</span>
                          </label>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500 italic p-3 border border-dashed border-gray-200 rounded-xl bg-white">No pages found. Please sync pages.</p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Post Content */}
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-black uppercase tracking-widest text-slate-400">Post Content</label>
                  <span className={`text-xs font-bold tabular-nums ${content.length > 3200 ? content.length >= 3500 ? 'text-red-600' : 'text-amber-500' : 'text-slate-400'}`}>
                    {content.length} / 3,500
                  </span>
                </div>
                <textarea
                  value={content}
                  onChange={e => setContent(e.target.value)}
                  maxLength={3500}
                  rows={10}
                  className={`w-full p-4 border rounded-2xl outline-none text-sm font-medium transition-colors ${content.length >= 3500
                      ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100'
                      : content.length > 3200
                        ? 'border-amber-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-100'
                        : 'border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100'
                    }`}
                  placeholder="Write your post here..."
                />

                {/* AI Rewrite Feature */}
                <div className="flex items-center gap-2 mt-2 bg-indigo-50/50 p-2 rounded-xl border border-indigo-100">
                  <input
                    type="text"
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="Custom instructions (e.g. keep it under 500 characters, professional tone...)"
                    className="flex-1 text-xs px-3 py-2 rounded-lg border border-indigo-200 outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
                    disabled={isGeneratingAi}
                  />
                  <button
                    type="button"
                    onClick={handleAiRewrite}
                    disabled={isGeneratingAi || loading}
                    className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors shadow-sm"
                  >
                    {isGeneratingAi ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                    Rewrite
                  </button>
                </div>
                {content.length >= 3500 && (
                  <p className="text-xs font-bold text-red-500 mt-1.5">Maximum character limit reached (LinkedIn allows up to 4,000 characters, but we limit to 3,500 to leave room for the URL).</p>
                )}
                {content.length > 3200 && content.length < 3500 && (
                  <p className="text-xs font-bold text-amber-500 mt-1.5">{3500 - content.length} characters remaining before the limit.</p>
                )}
              </div>

              {/* URL Toggle */}
              <div className="flex items-center gap-3 bg-slate-50 p-4 rounded-2xl border border-gray-100">
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={includeUrl}
                    onChange={(e) => setIncludeUrl(e.target.checked)}
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
                <div className="text-sm font-bold text-slate-700">Include link to this page at the end of the post</div>
              </div>
            </div>

            {/* Image & Schedule */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2">Media</label>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="h-32 rounded-2xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 transition-colors relative overflow-hidden group"
                >
                  {imagePreview ? (
                    <>
                      <img src={getImageUrl(imagePreview)} alt="Preview" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <span className="text-white text-xs font-bold">Change Image</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <ImageIcon className="text-slate-400 mb-2" size={24} />
                      <span className="text-xs font-bold text-slate-500">Upload Image</span>
                    </>
                  )}
                  <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept="image/*"
                    onChange={handleImageChange}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2">Schedule (Optional)</label>
                <div className="relative">
                  <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={e => setScheduledAt(e.target.value)}
                    className="w-full h-12 pl-12 pr-4 rounded-2xl border border-gray-200 outline-none focus:border-blue-500 text-sm font-medium"
                  />
                </div>
                <p className="text-[10px] text-slate-400 mt-2">Leave blank to post immediately.</p>
              </div>
            </div>

          </form>
        </div>

        <div className="p-6 border-t border-gray-100 bg-slate-50 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl font-bold text-slate-600 hover:bg-slate-200 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="social-share-form"
            disabled={loading}
            className="flex items-center gap-2 px-8 py-2.5 rounded-xl font-bold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-lg shadow-blue-600/20"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
            <span>{scheduledAt ? 'Schedule Post' : 'Post Now'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
