import React, { useState } from 'react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Sparkles, X, Loader2 } from 'lucide-react';

interface AiGenerateQuestionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  packId: number;
  onSuccess: () => void;
}

export default function AiGenerateQuestionsModal({
  isOpen,
  onClose,
  packId,
  onSuccess,
}: AiGenerateQuestionsModalProps) {
  const [count, setCount] = useState<number>(5);
  const [customPrompt, setCustomPrompt] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await adminApi.generateInterviewPackQuestionsAi(packId, {
        count,
        custom_prompt: customPrompt
      });
      
      toast.success(res.message || 'Questions generated successfully!');
      onSuccess();
      onClose();
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Failed to generate questions');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center">
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" 
        onClick={() => !loading && onClose()} 
      />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-100 text-indigo-600 rounded-xl">
              <Sparkles size={24} className="animate-pulse" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-800">Generate with AI</h2>
              <p className="text-sm font-medium text-slate-500">Automatically generate high-quality interview questions</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            disabled={loading}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} className="p-6 flex-1 overflow-y-auto space-y-6">
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-slate-700">Number of Questions (1-20)</label>
            <input
              type="number"
              min="1"
              max="20"
              required
              disabled={loading}
              value={count}
              onChange={(e) => setCount(parseInt(e.target.value) || 5)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all font-medium text-slate-800 disabled:opacity-60"
            />
            <p className="text-xs text-slate-500 font-medium">How many questions to generate in this batch.</p>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-bold text-slate-700">Custom Prompt (Optional)</label>
            <textarea
              disabled={loading}
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="E.g. Focus specifically on behavioral questions, or emphasize React performance optimization..."
              rows={4}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all font-medium text-slate-800 disabled:opacity-60 resize-none"
            />
            <p className="text-xs text-slate-500 font-medium">Add specific instructions for the AI on what to focus on.</p>
          </div>

          <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-4 flex gap-3">
            <div className="text-indigo-500 mt-0.5"><Sparkles size={16} /></div>
            <div className="text-xs font-medium text-indigo-900 leading-relaxed">
              <strong>Smart Generation:</strong> The AI will analyze the pack's title, description, and all existing questions to ensure it generates unique, non-duplicate content.
            </div>
          </div>

          {/* Actions */}
          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 bg-indigo-600 text-white px-6 py-2.5 rounded-xl text-sm font-bold shadow-md shadow-indigo-600/20 hover:bg-indigo-700 active:scale-95 transition-all disabled:opacity-70 disabled:active:scale-100"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles size={16} />
                  Generate Questions
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
