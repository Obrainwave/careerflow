'use client';

import React, { useState, useEffect } from 'react';
import { X, Sparkles, Check, RotateCcw, Loader2, AlertCircle } from 'lucide-react';
import { adminApi } from '@/lib/api';
import RichEditor from '@/app/components/shared/RichEditor';
import toast from 'react-hot-toast';

interface AiRewriteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  blogId: number | null;
}

export default function AiRewriteModal({ isOpen, onClose, onSuccess, blogId }: AiRewriteModalProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const [loading, setLoading] = useState(false);
  const [rewriting, setRewriting] = useState(false);
  
  const [originalContent, setOriginalContent] = useState('');
  const [currentContent, setCurrentContent] = useState('');
  const [prompt, setPrompt] = useState('');
  const [blogTitle, setBlogTitle] = useState('');

  useEffect(() => {
    console.log('AiRewriteModal: isOpen=', isOpen, 'blogId=', blogId);
    if (isOpen && blogId) {
      setShouldRender(true);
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

  const fetchBlogDetails = async (id: number) => {
    setLoading(true);
    try {
      const res = await adminApi.getBlog(id);
      setBlogTitle(res.title);
      setOriginalContent(res.content);
      setCurrentContent(res.content);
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
        prompt: prompt || 'Professionalize this content while maintaining its core message.' 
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
      await adminApi.updateBlog(blogId, { content: currentContent });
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
    if (confirm('Reset to original content? All AI changes will be lost.')) {
      setCurrentContent(originalContent);
    }
  };

  if (!shouldRender) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 md:p-8">
      <div 
        className={`absolute inset-0 bg-slate-900/60 backdrop-blur-md transition-opacity duration-500 ${isVisible ? 'opacity-100' : 'opacity-0'}`} 
        onClick={onClose} 
      />
      
      <div 
        className={`relative w-full max-w-5xl max-h-full bg-white rounded-[2rem] shadow-2xl flex flex-col transition-all duration-500 ease-out overflow-hidden ${isVisible ? 'scale-100 opacity-100 translate-y-0' : 'scale-95 opacity-0 translate-y-4'}`}
      >
        {/* Header */}
        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0 z-10">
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
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <Loader2 size={40} className="animate-spin text-blue-600" />
              <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Loading Post Content...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Editor Section */}
              <div className="lg:col-span-2 space-y-4">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-black uppercase tracking-widest text-slate-900 px-1">Editor Preview</label>
                  <button 
                    onClick={handleReset}
                    className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-orange-500 transition-colors"
                  >
                    <RotateCcw size={12} />
                    Reset to Original
                  </button>
                </div>
                <div className="border-2 border-slate-100 rounded-3xl overflow-hidden focus-within:border-blue-100 transition-all">
                  <RichEditor 
                    content={currentContent} 
                    onChange={setCurrentContent} 
                  />
                </div>
              </div>

              {/* AI Controls Section */}
              <div className="space-y-6">
                <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4">
                  <div className="space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-900 px-1">AI Instructions</label>
                    <textarea 
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="e.g. Rewrite this to be more professional and concise. Target 500 words."
                      className="w-full h-40 p-4 rounded-2xl border-2 border-transparent outline-none font-medium text-sm text-slate-900 focus:border-blue-200 bg-white shadow-sm transition-all resize-none"
                    />
                  </div>

                  <button 
                    onClick={handleRewrite}
                    disabled={rewriting || !currentContent}
                    className="w-full py-4 bg-slate-900 text-white font-black text-xs uppercase tracking-widest rounded-2xl shadow-xl shadow-slate-200 hover:bg-blue-600 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:pointer-events-none"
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
              className="flex-[2] md:w-60 h-12 bg-blue-600 text-white font-black text-[10px] uppercase tracking-widest rounded-2xl shadow-xl shadow-blue-200 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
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
    </div>
  );
}
