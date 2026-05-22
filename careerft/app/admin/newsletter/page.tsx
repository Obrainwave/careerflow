'use client';

import React, { useState, useEffect } from 'react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, Trash2, MailOpen, Search, CheckCircle } from 'lucide-react';

export default function AdminNewsletterPage() {
  const [subscribers, setSubscribers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [subscriberToDelete, setSubscriberToDelete] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchSubscribers();
  }, []);

  const fetchSubscribers = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getNewsletterSubscribers();
      setSubscribers(res.data);
    } catch (error) {
      toast.error('Failed to load newsletter subscribers');
    } finally {
      setLoading(false);
    }
  };

  const confirmDelete = (id: number) => {
    setSubscriberToDelete(id);
    setDeleteModalOpen(true);
  };

  const handleDelete = async () => {
    if (!subscriberToDelete) return;
    
    setIsDeleting(true);
    try {
      await adminApi.deleteNewsletterSubscriber(subscriberToDelete);
      toast.success('Subscriber deleted successfully');
      setSubscribers(subscribers.filter(s => s.id !== subscriberToDelete));
      setDeleteModalOpen(false);
    } catch (error) {
      toast.error('Failed to delete subscriber');
    } finally {
      setIsDeleting(false);
      setSubscriberToDelete(null);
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
          <h1 className="text-2xl font-bold text-slate-800">Newsletter Subscribers</h1>
          <p className="text-slate-500 text-sm mt-1">Manage users who subscribed to the newsletter</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {subscribers.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <MailOpen className="w-12 h-12 mx-auto mb-4 text-slate-300" />
            <p className="text-lg font-medium">No subscribers found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-sm">
                  <th className="p-4 font-medium">Email Address</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 font-medium">Subscribed On</th>
                  <th className="p-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subscribers.map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="p-4 align-middle">
                      <div className="font-medium text-slate-800">{sub.email}</div>
                    </td>
                    <td className="p-4 align-middle">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium capitalize ${
                        sub.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-800'
                      }`}>
                        {sub.status}
                      </span>
                    </td>
                    <td className="p-4 align-middle text-slate-500 text-sm whitespace-nowrap">
                      {new Date(sub.created_at).toLocaleDateString()}
                    </td>
                    <td className="p-4 align-middle text-right">
                      <button
                        onClick={() => confirmDelete(sub.id)}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete Subscriber"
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
              Delete Subscriber
            </h3>
            <div className="mt-4">
              <p className="text-sm text-slate-500 font-medium">
                Are you sure you want to delete this subscriber? This action cannot be undone.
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
