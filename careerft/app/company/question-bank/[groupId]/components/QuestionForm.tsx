import React from 'react';
import { X, Save, Plus, Trash2, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import MarkdownRenderer from '@/app/components/MarkdownRenderer';

interface QuestionFormProps {
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  editingQuestion: any;
  setIsEditing: (val: boolean) => void;
  handleSave: () => void;
  isSaving: boolean;
}

export default function QuestionForm({ formData, setFormData, editingQuestion, setIsEditing, handleSave, isSaving }: QuestionFormProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xl p-6 md:p-8 mb-8 animate-in slide-in-from-top-8">
      <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
        <h2 className="text-xl font-bold text-slate-900">{editingQuestion ? 'Edit Question' : 'New Question'}</h2>
        <button onClick={() => setIsEditing(false)} className="text-slate-400 hover:text-slate-600 p-2"><X size={20} /></button>
      </div>

      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 block">Question Type</label>
            <select
              value={formData.type}
              onChange={(e) => {
                const t = e.target.value;
                setFormData((p: any) => ({
                  ...p,
                  type: t,
                  correct_answer: t === 'true_false' ? 'true' : '',
                  correct_index: 0,
                  correct_indices: []
                }));
              }}
              className="w-full h-11 px-4 rounded-lg border border-slate-200 outline-none text-sm text-slate-900 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              disabled={!!editingQuestion}
            >
              <option value="mcq">Multiple Choice</option>
              <option value="multiselect">Multiple Select</option>
              <option value="true_false">True / False</option>
              <option value="essay">Essay / Free Text</option>
              <option value="coding">Coding Challenge</option>
            </select>
            {editingQuestion && <p className="text-xs text-amber-600 mt-1">Type cannot be changed after creation.</p>}
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 block">Score / Points</label>
            <input
              type="number" min="1"
              value={formData.score}
              onChange={(e) => setFormData((p: any) => ({ ...p, score: parseInt(e.target.value) || 1 }))}
              className="w-full h-11 px-4 rounded-lg border border-slate-200 outline-none text-sm text-slate-900 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 block">Difficulty</label>
            <select
              value={formData.difficulty}
              onChange={(e) => setFormData((p: any) => ({ ...p, difficulty: e.target.value }))}
              className="w-full h-11 px-4 rounded-lg border border-slate-200 outline-none text-sm text-slate-900 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 flex items-center justify-between">
            <span>Prompt / Question Text (Markdown Supported)</span>
            <a href="https://www.markdownguide.org/cheat-sheet/" target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">Markdown Guide</a>
          </label>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <textarea
              value={formData.prompt}
              onChange={(e) => setFormData((p: any) => ({ ...p, prompt: e.target.value }))}
              className="w-full min-h-[120px] p-4 rounded-lg border border-slate-200 outline-none text-sm font-mono text-slate-800 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 bg-slate-50"
              placeholder="e.g. Write a function that reverses a string..."
            />
            <div className="w-full min-h-[120px] p-4 rounded-lg border border-slate-200 bg-white overflow-y-auto">
              <MarkdownRenderer content={formData.prompt} />
            </div>
          </div>
        </div>

        {formData.type === 'coding' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 block">Language</label>
                <select
                  value={formData.language}
                  onChange={(e) => setFormData((p: any) => ({ ...p, language: e.target.value }))}
                  className="w-full h-11 px-4 rounded-lg border border-slate-200 outline-none text-sm text-slate-900 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                >
                  <option value="python">Python</option>
                  <option value="javascript">JavaScript</option>
                  <option value="typescript">TypeScript</option>
                  <option value="php">PHP</option>
                  <option value="java">Java</option>
                  <option value="go">Go</option>
                  <option value="rust">Rust</option>
                  <option value="cpp">C++</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 block">Starter Code</label>
                <textarea
                  value={formData.starter_code}
                  onChange={(e) => setFormData((p: any) => ({ ...p, starter_code: e.target.value }))}
                  className="w-full min-h-[120px] p-4 rounded-lg border border-slate-200 outline-none text-sm font-mono text-slate-800 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 bg-slate-50"
                  placeholder="e.g. def solution(a, b):"
                />
              </div>
            </div>

            <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 block">Test Cases</label>
                <button
                  type="button"
                  onClick={() => setFormData((p: any) => ({
                    ...p,
                    test_cases: [...(p.test_cases || []), { input: '', expected_output: '', is_hidden: false }]
                  }))}
                  className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
                >
                  <Plus size={14} /> Add Test Case
                </button>
              </div>

              <div className="space-y-4">
                {(!formData.test_cases || formData.test_cases.length === 0) ? (
                  <p className="text-sm text-slate-400 italic">No test cases configured yet. Add at least one test case.</p>
                ) : (
                  formData.test_cases.map((tc: any, idx: number) => (
                    <div key={idx} className="flex gap-4 items-start p-4 bg-white rounded-lg border border-slate-200 shadow-sm relative group">
                      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1 block">Input (stdin)</label>
                          <textarea
                            value={tc.input}
                            onChange={(e) => {
                              const newTcs = [...formData.test_cases];
                              newTcs[idx] = { ...newTcs[idx], input: e.target.value };
                              setFormData((p: any) => ({ ...p, test_cases: newTcs }));
                            }}
                            className="w-full min-h-[60px] p-2 rounded border border-slate-200 outline-none text-xs font-mono text-slate-800 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 bg-slate-50"
                            placeholder="e.g. 5\n3"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1 block">Expected Output (stdout)</label>
                          <textarea
                            value={tc.expected_output}
                            onChange={(e) => {
                              const newTcs = [...formData.test_cases];
                              newTcs[idx] = { ...newTcs[idx], expected_output: e.target.value };
                              setFormData((p: any) => ({ ...p, test_cases: newTcs }));
                            }}
                            className="w-full min-h-[60px] p-2 rounded border border-slate-200 outline-none text-xs font-mono text-slate-800 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 bg-slate-50"
                            placeholder="e.g. 8"
                          />
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 justify-center h-full pt-4">
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={tc.is_hidden}
                            onChange={(e) => {
                              const newTcs = [...formData.test_cases];
                              newTcs[idx] = { ...newTcs[idx], is_hidden: e.target.checked };
                              setFormData((p: any) => ({ ...p, test_cases: newTcs }));
                            }}
                            className="w-4 h-4 rounded text-blue-600 border-slate-300 focus:ring-blue-500"
                          />
                          <span className="text-xs font-medium text-slate-600">Hidden</span>
                        </label>
                        
                        <button
                          type="button"
                          onClick={() => {
                            setFormData((p: any) => ({
                              ...p,
                              test_cases: p.test_cases.filter((_: any, i: number) => i !== idx)
                            }));
                          }}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 transition-colors self-end md:self-center"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {(formData.type === 'mcq' || formData.type === 'multiselect') && (
          <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 block">Options & Correct Answer</label>
              <button 
                onClick={() => setFormData((p: any) => ({ ...p, options: [...p.options, ``] }))}
                className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
              >
                <Plus size={14} /> Add Option
              </button>
            </div>
            
            <div className="space-y-4">
              {formData.options.map((opt: string, idx: number) => {
                const isCorrect = formData.type === 'mcq' 
                  ? formData.correct_index === idx
                  : formData.correct_indices?.includes(idx);
                  
                return (
                  <div key={idx} className="flex gap-3 items-start group">
                    <button
                      onClick={() => {
                        if (formData.type === 'mcq') {
                          setFormData((p: any) => ({ ...p, correct_index: idx }));
                        } else {
                          setFormData((p: any) => ({
                            ...p,
                            correct_indices: p.correct_indices?.includes(idx) 
                              ? p.correct_indices.filter((i: number) => i !== idx) 
                              : [...(p.correct_indices || []), idx]
                          }));
                        }
                      }}
                      className={`mt-3 shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                        isCorrect ? 'border-green-500 bg-green-500' : 'border-slate-300 hover:border-blue-400 bg-white'
                      }`}
                    >
                      {isCorrect && <div className="w-2 h-2 bg-white rounded-full"></div>}
                    </button>
                    <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <textarea
                        value={opt}
                        onChange={(e) => {
                          const newOpts = [...formData.options];
                          newOpts[idx] = e.target.value;
                          setFormData((p: any) => ({ ...p, options: newOpts }));
                        }}
                        className={`w-full p-3 rounded-lg border outline-none text-sm font-mono transition-colors min-h-[60px] ${isCorrect ? 'border-green-400 bg-green-50 focus:border-green-500 focus:ring-1 focus:ring-green-500' : 'border-slate-200 bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600'}`}
                      />
                      <div className={`w-full p-3 rounded-lg border overflow-y-auto min-h-[60px] ${isCorrect ? 'border-green-200 bg-green-50' : 'border-slate-200 bg-white'}`}>
                        <MarkdownRenderer content={opt} placeholder="*Preview*" />
                      </div>
                    </div>
                    {formData.options.length > 2 && (
                      <button
                        onClick={() => {
                          setFormData((p: any) => {
                            const newOptions = p.options.filter((_: any, i: number) => i !== idx);
                            let newMcqIndex = p.correct_index;
                            if (p.type === 'mcq') {
                              if (p.correct_index === idx) newMcqIndex = 0;
                              else if (p.correct_index > idx) newMcqIndex--;
                            }
                            let newMultiIndices = p.correct_indices;
                            if (p.type === 'multiselect') {
                              newMultiIndices = (p.correct_indices || []).filter((i: number) => i !== idx).map((i: number) => i > idx ? i - 1 : i);
                            }
                            return {
                              ...p,
                              options: newOptions,
                              correct_index: newMcqIndex,
                              correct_indices: newMultiIndices
                            };
                          });
                        }}
                        className="mt-3 shrink-0 p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {formData.type === 'true_false' && (
          <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-4 block">Correct Answer</label>
            <div className="flex gap-4">
              <button
                onClick={() => setFormData((p: any) => ({ ...p, correct_answer: 'true' }))}
                className={`flex-1 h-12 rounded-lg font-bold text-sm border-2 transition-all ${
                  (formData.correct_answer === 'true' || formData.correct_answer === true)
                    ? 'border-green-500 bg-green-50 text-green-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                True
              </button>
              <button
                onClick={() => setFormData((p: any) => ({ ...p, correct_answer: 'false' }))}
                className={`flex-1 h-12 rounded-lg font-bold text-sm border-2 transition-all ${
                  (formData.correct_answer === 'false' || formData.correct_answer === false)
                    ? 'border-green-500 bg-green-50 text-green-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                False
              </button>
            </div>
          </div>
        )}

        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 block">Explanation (Optional)</label>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <textarea
              value={formData.explanation}
              onChange={(e) => setFormData((p: any) => ({ ...p, explanation: e.target.value }))}
              className="w-full min-h-[80px] p-4 rounded-lg border border-slate-200 outline-none text-sm font-mono text-slate-800 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 bg-slate-50"
              placeholder="Explain why the correct answer is correct..."
            />
            <div className="w-full min-h-[80px] p-4 rounded-lg border border-slate-200 bg-white overflow-y-auto">
              <MarkdownRenderer content={formData.explanation} />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 pt-6 border-t border-slate-100 flex justify-end gap-3">
        <button
          onClick={() => setIsEditing(false)}
          className="px-6 py-2.5 rounded-lg font-medium text-sm text-slate-600 hover:bg-slate-100 transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm rounded-lg flex items-center gap-2 disabled:opacity-50 transition-colors"
        >
          {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          Save Question
        </button>
      </div>
    </div>
  );
}
