'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { employerApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, Plus, Trash2, Edit2, Lock, ChevronLeft, GitMerge, X } from 'lucide-react';

export default function PipelineTemplateBuilderPage() {
  const params = useParams();
  const router = useRouter();
  const [pipeline, setPipeline] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [editingStage, setEditingStage] = useState<any>(null);
  const [deletingStage, setDeletingStage] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    type: 'review',
    progression_mode: 'manual',
    is_required: true,
    min_score: 0,
  });

  useEffect(() => {
    fetchPipeline();
  }, [params.id]);

  const fetchPipeline = async () => {
    try {
      setLoading(true);
      const res = await employerApi.getPipeline(Number(params.id));
      if (res) {
        const sortedPipeline = {
          ...res,
          stages: [...(res.stages || [])].sort((a: any, b: any) => a.order - b.order)
        };
        setPipeline(sortedPipeline);
      }
    } catch (error) {
      toast.error('Failed to load pipeline template');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveStage = async () => {
    if (!formData.name) return toast.error('Stage name is required');
    setIsSaving(true);
    try {
      if (editingStage) {
        await employerApi.updatePipelineStage(pipeline.id, editingStage.id, formData);
        toast.success('Stage updated');
      } else {
        await employerApi.addPipelineStage(pipeline.id, formData);
        toast.success('Stage added');
      }
      setIsAdding(false);
      setEditingStage(null);
      setFormData({ name: '', type: 'review', progression_mode: 'manual', is_required: true, min_score: 0 });
      await fetchPipeline();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save stage');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteStage = (stage: any) => {
    setDeletingStage(stage);
  };

  const confirmDelete = async () => {
    if (!deletingStage) return;
    setIsDeleting(true);
    try {
      await employerApi.deletePipelineStage(pipeline.id, deletingStage.id);
      toast.success('Stage deleted');
      setDeletingStage(null);
      await fetchPipeline();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete stage');
      setDeletingStage(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const moveStage = async (index: number, direction: 'up' | 'down') => {
    if (!pipeline) return;
    const newStages = [...pipeline.stages];
    if (direction === 'up' && index > 0) {
      [newStages[index - 1], newStages[index]] = [newStages[index], newStages[index - 1]];
    } else if (direction === 'down' && index < newStages.length - 1) {
      [newStages[index + 1], newStages[index]] = [newStages[index], newStages[index + 1]];
    } else {
      return;
    }

    setPipeline({ ...pipeline, stages: newStages });

    const payload = newStages.map((s, i) => ({ id: s.id, order: i + 1 }));
    try {
      await employerApi.reorderPipelineStages(pipeline.id, payload);
      toast.success('Order saved');
    } catch (error: any) {
      toast.error('Failed to save order');
      fetchPipeline(); 
    }
  };

  if (loading) return <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin text-blue-600" size={32} /></div>;
  if (!pipeline) return <div className="text-center py-12 text-slate-500">Pipeline not found.</div>;

  return (
    <div className="max-w-4xl mx-auto pb-6">
      <button onClick={() => router.back()} className="flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-slate-900 mb-6 transition-colors">
        <ChevronLeft size={16} /> Back
      </button>

      <div className="flex justify-between items-start mb-8">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <GitMerge size={20} />
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-primary">{pipeline.name}</h2>
          </div>
          <p className="text-slate-500 mt-1">Configure stages for this template.</p>
        </div>
        {!pipeline.company_id && (
          <div className="flex items-center gap-2 bg-slate-100 text-slate-500 px-4 py-2 rounded-xl border border-slate-200">
            <span className="text-xs font-bold uppercase tracking-widest">System Template (Read-Only)</span>
          </div>
        )}
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8">
        <div className="space-y-4 mb-8">
          {pipeline.stages?.map((stage: any, index: number) => (
            <div key={stage.id} className="flex items-center gap-4 p-4 bg-slate-50 border border-slate-200 rounded-2xl group transition-all hover:border-blue-200 hover:shadow-sm opacity-95 hover:opacity-100">
              <div className="flex flex-col gap-1 cursor-ns-resize opacity-70 group-hover:opacity-100 transition-opacity">
                <button disabled={!pipeline.company_id} onClick={() => moveStage(index, 'up')} className="text-primary hover:text-secondary disabled:opacity-30">▲</button>
                <button disabled={!pipeline.company_id} onClick={() => moveStage(index, 'down')} className="text-primary hover:text-secondary disabled:opacity-30">▼</button>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <h3 className="font-bold text-slate-800">{stage.name}</h3>
                  {stage.is_required && (<span className="text-[10px] font-bold bg-red-100 text-red-500 px-2 py-0.5 rounded-full uppercase tracking-wider">Required</span>)}
                </div>
                <p className="text-xs font-bold text-slate-400 tracking-widest mt-1">Type: <span className="uppercase">{stage.type}</span> • Mode: <span className="uppercase">{stage.progression_mode}</span></p>
              </div>
              {(pipeline.company_id) && (
                <div className="flex items-center gap-2">
                  {(stage.type === 'quiz' || stage.type === 'coding') && (
                    <button 
                      onClick={() => router.push(`/company/pipelines/${pipeline.id}/assessments/${stage.id}`)}
                      className="px-3 py-1.5 text-xs font-bold bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-xl transition-colors whitespace-nowrap"
                    >
                      Configure Assessment
                    </button>
                  )}
                  <button 
                    onClick={() => {
                      setEditingStage(stage);
                      setFormData({
                        name: stage.name,
                        type: stage.type || 'review',
                        progression_mode: stage.progression_mode,
                        is_required: stage.is_required,
                        min_score: stage.min_score || 0,
                      });
                      setIsAdding(true);
                    }}
                    className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors"
                  >
                    <Edit2 size={16} />
                  </button>
                  <button 
                    onClick={() => handleDeleteStage(stage)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {(pipeline.company_id) && (
          <button 
            onClick={() => {
              setEditingStage(null);
              setFormData({ name: '', type: 'review', progression_mode: 'manual', is_required: true, min_score: 0 });
              setIsAdding(true);
            }}
            className="w-full h-16 border-2 border-dashed border-slate-200 rounded-2xl flex items-center justify-center gap-2 text-slate-400 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50 transition-all font-black"
          >
            <Plus size={20} />
            Add New Stage
          </button>
        )}
      </div>

      {/* Stage Form Modal */}
      {isAdding && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl w-full max-w-2xl p-6 shadow-xl animate-in zoom-in-95">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-black text-slate-900">{editingStage ? 'Edit Stage' : 'New Stage'}</h3>
              <button onClick={() => { setIsAdding(false); setEditingStage(null); }} className="text-slate-400 hover:text-slate-600 p-2">
                <X size={20} />
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Stage Name</label>
                <input 
                  type="text" 
                  value={formData.name}
                  onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
                  className="w-full h-12 px-4 mt-1 rounded-xl border-2 border-slate-100 outline-none font-bold text-sm text-slate-900 focus:border-blue-600 bg-slate-50 transition-all"
                  placeholder="e.g. Technical Interview"
                />
              </div>
              <div>
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Stage Type</label>
                <select 
                  value={formData.type}
                  onChange={e => setFormData(p => ({ ...p, type: e.target.value }))}
                  className="w-full h-12 px-4 mt-1 rounded-xl border-2 border-slate-100 outline-none font-bold text-sm text-slate-900 focus:border-blue-600 bg-slate-50 transition-all appearance-none"
                >
                  <option value="application">Application Review</option>
                  <option value="review">General Review</option>
                  <option value="quiz">Quiz Assessment</option>
                  <option value="coding">Coding Assessment</option>
                  <option value="assignment">Assignment</option>
                  <option value="interview">Interview</option>
                  <option value="video_offline">Offline Video</option>
                  <option value="offer">Offer</option>
                  <option value="approval">Hired / Approval</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Progression Mode</label>
                <select 
                  value={formData.progression_mode}
                  onChange={e => setFormData(p => ({ ...p, progression_mode: e.target.value }))}
                  className="w-full h-12 px-4 mt-1 rounded-xl border-2 border-slate-100 outline-none font-bold text-sm text-slate-900 focus:border-blue-600 bg-slate-50 transition-all appearance-none"
                >
                  <option value="manual">Manual (You move candidate)</option>
                  <option value="automatic">Automatic (System moves candidate)</option>
                </select>
              </div>
              {(formData.type === 'quiz' || formData.type === 'coding') && formData.progression_mode === 'automatic' && (
                <div>
                  <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Minimum Score (%)</label>
                  <input 
                    type="number" 
                    min="0"
                    max="100"
                    value={formData.min_score}
                    onChange={e => setFormData(p => ({ ...p, min_score: Number(e.target.value) }))}
                    className="w-full h-12 px-4 mt-1 rounded-xl border-2 border-slate-100 outline-none font-bold text-sm text-slate-900 focus:border-blue-600 bg-slate-50 transition-all"
                    placeholder="e.g. 70"
                  />
                  <p className="text-[10px] font-bold text-slate-400 mt-1 px-1">Candidate will automatically move to next stage if they score this or higher.</p>
                </div>
              )}
              <div className="flex items-center gap-3 mt-8">
                <input 
                  type="checkbox" 
                  checked={formData.is_required}
                  onChange={e => setFormData(p => ({ ...p, is_required: e.target.checked }))}
                  className="w-5 h-5 rounded border-slate-300 text-blue-600 accent-accent cursor-pointer"
                />
                <label className="text-sm font-bold text-slate-900 cursor-pointer" onClick={() => setFormData(p => ({ ...p, is_required: !p.is_required }))}>Stage is Required</label>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-slate-100">
              <button 
                onClick={() => {
                  setIsAdding(false);
                  setEditingStage(null);
                }}
                className="px-6 py-2.5 rounded-xl font-bold text-sm text-slate-500 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleSaveStage}
                disabled={isSaving}
                className="px-6 py-2.5 rounded-xl font-black text-sm text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200 disabled:opacity-50 flex items-center gap-2"
              >
                {isSaving ? <Loader2 size={16} className="animate-spin" /> : null}
                Save Stage
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingStage && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-xl animate-in zoom-in-95">
            <h3 className="text-xl font-black text-slate-900 mb-2">Delete Stage</h3>
            <p className="text-slate-500 mb-6">
              Are you sure you want to delete the stage "<span className="font-bold text-slate-900">{deletingStage.name}</span>"? 
              This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setDeletingStage(null)}
                className="px-5 py-2.5 rounded-xl font-bold text-sm text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={confirmDelete}
                disabled={isDeleting}
                className="px-5 py-2.5 rounded-xl font-black text-sm text-white bg-rose-600 hover:bg-rose-700 transition-colors shadow-lg shadow-rose-200 disabled:opacity-50 flex items-center gap-2"
              >
                {isDeleting ? <Loader2 size={16} className="animate-spin" /> : null}
                Yes, Delete Stage
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
