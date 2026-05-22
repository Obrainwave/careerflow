'use client';

import React, { useState, useEffect } from 'react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, Trash2, Mail, Calendar, Eye, EyeOff, Search } from 'lucide-react';

export default function AdminContactsPage() {
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [messageToDelete, setMessageToDelete] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchMessages();
  }, []);

  const fetchMessages = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getContactMessages();
      setMessages(res.data);
    } catch (error) {
      toast.error('Failed to load contact messages');
    } finally {
      setLoading(false);
    }
  };

  const confirmDelete = (id: number) => {
    setMessageToDelete(id);
    setDeleteModalOpen(true);
  };

  const handleDelete = async () => {
    if (!messageToDelete) return;
    
    setIsDeleting(true);
    try {
      await adminApi.deleteContactMessage(messageToDelete);
      toast.success('Message deleted successfully');
      setMessages(messages.filter(m => m.id !== messageToDelete));
      setDeleteModalOpen(false);
    } catch (error) {
      toast.error('Failed to delete message');
    } finally {
      setIsDeleting(false);
      setMessageToDelete(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-[var(--primary)]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Contact Messages</h1>
          <p className="text-slate-500 text-sm mt-1">Manage messages sent from the Contact Us page</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {messages.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <Mail className="w-12 h-12 mx-auto mb-4 text-slate-300" />
            <p className="text-lg font-medium">No contact messages found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-sm">
                  <th className="p-4 font-medium">Sender</th>
                  <th className="p-4 font-medium">Subject</th>
                  <th className="p-4 font-medium w-1/3">Message Snippet</th>
                  <th className="p-4 font-medium">Date</th>
                  <th className="p-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {messages.map((msg) => (
                  <tr key={msg.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="p-4 align-top">
                      <div className="font-medium text-slate-800">{msg.name}</div>
                      <div className="text-sm text-slate-500">{msg.email}</div>
                    </td>
                    <td className="p-4 align-top text-slate-700 font-medium">
                      {msg.subject || <span className="text-slate-400 italic">No Subject</span>}
                    </td>
                    <td className="p-4 align-top text-slate-600 text-sm">
                      <div className="line-clamp-2" title={msg.message}>
                        {msg.message}
                      </div>
                    </td>
                    <td className="p-4 align-top text-slate-500 text-sm whitespace-nowrap">
                      {new Date(msg.created_at).toLocaleDateString()}
                    </td>
                    <td className="p-4 align-top text-right">
                      <button
                        onClick={() => confirmDelete(msg.id)}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete Message"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Modal */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md transform overflow-hidden rounded-2xl bg-white p-6 text-left align-middle shadow-xl transition-all border border-slate-100 animate-in zoom-in-95 duration-200">
            <h3 className="text-lg font-bold leading-6 text-slate-900 flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-red-600">
                <Trash2 className="w-5 h-5" />
              </div>
              Delete Message
            </h3>
            <div className="mt-4">
              <p className="text-sm text-slate-500 font-medium">
                Are you sure you want to delete this message? This action cannot be undone.
              </p>
            </div>

            <div className="mt-8 flex justify-end gap-3">
              <button
                type="button"
                className="px-4 py-2 text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                onClick={() => setDeleteModalOpen(false)}
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-4 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors flex items-center gap-2"
                onClick={handleDelete}
                disabled={isDeleting}
              >
                {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
