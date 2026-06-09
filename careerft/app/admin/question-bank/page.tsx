'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, Plus, Edit2, Trash2, Library, CheckCircle } from 'lucide-react';

export default function AdminQuestionBankPage() {
  const router = useRouter();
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
      const res = await adminApi.getQuestionGroups();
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
        await adminApi.updateQuestionGroup(editingGroup.id, formData);
        toast.success('Group updated');
      } else {
        await adminApi.createQuestionGroup(formData);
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
      await adminApi.deleteQuestionGroup(deletingGroup.id);
      toast.success('Group deleted');
      setDeletingGroup(null);
      fetchGroups();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete group');
      setDeletingGroup(null);
    }
  };

  if (loading) return <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin text-blue-600" size={32} /></div>;

  return (
    <div className="max-w-6xl mx-auto px-6 pb-6">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-primary">Question Bank</h1>
          <p className="text-slate-500 mt-1">Manage shared question groups available to all employers.</p>
        </div>
        <button 
          onClick={() => {
            setEditingGroup(null);
            setFormData({ name: '', description: '' });
            setIsCreating(true);
          }}
          className="h-10 px-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg flex items-center gap-2 transition-colors shadow-sm shadow-blue-200"
        >
          <Plus size={18} />
          New Group
        </button>
      </div>

      {(isCreating || editingGroup) && (
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm mb-8 animate-in fade-in slide-in-from-top-4">
          <h3 className="text-lg font-bold text-slate-800 mb-4">{editingGroup ? 'Edit Global Group' : 'Create New Global Group'}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Name</label>
              <input 
                type="text" 
                value={formData.name}
                onChange={(e) => setFormData(p => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Basic Frontend Engineering"
                className="w-full mt-2 h-11 px-4 rounded-lg border border-slate-200 outline-none text-sm text-slate-900 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Description (Optional)</label>
              <input 
                type="text" 
                value={formData.description}
                onChange={(e) => setFormData(p => ({ ...p, description: e.target.value }))}
                placeholder="e.g. Fundamental React and JS questions"
                className="w-full mt-2 h-11 px-4 rounded-lg border border-slate-200 outline-none text-sm text-slate-900 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>
          </div>
          <div className="flex gap-3 mt-6">
            <button 
              onClick={handleSave}
              className="h-10 px-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors"
            >
              Save
            </button>
            <button 
              onClick={() => { setIsCreating(false); setEditingGroup(null); }}
              className="h-10 px-6 bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold rounded-lg transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {groups.length === 0 && !isCreating ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-slate-100">
          <Library className="mx-auto h-12 w-12 text-slate-300 mb-4" />
          <h3 className="text-lg font-medium text-slate-900 mb-1">No global groups found</h3>
          <p className="text-slate-500">Create the first global question bank.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {groups.map((group: any) => (
            <div key={group.id} className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm hover:shadow-md transition-shadow group flex flex-col">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Library size={24} />
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => {
                      setEditingGroup(group);
                      setFormData({ name: group.name, description: group.description || '' });
                    }} 
                    className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                  >
                    <Edit2 size={16} />
                  </button>
                  <button 
                    onClick={() => setDeletingGroup(group)} 
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-1">{group.name}</h3>
              <p className="text-xs text-slate-500 mb-6 line-clamp-2">{group.description || 'No description'}</p>
              <div className="mt-auto">
                <p className="text-xs font-semibold text-slate-500 mb-4 flex items-center gap-2">
                  <CheckCircle size={14} className="text-green-500" />
                  {group.questions_count || 0} Questions
                </p>
                <button 
                  onClick={() => router.push(`/admin/question-bank/${group.id}`)}
                  className="w-full h-10 border border-slate-200 hover:border-blue-600 text-slate-600 hover:text-blue-600 font-semibold text-sm rounded-lg transition-colors"
                >
                  Manage Questions
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingGroup && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl animate-in zoom-in-95">
            <h3 className="text-xl font-bold text-slate-900 mb-2">Delete Global Group</h3>
            <p className="text-slate-500 mb-6">
              Are you sure you want to delete "<span className="font-semibold text-slate-900">{deletingGroup.name}</span>"? 
              This will also delete all questions inside it. This might break active assessments!
            </p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setDeletingGroup(null)}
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
