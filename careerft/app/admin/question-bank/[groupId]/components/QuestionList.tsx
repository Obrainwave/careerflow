import React, { useState } from 'react';
import { HelpCircle, Plus, Edit2, Trash2, ChevronDown, ChevronUp, Type, Code, ListChecks, Power, Sparkles, Upload } from 'lucide-react';
import MarkdownRenderer from '@/app/components/MarkdownRenderer';

interface QuestionListProps {
  questions: any[];
  page: number;
  totalPages: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  handleAddNew: () => void;
  handleEdit: (q: any) => void;
  setDeletingQuestion: (q: any) => void;
  handleToggleStatus: (q: any) => void;
  onAIGenerate?: () => void;
  onImportCsv?: () => void;
}

export default function QuestionList({
  questions,
  page,
  totalPages,
  setPage,
  handleAddNew,
  handleEdit,
  setDeletingQuestion,
  handleToggleStatus,
  onAIGenerate,
  onImportCsv
}: QuestionListProps) {
  const [expandedQuestions, setExpandedQuestions] = useState<number[]>([]);

  const toggleExpand = (id: number) => {
    setExpandedQuestions(prev => prev.includes(id) ? prev.filter(qid => qid !== id) : [...prev, id]);
  };

  const getQuestionIcon = (type: string) => {
    switch (type) {
      case 'mcq':
      case 'multiselect':
      case 'true_false': return <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><ListChecks size={20} /></div>;
      case 'essay': return <div className="p-2 bg-amber-50 text-amber-600 rounded-lg"><Type size={20} /></div>;
      case 'coding': return <div className="p-2 bg-purple-50 text-purple-600 rounded-lg"><Code size={20} /></div>;
      default: return <div className="p-2 bg-slate-50 text-slate-400 rounded-lg"><HelpCircle size={20} /></div>;
    }
  };

  if (questions.length === 0) {
    return (
      <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
        <HelpCircle size={48} className="mx-auto text-slate-300 mb-4" />
        <h3 className="text-lg font-semibold text-slate-900 mb-1">No Questions Yet</h3>
        <p className="text-slate-500 mb-6">Start building your assessment by adding your first question.</p>
        <div className="flex flex-wrap justify-center items-center gap-3">
          <button
            onClick={handleAddNew}
            className="h-10 px-6 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-medium text-sm rounded-lg inline-flex items-center gap-2 shadow-sm transition-colors"
          >
            <Plus size={18} /> Add Question
          </button>
          
          {onAIGenerate && (
            <button
              onClick={onAIGenerate}
              className="h-10 px-6 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 font-medium text-sm rounded-lg inline-flex items-center gap-2 shadow-sm transition-colors"
            >
              <Sparkles size={18} /> AI Generate
            </button>
          )}

          {onImportCsv && (
            <button
              onClick={onImportCsv}
              className="h-10 px-6 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 font-medium text-sm rounded-lg inline-flex items-center gap-2 shadow-sm transition-colors"
            >
              <Upload size={18} /> Import CSV
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-1">
        {questions.map((q, idx) => (
          <div key={q.id} className={`bg-white rounded-2xl px-6 py-4 border ${q.is_archived ? 'border-slate-100 bg-slate-50 opacity-75' : 'border-slate-200'} shadow-sm hover:shadow-md transition-shadow`}>
            <div className="flex gap-4">
              <div className="flex-1">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-3">
                      <div className="shrink-0 mt-1">
                        {getQuestionIcon(q.type)}
                      </div>
                      <h3 className="text-base font-bold text-slate-900">{idx + 1}.</h3>
                      <div className="max-w-none text-slate-800 text-[9px] font-semibold overflow-x-auto w-full">
                        <MarkdownRenderer content={q.prompt} className="!prose-p:my-0 !prose-pre:my-2 !prose-pre:p-3" />
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <span
                      className={`px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded-md border ${q.is_archived ? 'bg-slate-100 text-slate-500 border-slate-200' : 'bg-emerald-50 text-emerald-600 border-emerald-100'}`}
                    >
                      {q.is_archived ? 'Inactive' : 'Active'}
                    </span>
                    <div className="flex gap-1 ml-2 border-l border-slate-100 pl-2">
                      <button 
                        onClick={() => handleToggleStatus(q)} 
                        className={`p-1.5 rounded-lg transition-colors ${q.is_archived ? 'text-slate-400 hover:text-emerald-600 bg-slate-50 hover:bg-emerald-50' : 'text-emerald-500 hover:text-slate-500 bg-emerald-50 hover:bg-slate-100'}`}
                        title={q.is_archived ? "Activate Question" : "Deactivate Question"}
                      >
                        <Power size={16} />
                      </button>
                      <button onClick={() => handleEdit(q)} className="p-1.5 text-slate-400 hover:text-blue-600 bg-slate-50 hover:bg-blue-50 rounded-lg transition-colors" title="Edit Question">
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => setDeletingQuestion(q)} className="p-1.5 text-slate-400 hover:text-rose-600 bg-slate-50 hover:bg-rose-50 rounded-lg transition-colors" title="Delete Question">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 mt-3">
                  <span className="text-[10px] font-black uppercase tracking-widest bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md">
                    {q.type.replace('_', ' ')}
                  </span>
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    {q.score} Points • {q.difficulty}
                  </span>
                  <button onClick={() => toggleExpand(q.id)} className="ml-auto text-[11px] font-black uppercase tracking-widest text-slate-400 hover:text-slate-800 flex items-center gap-1">
                    {expandedQuestions.includes(q.id) ? (
                      <><ChevronUp size={14} /> Hide Answers</>
                    ) : (
                      <><ChevronDown size={14} /> Show Answers</>
                    )}
                  </button>
                </div>

                {expandedQuestions.includes(q.id) && (
                  <div className="mt-4 border-t border-slate-100 pt-4">

                    {q.type === 'mcq' && q.options && (
                      <div className="mt-4 space-y-2">
                        {q.options.map((opt: string, i: number) => (
                          <div key={i} className={`text-sm px-4 py-2 rounded-lg border ${opt === q.correct_answer ? 'bg-green-50 border-green-200 text-green-800 font-bold' : 'bg-slate-50 border-slate-100 text-slate-600'}`}>
                            <div className="flex items-center gap-2">
                              <div className="max-w-none overflow-x-auto">
                                <MarkdownRenderer content={opt} className="!prose-p:my-0 !prose-pre:my-1 !prose-pre:p-2" />
                              </div>
                              {opt === q.correct_answer && <span>✓</span>}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {q.type === 'multiselect' && q.options && (
                      <div className="mt-4 space-y-2">
                        {q.options.map((opt: string, i: number) => {
                          const isCorrect = Array.isArray(q.correct_answer) && q.correct_answer.includes(opt);
                          return (
                            <div key={i} className={`text-sm px-4 py-2 rounded-lg border ${isCorrect ? 'bg-green-50 border-green-200 text-green-800 font-bold' : 'bg-slate-50 border-slate-100 text-slate-600'}`}>
                              <div className="flex items-center gap-2">
                                <div className="max-w-none overflow-x-auto">
                                  <MarkdownRenderer content={opt} className="!prose-p:my-0 !prose-pre:my-1 !prose-pre:p-2" />
                                </div>
                                {isCorrect && <span>✓</span>}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}

                    {q.type === 'true_false' && (
                      <div className="mt-4">
                        <span className="text-sm font-bold bg-green-50 text-green-700 px-4 py-2 rounded-lg border border-green-200">
                          Answer: {q.correct_answer === 'true' || q.correct_answer === true ? 'True' : 'False'}
                        </span>
                      </div>
                    )}
                  </div>
                )}

              </div>
            </div>
          </div>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-4 mt-8">
          <button
            disabled={page === 1}
            onClick={() => setPage(p => p - 1)}
            className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-50 disabled:opacity-50 transition-colors bg-white"
          >
            Previous
          </button>
          <span className="text-sm font-medium text-slate-600">Page {page} of {totalPages}</span>
          <button
            disabled={page === totalPages}
            onClick={() => setPage(p => p + 1)}
            className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-50 disabled:opacity-50 transition-colors bg-white"
          >
            Next
          </button>
        </div>
      )}
    </>
  );
}
