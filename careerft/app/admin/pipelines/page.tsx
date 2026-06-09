'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, Plus, Trash2, GitMerge } from 'lucide-react';

export default function AdminPipelineLibraryPage() {
  const router = useRouter();
  const [pipelines, setPipelines] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [newPipelineName, setNewPipelineName] = useState('');
  const [deletingPipeline, setDeletingPipeline] = useState<any>(null);

  useEffect(() => {
    fetchPipelines();
  }, []);

  const fetchPipelines = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getPipelines();
      setPipelines(res);
    } catch (error) {
      toast.error('Failed to load pipelines');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!newPipelineName) return toast.error('Name is required');
    try {
      await adminApi.createPipeline({ name: newPipelineName, is_template: true });
      toast.success('Pipeline created');
      setNewPipelineName('');
      setIsCreating(false);
      fetchPipelines();
    } catch (error: any) {
      toast.error(error.message || 'Failed to create pipeline');
    }
  };

  const confirmDelete = async () => {
    if (!deletingPipeline) return;
    try {
      await adminApi.deletePipeline(deletingPipeline.id);
      toast.success('Pipeline deleted');
      setDeletingPipeline(null);
      fetchPipelines();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete pipeline');
      setDeletingPipeline(null);
    }
  };

  if (loading) return <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin text-blue-600" size={32} /></div>;

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Global Pipeline Templates</h1>
          <p className="text-slate-500 mt-1">Manage reusable recruitment workflows for all employers.</p>
        </div>
        <button 
          onClick={() => setIsCreating(true)}
          className="h-10 px-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg flex items-center gap-2 transition-colors shadow-sm shadow-blue-200"
        >
          <Plus size={18} />
          Create Template
        </button>
      </div>

      {isCreating && (
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm mb-8 flex gap-4 items-end">
          <div className="flex-1">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">New Pipeline Name</label>
            <input 
              type="text" 
              value={newPipelineName}
              onChange={(e) => setNewPipelineName(e.target.value)}
              placeholder="e.g. Standard Developer Hiring Process"
              className="w-full mt-2 h-11 px-4 rounded-lg border border-slate-200 outline-none text-sm text-slate-900 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
          </div>
          <button 
            onClick={handleCreate}
            className="h-11 px-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors"
          >
            Save
          </button>
          <button 
            onClick={() => setIsCreating(false)}
            className="h-11 px-6 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg transition-colors"
          >
            Cancel
          </button>
        </div>
      )}

      {pipelines.length === 0 && !isCreating ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-slate-100">
          <GitMerge className="mx-auto h-12 w-12 text-slate-300 mb-4" />
          <h3 className="text-lg font-medium text-slate-900 mb-1">No templates found</h3>
          <p className="text-slate-500">Create the first global pipeline template.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {pipelines.map((pipeline: any) => (
            <div key={pipeline.id} className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm hover:shadow-md transition-shadow group flex flex-col">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <GitMerge size={24} />
                </div>
                <button onClick={() => setDeletingPipeline(pipeline)} className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity" title="Delete">
                  <Trash2 size={16} />
                </button>
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-1">{pipeline.name}</h3>
              <p className="text-xs font-semibold text-slate-500 mb-6">{pipeline.stages?.length || 0} Stages Configured</p>
              
              <div className="mt-auto space-y-2">
                {pipeline.stages?.slice(0, 3).map((stage: any, index: number) => (
                  <div key={stage.id} className="flex items-center gap-3 text-sm">
                    <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center text-[10px] font-bold">{index + 1}</span>
                    <span className="font-medium text-slate-700 truncate">{stage.name}</span>
                  </div>
                ))}
                {(pipeline.stages?.length || 0) > 3 && (
                  <p className="text-xs font-medium text-slate-400 pl-8">+{pipeline.stages.length - 3} more stages</p>
                )}
              </div>
              
              <button 
                onClick={() => router.push(`/admin/pipelines/${pipeline.id}`)}
                className="mt-6 w-full h-10 border border-slate-200 hover:border-blue-600 hover:text-blue-600 text-slate-600 font-semibold text-sm rounded-lg transition-colors"
              >
                Edit Stages
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingPipeline && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl animate-in zoom-in-95">
            <h3 className="text-xl font-bold text-slate-900 mb-2">Delete Global Template</h3>
            <p className="text-slate-500 mb-6">
              Are you sure you want to delete "<span className="font-semibold text-slate-900">{deletingPipeline.name}</span>"? 
              This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setDeletingPipeline(null)}
                className="px-5 py-2 rounded-lg font-medium text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={confirmDelete}
                className="px-5 py-2 rounded-lg font-medium text-white bg-rose-600 hover:bg-rose-700 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
