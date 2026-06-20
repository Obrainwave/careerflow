'use client';
import React, { useState, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Youtube from '@tiptap/extension-youtube';
import Link from '@tiptap/extension-link';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import { Table } from '@tiptap/extension-table';
import Color from '@tiptap/extension-color';
import { TextStyle } from '@tiptap/extension-text-style';
import { CodeBlockLowlight } from '@tiptap/extension-code-block-lowlight';
import { createLowlight } from 'lowlight';
// Import individual languages instead of `common` to avoid Turbopack
// regex transpilation errors (e.g. invalid character class ranges in some grammars)
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import python from 'highlight.js/lib/languages/python';
import bash from 'highlight.js/lib/languages/bash';
import json from 'highlight.js/lib/languages/json';
import css from 'highlight.js/lib/languages/css';
import xml from 'highlight.js/lib/languages/xml';
import sql from 'highlight.js/lib/languages/sql';
import php from 'highlight.js/lib/languages/php';
import java from 'highlight.js/lib/languages/java';
import go from 'highlight.js/lib/languages/go';
import rust from 'highlight.js/lib/languages/rust';
import { Node, mergeAttributes } from '@tiptap/core';
import { 
  Bold, 
  Italic, 
  List, 
  ListOrdered, 
  Heading1, 
  Heading2, 
  Heading3,
  Quote, 
  Undo, 
  Redo, 
  Image as ImageIcon, 
  Video as YoutubeIcon,
  Link as LinkIcon,
  X,
  Plus,
  Link2,
  Check,
  Table as TableIcon,
  Trash2,
  Rows,
  Columns,
  MessageSquareQuote,
  Code,
  Code2,
  Palette,
} from 'lucide-react';

// Initialize lowlight with individually imported languages.
// Using `common` (the full bundle) causes Turbopack to trip over
// invalid regex ranges in some highlight.js grammars at runtime.
const _rawLowlight = createLowlight();
_rawLowlight.register('javascript', javascript);
_rawLowlight.register('typescript', typescript);
_rawLowlight.register('python', python);
_rawLowlight.register('bash', bash);
_rawLowlight.register('json', json);
_rawLowlight.register('css', css);
_rawLowlight.register('xml', xml);
_rawLowlight.register('sql', sql);
_rawLowlight.register('php', php);
_rawLowlight.register('java', java);
_rawLowlight.register('go', go);
_rawLowlight.register('rust', rust);

// Turbopack transpiles some highlight.js regex literals with strict unicode
// handling, which causes a runtime SyntaxError ("invalid range in character
// class") deep inside highlight.js's compileLanguage(). The error propagates
// through ProseMirror's applyTransaction and crashes the editor before any
// try-catch around `toggleCodeBlock()` can help.
//
// Fix: proxy the lowlight object so highlight/highlightAuto never throw —
// on error they return an empty-but-valid hast root (no syntax colours,
// but the code block is inserted and fully functional).
const _emptyRoot = { type: 'root' as const, children: [] as any[] };
const lowlight = new Proxy(_rawLowlight as any, {
  get(target: any, prop: string) {
    if (prop === 'highlight') {
      return (language: string, code: string, options?: any) => {
        try { return target.highlight(language, code, options); }
        catch { return _emptyRoot; }
      };
    }
    if (prop === 'highlightAuto') {
      return (code: string, options?: any) => {
        try { return target.highlightAuto(code, options); }
        catch { return { ..._emptyRoot, data: { language: '', relevance: 0 } }; }
      };
    }
    const val = target[prop];
    return typeof val === 'function' ? val.bind(target) : val;
  },
}) as any;

export const Pullquote = Node.create({
  name: 'pullquote',
  group: 'block',
  content: 'inline*',
  parseHTML() {
    return [{ tag: 'blockquote.pullquote' }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['blockquote', mergeAttributes(HTMLAttributes, { class: 'pullquote text-2xl font-black italic text-blue-600 border-l-4 border-blue-600 pl-6 my-8 bg-blue-50/50 p-6 rounded-r-2xl' }), 0]
  },
  addCommands() {
    return {
      togglePullquote: () => ({ commands }: { commands: any }) => {
        return commands.toggleNode(this.name, 'paragraph')
      },
    } as any
  },
});

// Preset text colors
const TEXT_COLORS = [
  { label: 'Default', value: '' },
  { label: 'Red', value: '#ef4444' },
  { label: 'Orange', value: '#f97316' },
  { label: 'Amber', value: '#f59e0b' },
  { label: 'Green', value: '#22c55e' },
  { label: 'Blue', value: '#3b82f6' },
  { label: 'Violet', value: '#8b5cf6' },
  { label: 'Pink', value: '#ec4899' },
  { label: 'Slate', value: '#64748b' },
];

interface RichEditorProps {
  content: string;
  onChange: (content: string) => void;
  placeholder?: string;
  simple?: boolean;
  height?: string;
}

const MenuButton = ({ onClick, isActive, children, title }: any) => {
  return (
    <button
      type="button"
      title={title}
      onMouseDown={(e) => {
        e.preventDefault();
      }}
      onClick={(e) => {
        if (onClick) onClick();
      }}
      className={`p-2 rounded-lg transition-all ${isActive ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}
    >
      {children}
    </button>
  );
};

export default function RichEditor({ content, onChange, placeholder, simple = false, height = '500px' }: RichEditorProps) {
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [isColorPickerOpen, setIsColorPickerOpen] = useState(false);
  const [videoUrl, setVideoUrl] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [customColor, setCustomColor] = useState('#000000');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const colorPickerRef = useRef<HTMLDivElement>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        bulletList: {},
        orderedList: {},
        // Disable StarterKit's built-in codeBlock so we can use CodeBlockLowlight
        codeBlock: false,
      }),
      TextStyle,
      Color,
      Image.configure({
        HTMLAttributes: {
          class: 'rounded-2xl max-w-full h-auto border-2 border-slate-100 shadow-lg my-6 mx-auto block',
        },
      }),
      Youtube.configure({
        width: 840,
        height: 480,
        HTMLAttributes: {
          class: 'rounded-2xl aspect-video w-full border-2 border-slate-100 shadow-lg my-6 mx-auto block',
        },
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-blue-600 underline font-bold hover:text-blue-800 transition-colors',
        },
      }),
      Pullquote,
      Table.configure({
        resizable: true,
        HTMLAttributes: {
          class: 'w-full text-left border-collapse my-6 shadow-sm rounded-lg overflow-hidden border border-slate-200',
        },
      }),
      TableRow.configure({
        HTMLAttributes: { class: 'border-b border-slate-200 hover:bg-slate-50 transition-colors' }
      }),
      TableHeader.configure({
        HTMLAttributes: { class: 'bg-slate-100 font-bold p-3 border-r border-slate-200 last:border-r-0' }
      }),
      TableCell.configure({
        HTMLAttributes: { class: 'p-3 border-r border-slate-200 last:border-r-0' }
      }),
      CodeBlockLowlight.configure({
        lowlight,
        HTMLAttributes: {
          class: 'code-block-wrapper',
        },
      }),
    ],
    content: content,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        // Sync these classes EXACTLY with the details page (travel/[slug]/page.tsx)
        class: 'prose prose-slate max-w-none text-slate-600 leading-relaxed text-lg focus:outline-none px-8 py-6 bg-white',
      },
    },
  });

  // Sync editor content when prop changes from outside
  React.useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  // Close color picker on outside click
  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (colorPickerRef.current && !colorPickerRef.current.contains(e.target as globalThis.Node)) {
        setIsColorPickerOpen(false);
      }
    };
    if (isColorPickerOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isColorPickerOpen]);

  if (!editor) return null;

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        editor.chain().focus().setImage({ src: base64 }).run();
      };
      reader.readAsDataURL(file);
    }
  };

  const addYoutubeVideo = () => {
    if (videoUrl) {
      editor.chain().focus().setYoutubeVideo({ src: videoUrl }).run();
      setVideoUrl('');
      setIsVideoModalOpen(false);
    }
  };

  const openLinkModal = () => {
    const { from, to } = editor.state.selection;
    if (from === to) {
      // No selection, maybe just show a toast or ignore
    }
    const previousUrl = editor.getAttributes('link').href || '';
    setLinkUrl(previousUrl);
    setIsLinkModalOpen(true);
  };

  const saveLink = () => {
    if (linkUrl === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
    } else {
      editor.chain().focus().extendMarkRange('link').setLink({ href: linkUrl }).run();
    }
    setLinkUrl('');
    setIsLinkModalOpen(false);
  };

  const removeLink = () => {
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
    setLinkUrl('');
    setIsLinkModalOpen(false);
  };

  const setTextColor = (color: string) => {
    if (color === '') {
      editor.chain().focus().unsetColor().run();
    } else {
      editor.chain().focus().setColor(color).run();
    }
    setIsColorPickerOpen(false);
  };

  const getCurrentColor = () => {
    return editor.getAttributes('textStyle').color || '';
  };

  // Improved List Logic
  const toggleList = (type: 'bulletList' | 'orderedList') => {
    editor.chain().focus();
    
    // Check if we have hard breaks in selection and convert them to paragraphs first
    const { from, to } = editor.state.selection;
    let hasBreaks = false;
    editor.state.doc.nodesBetween(from, to, (node) => {
      if (node.type.name === 'hardBreak') hasBreaks = true;
    });

    if (hasBreaks) {
      // Professional way to split hard breaks into paragraphs using a Tiptap command
      editor.commands.command(({ tr, dispatch, state }) => {
        if (dispatch) {
          let drift = 0;
          const hardBreaks: number[] = [];
          state.doc.nodesBetween(from, to, (node: any, pos: number) => {
            if (node.type.name === 'hardBreak') hardBreaks.push(pos);
            return true;
          });

          hardBreaks.sort((a, b) => a - b).forEach(pos => {
            const p = pos + drift;
            tr.delete(p, p + 1).split(p);
            drift += 1;
          });
        }
        return true;
      });
    }

    if (type === 'bulletList') {
      editor.chain().focus().toggleBulletList().run();
    } else {
      editor.chain().focus().toggleOrderedList().run();
    }
    
    editor.commands.focus();
  };

  const currentColor = getCurrentColor();

  return (
    <div className="w-full rounded-[1.5rem] border-2 border-slate-100 bg-white shadow-xl overflow-hidden focus-within:border-secondary transition-all group">
      {/* Inject code block styles */}
      <style>{`
        .tiptap pre {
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
          position: relative;
        }
        .tiptap pre code {
          background: none;
          color: inherit;
          padding: 0;
          font-size: inherit;
          border-radius: 0;
          border: none;
        }
        .tiptap code:not(pre code) {
          background: #f1f5f9;
          color: #7c3aed;
          padding: 0.15em 0.45em;
          border-radius: 0.4em;
          font-family: 'Fira Code', 'Cascadia Code', 'Consolas', monospace;
          font-size: 0.875em;
          font-weight: 600;
          border: 1px solid #e2e8f0;
        }
        /* Lowlight syntax colors */
        .tiptap pre .hljs-keyword,
        .tiptap pre .hljs-selector-tag,
        .tiptap pre .hljs-built_in { color: #c084fc; font-weight: 600; }
        .tiptap pre .hljs-string,
        .tiptap pre .hljs-attr { color: #86efac; }
        .tiptap pre .hljs-number,
        .tiptap pre .hljs-literal { color: #fbbf24; }
        .tiptap pre .hljs-comment { color: #94a3b8; font-style: italic; }
        .tiptap pre .hljs-function,
        .tiptap pre .hljs-title { color: #60a5fa; font-weight: 600; }
        .tiptap pre .hljs-variable,
        .tiptap pre .hljs-name { color: #f9a8d4; }
        .tiptap pre .hljs-type,
        .tiptap pre .hljs-class { color: #34d399; font-weight: 600; }
        .tiptap pre .hljs-tag { color: #fb923c; }
        .tiptap pre .hljs-attribute { color: #a78bfa; }
        .tiptap pre .hljs-operator { color: #e2e8f0; }
        .tiptap pre .hljs-punctuation { color: #94a3b8; }
      `}</style>


      {/* Hidden File Input */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleImageUpload} 
        accept="image/*" 
        className="hidden" 
      />

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 p-4 bg-slate-50/80 border-b border-slate-100 backdrop-blur-md sticky top-0 z-20">
        
        {/* Headings: H1, H2, H3 */}
        <div className="flex items-center gap-1.5 pr-3 mr-1.5 border-r border-slate-200">
          <MenuButton 
            onClick={() => editor.commands.toggleHeading({ level: 1 })} 
            isActive={editor.isActive('heading', { level: 1 })}
            title="Heading 1"
          >
            <Heading1 size={18} />
          </MenuButton>
          <MenuButton 
            onClick={() => editor.commands.toggleHeading({ level: 2 })} 
            isActive={editor.isActive('heading', { level: 2 })}
            title="Heading 2"
          >
            <Heading2 size={18} />
          </MenuButton>
          <MenuButton 
            onClick={() => editor.commands.toggleHeading({ level: 3 })} 
            isActive={editor.isActive('heading', { level: 3 })}
            title="Heading 3"
          >
            <Heading3 size={18} />
          </MenuButton>
        </div>

        {/* Bold, Italic */}
        <div className="flex items-center gap-1.5 pr-3 mr-1.5 border-r border-slate-200">
          <MenuButton 
            onClick={() => editor.commands.toggleBold()} 
            isActive={editor.isActive('bold')}
            title="Bold"
          >
            <Bold size={18} />
          </MenuButton>
          {!simple && (
            <MenuButton 
              onClick={() => editor.commands.toggleItalic()} 
              isActive={editor.isActive('italic')}
              title="Italic"
            >
              <Italic size={18} />
            </MenuButton>
          )}
        </div>

        {/* Text Color */}
        {!simple && (
        <div className="flex items-center gap-1.5 pr-3 mr-1.5 border-r border-slate-200">
          <div className="relative" ref={colorPickerRef}>
            <button
              type="button"
              title="Text Color"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setIsColorPickerOpen(!isColorPickerOpen)}
              className={`p-2 rounded-lg transition-all flex items-center gap-1 ${isColorPickerOpen ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}
            >
              <Palette size={18} />
              {/* Small color swatch showing current color */}
              <span
                className="w-3 h-3 rounded-full border border-white shadow-sm inline-block"
                style={{ background: currentColor || '#64748b' }}
              />
            </button>

            {isColorPickerOpen && (
              <div className="absolute top-full left-0 mt-2 z-50 bg-white rounded-2xl shadow-2xl border border-slate-100 p-3 w-52 animate-in fade-in zoom-in-95 duration-150">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 px-1">Text Color</p>
                <div className="grid grid-cols-5 gap-1.5 mb-3">
                  {TEXT_COLORS.map((c) => (
                    <button
                      key={c.value || 'default'}
                      type="button"
                      title={c.label}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setTextColor(c.value)}
                      className={`w-8 h-8 rounded-lg border-2 transition-all hover:scale-110 ${
                        currentColor === c.value
                          ? 'border-blue-500 scale-110 shadow-md'
                          : 'border-transparent hover:border-slate-200'
                      }`}
                      style={{
                        background: c.value || '#f8fafc',
                        outline: c.value === '' ? '1px dashed #cbd5e1' : 'none',
                      }}
                    />
                  ))}
                </div>
                <div className="border-t border-slate-100 pt-2">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 px-1">Custom</p>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={customColor}
                      onChange={(e) => setCustomColor(e.target.value)}
                      className="w-8 h-8 rounded-lg cursor-pointer border border-slate-200 p-0.5"
                    />
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setTextColor(customColor)}
                      className="flex-1 h-8 bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-600 font-bold text-xs rounded-lg transition-all"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
        )}

        {/* Inline Code & Code Block */}
        {!simple && (
        <div className="flex items-center gap-1.5 pr-3 mr-1.5 border-r border-slate-200">
          <MenuButton 
            onClick={() => editor.commands.toggleCode()} 
            isActive={editor.isActive('code')}
            title="Inline Code"
          >
            <Code size={18} />
          </MenuButton>
          <MenuButton 
            onClick={() => editor.commands.toggleCodeBlock()}
            isActive={editor.isActive('codeBlock')}
            title="Code Block"
          >
            <Code2 size={18} />
          </MenuButton>
        </div>
        )}

        {/* Lists */}
        <div className="flex items-center gap-1.5 pr-3 mr-1.5 border-r border-slate-200">
          <MenuButton 
            onClick={() => toggleList('bulletList')} 
            isActive={editor.isActive('bulletList')}
            title="Bullet List"
          >
            <List size={18} />
          </MenuButton>
          <MenuButton 
            onClick={() => toggleList('orderedList')} 
            isActive={editor.isActive('orderedList')}
            title="Ordered List"
          >
            <ListOrdered size={18} />
          </MenuButton>
        </div>

        {/* Quotes */}
        {!simple && (
        <div className="flex items-center gap-1.5 pr-3 mr-1.5 border-r border-slate-200">
          <MenuButton 
            onClick={() => editor.commands.toggleBlockquote()} 
            isActive={editor.isActive('blockquote')}
            title="Quote"
          >
            <Quote size={18} />
          </MenuButton>
          <MenuButton 
            onClick={() => editor.chain().focus().toggleNode('pullquote', 'paragraph').run()} 
            isActive={editor.isActive('pullquote')}
            title="Pullquote"
          >
            <MessageSquareQuote size={18} />
          </MenuButton>
        </div>
        )}

        {/* Table */}
        {!simple && (
        <div className="flex items-center gap-1.5 pr-3 mr-1.5 border-r border-slate-200">
          <MenuButton 
            onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} 
            isActive={editor.isActive('table')}
            title="Insert Table"
          >
            <TableIcon size={18} />
          </MenuButton>
          {editor.isActive('table') && (
            <>
              <MenuButton onClick={() => editor.chain().focus().addRowAfter().run()} title="Add Row">
                <Rows size={18} />
              </MenuButton>
              <MenuButton onClick={() => editor.chain().focus().addColumnAfter().run()} title="Add Column">
                <Columns size={18} />
              </MenuButton>
              <MenuButton onClick={() => editor.chain().focus().deleteTable().run()} title="Delete Table">
                <Trash2 size={18} className="text-red-500" />
              </MenuButton>
            </>
          )}
        </div>
        )}

        {/* Link & Media */}
        <div className="flex items-center gap-1.5 pr-3 mr-1.5 border-r border-slate-200">
          <MenuButton onClick={openLinkModal} isActive={editor.isActive('link')} title="Insert/Edit Link">
            <LinkIcon size={18} />
          </MenuButton>
          {!simple && (
            <>
              <MenuButton onClick={() => fileInputRef.current?.click()} title="Upload Image">
                <ImageIcon size={18} />
              </MenuButton>
              <MenuButton onClick={() => setIsVideoModalOpen(true)} title="Embed Video">
                <YoutubeIcon size={18} />
              </MenuButton>
            </>
          )}
        </div>

        {/* Undo / Redo */}
        <div className="flex items-center gap-1.5 ml-auto">
          <MenuButton onClick={() => editor.chain().focus().undo().run()} title="Undo">
            <Undo size={18} />
          </MenuButton>
          <MenuButton onClick={() => editor.chain().focus().redo().run()} title="Redo">
            <Redo size={18} />
          </MenuButton>
        </div>
      </div>

      {/* Editor Content */}
      <div 
        className="bg-white overflow-y-auto custom-scrollbar"
        style={{ height }}
      >
        <EditorContent editor={editor} />
      </div>

      {/* Video Modal */}
      {isVideoModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setIsVideoModalOpen(false)} />
          <div className="relative w-full max-w-md bg-white rounded-[2rem] shadow-2xl p-8 animate-in zoom-in-95 duration-300">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
                  <YoutubeIcon size={20} className="text-red-500" />
                </div>
                <h3 className="font-black text-slate-900 uppercase tracking-tight">Embed Video</h3>
              </div>
              <button onClick={() => setIsVideoModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <X size={24} />
              </button>
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-400">YouTube URL</label>
                <div className="relative">
                  <Link2 size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <input 
                    type="text" 
                    autoFocus
                    value={videoUrl}
                    onChange={e => setVideoUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full h-14 pl-12 pr-5 rounded-2xl border-2 border-slate-50 outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                  />
                </div>
              </div>
              <button 
                onClick={addYoutubeVideo}
                className="w-full h-14 bg-blue-600 text-white font-bold rounded-2xl shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                <Plus size={20} />
                <span>Embed into Post</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Link Modal */}
      {isLinkModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setIsLinkModalOpen(false)} />
          <div className="relative w-full max-w-md bg-white rounded-[2rem] shadow-2xl p-8 animate-in zoom-in-95 duration-300">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
                  <LinkIcon size={20} className="text-blue-500" />
                </div>
                <h3 className="font-black text-slate-900 uppercase tracking-tight">{editor.isActive('link') ? 'Edit Link' : 'Add Link'}</h3>
              </div>
              <button onClick={() => setIsLinkModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <X size={24} />
              </button>
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-400">Destination URL</label>
                <div className="relative">
                  <Link2 size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <input 
                    type="text" 
                    autoFocus
                    value={linkUrl}
                    onChange={e => setLinkUrl(e.target.value)}
                    placeholder="https://example.com"
                    onKeyDown={(e) => e.key === 'Enter' && saveLink()}
                    className="w-full h-14 pl-12 pr-5 rounded-2xl border-2 border-slate-50 outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                  />
                </div>
              </div>
              <div className="flex gap-3">
                {editor.isActive('link') && (
                  <button 
                    onClick={removeLink}
                    className="flex-1 h-14 bg-slate-100 text-slate-600 font-bold rounded-2xl hover:bg-red-50 hover:text-red-600 transition-all"
                  >
                    Remove
                  </button>
                )}
                <button 
                  onClick={saveLink}
                  className="flex-[2] h-14 bg-blue-600 text-white font-bold rounded-2xl shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                >
                  <Check size={20} />
                  <span>{editor.isActive('link') ? 'Update Link' : 'Apply Link'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
