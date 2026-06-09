'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { employerApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, Plus, Copy, Settings, Trash2, GitMerge } from 'lucide-react';

export default function PipelineLibraryPage() {
  const router = useRouter();
  const [pipelines, setPipelines] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [newPipelineName, setNewPipelineName] = useState('');
  const [duplicatingPipeline, setDuplicatingPipeline] = useState<any>(null);
  const [deletingPipeline, setDeletingPipeline] = useState<any>(null);

  useEffect(() => {
    fetchPipelines();
  }, []);

  const fetchPipelines = async () => {
    try {
      setLoading(true);
      const res = await employerApi.getPipelines();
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
      await employerApi.createPipeline({ name: newPipelineName, is_template: true });
      toast.success('Pipeline created');
      setNewPipelineName('');
      setIsCreating(false);
      fetchPipelines();
    } catch (error: any) {
      toast.error(error.message || 'Failed to create pipeline');
    }
  };

  const handleDuplicate = (pipeline: any) => {
    setDuplicatingPipeline(pipeline);
  };

  const confirmDuplicate = async () => {
    if (!duplicatingPipeline) return;
    try {
      await employerApi.duplicatePipeline(duplicatingPipeline.id);
      toast.success('Pipeline duplicated');
      setDuplicatingPipeline(null);
      fetchPipelines();
    } catch (error: any) {
      toast.error(error.message || 'Failed to duplicate pipeline');
      setDuplicatingPipeline(null);
    }
  };

  const handleDelete = (pipeline: any) => {
    setDeletingPipeline(pipeline);
  };

  const confirmDelete = async () => {
    if (!deletingPipeline) return;
    try {
      await employerApi.deletePipeline(deletingPipeline.id);
      toast.success('Pipeline deleted');
      setDeletingPipeline(null);
      fetchPipelines();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete pipeline (might be in use)');
      setDeletingPipeline(null);
    }
  };

  if (loading) return <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin text-blue-600" size={32} /></div>;

  const employerPipelines = pipelines.filter(p => p.company_id);
  const systemPipelines = pipelines.filter(p => !p.company_id);

  const renderPipelineCard = (pipeline: any) => (
    <div key={pipeline.id} className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm hover:shadow-md transition-shadow group flex flex-col">
      <div className="flex justify-between items-start mb-4">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
          <GitMerge size={24} />
        </div>
        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={() => handleDuplicate(pipeline)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl" title="Duplicate">
            <Copy size={16} />
          </button>
          {!pipeline.company_id ? (
            <span className="text-[10px] font-black bg-accent/20 text-accent px-3 py-2 rounded-xl uppercase tracking-wider">System</span>
          ) : (
            <button onClick={() => handleDelete(pipeline)} className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl" title="Delete">
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>
      <h3 className="text-lg font-bold text-slate-800 mb-1">{pipeline.name}</h3>
      <p className="text-xs font-bold text-slate-500 mb-6">{pipeline.stages?.length || 0} Stages Configured</p>
      
      <div className="mt-auto space-y-2">
        {pipeline.stages?.slice(0, 3).map((stage: any, index: number) => (
          <div key={stage.id} className="flex items-center gap-3 text-sm">
            <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center text-[10px] font-black">{index + 1}</span>
            <span className="font-bold text-slate-700 truncate">{stage.name}</span>
          </div>
        ))}
        {(pipeline.stages?.length || 0) > 3 && (
          <p className="text-xs font-bold text-slate-400 pl-8">+{pipeline.stages.length - 3} more stages</p>
        )}
      </div>
      
      <button 
        onClick={() => router.push(`/company/pipelines/${pipeline.id}`)}
        className="mt-6 w-full h-10 border-2 border-slate-100 hover:border-slate-200 text-slate-600 font-bold text-xs uppercase tracking-widest rounded-xl transition-colors"
      >
        Edit Stages
      </button>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto pt-0 pb-6">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-primary">Pipeline Library</h1>
          <p className="text-slate-500 mt-1">Manage reusable recruitment workflows for your job postings.</p>
        </div>
        <button 
          onClick={() => setIsCreating(true)}
          className="h-11 px-6 bg-secondary hover:bg-secondary/80 text-white font-black text-sm rounded-xl flex items-center gap-2 shadow-lg shadow-slate-200 transition-all"
        >
          <Plus size={18} />
          Create Template
        </button>
      </div>

      {isCreating && (
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm mb-8 flex gap-4 items-end animate-in fade-in slide-in-from-top-4">
          <div className="flex-1">
            <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">New Pipeline Name</label>
            <input 
              type="text" 
              value={newPipelineName}
              onChange={(e) => setNewPipelineName(e.target.value)}
              placeholder="e.g. Engineering Hiring Process"
              className="w-full mt-2 h-12 px-4 rounded-xl border-2 border-slate-100 outline-none font-bold text-sm text-slate-900 focus:border-blue-600 bg-slate-50"
            />
          </div>
          <button 
            onClick={handleCreate}
            className="h-11 px-8 bg-blue-600 hover:bg-blue-700 text-white font-black text-sm rounded-xl transition-colors shadow-lg shadow-blue-200"
          >
            Save
          </button>
          <button 
            onClick={() => setIsCreating(false)}
            className="h-11 px-8 bg-slate-100 hover:bg-slate-200 text-slate-600 font-black text-sm rounded-xl transition-colors"
          >
            Cancel
          </button>
        </div>
      )}

      {employerPipelines.length > 0 && (
        <div className="mb-12">
          <h2 className="text-xs md:text-sm font-bold text-slate-800 mb-6 flex items-center gap-2 uppercase tracking-wide">
            Your Custom Templates
            <span className="bg-blue-100 text-blue-600 text-xs px-2 py-0.5 rounded-full">{employerPipelines.length}</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {employerPipelines.map(renderPipelineCard)}
          </div>
        </div>
      )}

      {systemPipelines.length > 0 && (
        <div>
          <h2 className="text-xs md:text-sm font-bold text-slate-800 mb-6 flex items-center gap-2 uppercase tracking-wide">
            Global System Templates
            <span className="bg-slate-100 text-slate-600 text-xs px-2 py-0.5 rounded-full">{systemPipelines.length}</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {systemPipelines.map(renderPipelineCard)}
          </div>
        </div>
      )}

      {/* Duplicate Confirmation Modal */}
      {duplicatingPipeline && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-xl animate-in zoom-in-95">
            <h3 className="text-xl font-bold text-primary mb-2">Duplicate Template</h3>
            <p className="text-slate-500 mb-6">
              Create a customizable copy of "<span className="font-bold text-slate-900">{duplicatingPipeline.name}</span>"?
            </p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setDuplicatingPipeline(null)}
                className="px-5 py-2.5 rounded-xl font-bold text-sm text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={confirmDuplicate}
                className="px-5 py-2.5 rounded-xl font-black text-sm text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200"
              >
                Yes, Duplicate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingPipeline && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-xl animate-in zoom-in-95">
            <h3 className="text-xl font-black text-slate-900 mb-2">Delete Pipeline</h3>
            <p className="text-slate-500 mb-6">
              Are you sure you want to delete "<span className="font-bold text-slate-900">{deletingPipeline.name}</span>"? 
              This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setDeletingPipeline(null)}
                className="px-5 py-2.5 rounded-xl font-bold text-sm text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={confirmDelete}
                className="px-5 py-2.5 rounded-xl font-black text-sm text-white bg-rose-600 hover:bg-rose-700 transition-colors shadow-lg shadow-rose-200"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
