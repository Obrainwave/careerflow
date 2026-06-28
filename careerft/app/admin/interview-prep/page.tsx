'use client';

import React, { useState, useEffect } from 'react';
import { adminApi } from '@/lib/api';
import { stripMarkdown } from '@/lib/util';
import toast from 'react-hot-toast';
import {
  Loader2, Plus, Edit2, Trash2, Search, Target, CheckCircle2,
  XCircle, Clock, Award, HelpCircle, FileText, Check, AlertCircle, AlertTriangle
} from 'lucide-react';
import MarkdownRenderer from '@/app/components/MarkdownRenderer';

export default function AdminInterviewPrepPage() {
  const [assessments, setAssessments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAssessment, setEditingAssessment] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [deletingAssessment, setDeletingAssessment] = useState<any>(null);
  const [deleting, setDeleting] = useState(false);

  // Markdown Edit/Preview Tabs State
  const [descTab, setDescTab] = useState<'write' | 'preview'>('write');
  const [instTab, setInstTab] = useState<'write' | 'preview'>('write');

  // Question selection state for modal
  const [questionGroups, setQuestionGroups] = useState<any[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [availableQuestions, setAvailableQuestions] = useState<any[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    instructions: '',
    time_limit_minutes: 30,
    max_attempts: 0, // 0 = unlimited
    pass_score: 70,
    question_count: 0, // 0 = show all selected
    show_detailed_results: true,
    is_active: true,
    question_ids: [] as number[],
  });

  useEffect(() => {
    fetchAssessments();
    fetchQuestionGroups();
  }, []);

  const fetchAssessments = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getPrepAssessments({ search: searchQuery });
      setAssessments(Array.isArray(res) ? res : res.data || []);
    } catch (error) {
      toast.error('Failed to load preparation assessments');
    } finally {
      setLoading(false);
    }
  };

  const fetchQuestionGroups = async () => {
    try {
      const res = await adminApi.getQuestionGroups({ per_page: 100 });
      const groups = res.data || res || [];
      setQuestionGroups(groups);
      if (groups.length > 0) {
        setSelectedGroupId(groups[0].id);
      }
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    if (selectedGroupId && isModalOpen) {
      fetchQuestionsForGroup(selectedGroupId);
    }
  }, [selectedGroupId, isModalOpen]);

  const fetchQuestionsForGroup = async (groupId: number) => {
    try {
      setLoadingQuestions(true);
      const res = await adminApi.getAssessmentQuestions(groupId, { per_page: 100 });
      const questions = res.data || res || [];
      // Exclude coding questions for Phase 1 as required
      setAvailableQuestions(questions.filter((q: any) => q.type !== 'coding'));
    } catch (error) {
      toast.error('Failed to load questions');
    } finally {
      setLoadingQuestions(false);
    }
  };

  const handleOpenCreateModal = () => {
    setEditingAssessment(null);
    setDescTab('write');
    setInstTab('write');
    setFormData({
      title: '',
      description: '',
      instructions: '',
      time_limit_minutes: 30,
      max_attempts: 0,
      pass_score: 70,
      question_count: 0,
      show_detailed_results: true,
      is_active: true,
      question_ids: [],
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: any) => {
    setEditingAssessment(item);
    setDescTab('write');
    setInstTab('write');
    setFormData({
      title: item.title || '',
      description: item.description || '',
      instructions: item.instructions || '',
      time_limit_minutes: item.time_limit_minutes ?? 30,
      max_attempts: item.max_attempts ?? 0,
      pass_score: item.pass_score ?? 70,
      question_count: item.question_count ?? 0,
      show_detailed_results: item.show_detailed_results ?? true,
      is_active: item.is_active ?? true,
      question_ids: item.questions ? item.questions.map((q: any) => q.id) : [],
    });
    setIsModalOpen(true);
  };

  const toggleQuestionSelection = (questionId: number) => {
    setFormData((prev) => {
      const exists = prev.question_ids.includes(questionId);
      const updated = exists
        ? prev.question_ids.filter((id) => id !== questionId)
        : [...prev.question_ids, questionId];
      return { ...prev, question_ids: updated };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      return toast.error('Please enter an assessment title');
    }
    if (formData.question_ids.length === 0) {
      return toast.error('Please select at least one question');
    }

    try {
      setSaving(true);
      if (editingAssessment) {
        await adminApi.updatePrepAssessment(editingAssessment.id, formData);
        toast.success('Assessment updated successfully');
      } else {
        await adminApi.createPrepAssessment(formData);
        toast.success('Assessment created successfully');
      }
      setIsModalOpen(false);
      fetchAssessments();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save assessment');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item: any) => {
    setDeletingAssessment(item);
  };

  const confirmDelete = async () => {
    if (!deletingAssessment) return;
    try {
      setDeleting(true);
      await adminApi.deletePrepAssessment(deletingAssessment.id);
      toast.success('Assessment deleted');
      setDeletingAssessment(null);
      fetchAssessments();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete assessment');
    } finally {
      setDeleting(false);
    }
  };

  const toggleStatus = async (item: any) => {
    try {
      await adminApi.updatePrepAssessment(item.id, { is_active: !item.is_active });
      toast.success(`Assessment ${!item.is_active ? 'activated' : 'deactivated'}`);
      fetchAssessments();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-2 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/80 backdrop-blur-md p-6 rounded-3xl border border-slate-100 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-blue-600/10 text-blue-600 flex items-center justify-center font-bold">
            <Target size={28} />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-primary tracking-tight">Interview Preparation Hub</h1>
            <p className="text-sm font-medium text-slate-500 mt-0.5">Configure public practice assessments for candidate skill verification</p>
          </div>
        </div>
        <button
          onClick={handleOpenCreateModal}
          className="flex items-center gap-2 px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-blue-600/25 active:scale-95"
        >
          <Plus size={18} />
          Create Prep Assessment
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search preparation assessments..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchAssessments()}
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
          />
        </div>
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{assessments.length} Assessments</span>
      </div>

      {/* Grid List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-4 animate-pulse">
              <div className="flex items-center justify-between">
                <div className="h-5 w-20 bg-slate-200 rounded-full"></div>
                <div className="h-5 w-16 bg-slate-200 rounded-lg"></div>
              </div>
              <div className="space-y-2">
                <div className="h-6 w-3/4 bg-slate-200 rounded-md"></div>
                <div className="h-4 w-full bg-slate-100 rounded-md"></div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <div className="h-8 bg-slate-100 rounded-md"></div>
                <div className="h-8 bg-slate-100 rounded-md"></div>
                <div className="h-8 bg-slate-100 rounded-md"></div>
                <div className="h-8 bg-slate-100 rounded-md"></div>
              </div>
            </div>
          ))}
        </div>
      ) : assessments.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200 p-8 space-y-4">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-400">
            <HelpCircle size={32} />
          </div>
          <h3 className="text-lg font-bold text-slate-800">No Interview Prep Assessments Found</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">Create candidate practice assessments to help job seekers evaluate their skills before applying.</p>
          <button
            onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white font-bold text-sm rounded-xl hover:bg-blue-700 transition-all"
          >
            <Plus size={16} /> Create First Assessment
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {assessments.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between relative overflow-hidden group"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${item.is_active ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-slate-100 text-slate-500'}`}>
                    {item.is_active ? 'Active' : 'Inactive'}
                  </span>
                  <div className="flex items-center gap-1 opacity-90 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => toggleStatus(item)}
                      title={item.is_active ? 'Deactivate' : 'Activate'}
                      className="p-2 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-slate-50 transition-colors"
                    >
                      {item.is_active ? <XCircle size={18} /> : <CheckCircle2 size={18} />}
                    </button>
                    <button
                      onClick={() => handleOpenEditModal(item)}
                      className="p-2 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-slate-50 transition-colors"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button
                      onClick={() => handleDelete(item)}
                      className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-50 transition-colors"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-extrabold text-primary line-clamp-1">{item.title}</h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2 min-h-[2.5rem] leading-relaxed">
                    {stripMarkdown(item.description) || 'No description provided.'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-2 rounded-md text-xs text-slate-600 font-medium">
                    <Clock size={16} className="text-blue-600" />
                    <span>{item.time_limit_minutes ? `${item.time_limit_minutes} mins` : 'Untimed'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-2 rounded-md text-xs text-slate-600 font-medium">
                    <Award size={16} className="text-amber-500" />
                    <span>{item.pass_score ? `${item.pass_score}% Pass` : '50% Pass'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-2 rounded-md text-xs text-slate-600 font-medium">
                    <FileText size={16} className="text-blue-600" />
                    <span>
                      {item.question_count && item.questions && item.question_count < item.questions.length
                        ? `${item.question_count} Random (${item.questions.length} total)`
                        : `${item.questions ? item.questions.length : 0} Questions`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 bg-slate-50 px-3 py-2 rounded-md text-xs text-slate-600 font-medium">
                    <HelpCircle size={16} className="text-purple-600" />
                    <span>{item.max_attempts > 0 ? `${item.max_attempts} Max Attempts` : 'Unlimited'}</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                <span>Detailed Results: <strong className={item.show_detailed_results ? 'text-emerald-600' : 'text-slate-500'}>{item.show_detailed_results ? 'Enabled' : 'Disabled'}</strong></span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 md:p-8 space-y-6 shadow-2xl border border-slate-100 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-xl font-black text-slate-900">
                {editingAssessment ? 'Edit Prep Assessment' : 'Create Prep Assessment'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">Assessment Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Frontend Developer Technical Practice"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-bold uppercase text-slate-600">
                        Description <span className="text-[10px] font-normal text-slate-400 normal-case">(Markdown supported)</span>
                      </label>
                      <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-[10px] font-bold">
                        <button
                          type="button"
                          onClick={() => setDescTab('write')}
                          className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${descTab === 'write' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDescTab('preview')}
                          className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${descTab === 'preview' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
                        >
                          Preview
                        </button>
                      </div>
                    </div>
                    {descTab === 'write' ? (
                      <textarea
                        rows={5}
                        placeholder="Overview of skill areas covered... (Markdown supported)"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-600 font-mono"
                      />
                    ) : (
                      <div className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl min-h-[7.5rem] max-h-48 overflow-y-auto text-xs text-slate-800">
                        {formData.description ? (
                          <MarkdownRenderer content={formData.description} className="!text-xs" />
                        ) : (
                          <span className="text-slate-400 italic">Nothing to preview</span>
                        )}
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-bold uppercase text-slate-600">
                        Instructions <span className="text-[10px] font-normal text-slate-400 normal-case">(Markdown supported)</span>
                      </label>
                      <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-[10px] font-bold">
                        <button
                          type="button"
                          onClick={() => setInstTab('write')}
                          className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${instTab === 'write' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setInstTab('preview')}
                          className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${instTab === 'preview' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
                        >
                          Preview
                        </button>
                      </div>
                    </div>
                    {instTab === 'write' ? (
                      <textarea
                        rows={5}
                        placeholder="Candidate instructions before starting... (Markdown supported)"
                        value={formData.instructions}
                        onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-600 font-mono"
                      />
                    ) : (
                      <div className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl min-h-[7.5rem] max-h-48 overflow-y-auto text-xs text-slate-800">
                        {formData.instructions ? (
                          <MarkdownRenderer content={formData.instructions} className="!text-xs" />
                        ) : (
                          <span className="text-slate-400 italic">Nothing to preview</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Configuration Options */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Time Limit (mins)</label>
                    <input
                      type="number"
                      min={0}
                      placeholder="0 for unlimited"
                      value={formData.time_limit_minutes}
                      onChange={(e) => setFormData({ ...formData, time_limit_minutes: parseInt(e.target.value) || 0 })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Max Attempts</label>
                    <input
                      type="number"
                      min={0}
                      placeholder="0 for unlimited"
                      value={formData.max_attempts}
                      onChange={(e) => setFormData({ ...formData, max_attempts: parseInt(e.target.value) || 0 })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Passing Score (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={formData.pass_score}
                      onChange={(e) => setFormData({ ...formData, pass_score: parseInt(e.target.value) || 50 })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Random Questions</label>
                    <input
                      type="number"
                      min={0}
                      max={formData.question_ids.length || 100}
                      placeholder={formData.question_ids.length > 0 ? `All (${formData.question_ids.length})` : '0 for all'}
                      value={formData.question_count || ''}
                      onChange={(e) => setFormData({ ...formData, question_count: parseInt(e.target.value) || 0 })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium"
                    />
                  </div>
                </div>

                {/* Toggles */}
                <div className="space-y-3 pt-2">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.show_detailed_results}
                      onChange={(e) => setFormData({ ...formData, show_detailed_results: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded-md focus:ring-blue-500"
                    />
                    <div>
                      <span className="text-sm font-bold text-slate-900">Allow candidates to see full result details</span>
                      <p className="text-xs text-slate-500">Candidates can review correct answers and explanations after completing the practice assessment.</p>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.is_active}
                      onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded-md focus:ring-blue-500"
                    />
                    <span className="text-sm font-bold text-slate-900">Publish Assessment (Active)</span>
                  </label>
                </div>

                {/* Question Selection */}
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-extrabold text-slate-900">Select Questions ({formData.question_ids.length} selected)</h4>
                    <span className="text-xs text-blue-600 font-bold">Question Bank</span>
                  </div>

                  {/* Group Tabs */}
                  <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
                    {questionGroups.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setSelectedGroupId(g.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${selectedGroupId === g.id ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                      >
                        {g.name} ({g.questions_count ?? 0})
                      </button>
                    ))}
                  </div>

                  {/* Question list box */}
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 max-h-60 overflow-y-auto space-y-2">
                    {loadingQuestions ? (
                      <div className="py-8 text-center text-slate-400"><Loader2 className="animate-spin inline mr-2" size={18} /> Loading questions...</div>
                    ) : availableQuestions.length === 0 ? (
                      <div className="py-6 text-center text-slate-400 text-xs">No practice questions in this group.</div>
                    ) : (
                      availableQuestions.map((q) => {
                        const isSelected = formData.question_ids.includes(q.id);
                        return (
                          <div
                            key={q.id}
                            onClick={() => toggleQuestionSelection(q.id)}
                            className={`p-3 rounded-xl border cursor-pointer flex items-start justify-between gap-3 transition-all ${isSelected ? 'bg-blue-50/70 border-blue-300 text-blue-900' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'}`}
                          >
                            <div className="space-y-1 mr-4">
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-slate-200/60 text-slate-600">{q.type}</span>
                                <span className="text-[10px] font-semibold text-slate-400">Score: {q.score}</span>
                              </div>
                              <div className="text-xs font-semibold text-slate-800 line-clamp-2">
                                <MarkdownRenderer content={q.prompt || q.question_text || q.title || ''} className="!text-xs !font-semibold" />
                              </div>
                            </div>
                            <div className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all ${isSelected ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 bg-white px-2'}`}>
                              {isSelected && <Check size={18} className="" />}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl font-bold text-sm text-slate-600 hover:bg-slate-100 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition-all shadow-md flex items-center gap-2"
                >
                  {saving && <Loader2 className="animate-spin" size={16} />}
                  {editingAssessment ? 'Update Assessment' : 'Create Assessment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingAssessment && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-3 md:p-4 space-y-4 shadow-2xl border border-slate-100 text-center">
            <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto">
              <AlertTriangle size={32} />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-black text-primary">Delete Preparation Assessment?</h3>
              <p className="text-xs text-slate-500">
                Are you sure you want to delete <strong className="text-blue-700">"{deletingAssessment.title}"</strong>? This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingAssessment(null)}
                className="px-5 py-2.5 rounded-xl font-bold text-xs text-slate-600 hover:bg-slate-100 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={deleting}
                className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs shadow-md flex items-center gap-2 transition-all"
              >
                {deleting && <Loader2 className="animate-spin" size={16} />} Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
