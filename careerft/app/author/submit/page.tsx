'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { PenSquare, Upload, CheckCircle2, AlertCircle, Sparkles, X, FileText, Send } from 'lucide-react';
import { authorPortalApi } from '@/lib/api';
import { getImageUrl } from '@/lib/util';
import toast from 'react-hot-toast';
import RichEditor from '@/app/components/shared/RichEditor';

export default function AuthorSubmitPage() {
  const router = useRouter();
  const [selectedTopics, setSelectedTopics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);

  const [topicId, setTopicId] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [featuredImage, setFeaturedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Tags State
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [suggestedTags, setSuggestedTags] = useState<any[]>([]);
  const [showTagDropdown, setShowTagDropdown] = useState(false);
  const [loadingTags, setLoadingTags] = useState(false);

  // Modal State
  const [similarityResults, setSimilarityResults] = useState<any[] | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    async function loadSelectedTopics() {
      try {
        const res = await authorPortalApi.getTopics();
        const allTopics = res?.data || (Array.isArray(res) ? res : []);
        // Filter active selections
        const active = allTopics.filter((t: any) => t.is_selected);
        setSelectedTopics(active);
        if (active.length > 0) {
          setTopicId(String(active[0].id));
        }
      } catch (err) {
        console.error('Failed to fetch author selections:', err);
      } finally {
        setLoading(false);
      }
    }

    loadSelectedTopics();
  }, []);

  // Auto-load draft when topic is selected
  useEffect(() => {
    if (!topicId) return;
    async function loadDraft() {
      try {
        const draft = await authorPortalApi.getDraft(topicId);
        if (draft) {
          if (draft.content) setContent(draft.content);
          if (draft.excerpt) setExcerpt(draft.excerpt);
          if (Array.isArray(draft.tags) && draft.tags.length > 0) setTags(draft.tags);
          if (draft.image) setImagePreview(getImageUrl(draft.image));
          toast.success('Loaded saved draft for this topic.');
        }
      } catch (err) {
        console.error('Failed to load draft:', err);
      }
    }
    loadDraft();
  }, [topicId]);

  // Debounced tag search
  useEffect(() => {
    const query = tagInput.trim();
    if (!query) {
      setSuggestedTags([]);
      setShowTagDropdown(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setLoadingTags(true);
        const res = await authorPortalApi.getTags(query);
        setSuggestedTags(Array.isArray(res) ? res : []);
        setShowTagDropdown(true);
      } catch (err) {
        console.error('Failed to fetch tags:', err);
      } finally {
        setLoadingTags(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [tagInput]);

  const handleAddTag = (tagName: string) => {
    const clean = tagName.trim();
    if (!clean) return;
    if (clean.length > 30) {
      toast.error('Topic length must not exceed 30 characters.');
      return;
    }
    if (tags.length >= 5) {
      toast.error('You can add up to 5 topics maximum.');
      return;
    }
    if (tags.some(t => t.toLowerCase() === clean.toLowerCase())) {
      toast.error('Topic already added.');
      return;
    }
    setTags([...tags, clean]);
    setTagInput('');
    setShowTagDropdown(false);
  };

  const handleRemoveTag = (indexToRemove: number) => {
    setTags(tags.filter((_, idx) => idx !== indexToRemove));
  };

  const activeTopic = selectedTopics.find(t => String(t.id) === topicId);
  const minWords = activeTopic?.min_words || 800;

  // Word count calculation
  const plainTextContent = content.replace(/<[^>]*>?/gm, '');
  const wordCount = plainTextContent.trim() ? plainTextContent.trim().split(/\s+/).length : 0;
  const isWordCountValid = wordCount >= minWords;

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];

      // Client-side WEBP check
      if (file.type !== 'image/webp') {
        toast.error('Featured image must be WEBP format.');
        return;
      }

      // Max 500KB check
      if (file.size > 500 * 1024) {
        toast.error('Featured image must not exceed 500KB.');
        return;
      }

      setFeaturedImage(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedExcerpt = excerpt.trim();
    if (trimmedExcerpt && (trimmedExcerpt.length < 100 || trimmedExcerpt.length > 200)) {
      toast.error('Excerpt must be between 100 and 200 characters if provided.');
      return;
    }

    if (!isWordCountValid) {
      toast.error(`Your submission has ${wordCount} words. Minimum required is ${minWords} words.`);
      return;
    }

    if (!featuredImage) {
      toast.error('Please upload a WEBP featured image.');
      return;
    }

    setSubmitting(true);

    const formData = new FormData();
    formData.append('topic_id', topicId);

    const categoryId = activeTopic?.category_id || activeTopic?.category?.id;
    if (categoryId) {
      formData.append('category_id', String(categoryId));
    }

    formData.append('title', title);
    formData.append('content', content);
    if (trimmedExcerpt) {
      formData.append('excerpt', trimmedExcerpt);
    }
    formData.append('image', featuredImage);
    if (tags.length > 0) {
      formData.append('tags', JSON.stringify(tags));
    }

    try {
      const res = await authorPortalApi.submitContent(formData);
      if (res && res.submission) {
        toast.success('Article submitted successfully!');
        setSimilarityResults(res.similarity_results || []);
        setShowModal(true);
      } else {
        toast.error(res?.error || 'Failed to submit article.');
      }
    } catch (err: any) {
      console.error('Submission error:', err);
      toast.error(err?.message || 'Failed to submit content.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!topicId) {
      toast.error('Please select an active topic.');
      return;
    }

    const trimmedExcerpt = excerpt.trim();
    if (trimmedExcerpt && trimmedExcerpt.length > 200) {
      toast.error('Excerpt cannot exceed 200 characters.');
      return;
    }

    setSavingDraft(true);

    const formData = new FormData();
    formData.append('topic_id', topicId);
    formData.append('is_draft', 'true');

    const categoryId = activeTopic?.category_id || activeTopic?.category?.id;
    if (categoryId) {
      formData.append('category_id', String(categoryId));
    }

    formData.append('title', title);
    formData.append('content', content);
    if (trimmedExcerpt) {
      formData.append('excerpt', trimmedExcerpt);
    }
    if (featuredImage) {
      formData.append('image', featuredImage);
    }
    if (tags.length > 0) {
      formData.append('tags', JSON.stringify(tags));
    }

    try {
      const res = await authorPortalApi.submitContent(formData);
      if (res && (res.submission || res.id || res.is_draft)) {
        toast.success('Draft saved successfully!');
      } else {
        toast.error(res?.error || 'Failed to save draft.');
      }
    } catch (err: any) {
      console.error('Save draft error:', err);
      toast.error(err?.message || 'Failed to save draft.');
    } finally {
      setSavingDraft(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500 font-medium">Loading submission options...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-3">

      {/* Header */}
      <div className="bg-white rounded-[24px] p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-primary">Submit Article Content</h1>
          <p className="text-xs text-slate-500 mt-1">Write your article, upload featured media, and submit for admin review.</p>
        </div>
      </div>

      {selectedTopics.length === 0 ? (
        <div className="bg-white rounded-[24px] p-8 border border-slate-200/80 shadow-sm text-center">
          <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No Active Topic Selected</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-6">
            You must first select an open writing topic from the Topics page before submitting an article.
          </p>
          <button
            onClick={() => router.push('/author/topics')}
            className="bg-[#061276] text-white font-bold text-xs px-6 py-3 rounded-xl hover:bg-blue-800 transition-colors shadow-sm"
          >
            Browse & Select Topics
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-white rounded-[24px] p-6 md:p-8 border border-slate-200/80 shadow-sm space-y-6">

          {/* Topic & Category */}
          <div className="grid grid-cols-1 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Selected Topic <span className="text-rose-500">*</span>
              </label>
              <select
                required
                value={topicId}
                onChange={e => setTopicId(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:border-blue-600 focus:bg-white"
              >
                {selectedTopics.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.topic}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Category
              </label>
              <input
                type="text"
                readOnly
                value={activeTopic?.category?.name || 'General Tech'}
                className="w-full px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm font-medium text-slate-500 cursor-not-allowed"
              />
            </div>
            {/* Article Topics / Tags */}
            <div className="space-y-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Tags
                </label>

              </div>

              {/* Input & Typeahead Dropdown */}
              {tags.length < 5 && (
                <div className="relative">
                  <input
                    type="text"
                    maxLength={30}
                    placeholder={tags.length === 0 ? "Add a topic..." : "Add another topic..."}
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onFocus={() => {
                      if (tagInput.trim()) setShowTagDropdown(true);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (tagInput.trim()) {
                          handleAddTag(tagInput.trim());
                        }
                      }
                    }}
                    className="w-full px-4 py-2.5 bg-slate-100/70 border border-slate-200/80 rounded-xl text-sm font-medium focus:outline-none focus:bg-white focus:border-blue-600 transition-all"
                  />

                  {showTagDropdown && (
                    <div className="absolute left-0 top-full mt-1.5 w-72 bg-white border border-slate-200/80 rounded-xl shadow-xl z-30 max-h-64 overflow-y-auto py-1 animate-in fade-in duration-150">
                      {(() => {
                        const queryClean = tagInput.trim();
                        const queryLower = queryClean.toLowerCase();
                        const exactMatch = suggestedTags.some(s => s.name.toLowerCase() === queryLower);

                        return (
                          <>
                            {suggestedTags.map((item, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => handleAddTag(item.name)}
                                className="w-full text-left px-4 py-2.5 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center justify-between transition-colors"
                              >
                                <span>{item.name}</span>
                                <span className="text-slate-400 font-medium text-[11px]">({item.count_formatted})</span>
                              </button>
                            ))}

                            {!exactMatch && queryClean && (
                              <button
                                type="button"
                                onClick={() => handleAddTag(queryClean)}
                                className="w-full text-left px-4 py-2.5 hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center justify-between transition-colors border-t border-slate-100"
                              >
                                <span className="font-bold text-slate-800">{queryClean}</span>
                                <span className="text-slate-400 font-normal text-[11px]">(new)</span>
                              </button>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  )}

                  <p className="text-xs text-slate-500 mt-0.5">
                    Add up to five SEO friendly tags to help readers find your story.
                  </p>
                  {/* Selected Tags Pills */}
                  {tags.length > 0 ? (
                    <div className="flex flex-wrap gap-2 pt-1 pb-1">
                      {tags.map((tag, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 border border-slate-200 rounded-full text-xs font-bold text-slate-700 hover:bg-slate-200 transition-colors"
                        >
                          <span>{tag}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveTag(idx)}
                            className="text-slate-400 hover:text-slate-700 transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : ''}
                </div>
              )}
            </div>
          </div>

          {/* Content Editor */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Article Body Content <span className="text-rose-500">*</span>
              </label>
              <span className={`text-xs font-bold ${isWordCountValid ? 'text-emerald-600' : 'text-amber-600'}`}>
                {wordCount} / {minWords} min words
              </span>
            </div>

            <div className="bg-white rounded-xl overflow-hidden border border-slate-200">
              <RichEditor
                placeholder="Write or paste your article content here..."
                content={content}
                onChange={setContent}
                height="500px"
              />
            </div>
          </div>

          {/* Excerpt (Optional) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Excerpt (Optional)
              </label>
              <span className={`text-xs font-bold ${
                !excerpt.trim()
                  ? 'text-slate-400'
                  : excerpt.trim().length >= 100 && excerpt.trim().length <= 200
                  ? 'text-emerald-600'
                  : 'text-amber-600'
              }`}>
                {excerpt.trim().length} / 200 chars {excerpt.trim() && (excerpt.trim().length < 100 ? '(min 100)' : '')}
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={200}
              placeholder="Write a brief summary of your article (100–200 characters)..."
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:border-blue-600 focus:bg-white leading-relaxed"
            />
            <p className="text-xs text-slate-500 mt-1">
              If provided, excerpt must be between 100 and 200 characters.
            </p>
          </div>

          {/* Featured Image (WEBP) */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Featured Image (WEBP only, max 500KB) <span className="text-rose-500">*</span>
            </label>
            <div className="flex items-center gap-4">
              <label className="flex-1 border-2 border-dashed border-slate-200 rounded-2xl p-4 text-center cursor-pointer hover:border-blue-500 hover:bg-slate-50 transition-colors">
                <Upload className="w-6 h-6 text-slate-400 mx-auto mb-1" />
                <span className="text-xs font-bold text-slate-700 block">
                  {featuredImage ? featuredImage.name : 'Click to upload WEBP image'}
                </span>
                <span className="text-[11px] text-slate-400">Aspect ratio 16:9 recommended</span>
                <input type="file" accept="image/webp" onChange={handleImageChange} className="hidden" />
              </label>

              {imagePreview && (
                <div className="w-24 h-24 rounded-2xl overflow-hidden border border-slate-200 shrink-0">
                  <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              disabled={savingDraft || submitting}
              onClick={handleSaveDraft}
              className="bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs px-5 py-3 rounded-xl border border-slate-300 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <FileText className="w-4 h-4 text-slate-500" />
              <span>{savingDraft ? 'Saving Draft...' : 'Save as Draft'}</span>
            </button>

            <button
              type="submit"
              disabled={submitting || savingDraft || !isWordCountValid}
              className="bg-[#061276] hover:bg-[#081896] text-white font-extrabold text-xs px-6 py-3 rounded-xl transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Checking Similarity & Submitting...' : 'Submit for Review'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Similarity Results Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-[28px] max-w-lg w-full p-6 md:p-8 shadow-2xl border border-slate-200 space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Submission Received</h3>
                  <p className="text-xs text-slate-500">AI Similarity Analysis Complete</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowModal(false);
                  router.push('/author/submissions');
                }}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Results Content */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">Plagiarism / Similarity Results:</h4>
              {similarityResults && similarityResults.length > 0 ? (
                <div className="space-y-2">
                  {similarityResults.map((item: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between text-xs bg-white p-2.5 rounded-xl border border-slate-200">
                      <span className="font-semibold text-slate-800 truncate max-w-[240px]">{item.title || 'Existing Post'}</span>
                      <span className="font-bold text-amber-600">{Number(item.similarity_percentage || 0).toFixed(1)}% match</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs font-bold text-emerald-600 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>No Similarity Found — Clean Submission!</span>
                </p>
              )}
            </div>

            <button
              onClick={() => {
                setShowModal(false);
                router.push('/author/submissions');
              }}
              className="w-full py-3 bg-[#061276] text-white font-bold text-xs rounded-xl hover:bg-blue-800 transition-colors"
            >
              Acknowledge & Go to My Submissions
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
