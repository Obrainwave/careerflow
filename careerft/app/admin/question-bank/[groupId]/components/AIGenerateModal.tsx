import React, { useState, useEffect } from 'react';
import { X, Sparkles, Loader2 } from 'lucide-react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';

export default function AIGenerateModal({
  groupId,
  isOpen,
  onClose,
  onSuccess
}: {
  groupId: number;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (questions: any[]) => void;
}) {
  const [loadingProviders, setLoadingProviders] = useState(true);
  const [providers, setProviders] = useState<any[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  const [formData, setFormData] = useState({
    num_questions: 3,
    ai_provider_id: '',
    clean_provider_id: '',
    difficulty: 'medium',
    score: 1,
    type: 'mcq'
  });

  useEffect(() => {
    if (isOpen) {
      fetchProviders();
    }
  }, [isOpen]);

  const fetchProviders = async () => {
    try {
      setLoadingProviders(true);
      const res = await adminApi.getAiProviders();
      const activeProviders = (res.data || []).filter((p: any) => p.is_active && p.type === 'text');
      setProviders(activeProviders);
      if (activeProviders.length > 0 && !formData.ai_provider_id) {
        setFormData(prev => ({ ...prev, ai_provider_id: activeProviders[0].id.toString() }));
      }
    } catch (error) {
      toast.error('Failed to load AI providers');
    } finally {
      setLoadingProviders(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.ai_provider_id) return toast.error('Please select an AI model');

    setIsGenerating(true);
    try {
      const payload = {
        group_id: groupId,
        num_questions: Number(formData.num_questions),
        ai_provider_id: Number(formData.ai_provider_id),
        clean_provider_id: formData.clean_provider_id ? Number(formData.clean_provider_id) : null,
        difficulty: formData.difficulty,
        score: Number(formData.score),
        type: formData.type
      };

      const res = await adminApi.aiGenerateAssessmentQuestions(payload);
      if (Array.isArray(res)) {
        onSuccess(res);
        onClose();
        toast.success(`Successfully generated ${res.length} questions`);
      } else {
        throw new Error('Invalid response format');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to generate questions. Try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
              <Sparkles size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">Generate with AI</h2>
              <p className="text-xs text-slate-500">Automatically create questions using AI</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:bg-slate-200 rounded-lg transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto">
          {loadingProviders ? (
            <div className="flex justify-center py-12"><Loader2 className="animate-spin text-blue-600" /></div>
          ) : providers.length === 0 ? (
            <div className="text-center py-8 text-slate-500">No active AI providers available.</div>
          ) : (
            <form id="ai-gen-form" onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Question Type</label>
                  <select
                    value={formData.type}
                    onChange={e => setFormData({ ...formData, type: e.target.value })}
                    className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-sm focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none transition-all"
                  >
                    <option value="mcq">Multiple Choice (MCQ)</option>
                    <option value="multiselect">Multiple Select</option>
                    <option value="true_false">True / False</option>
                    <option value="essay">Essay / Long Answer</option>
                    <option value="coding">Coding Challenge</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Difficulty</label>
                  <select
                    value={formData.difficulty}
                    onChange={e => setFormData({ ...formData, difficulty: e.target.value })}
                    className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-sm focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none transition-all"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Number of Questions</label>
                  <input
                    type="number"
                    min="1"
                    max="5"
                    value={formData.num_questions}
                    onChange={e => setFormData({ ...formData, num_questions: Number(e.target.value) })}
                    className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-sm focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none transition-all"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Maximum 5 at a time.</p>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Points</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.score}
                    onChange={e => setFormData({ ...formData, score: Number(e.target.value) })}
                    className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-sm focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none transition-all"
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-5 mt-5">
                <h3 className="text-sm font-bold text-slate-800 mb-3">AI Model Selection</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">Generation Model *</label>
                    <select
                      value={formData.ai_provider_id}
                      onChange={e => setFormData({ ...formData, ai_provider_id: e.target.value })}
                      className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-sm focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none transition-all"
                      required
                    >
                      <option value="">Select Model</option>
                      {providers.map(p => (
                        <option key={p.id} value={p.id}>{p.name} ({p.model})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">Cleaning/Review Model (Optional)</label>
                    <select
                      value={formData.clean_provider_id}
                      onChange={e => setFormData({ ...formData, clean_provider_id: e.target.value })}
                      className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-sm focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none transition-all"
                    >
                      <option value="">None (Skip cleaning)</option>
                      {providers.map(p => (
                        <option key={p.id} value={p.id}>{p.name} ({p.model})</option>
                      ))}
                    </select>
                    <p className="text-[10px] text-slate-400 mt-1">If selected, a second pass will be done to ensure quality.</p>
                  </div>
                </div>
              </div>
            </form>
          )}
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="ai-gen-form"
            disabled={isGenerating || providers.length === 0}
            className="px-5 py-2.5 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {isGenerating ? <><Loader2 size={16} className="animate-spin" /> Generating...</> : 'Generate Questions'}
          </button>
        </div>
      </div>
    </div>
  );
}
