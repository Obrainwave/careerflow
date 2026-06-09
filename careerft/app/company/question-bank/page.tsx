'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { employerApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, Plus, Edit2, Trash2, Library, CheckCircle } from 'lucide-react';
import { useFeatureGuard } from '@/lib/hooks/useFeatureGuard';

export default function QuestionBankPage() {
  const router = useRouter();
  const { requireFeature } = useFeatureGuard();
  const [groups, setGroups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [editingGroup, setEditingGroup] = useState<any>(null);
  const [deletingGroup, setDeletingGroup] = useState<any>(null);

  const [formData, setFormData] = useState({ name: '', description: '' });

  useEffect(() => {
    fetchGroups();
  }, []);

  const fetchGroups = async () => {
    try {
      setLoading(true);
      const res = await employerApi.getQuestionGroups();
      setGroups(res);
    } catch (error) {
      toast.error('Failed to load question groups');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!formData.name) return toast.error('Group name is required');
    try {
      if (editingGroup) {
        await employerApi.updateQuestionGroup(editingGroup.id, formData);
        toast.success('Group updated');
      } else {
        await employerApi.createQuestionGroup(formData);
        toast.success('Group created');
      }
      setIsCreating(false);
      setEditingGroup(null);
      setFormData({ name: '', description: '' });
      fetchGroups();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save group');
    }
  };

  const confirmDelete = async () => {
    if (!deletingGroup) return;
    try {
      await employerApi.deleteQuestionGroup(deletingGroup.id);
      toast.success('Group deleted');
      setDeletingGroup(null);
      fetchGroups();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete group');
      setDeletingGroup(null);
    }
  };

  if (loading) return <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin text-blue-600" size={32} /></div>;

  const systemGroups = groups.filter(g => !g.company_id);
  const customGroups = groups.filter(g => g.company_id);

  return (
    <div className="max-w-6xl mx-auto pb-6">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-primary">Question Bank</h1>
          <p className="text-slate-500 mt-1">Manage question groups for assessments and interviews.</p>
        </div>
        <button 
          onClick={() => {
            requireFeature('question_bank', () => {
              setEditingGroup(null);
              setFormData({ name: '', description: '' });
              setIsCreating(true);
            });
          }}
          className="h-11 px-6 bg-secondary hover:bg-secondary/80 text-white font-black text-sm rounded-xl flex items-center gap-2 shadow-lg shadow-slate-200 transition-all"
        >
          <Plus size={18} />
          New Group
        </button>
      </div>

      {(isCreating || editingGroup) && (
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm mb-8 animate-in fade-in slide-in-from-top-4">
          <h3 className="text-lg font-bold text-primary mb-4">{editingGroup ? 'Edit Group' : 'Create New Group'}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Name</label>
              <input 
                type="text" 
                value={formData.name}
                onChange={(e) => setFormData(p => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Frontend Engineering Quiz"
                className="w-full mt-2 h-12 px-4 rounded-xl border-2 border-slate-100 outline-none font-bold text-sm text-slate-900 focus:border-blue-600 bg-slate-50"
              />
            </div>
            <div>
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Description (Optional)</label>
              <input 
                type="text" 
                value={formData.description}
                onChange={(e) => setFormData(p => ({ ...p, description: e.target.value }))}
                placeholder="e.g. Basic React and JS questions"
                className="w-full mt-2 h-12 px-4 rounded-xl border-2 border-slate-100 outline-none font-bold text-sm text-slate-900 focus:border-blue-600 bg-slate-50"
              />
            </div>
          </div>
          <div className="flex gap-3 mt-6">
            <button 
              onClick={handleSave}
              className="h-11 px-8 bg-blue-600 hover:bg-blue-700 text-white font-black text-sm rounded-xl transition-colors shadow-lg shadow-blue-200"
            >
              Save
            </button>
            <button 
              onClick={() => { setIsCreating(false); setEditingGroup(null); }}
              className="h-11 px-8 bg-slate-100 hover:bg-slate-200 text-slate-600 font-black text-sm rounded-xl transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {customGroups.length > 0 && (
        <div className="mb-12">
          <h2 className="text-xs md:text-sm font-bold text-slate-800 mb-6 flex items-center gap-2 uppercase tracking-wide">
            Your Custom Groups
            <span className="bg-blue-100 text-blue-600 text-xs px-2 py-0.5 rounded-full">{customGroups.length}</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {customGroups.map(group => (
              <div key={group.id} className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm hover:shadow-md transition-shadow group flex flex-col">
                <div className="flex justify-between items-start mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Library size={24} />
                  </div>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => {
                        setEditingGroup(group);
                        setFormData({ name: group.name, description: group.description || '' });
                      }} 
                      className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button 
                      onClick={() => setDeletingGroup(group)} 
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                <h3 className="text-lg font-bold text-slate-800 mb-1">{group.name}</h3>
                <p className="text-xs text-slate-500 mb-6 line-clamp-2">{group.description || 'No description'}</p>
                <div className="mt-auto">
                  <p className="text-xs font-bold text-slate-500 mb-4 flex items-center gap-2">
                    <CheckCircle size={14} className="text-green-500" />
                    {group.questions_count || 0} Questions
                  </p>
                  <button 
                    onClick={() => router.push(`/company/question-bank/${group.id}`)}
                    className="w-full h-10 border-2 border-slate-100 hover:border-blue-600 text-slate-600 hover:text-blue-600 font-bold text-xs uppercase tracking-widest rounded-xl transition-colors"
                  >
                    Manage Questions
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {systemGroups.length > 0 && (
        <div>
          <h2 className="text-xs md:text-sm font-bold text-slate-800 mb-6 flex items-center gap-2 uppercase tracking-wide">
            Global Question Banks
            <span className="bg-slate-100 text-slate-600 text-xs px-2 py-0.5 rounded-full">{systemGroups.length}</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {systemGroups.map(group => (
              <div key={group.id} className="bg-slate-50/50 rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col">
                <div className="flex justify-between items-start mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-slate-200 text-slate-500 flex items-center justify-center">
                    <Library size={24} />
                  </div>
                  <span className="text-[10px] font-black bg-slate-200 text-slate-500 px-3 py-1.5 rounded-xl uppercase tracking-wider">System (Read-Only)</span>
                </div>
                <h3 className="text-lg font-bold text-slate-800 mb-1">{group.name}</h3>
                <p className="text-xs text-slate-500 mb-6 line-clamp-2">{group.description || 'No description'}</p>
                <div className="mt-auto">
                  <p className="text-xs font-bold text-slate-500 mb-4 flex items-center gap-2">
                    <CheckCircle size={14} className="text-slate-400" />
                    {group.questions_count || 0} Questions
                  </p>
                  <button 
                    onClick={() => router.push(`/company/question-bank/${group.id}`)}
                    className="w-full h-10 border-2 border-slate-200 hover:border-slate-300 text-slate-500 font-bold text-xs uppercase tracking-widest rounded-xl transition-colors"
                  >
                    View Questions
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingGroup && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-xl animate-in zoom-in-95">
            <h3 className="text-xl font-black text-slate-900 mb-2">Delete Question Group</h3>
            <p className="text-slate-500 mb-6">
              Are you sure you want to delete "<span className="font-bold text-slate-900">{deletingGroup.name}</span>"? 
              This will also delete all questions inside it.
            </p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setDeletingGroup(null)}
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
