'use client';

import React, { useState, useEffect, useRef } from 'react';
import { adminApi } from '@/lib/api';
import { 
  X, 
  Save, 
  Code, 
  Image as ImageIcon, 
  Settings,
  HelpCircle,
  AlertCircle,
  ChevronDown,
  ShieldAlert,
  Users
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

// ─── Mustache token definitions ───────────────────────────────────────────────
const TOKEN_GROUPS = [
  {
    label: 'Personal',
    color: 'bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100',
    tokens: [
      { label: 'Full Name',  insert: '{{ personal.full_name }}' },
      { label: 'Job Title',  insert: '{{ personal.job_title }}' },
      { label: 'Email',      insert: '{{ personal.email }}' },
      { label: 'Phone',      insert: '{{ personal.phone }}' },
      { label: 'Location',   insert: '{{ personal.location }}' },
      { label: 'Website',    insert: '{{ personal.website }}' },
      { label: 'About Me',   insert: '{{ personal.about_me }}' },
    ],
  },
  {
    label: 'Loops',
    color: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100',
    tokens: [
      { label: '#experience', insert: '{{#experience}}\n  <div>\n    <strong>{{ role }}</strong> at {{ company }}\n    <span>{{ from }} – {{ to }}</span>\n    <p>{{ description }}</p>\n  </div>\n{{/experience}}' },
      { label: '#education',  insert: '{{#education}}\n  <div>\n    <strong>{{ degree }}</strong> — {{ institution }}\n    <span>{{ from }} – {{ to }}</span>\n  </div>\n{{/education}}' },
      { label: '#skills',     insert: '{{#skills}}<span>{{ . }}</span>{{/skills}}' },
      { label: '#projects',   insert: '{{#projects}}\n  <div>\n    <strong>{{ name }}</strong>\n    <p>{{ description }}</p>\n  </div>\n{{/projects}}' },
      { label: '#certifications', insert: '{{#certifications}}\n  <div>{{ name }} — {{ issuer }}</div>\n{{/certifications}}' },
      { label: '#languages',  insert: '{{#languages}}<span>{{ . }}</span>{{/languages}}' },
      { label: '#references', insert: '{{#references}}\n  <div>\n    <strong>{{ name }}</strong>\n    {{#phone}}<span>{{ phone }}</span>{{/phone}}\n  </div>\n{{/references}}' },
      { label: '#social_links', insert: '{{#social_links}}\n  <a href="{{ url }}">{{ platform }}</a>\n{{/social_links}}' },
      { label: '#hobbies', insert: '{{#hobbies}}<span>{{ . }}</span>{{/hobbies}}' },
    ],
  },
  {
    label: 'Conditionals',
    color: 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100',
    tokens: [
      { label: 'If email',    insert: '{{#personal.email}}{{ personal.email }}{{/personal.email}}' },
      { label: 'If phone',    insert: '{{#personal.phone}}{{ personal.phone }}{{/personal.phone}}' },
      { label: 'If link',     insert: '{{#link}}<a href="{{ link }}">{{ link }}</a>{{/link}}' },
    ],
  },
];

interface TemplateDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  template?: any;
  onSuccess: () => void;
}

export default function TemplateDrawer({ isOpen, onClose, template, onSuccess }: TemplateDrawerProps) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    html_content: '',
    css_content: '',
    metadata: '{}',
    is_active: true,
  });
  const [thumbnail, setThumbnail] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'content' | 'config'>('content');
  const [openGroup, setOpenGroup] = useState<string | null>('Personal');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const htmlTextareaRef = useRef<HTMLTextAreaElement>(null);

  // ── Insert a Mustache token at the current cursor position ─────────────────
  const insertToken = (token: string) => {
    const el = htmlTextareaRef.current;
    if (!el) return;
    el.focus();
    const start = el.selectionStart ?? el.value.length;
    const end   = el.selectionEnd   ?? el.value.length;
    el.setRangeText(token, start, end, 'end');
    // Sync React state
    setFormData(prev => ({ ...prev, html_content: el.value }));
  };

  useEffect(() => {
    if (template) {
      setFormData({
        name: template.name || '',
        description: template.description || '',
        html_content: template.html_content || '',
        css_content: template.css_content || '',
        metadata: JSON.stringify(template.metadata || {}, null, 2),
        is_active: !!template.is_active,
      });
      setThumbnailPreview(template.thumbnail);
    } else {
      setFormData({
        name: '',
        description: '',
        html_content: '<h1>{{ personal.full_name }}</h1>\n<p>{{ personal.job_title }}</p>\n\n<h2>Experience</h2>\n{{#experience}}\n  <div class="job">\n    <h3>{{ role }} at {{ company }}</h3>\n    <p>{{ from }} - {{ to }}</p>\n    <p>{{ description }}</p>\n  </div>\n{{/experience}}',
        css_content: 'body { padding: 40px; }\nh1 { color: #111827; }\n.job { margin-bottom: 20px; }',
        metadata: '{\n  "primary_color": "#2563eb",\n  "font_family": "Inter"\n}',
        is_active: true,
      });
      setThumbnailPreview(null);
      setThumbnail(null);
    }
  }, [template, isOpen]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setThumbnail(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setThumbnailPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      let metadataObj = {};
      try {
        metadataObj = JSON.parse(formData.metadata);
      } catch (e) {
        toast.error('Invalid JSON in Metadata');
        setLoading(false);
        return;
      }

      const submissionData = {
        ...formData,
        metadata: metadataObj,
        thumbnail: thumbnail,
      };

      if (template) {
        await adminApi.updateResumeTemplate(template.id, submissionData);
        toast.success('Template updated successfully');
      } else {
        await adminApi.createResumeTemplate(submissionData);
        toast.success('Template created successfully');
      }
      onSuccess();
      onClose();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save template');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100]"
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 h-full w-full max-w-4xl bg-white shadow-2xl z-[101] flex flex-col"
          >
            {/* Header */}
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0 z-10">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {template ? `Edit Template: ${template.name}` : 'Create New Template'}
                </h2>
                <p className="text-sm text-slate-500 mt-0.5">Define your Mustache placeholders and styles</p>
              </div>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-slate-50 rounded-xl transition-all text-slate-400 hover:text-slate-900"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">

              {/* Versioning notice when template is in use */}
              {template?.in_use && (
                <div className="mx-8 mt-4 flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-2xl px-5 py-4">
                  <ShieldAlert className="text-amber-500 shrink-0 mt-0.5" size={20} />
                  <div>
                    <p className="text-sm font-bold text-amber-800">Auto-versioning enabled</p>
                    <p className="text-xs text-amber-700 mt-0.5 leading-relaxed">
                      This template is used by <span className="font-bold">{template.resumes_count} resume{template.resumes_count !== 1 ? 's' : ''}</span>. 
                      Saving changes will automatically create <strong>v{(template.version ?? 1) + 1}</strong> and preserve all existing resumes on the current version.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex-1 overflow-y-auto custom-scrollbar p-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {/* Left Column: Info & Metadata */}
                  <div className="md:col-span-1 space-y-6">
                    <section>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Basic Info</label>
                      <div className="space-y-4">
                        <input
                          type="text"
                          required
                          placeholder="Template Name"
                          className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-slate-900 transition-all"
                          value={formData.name}
                          onChange={e => setFormData({ ...formData, name: e.target.value })}
                        />
                        <textarea
                          placeholder="Short description..."
                          rows={3}
                          className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-slate-900 transition-all resize-none text-sm"
                          value={formData.description}
                          onChange={e => setFormData({ ...formData, description: e.target.value })}
                        />
                      </div>
                    </section>

                    <section>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Preview Thumbnail</label>
                      <div 
                        onClick={() => fileInputRef.current?.click()}
                        className="aspect-[4/3] rounded-2xl bg-slate-50 border-2 border-dashed border-slate-200 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-100 transition-all overflow-hidden relative group"
                      >
                        {thumbnailPreview ? (
                          <>
                            <img src={thumbnailPreview} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <ImageIcon className="text-white" size={24} />
                            </div>
                          </>
                        ) : (
                          <>
                            <ImageIcon className="text-slate-300 mb-2" size={32} />
                            <span className="text-xs font-bold text-slate-400">Click to upload</span>
                          </>
                        )}
                        <input 
                          type="file" 
                          ref={fileInputRef}
                          className="hidden" 
                          accept="image/*"
                          onChange={handleFileChange}
                        />
                      </div>
                    </section>

                    <section>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest">Metadata (JSON)</label>
                        <span title="Store template configuration like colors and features">
                          <HelpCircle size={14} className="text-slate-300" />
                        </span>
                      </div>
                      <textarea
                        rows={8}
                        className="w-full px-4 py-3 bg-slate-900 text-emerald-400 font-mono text-xs border-none rounded-xl focus:ring-2 focus:ring-slate-900 transition-all resize-none"
                        value={formData.metadata}
                        onChange={e => setFormData({ ...formData, metadata: e.target.value })}
                      />
                    </section>

                    <section className="pt-4 border-t border-slate-100">
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          id="is_active"
                          className="w-5 h-5 rounded-lg border-slate-200 text-slate-900 focus:ring-slate-900 transition-all cursor-pointer accent-accent"
                          checked={formData.is_active}
                          onChange={e => setFormData({ ...formData, is_active: e.target.checked })}
                        />
                        <label htmlFor="is_active" className="text-sm font-bold text-slate-700 cursor-pointer">Set as Active</label>
                      </div>
                    </section>
                  </div>

                  {/* Right Column: Code Editors */}
                  <div className="md:col-span-2 space-y-6">
                    <div className="flex bg-slate-50 p-1 rounded-xl w-fit mb-4">
                      <button
                        type="button"
                        onClick={() => setActiveTab('content')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === 'content' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                      >
                        <Code size={14} /> HTML Template
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('config')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === 'config' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                      >
                        <Settings size={14} /> Custom CSS
                      </button>
                    </div>

                    <div className="relative">
                      <div className="absolute top-4 right-4 z-10 flex gap-2">
                         <div className="px-2 py-1 bg-slate-800 text-[10px] font-bold text-slate-400 rounded-md uppercase tracking-widest border border-white/5">
                           {activeTab === 'content' ? 'Mustache' : 'Vanilla CSS'}
                         </div>
                      </div>

                      {activeTab === 'content' ? (
                        <div className="space-y-4">

                          {/* ── Token Toolbar ── */}
                          <div className="bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden">
                            <div className="px-4 py-2.5 border-b border-slate-200 flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full bg-violet-400" />
                              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Token Inserter — click to insert at cursor</span>
                            </div>
                            <div className="p-3 space-y-2">
                              {TOKEN_GROUPS.map((group) => (
                                <div key={group.label}>
                                  {/* Group header */}
                                  <button
                                    type="button"
                                    onClick={() => setOpenGroup(openGroup === group.label ? null : group.label)}
                                    className="flex items-center gap-2 w-full text-left mb-1.5"
                                  >
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{group.label}</span>
                                    <ChevronDown
                                      size={12}
                                      className={`text-slate-300 transition-transform ${openGroup === group.label ? 'rotate-180' : ''}`}
                                    />
                                  </button>
                                  {/* Token chips */}
                                  {openGroup === group.label && (
                                    <div className="flex flex-wrap gap-1.5">
                                      {group.tokens.map((t) => (
                                        <button
                                          key={t.label}
                                          type="button"
                                          onClick={() => insertToken(t.insert)}
                                          className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${group.color}`}
                                        >
                                          {t.label}
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>

                          <textarea
                            ref={htmlTextareaRef}
                            required
                            rows={22}
                            className="w-full px-6 py-6 bg-slate-900 text-slate-200 font-mono text-sm border-none rounded-2xl focus:ring-2 focus:ring-slate-900 transition-all resize-none custom-scrollbar shadow-inner"
                            placeholder="<div>{{ personal.full_name }}</div>..."
                            value={formData.html_content}
                            onChange={e => setFormData({ ...formData, html_content: e.target.value })}
                          />
                          <div className="bg-amber-50 rounded-xl p-4 flex gap-3 border border-amber-100">
                             <AlertCircle className="text-amber-500 shrink-0" size={20} />
                             <div className="text-[11px] text-amber-700 leading-relaxed">
                               <strong>Pro Tip:</strong> Click a token above to insert it at your cursor. Loop tokens insert a complete <code>{'{{#section}}...{{/section}}'}</code> block.
                             </div>
                          </div>
                        </div>
                      ) : (
                        <textarea
                          required
                          rows={28}
                          className="w-full px-6 py-6 bg-slate-900 text-sky-400 font-mono text-sm border-none rounded-2xl focus:ring-2 focus:ring-slate-900 transition-all resize-none custom-scrollbar shadow-inner"
                          placeholder=".container { padding: 20px; }..."
                          value={formData.css_content}
                          onChange={e => setFormData({ ...formData, css_content: e.target.value })}
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Bar */}
              <div className="px-8 py-6 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end gap-3 sticky bottom-0">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 text-secondary font-bold text-sm hover:text-secondary/80 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center gap-2 px-8 py-2.5 bg-secondary text-white rounded-xl hover:bg-secondary/80 transition-all font-bold shadow-lg shadow-secondary/20 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <Save size={18} />
                      <span>{template ? 'Update Template' : 'Save Template'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
