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
// import { TableRow } from '@tiptap/extension-table-row';
// import { TableCell } from '@tiptap/extension-table-cell';
// import { TableHeader } from '@tiptap/extension-table-header';
import { Node, mergeAttributes } from '@tiptap/core';
import { 
  Bold, 
  Italic, 
  List, 
  ListOrdered, 
  Heading1, 
  Heading2, 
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
  MessageSquareQuote
} from 'lucide-react';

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
})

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
        // Stop focus from leaving the editor to preserve selection
        e.preventDefault();
      }}
      onClick={(e) => {
        // Trigger command on click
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
  const [videoUrl, setVideoUrl] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        bulletList: {},
        orderedList: {},
      }),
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

  return (
    <div className="w-full rounded-[1.5rem] border-2 border-slate-100 bg-white shadow-xl overflow-hidden focus-within:border-secondary transition-all group">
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
        </div>

        <div className="flex items-center gap-1.5 pr-3 mr-1.5 border-r border-slate-200">
          <MenuButton 
            onClick={() => editor.commands.toggleBold()} 
            isActive={editor.isActive('bold')}
            title="Bold"
          >
            <Bold size={18} />
          </MenuButton>
          <MenuButton 
            onClick={() => editor.commands.toggleItalic()} 
            isActive={editor.isActive('italic')}
            title="Italic"
          >
            <Italic size={18} />
          </MenuButton>
        </div>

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
