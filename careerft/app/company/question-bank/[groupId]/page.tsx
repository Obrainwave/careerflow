'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { employerApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, ChevronLeft, Plus } from 'lucide-react';
import 'katex/dist/katex.min.css';
import { useFeatureGuard } from '@/lib/hooks/useFeatureGuard';

import QuestionStatsCards from './components/QuestionStatsCards';
import QuestionFilters from './components/QuestionFilters';
import QuestionForm from './components/QuestionForm';
import QuestionList from './components/QuestionList';
import DeleteQuestionModal from './components/DeleteQuestionModal';

export default function EmployerQuestionBankManagerPage() {
  const params = useParams();
  const router = useRouter();
  const { requireLimit } = useFeatureGuard();
  const groupId = Number(params.groupId);

  const [group, setGroup] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [isEditing, setIsEditing] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<any>(null);
  const [deletingQuestion, setDeletingQuestion] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState({ search: '', type: '', difficulty: '' });
  const [stats, setStats] = useState<any>(null);

  const [formData, setFormData] = useState({
    type: 'mcq',
    prompt: '',
    score: 1,
    difficulty: 'medium',
    options: ['', ''],
    correct_answer: '' as string | string[],
    correct_index: 0,
    correct_indices: [] as number[],
    explanation: '',
    language: 'python',
    starter_code: '',
    test_cases: [] as { id?: number; input: string; expected_output: string; is_hidden: boolean }[],
  });

  useEffect(() => {
    fetchData();
  }, [groupId, page]);

  const fetchData = async (newFilters = filters, newPage = page) => {
    try {
      setLoading(true);
      const [groupRes, questionsRes, statsRes] = await Promise.all([
        employerApi.getQuestionGroup(groupId),
        employerApi.getAssessmentQuestions(groupId, { page: newPage, ...newFilters }),
        employerApi.getAssessmentQuestionStats(groupId)
      ]);
      setGroup(groupRes);
      setQuestions(questionsRes.data || []);
      setTotalPages(questionsRes.last_page || 1);
      setStats(statsRes);
    } catch (error) {
      toast.error('Failed to load questions');
    } finally {
      setLoading(false);
    }
  };

  const isReadOnly = group ? !group.company_id : false;

  const handleEdit = (q: any) => {
    if (isReadOnly) return toast.error('You cannot edit global questions');
    setEditingQuestion(q);
    setFormData({
      type: q.type,
      prompt: q.prompt,
      score: q.score || 1,
      difficulty: q.difficulty || 'medium',
      options: q.options || ['', ''],
      correct_answer: q.correct_answer,
      correct_index: q.type === 'mcq' ? Math.max(0, (q.options || []).indexOf(q.correct_answer)) : 0,
      correct_indices: q.type === 'multiselect' && Array.isArray(q.correct_answer) ? q.correct_answer.map((ans: string) => (q.options || []).indexOf(ans)).filter((i: number) => i >= 0) : [],
      explanation: q.explanation || '',
      language: q.language || 'python',
      starter_code: q.starter_code || '',
      test_cases: q.test_cases || [],
    });
    setIsEditing(true);
  };

  const handleAddNew = () => {
    if (isReadOnly) return toast.error('You cannot add questions to a global group');
    setEditingQuestion(null);
    setFormData({
      type: 'mcq',
      prompt: '',
      score: 1,
      difficulty: 'medium',
      options: ['', ''],
      correct_answer: '',
      correct_index: 0,
      correct_indices: [],
      explanation: '',
      language: 'python',
      starter_code: '',
      test_cases: [],
    });
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (!formData.prompt) return toast.error('Question prompt is required');
    if (formData.type === 'mcq' && formData.options.length < 2) return toast.error('MCQ must have at least 2 options');
    if (formData.type === 'multiselect' && formData.options.length < 2) return toast.error('Multiselect must have at least 2 options');
    if (formData.type === 'coding') {
      if (!formData.test_cases || formData.test_cases.length === 0) {
        return toast.error('Coding challenge must have at least 1 test case');
      }
      for (const tc of formData.test_cases) {
        if (!tc.expected_output || !tc.expected_output.trim()) {
          return toast.error('Each test case must have an expected output');
        }
      }
    }

    setIsSaving(true);
    try {
      let final_correct_answer = formData.correct_answer;
      if (formData.type === 'mcq') {
        final_correct_answer = formData.options[formData.correct_index] || '';
      } else if (formData.type === 'multiselect') {
        final_correct_answer = formData.correct_indices.map((i: number) => formData.options[i]).filter(Boolean);
      }

      const payload = {
        group_id: groupId,
        type: formData.type,
        prompt: formData.prompt,
        score: formData.score,
        difficulty: formData.difficulty,
        options: (formData.type === 'mcq' || formData.type === 'multiselect') ? formData.options : null,
        correct_answer: formData.type === 'essay' || formData.type === 'coding' ? null : final_correct_answer,
        explanation: formData.explanation,
        language: formData.type === 'coding' ? formData.language : null,
        starter_code: formData.type === 'coding' ? formData.starter_code : null,
        test_cases: formData.type === 'coding' ? formData.test_cases : null,
      };

      if (editingQuestion) {
        await employerApi.updateAssessmentQuestion(editingQuestion.id, payload);
        toast.success('Question updated');
      } else {
        await employerApi.createAssessmentQuestion(payload);
        toast.success('Question added');
      }
      setIsEditing(false);
      fetchData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save question');
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deletingQuestion) return;
    try {
      await employerApi.deleteAssessmentQuestion(deletingQuestion.id);
      toast.success('Question deleted');
      setQuestions(q => q.filter(qu => qu.id !== deletingQuestion.id));
      setDeletingQuestion(null);
      fetchData();
    } catch (error) {
      toast.error('Failed to delete question');
    }
  };

  const handleToggleStatus = async (q: any) => {
    if (isReadOnly) return toast.error('You cannot edit global questions');
    try {
      const newStatus = !q.is_archived;
      await employerApi.updateAssessmentQuestion(q.id, { is_archived: newStatus });
      setQuestions(prev => prev.map(qu => qu.id === q.id ? { ...qu, is_archived: newStatus } : qu));
      toast.success(newStatus ? 'Question set to inactive' : 'Question set to active');
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  if (loading) return <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin text-blue-600" size={32} /></div>;
  if (!group) return <div className="text-center py-12 text-slate-500">Group not found.</div>;

  return (
    <div className="px-6 md:px-8 py-1 max-w-5xl mx-auto min-h-screen">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="w-10 h-10 flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors">
            <ChevronLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-primary tracking-tight">{group.name}</h1>
            <p className="text-slate-500 mt-1">Manage questions for this assessment group</p>
          </div>
        </div>

        {!isEditing && !isReadOnly && (
          <button 
            onClick={() => {
              requireLimit('max_question_bank', handleAddNew);
            }}
            className="h-11 px-6 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl flex items-center gap-2 shadow-sm shadow-blue-200 transition-colors"
          >
            <Plus size={18} /> Add Question
          </button>
        )}
      </div>

      {isEditing ? (
        <QuestionForm 
          formData={formData}
          setFormData={setFormData}
          editingQuestion={editingQuestion}
          setIsEditing={setIsEditing}
          handleSave={handleSave}
          isSaving={isSaving}
        />
      ) : (
        <>
          <QuestionStatsCards stats={stats} />
          
          <QuestionFilters 
            filters={filters} 
            setFilters={setFilters} 
            onFilter={(newFilters) => {
              setPage(1);
              fetchData(newFilters, 1);
            }} 
          />

          <QuestionList
            questions={questions}
            page={page}
            totalPages={totalPages}
            setPage={setPage}
            handleAddNew={handleAddNew}
            handleEdit={handleEdit}
            setDeletingQuestion={setDeletingQuestion}
            handleToggleStatus={handleToggleStatus}
            isReadOnly={isReadOnly}
          />
        </>
      )}

      <DeleteQuestionModal
        deletingQuestion={deletingQuestion}
        setDeletingQuestion={setDeletingQuestion}
        confirmDelete={confirmDelete}
      />
    </div>
  );
}
