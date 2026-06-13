import React, { useState } from 'react';
import { apiRequest } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, Trash2, Edit2, Check, X, MessageSquare } from 'lucide-react';
import { useAuth } from '@/lib/hooks/useAuth';
import { formatDayMonthDate, formatTime } from '@/lib/formatDate';

interface NotesTabProps {
  applicationId: number;
  notes: any[];
  onUpdate: () => void;
  baseEndpoint: '/employer/applications' | '/interviewer/candidates';
}

export default function NotesTab({ applicationId, notes, onUpdate, baseEndpoint }: NotesTabProps) {
  const { user } = useAuth();
  const [newNote, setNewNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editBody, setEditBody] = useState('');

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    
    setLoading(true);
    try {
      await apiRequest(`${baseEndpoint}/${applicationId}/notes`, {
        method: 'POST',
        body: JSON.stringify({ body: newNote })
      });
      setNewNote('');
      onUpdate();
      toast.success('Note added successfully');
    } catch (error) {
      toast.error('Failed to add note');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateNote = async (id: number) => {
    if (!editBody.trim()) return;
    try {
      await apiRequest(`${baseEndpoint}/${applicationId}/notes/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ body: editBody })
      });
      setEditingId(null);
      onUpdate();
      toast.success('Note updated');
    } catch (error) {
      toast.error('Failed to update note');
    }
  };

  const handleDeleteNote = async (id: number) => {
    if (!confirm('Are you sure you want to delete this note?')) return;
    try {
      await apiRequest(`${baseEndpoint}/${applicationId}/notes/${id}`, {
        method: 'DELETE'
      });
      onUpdate();
      toast.success('Note deleted');
    } catch (error) {
      toast.error('Failed to delete note');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <form onSubmit={handleAddNote} className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
        <h3 className="text-sm font-black uppercase tracking-widest text-slate-700 mb-4 flex items-center gap-2">
          <MessageSquare size={16} /> Add Note
        </h3>
        <textarea
          required
          value={newNote}
          onChange={e => setNewNote(e.target.value)}
          placeholder="Type your notes here. They will be visible to other team members on this application."
          rows={3}
          className="w-full p-4 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:border-[var(--primary)] resize-none text-sm font-medium mb-3"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading || !newNote.trim()}
            className="px-6 py-2 bg-[var(--primary)] text-white font-bold rounded-xl text-sm hover:bg-[var(--secondary)] transition-all disabled:opacity-50"
          >
            {loading ? <Loader2 size={18} className="animate-spin mx-auto" /> : 'Post Note'}
          </button>
        </div>
      </form>

      <div className="space-y-4">
        {notes.length === 0 ? (
          <div className="text-center py-8 bg-slate-50 border border-slate-100 rounded-2xl">
            <p className="text-slate-500 font-medium">No notes added yet.</p>
          </div>
        ) : (
          notes.map(note => (
            <div key={note.id} className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-bold text-xs uppercase">
                    {note.author?.name?.substring(0, 2) || 'U'}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">{note.author?.name}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      {formatDayMonthDate(note.created_at)} at {formatTime(note.created_at)}
                    </p>
                  </div>
                </div>
                {user?.id === note.author_id && (
                  <div className="flex gap-2">
                    {editingId === note.id ? (
                      <>
                        <button onClick={() => handleUpdateNote(note.id)} className="text-emerald-500 hover:text-emerald-600"><Check size={16} /></button>
                        <button onClick={() => setEditingId(null)} className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
                      </>
                    ) : (
                      <>
                        <button 
                          onClick={() => { setEditingId(note.id); setEditBody(note.body); }}
                          className="text-slate-400 hover:text-blue-500"
                        ><Edit2 size={14} /></button>
                        <button 
                          onClick={() => handleDeleteNote(note.id)}
                          className="text-slate-400 hover:text-red-500"
                        ><Trash2 size={14} /></button>
                      </>
                    )}
                  </div>
                )}
              </div>
              
              {editingId === note.id ? (
                <textarea
                  value={editBody}
                  onChange={e => setEditBody(e.target.value)}
                  className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:border-[var(--primary)] resize-none text-sm font-medium"
                  rows={3}
                />
              ) : (
                <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{note.body}</p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
