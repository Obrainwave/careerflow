'use client';

import React, { useState, useEffect } from 'react';
import { adminApi } from '@/lib/api';
import { Plus, Edit, Trash2, ArrowLeft, Loader2, CheckCircle, XCircle, Sparkles } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import QuestionDrawer from './QuestionDrawer';
import AiGenerateQuestionsModal from './AiGenerateQuestionsModal';
import toast from 'react-hot-toast';
import Link from 'next/link';

interface Question {
  id: number;
  question: string;
  expected_response: string;
  explanation: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export default function AdminInterviewPackQuestionsPage() {
  const params = useParams();
  const packId = Number(params.id);
  const router = useRouter();

  const [pack, setPack] = useState<any>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [questionToDelete, setQuestionToDelete] = useState<number | null>(null);

  useEffect(() => {
    fetchData();
  }, [packId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [packRes, questionsRes] = await Promise.all([
        adminApi.getInterviewPack(packId),
        adminApi.getInterviewPackQuestions(packId)
      ]);
      setPack(packRes);
      setQuestions(Array.isArray(questionsRes) ? questionsRes : (questionsRes?.data || []));
    } catch (err) {
      console.error(err);
      toast.error('Failed to load questions');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setSelectedQuestion(null);
    setDrawerOpen(true);
  };

  const handleEdit = (question: Question) => {
    setSelectedQuestion(question);
    setDrawerOpen(true);
  };

  const confirmDelete = (id: number) => {
    setQuestionToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const handleDelete = async () => {
    if (!questionToDelete) return;
    try {
      await adminApi.deleteInterviewPackQuestion(packId, questionToDelete);
      toast.success('Question deleted successfully');
      setIsDeleteModalOpen(false);
      setQuestionToDelete(null);
      fetchData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete question');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-400">
        <Link href="/admin/interview-packs" className="hover:text-[#071275] transition-colors">Interview Packs</Link>
        <span className="text-slate-300">/</span>
        <span className="text-slate-600">{pack?.title || 'Loading...'}</span>
        <span className="text-slate-300">/</span>
        <span className="text-slate-600">Questions</span>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push('/admin/interview-packs')}
            className="p-2 rounded-xl bg-slate-50 text-slate-500 hover:text-[#071275] hover:bg-slate-100 transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-black text-primary">Manage Questions</h1>
            <p className="text-sm text-slate-500 font-medium">For pack: {pack?.title}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsAiModalOpen(true)}
            className="flex items-center gap-2 bg-indigo-50 text-indigo-600 px-5 py-2.5 rounded-xl text-sm font-bold border border-indigo-100 hover:bg-indigo-100 hover:border-indigo-200 active:scale-95 transition-all"
          >
            <Sparkles size={16} /> Generate with AI
          </button>
          <button
            onClick={handleCreate}
            className="flex items-center gap-2 bg-secondary text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-md shadow-secondary/20 hover:bg-primary active:scale-95 transition-all"
          >
            <Plus size={16} /> Add Question
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden min-h-[400px]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-xs uppercase tracking-wider text-slate-500 font-bold">
                <th className="p-4 w-16 text-center">Order</th>
                <th className="p-4">Question</th>
                <th className="p-4">Status</th>
                <th className="p-4">Created At</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-sm text-slate-700 divide-y divide-slate-50">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400">
                    <Loader2 className="animate-spin mx-auto mb-2" size={24} />
                    Loading questions...
                  </td>
                </tr>
              ) : questions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400 font-medium">
                    No questions found for this pack.
                  </td>
                </tr>
              ) : (
                questions.map((q) => (
                  <tr key={q.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="p-4 text-center font-mono font-medium text-slate-500">
                      {q.sort_order}
                    </td>
                    <td className="p-4 font-semibold text-slate-900 max-w-md truncate" title={q.question}>
                      {q.question}
                    </td>
                    <td className="p-4">
                      {q.is_active ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-green-50 text-green-600 border border-green-100">
                          <CheckCircle size={12} /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-500 border border-slate-200">
                          <XCircle size={12} /> Inactive
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-slate-500 whitespace-nowrap">
                      {q.created_at ? new Date(q.created_at).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '-'}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-100 group-hover:opacity-85 transition-opacity">
                        <button
                          onClick={() => handleEdit(q)}
                          className="p-1.5 text-slate-400 hover:text-[#071275] hover:bg-slate-100 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Edit size={18} />
                        </button>
                        <button
                          onClick={() => confirmDelete(q.id)}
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
      </div>

      <QuestionDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        packId={packId}
        question={selectedQuestion}
        onSuccess={fetchData}
      />

      <AiGenerateQuestionsModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        packId={packId}
        onSuccess={fetchData}
      />

      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsDeleteModalOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-red-500"></div>
            <h3 className="text-xl font-black text-slate-800 mb-2">Delete Question</h3>
            <p className="text-slate-500 font-medium mb-6">
              Are you sure you want to delete this question? This action cannot be undone.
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
                Delete Question
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
