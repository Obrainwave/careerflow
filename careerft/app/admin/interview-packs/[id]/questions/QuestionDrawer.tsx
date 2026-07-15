'use client';

import React, { useState, useEffect } from 'react';
import { adminApi } from '@/lib/api';
import { X, Save, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import RichEditor from '@/app/components/shared/RichEditor';

interface QuestionDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  packId: number;
  question: any | null;
  onSuccess: () => void;
}

export default function QuestionDrawer({ isOpen, onClose, packId, question, onSuccess }: QuestionDrawerProps) {
  const [formData, setFormData] = useState({
    question: '',
    expected_response: '',
    explanation: '',
    sort_order: 0,
    is_active: true,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (question) {
      setFormData({
        question: question.question || '',
        expected_response: question.expected_response || '',
        explanation: question.explanation || '',
        sort_order: question.sort_order || 0,
        is_active: question.is_active !== undefined ? question.is_active : true,
      });
    } else {
      setFormData({
        question: '',
        expected_response: '',
        explanation: '',
        sort_order: 0,
        is_active: true,
      });
    }
  }, [question, isOpen]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else if (type === 'number') {
      setFormData(prev => ({ ...prev, [name]: parseInt(value) || 0 }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleEditorChange = (content: string) => {
    setFormData(prev => ({ ...prev, explanation: content }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (question) {
        await adminApi.updateInterviewPackQuestion(packId, question.id, formData);
        toast.success('Question updated successfully');
      } else {
        await adminApi.createInterviewPackQuestion(packId, formData);
        toast.success('Question added successfully');
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div 
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] transition-opacity" 
        onClick={onClose}
      />
      <div className="fixed inset-y-0 right-0 w-full max-w-[800px] bg-white shadow-2xl z-[110] flex flex-col transform transition-transform duration-300 translate-x-0">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h2 className="text-lg font-black text-slate-800">
              {question ? 'Edit Question' : 'Add Question'}
            </h2>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 rounded-xl transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
          <form id="question-form" onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Interviewer Question *</label>
              <textarea
                required
                name="question"
                value={formData.question}
                onChange={handleChange}
                rows={2}
                placeholder="e.g. Tell me about yourself."
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#071275]/20 focus:border-[#071275] transition-all font-medium text-slate-800"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Expected Response *</label>
              <textarea
                required
                name="expected_response"
                value={formData.expected_response}
                onChange={handleChange}
                rows={4}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#071275]/20 focus:border-[#071275] transition-all font-medium text-slate-800"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Explanation</label>
              {/* As requested, no images/videos using standard RichEditor configs assuming standard behavior, or we just use RichEditor without explicitly disabling in this generic prop since RichEditor handles it usually, or we can just pass basic props if it takes them. We will use RichEditor. */}
              <div className="bg-slate-50 rounded-xl border border-slate-200 overflow-hidden">
                <RichEditor
                  content={formData.explanation}
                  onChange={handleEditorChange}
                  placeholder="Explain why this response works well..."
                  simple={true}
                  height="300px"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Sort Order</label>
                <input
                  type="number"
                  name="sort_order"
                  value={formData.sort_order}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#071275]/20 focus:border-[#071275] transition-all font-medium text-slate-800"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Status</label>
                <label className="flex items-center gap-3 h-[42px] px-4 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-100 transition-colors">
                  <div className="relative">
                    <input
                      type="checkbox"
                      name="is_active"
                      checked={formData.is_active}
                      onChange={handleChange}
                      className="sr-only"
                    />
                    <div className={`block w-10 h-6 rounded-full transition-colors ${formData.is_active ? 'bg-green-500' : 'bg-slate-300'}`}></div>
                    <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${formData.is_active ? 'transform translate-x-4' : ''}`}></div>
                  </div>
                  <span className="text-sm font-bold text-slate-700">{formData.is_active ? 'Active' : 'Inactive'}</span>
                </label>
              </div>
            </div>
          </form>
        </div>

        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 active:scale-95 transition-all"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="question-form"
            disabled={loading}
            className="flex items-center gap-2 px-6 py-2.5 text-sm font-bold text-white bg-[#071275] rounded-xl hover:bg-[#0a1899] active:scale-95 transition-all disabled:opacity-70 shadow-md shadow-[#071275]/20"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
            {question ? 'Update Question' : 'Add Question'}
          </button>
        </div>
      </div>
    </>
  );
}
