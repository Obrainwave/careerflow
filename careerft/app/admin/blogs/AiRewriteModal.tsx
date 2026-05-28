'use client';

import React, { useState, useEffect } from 'react';
import { X, Sparkles, Check, RotateCcw, Loader2, AlertCircle, Tag, User } from 'lucide-react';
import { adminApi } from '@/lib/api';
import RichEditor from '@/app/components/shared/RichEditor';
import toast from 'react-hot-toast';

interface AiRewriteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  blogId: number | null;
  categories?: any[];
}

export default function AiRewriteModal({ isOpen, onClose, onSuccess, blogId, categories = [] }: AiRewriteModalProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const [loading, setLoading] = useState(false);
  const [rewriting, setRewriting] = useState(false);
  
  const [originalContent, setOriginalContent] = useState('');
  const [currentContent, setCurrentContent] = useState('');
  const [prompt, setPrompt] = useState('');
  const [blogTitle, setBlogTitle] = useState('');
  const [blogExcerpt, setBlogExcerpt] = useState('');
  const [blogStatus, setBlogStatus] = useState('draft');
  const [blogCategory, setBlogCategory] = useState<number | ''>('');
  const [blogAuthor, setBlogAuthor] = useState('');
  const [blogAuthorId, setBlogAuthorId] = useState<number | ''>('');
  const [authors, setAuthors] = useState<any[]>([]);
  const [blogTags, setBlogTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [aiProviders, setAiProviders] = useState<any[]>([]);
  const [selectedProviderId, setSelectedProviderId] = useState<number | ''>('');
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

  useEffect(() => {
    console.log('AiRewriteModal: isOpen=', isOpen, 'blogId=', blogId);
    if (isOpen && blogId) {
      setShouldRender(true);
      fetchProviders();
      fetchAuthors();
      fetchBlogDetails(blogId);
      setTimeout(() => setIsVisible(true), 10);
    } else {
      setIsVisible(false);
      const timer = setTimeout(() => {
        setShouldRender(false);
        setOriginalContent('');
        setCurrentContent('');
        setPrompt('');
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isOpen, blogId]);

  const fetchProviders = async () => {
    try {
      const res = await adminApi.getAiProviders();
      let providers = res.data || res || [];
      if (Array.isArray(providers)) {
        providers = providers.filter(p => p.type !== 'embedding');
      }
      setAiProviders(Array.isArray(providers) ? providers : []);
      if (Array.isArray(providers) && providers.length > 0) {
        setSelectedProviderId(providers[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAuthors = async () => {
    try {
      const res = await adminApi.getAuthors({ per_page: 100 });
      setAuthors(res.data || res || []);
    } catch (err) {
      console.error('Failed to fetch authors:', err);
    }
  };

  const addTag = () => {
    const trimmed = tagInput.trim().toLowerCase().replace(/,/g, '');
    if (trimmed && !blogTags.includes(trimmed)) {
      if (blogTags.length >= 10) {
        toast.error('Maximum 10 tags allowed');
        return;
      }
      if (trimmed.length > 50) {
        toast.error('Tag is too long (max 50 chars)');
        return;
      }
      setBlogTags(prev => [...prev, trimmed]);
    }
    setTagInput('');
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag();
    }
  };

  const removeTag = (indexToRemove: number) => {
    setBlogTags(prev => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const fetchBlogDetails = async (id: number) => {
    setLoading(true);
    try {
      const res = await adminApi.getBlog(id);
      setBlogTitle(res.title || '');
      setBlogExcerpt(res.excerpt || '');
      setBlogStatus(res.status || 'draft');
      setBlogCategory(res.category_id || '');
      setBlogAuthor(res.author_name || '');
      setBlogAuthorId(res.author_id || '');
      setBlogTags(res.tags || []);
      setOriginalContent(res.content || '');
      setCurrentContent(res.content || '');
    } catch (err) {
      toast.error('Failed to load blog content');
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleRewrite = async () => {
    if (!currentContent) return;
    setRewriting(true);
    try {
      const res = await adminApi.aiRewrite({ 
        content: currentContent, 
        prompt: prompt || 'Professionalize this content while maintaining its core message.',
        ai_provider_id: selectedProviderId ? Number(selectedProviderId) : undefined
      });
      setCurrentContent(res.content);
      toast.success('AI Rewrite complete!');
    } catch (err: any) {
      toast.error(err.message || 'AI rewriting failed');
    } finally {
      setRewriting(false);
    }
  };

  const handleApply = async () => {
    if (!blogId) return;
    setLoading(true);
    try {
      await adminApi.updateBlog(blogId, { 
        content: currentContent,
        title: blogTitle,
        excerpt: blogExcerpt,
        status: blogStatus,
        category_id: blogCategory === '' ? undefined : blogCategory,
        author_name: blogAuthor,
        author_id: blogAuthorId === '' ? undefined : blogAuthorId,
        source_type: 'ai_rewrite',
        tags: blogTags
      });
      toast.success('Content updated successfully!');
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save changes');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setIsResetModalOpen(true);
  };
  
  const confirmReset = () => {
    setCurrentContent(originalContent);
    setIsResetModalOpen(false);
  };

  if (!shouldRender) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 md:p-8">
      <div 
        className={`absolute inset-0 bg-slate-900/60 backdrop-blur-md transition-opacity duration-500 ${isVisible ? 'opacity-100' : 'opacity-0'}`} 
        onClick={onClose} 
      />
      
      <div 
        className={`relative w-full max-w-5xl max-h-full bg-white rounded-[1.5rem] shadow-2xl flex flex-col transition-all duration-500 ease-out overflow-hidden ${isVisible ? 'scale-100 opacity-100 translate-y-0' : 'scale-95 opacity-0 translate-y-4'}`}
      >
        {/* Header */}
        <div className="px-8 py-4 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
              <Sparkles size={24} />
            </div>
            <div>
              <h2 className="text-xl font-black tracking-tight text-slate-900">AI Editor Assist</h2>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mt-0.5">CONTENT REFINEMENT ENGINE</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-3 rounded-2xl hover:bg-slate-50 transition-all text-slate-400 hover:rotate-90"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto px-8 py-4 custom-scrollbar">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <Loader2 size={40} className="animate-spin text-blue-600" />
              <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Loading Post Content...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Editor Section */}
              <div className="lg:col-span-2 space-y-4">
                 <div className="flex-1 space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-900 px-1">Post Title</label>
                    <input 
                      type="text" 
                      value={blogTitle}
                      onChange={(e) => setBlogTitle(e.target.value)}
                      className="w-full h-12 px-4 rounded-xl border-2 border-transparent outline-none font-medium text-md text-slate-900 focus:border-blue-200 bg-slate-50 shadow-sm transition-all"
                    />
                  </div>
                <div className="flex flex-col-2 gap-4">
                  <div className="space-y-2 w-full md:w-100">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-900 px-1">Category</label>
                    <select 
                      value={blogCategory}
                      onChange={(e) => setBlogCategory(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full h-12 px-4 rounded-xl border-2 border-transparent outline-none font-medium text-md text-slate-900 focus:border-blue-200 bg-slate-50 shadow-sm transition-all"
                    >
                      <option value="">Select Category</option>
                      {categories.map(cat => (
                        <option key={cat.id} value={cat.id}>
                          {cat.level > 0 ? `${'\u00A0'.repeat(cat.level * 2)}── ` : ''}
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2 w-full md:w-100">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-900 px-1">Status</label>
                    <select 
                      value={blogStatus}
                      onChange={(e) => setBlogStatus(e.target.value)}
                      className="w-full h-12 px-4 rounded-xl border-2 border-transparent outline-none font-medium text-md text-slate-900 focus:border-blue-200 bg-slate-50 shadow-sm transition-all"
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col md:flex-row gap-4">
                  <div className="flex-1 space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-900 px-1">Author</label>
                    <div className="relative">
                      <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                      <select
                        value={blogAuthorId}
                        onChange={(e) => {
                          const val = e.target.value === '' ? '' : Number(e.target.value);
                          setBlogAuthorId(val);
                          if (val) {
                            const author = authors.find(a => a.id === val);
                            if (author) setBlogAuthor(author.name);
                          } else {
                            setBlogAuthor('');
                          }
                        }}
                        className="w-full h-12 pl-12 pr-4 rounded-xl border-2 border-transparent outline-none font-medium text-md text-slate-900 focus:border-blue-200 bg-slate-50 shadow-sm transition-all appearance-none"
                      >
                        <option value="">Select Author</option>
                        {authors.map(author => (
                          <option key={author.id} value={author.id}>{author.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex-1 space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-900 px-1">Post Tags</label>
                    <div className="relative">
                      <Tag size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                      <input 
                        type="text" 
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={handleTagKeyDown}
                        onBlur={addTag}
                        placeholder="Press Enter to add tag"
                        className="w-full h-12 pl-12 pr-4 rounded-xl border-2 border-transparent outline-none font-medium text-md text-slate-900 focus:border-blue-200 bg-slate-50 shadow-sm transition-all"
                      />
                    </div>
                    {blogTags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {blogTags.map((tag, idx) => (
                          <span 
                            key={idx} 
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-[10px] font-bold bg-blue-50 text-blue-600 border border-blue-100"
                          >
                            #{tag}
                            <button
                              type="button"
                              onClick={() => removeTag(idx)}
                              className="hover:text-blue-800 transition-colors"
                            >
                              <X size={12} />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest text-slate-900 px-1">Excerpt</label>
                  <textarea 
                    value={blogExcerpt}
                    onChange={(e) => setBlogExcerpt(e.target.value)}
                    className="w-full h-20 p-4 rounded-xl border-2 border-transparent outline-none font-medium text-md text-slate-900 focus:border-blue-200 bg-slate-50 shadow-sm transition-all resize-none"
                  />
                </div>
                
                <div className="flex items-center justify-between mt-3">
                  <label className="text-[11px] font-black uppercase tracking-widest text-slate-900 px-1">Editor Preview</label>
                  <button 
                    onClick={handleReset}
                    className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-orange-500 transition-colors"
                  >
                    <RotateCcw size={12} />
                    Reset to Original
                  </button>
                </div>
                <div className="border-2 border-slate-100 rounded-3xl overflow-hidden focus-within:border-blue-100 transition-all">
                  <RichEditor 
                    content={currentContent} 
                    onChange={setCurrentContent}
                    height="400px" 
                  />
                </div>
              </div>

              {/* AI Controls Section */}
              <div className="space-y-6">
                <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4">
                  <div className="space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-900 px-1">AI Model</label>
                    <select
                      value={selectedProviderId}
                      onChange={(e) => setSelectedProviderId(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full h-12 px-4 rounded-2xl border-2 border-transparent outline-none font-medium text-md text-slate-900 focus:border-blue-200 bg-white shadow-sm transition-all"
                    >
                      <option value="">Default Provider</option>
                      {aiProviders.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-900 px-1">AI Instructions</label>
                    <textarea 
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="e.g. Rewrite this to be more professional and concise. Target 500 words."
                      className="w-full h-40 p-4 rounded-2xl border-2 border-transparent outline-none font-medium text-md text-slate-900 focus:border-blue-200 bg-white shadow-sm transition-all resize-none"
                    />
                  </div>

                  <button 
                    onClick={handleRewrite}
                    disabled={rewriting || !currentContent}
                    className="w-full py-3 bg-primary text-white font-black text-xs uppercase tracking-widest rounded-xl shadow-xl shadow-slate-200 hover:bg-blue-600 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:pointer-events-none"
                  >
                    {rewriting ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        <span>AI is Thinking...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles size={18} />
                        <span>Generate AI Rewrite</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="p-6 bg-blue-50/50 rounded-3xl border border-blue-100 flex gap-4">
                   <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                      <AlertCircle size={20} />
                   </div>
                   <p className="text-xs font-bold text-blue-900/70 leading-relaxed">
                      AI generation can take up to 30 seconds. Review the changes in the editor before clicking "Approve & Save".
                   </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-8 border-t border-slate-100 flex items-center justify-between bg-white">
          <div className="hidden md:block">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Targeting Post</p>
            <p className="text-sm font-bold text-slate-900 truncate max-w-[200px]">{blogTitle}</p>
          </div>
          
          <div className="flex gap-4 w-full md:w-auto">
            <button 
              type="button"
              onClick={onClose}
              className="flex-1 md:w-40 h-12 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all hover:bg-slate-50 text-slate-400 border-2 border-slate-100"
            >
              Cancel
            </button>
            <button 
              onClick={handleApply}
              disabled={loading || rewriting || !currentContent}
              className="flex-[2] md:w-60 h-12 bg-blue-600 text-white font-black text-[10px] uppercase tracking-widest rounded-xl shadow-xl shadow-blue-200 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : (
                <>
                  <Check size={18} />
                  <span>Approve & Save Changes</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Reset Confirmation Modal */}
      {isResetModalOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setIsResetModalOpen(false)}
          />
          <div className="relative bg-white rounded-3xl shadow-2xl p-8 max-w-sm w-full animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center mb-6">
              <RotateCcw size={24} />
            </div>
            <h3 className="text-lg font-black text-slate-900 mb-2">Reset Content?</h3>
            <p className="text-sm font-medium text-slate-500 mb-8">
              Are you sure you want to revert to the original content? All your AI-generated changes will be lost.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setIsResetModalOpen(false)}
                className="flex-1 h-12 rounded-xl font-bold text-xs bg-slate-50 text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmReset}
                className="flex-1 h-12 rounded-xl font-bold text-xs bg-orange-500 text-white shadow-lg shadow-orange-200 hover:bg-orange-600 transition-colors"
              >
                Reset Content
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
