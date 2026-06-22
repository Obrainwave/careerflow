import React, { useState } from 'react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Save, Trash2, ArrowLeft, Loader2, ListChecks, Type, Code, HelpCircle } from 'lucide-react';
import MarkdownRenderer from '@/app/components/MarkdownRenderer';

export default function AIGeneratedReviewForm({ 
  groupId, 
  generatedQuestions, 
  onClose,
  onSaved
}: { 
  groupId: number; 
  generatedQuestions: any[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [questions, setQuestions] = useState<any[]>(generatedQuestions);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [isSavingAll, setIsSavingAll] = useState(false);

  const handleRemove = (index: number) => {
    const newQ = [...questions];
    newQ.splice(index, 1);
    setQuestions(newQ);
    if (newQ.length === 0) onClose();
  };

  const handleSaveIndividual = async (q: any, index: number) => {
    setSavingId(index);
    try {
      await adminApi.createAssessmentQuestion({
        group_id: groupId,
        type: q.type,
        prompt: q.prompt,
        score: q.score,
        difficulty: q.difficulty,
        options: (q.type === 'mcq' || q.type === 'multiselect') ? q.options : null,
        correct_answer: q.correct_answer,
        explanation: q.explanation,
        language: q.language,
        starter_code: q.starter_code,
      });
      toast.success('Question saved successfully');
      handleRemove(index);
      onSaved();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save question');
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveAll = async () => {
    setIsSavingAll(true);
    let successCount = 0;
    try {
      for (const q of questions) {
        await adminApi.createAssessmentQuestion({
          group_id: groupId,
          type: q.type,
          prompt: q.prompt,
          score: q.score,
          difficulty: q.difficulty,
          options: (q.type === 'mcq' || q.type === 'multiselect') ? q.options : null,
          correct_answer: q.correct_answer,
          explanation: q.explanation,
          language: q.language,
          starter_code: q.starter_code,
        });
        successCount++;
      }
      toast.success(`Successfully saved ${successCount} questions`);
      onSaved();
      onClose();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save all questions. Check your list.');
      // Remove the ones that succeeded
      setQuestions(questions.slice(successCount));
    } finally {
      setIsSavingAll(false);
    }
  };

  const updateQuestion = (index: number, key: string, value: any) => {
    const newQ = [...questions];
    newQ[index] = { ...newQ[index], [key]: value };
    setQuestions(newQ);
  };

  const getQuestionIcon = (type: string) => {
    switch (type) {
      case 'mcq':
      case 'multiselect':
      case 'true_false': return <ListChecks size={18} />;
      case 'essay': return <Type size={18} />;
      case 'coding': return <Code size={18} />;
      default: return <HelpCircle size={18} />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between bg-blue-50 border border-blue-100 p-4 rounded-2xl">
        <div>
          <h2 className="text-lg font-bold text-blue-900">Review AI Generated Questions</h2>
          <p className="text-sm text-blue-700 mt-1">
            You have {questions.length} question(s) to review. Edit them below, save individually or save all.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={onClose}
            className="px-4 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
          >
            Cancel All
          </button>
          <button 
            onClick={handleSaveAll}
            disabled={isSavingAll}
            className="px-4 py-2 text-sm font-bold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            {isSavingAll ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Save All {questions.length}
          </button>
        </div>
      </div>

      <div className="space-y-6">
        {questions.map((q, index) => (
          <div key={index} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="bg-slate-50 border-b border-slate-100 px-6 py-3 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="p-1.5 bg-white rounded shadow-sm text-slate-500">
                  {getQuestionIcon(q.type)}
                </div>
                <span className="font-bold text-slate-700 text-sm uppercase tracking-wider">{q.type.replace('_', ' ')}</span>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => handleRemove(index)}
                  className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors flex items-center gap-1 text-sm font-bold"
                >
                  <Trash2 size={16} /> Discard
                </button>
                <button 
                  onClick={() => handleSaveIndividual(q, index)}
                  disabled={savingId === index || isSavingAll}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors flex items-center gap-1 text-sm font-bold disabled:opacity-50"
                >
                  {savingId === index ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  Save
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Difficulty</label>
                  <select 
                    value={q.difficulty || 'medium'}
                    onChange={e => updateQuestion(index, 'difficulty', e.target.value)}
                    className="w-full h-9 px-3 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white transition-colors"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Score (Points)</label>
                  <input 
                    type="number"
                    min="1"
                    value={q.score || 1}
                    onChange={e => updateQuestion(index, 'score', Number(e.target.value))}
                    className="w-full h-9 px-3 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Prompt (Markdown)</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <textarea 
                    value={q.prompt || ''}
                    onChange={e => updateQuestion(index, 'prompt', e.target.value)}
                    className="w-full min-h-[100px] p-3 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white transition-colors"
                  />
                  <div className="p-3 border border-slate-200 rounded-lg bg-white overflow-auto max-h-[200px] prose prose-sm prose-slate max-w-none">
                    <MarkdownRenderer content={q.prompt || ''} placeholder="*Question preview will appear here...*" />
                  </div>
                </div>
              </div>

              {(q.type === 'mcq' || q.type === 'multiselect') && q.options && (
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Options & Correct Answer</label>
                  <div className="space-y-2">
                    {q.options.map((opt: string, optIdx: number) => {
                      const isCorrect = q.type === 'mcq' 
                        ? q.correct_answer === opt 
                        : (Array.isArray(q.correct_answer) && q.correct_answer.includes(opt));
                      
                      return (
                        <div key={optIdx} className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start mb-2">
                          <div className="flex items-center gap-3">
                            {q.type === 'mcq' ? (
                              <input 
                                type="radio" 
                                name={`q-${index}-correct`}
                                checked={isCorrect}
                                onChange={() => updateQuestion(index, 'correct_answer', opt)}
                                className="w-4 h-4 text-emerald-600 mt-2 shrink-0"
                              />
                            ) : (
                              <input 
                                type="checkbox"
                                checked={isCorrect}
                                onChange={(e) => {
                                  const currentAnswers = Array.isArray(q.correct_answer) ? [...q.correct_answer] : [];
                                  if (e.target.checked) {
                                    updateQuestion(index, 'correct_answer', [...currentAnswers, opt]);
                                  } else {
                                    updateQuestion(index, 'correct_answer', currentAnswers.filter(a => a !== opt));
                                  }
                                }}
                                className="w-4 h-4 text-emerald-600 rounded mt-2 shrink-0"
                              />
                            )}
                            <textarea 
                              value={opt}
                              onChange={(e) => {
                                const newOptions = [...q.options];
                                newOptions[optIdx] = e.target.value;
                                updateQuestion(index, 'options', newOptions);
                              }}
                              className="flex-1 min-h-[36px] p-2 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white transition-colors"
                            />
                          </div>
                          <div className="w-full p-2 border border-slate-200 rounded-lg bg-white min-h-[36px] flex items-center prose prose-sm prose-slate max-w-none">
                            <MarkdownRenderer content={opt || ''} placeholder="*Option preview*" />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {q.type === 'true_false' && (
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Correct Answer</label>
                  <select
                    value={q.correct_answer?.toString()}
                    onChange={e => updateQuestion(index, 'correct_answer', e.target.value)}
                    className="w-full h-9 px-3 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white transition-colors"
                  >
                    <option value="true">True</option>
                    <option value="false">False</option>
                  </select>
                </div>
              )}

              {q.type === 'coding' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Language</label>
                    <input 
                      type="text"
                      value={q.language || ''}
                      onChange={e => updateQuestion(index, 'language', e.target.value)}
                      className="w-full h-9 px-3 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Starter Code</label>
                    <textarea 
                      value={q.starter_code || ''}
                      onChange={e => updateQuestion(index, 'starter_code', e.target.value)}
                      className="w-full min-h-[100px] p-3 border border-slate-200 rounded-lg text-sm font-mono bg-slate-800 text-slate-200 transition-colors"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Explanation</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <textarea 
                    value={q.explanation || ''}
                    onChange={e => updateQuestion(index, 'explanation', e.target.value)}
                    className="w-full min-h-[80px] p-3 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white transition-colors"
                  />
                  <div className="p-3 border border-slate-200 rounded-lg bg-white overflow-auto max-h-[150px] prose prose-sm prose-slate max-w-none">
                    <MarkdownRenderer content={q.explanation || ''} placeholder="*Explanation preview will appear here...*" />
                  </div>
                </div>
              </div>

            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
