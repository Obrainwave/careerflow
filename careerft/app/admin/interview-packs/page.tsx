'use client';

import React, { useState, useEffect } from 'react';
import { adminApi } from '@/lib/api';
import { FileText, Plus, Edit, Trash2, Eye, CheckCircle, Search, Clock, List, Loader2, Share2, XCircle } from 'lucide-react';
import InterviewPackDrawer from './InterviewPackDrawer';
import SocialShareModal from '../components/SocialShareModal';
import CancelScheduleModal from '../components/CancelScheduleModal';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';

interface InterviewPack {
  id: number;
  title: string;
  slug: string;
  description?: string;
  questions_count: number;
  views_count: number;
  is_published: boolean;
  created_at: string;
  social_posts?: any[];
}

export default function AdminInterviewPacksPage() {
  const [packs, setPacks] = useState<InterviewPack[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedPack, setSelectedPack] = useState<InterviewPack | null>(null);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [packToDelete, setPackToDelete] = useState<number | null>(null);

  // Social Share State
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [shareData, setShareData] = useState<{ id: number; text: string; image: string | null; description?: string }>({
    id: 0,
    text: '',
    image: null,
  });
  const [cancelScheduleId, setCancelScheduleId] = useState<number | null>(null);
  const [isCancelingSchedule, setIsCancelingSchedule] = useState(false);

  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    fetchPacks();
  }, [page, debouncedSearch]);

  const fetchPacks = async () => {
    setLoading(true);
    try {
      const response = await adminApi.getInterviewPacks({
        search: debouncedSearch,
        page,
        per_page: 15,
      });
      setPacks(response.data);
      setMeta(response);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load interview packs');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (pack: InterviewPack) => {
    setSelectedPack(pack);
    setDrawerOpen(true);
  };

  const handleCreate = () => {
    setSelectedPack(null);
    setDrawerOpen(true);
  };

  const confirmDelete = (id: number) => {
    setPackToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const handleDelete = async () => {
    if (!packToDelete) return;
    try {
      await adminApi.deleteInterviewPack(packToDelete);
      toast.success('Interview pack deleted successfully');
      setIsDeleteModalOpen(false);
      setPackToDelete(null);
      fetchPacks();
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete pack');
    }
  };

  const confirmCancelSchedule = async () => {
    if (!cancelScheduleId) return;
    setIsCancelingSchedule(true);
    try {
      await adminApi.deleteSocialSchedule(cancelScheduleId);
      toast.success('Schedule cancelled');
      fetchPacks();
      setCancelScheduleId(null);
    } catch (err: any) {
      toast.error(err.message || 'Failed to cancel schedule');
    } finally {
      setIsCancelingSchedule(false);
    }
  };

  const handleManageQuestions = (id: number) => {
    router.push(`/admin/interview-packs/${id}/questions`);
  };

  const handleOpenShareModal = (pack: InterviewPack) => {
    setShareData({
      id: pack.id,
      text: `Check out this interview pack: ${pack.title}`,
      image: null,
      description: pack.description || '',
    });
    setIsShareModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div>
          <h1 className="text-2xl font-black text-primary">Interview Packs</h1>
          <p className="text-sm text-slate-500 font-medium">Manage interview question collections</p>
        </div>
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 bg-secondary text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-md shadow-secondary/20 hover:bg-primary active:scale-95 transition-all"
        >
          <Plus size={16} /> Create Pack
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col min-h-[500px]">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <div className="relative max-w-sm w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Search packs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#071275]/20 focus:border-[#071275] transition-all"
            />
          </div>
        </div>

        <div className="flex-1 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-xs uppercase tracking-wider text-slate-500 font-bold">
                <th className="p-4">Title</th>
                <th className="p-4">Questions</th>
                <th className="p-4">Views</th>
                <th className="p-4">Status</th>
                <th className="p-4">Created Date</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-sm text-slate-700 divide-y divide-slate-50">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    <Loader2 className="animate-spin mx-auto mb-2" size={24} />
                    Loading packs...
                  </td>
                </tr>
              ) : packs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400 font-medium">
                    No interview packs found.
                  </td>
                </tr>
              ) : (
                packs.map((pack) => (
                  <tr key={pack.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="p-4 font-semibold text-slate-900 max-w-xs truncate">
                      <div className="flex items-center gap-2">
                        {pack.title}
                        {pack.social_posts && pack.social_posts.some((p: any) => p.status === 'pending' || p.status === 'processing') && (
                          <div className="flex flex-col items-center gap-1">
                            <span className="text-[8px] font-bold text-slate-300">•</span>
                            <div className="flex gap-1.5">
                              <span
                                className="text-[8px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded flex items-center gap-1 cursor-help"
                                title={pack.social_posts.filter((p: any) => p.status === 'pending' || p.status === 'processing').map((p: any) => `Scheduled for ${p.platforms?.map((pl: any) => pl.platform).join(', ')} at ${new Date(p.scheduled_at || p.created_at).toLocaleString()}`).join('\n')}
                              >
                                <Share2 size={8} /> Scheduled
                              </span>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const pendingPost = pack.social_posts?.find((p: any) => p.status === 'pending' || p.status === 'processing');
                                  if (pendingPost) setCancelScheduleId(pendingPost.id);
                                }}
                                className="text-red-400 hover:text-red-600 transition-colors ml-0.5"
                                title="Cancel Schedule"
                              >
                                <XCircle size={10} />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="p-4 font-medium text-slate-600">
                      <div className="flex items-center gap-1.5 bg-slate-100 px-2 py-1 rounded-md inline-flex">
                        <List size={14} className="text-slate-400" /> {pack.questions_count}
                      </div>
                    </td>
                    <td className="p-4 font-medium text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Eye size={14} className="text-slate-400" /> {pack.views_count.toLocaleString()}
                      </div>
                    </td>
                    <td className="p-4">
                      {pack.is_published ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-green-50 text-green-600 border border-green-100">
                          <CheckCircle size={12} /> Published
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-600 border border-amber-100">
                          <Clock size={12} /> Draft
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-slate-500 text-sm whitespace-nowrap">
                      {new Date(pack.created_at).toLocaleDateString()}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-100 group-hover:opacity-75 transition-opacity">
                        <button
                          onClick={() => handleManageQuestions(pack.id)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Manage Questions"
                        >
                          <List size={18} />
                        </button>
                        <button
                          onClick={() => handleOpenShareModal(pack)}
                          className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                          title="Share to Social Media"
                        >
                          <Share2 size={18} />
                        </button>
                        <button
                          onClick={() => handleEdit(pack)}
                          className="p-1.5 text-slate-400 hover:text-[#071275] hover:bg-slate-100 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Edit size={18} />
                        </button>
                        <button
                          onClick={() => confirmDelete(pack.id)}
                          className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {meta && meta.last_page > 1 && (
          <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Showing {meta.from} to {meta.to} of {meta.total} packs
            </span>
            <div className="flex gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
                className="px-3 py-1.5 text-xs font-bold bg-white border border-slate-200 rounded-lg disabled:opacity-50 hover:bg-slate-50 transition-colors"
              >
                Previous
              </button>
              <button
                disabled={page === meta.last_page}
                onClick={() => setPage(p => p + 1)}
                className="px-3 py-1.5 text-xs font-bold bg-white border border-slate-200 rounded-lg disabled:opacity-50 hover:bg-slate-50 transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <InterviewPackDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        pack={selectedPack}
        onSuccess={fetchPacks}
      />

      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsDeleteModalOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-red-500"></div>
            <h3 className="text-xl font-black text-slate-800 mb-2">Delete Interview Pack</h3>
            <p className="text-slate-500 font-medium mb-6">
              Are you sure you want to delete this interview pack? This action cannot be undone and will delete all associated questions.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="px-4 py-2 text-sm font-bold text-white bg-red-500 hover:bg-red-600 rounded-xl transition-colors shadow-md shadow-red-500/20"
              >
                Delete Pack
              </button>
            </div>
          </div>
        </div>
      )}

      <SocialShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        onSuccess={fetchPacks}
        entityType="InterviewPack"
        entityId={shareData.id}
        defaultText={shareData.text}
        defaultImage={shareData.image}
        entityDescription={shareData.description}
      />
      <CancelScheduleModal
        isOpen={cancelScheduleId !== null}
        onClose={() => setCancelScheduleId(null)}
        onConfirm={confirmCancelSchedule}
        loading={isCancelingSchedule}
      />
    </div>
  );
}
