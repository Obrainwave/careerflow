'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { employerApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, ChevronLeft, Save, CheckSquare, FileCheck, Shield } from 'lucide-react';
import { useUpgradeModal } from '@/components/employer/UpgradeModalContext';
import MarkdownRenderer from '@/app/components/MarkdownRenderer';
import Link from 'next/link';
import { platform } from 'os';

export default function AssessmentBuilderPage() {
  const params = useParams();
  const router = useRouter();
  const pipelineId = Number(params.id);
  const stageId = Number(params.stageId);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [assessment, setAssessment] = useState<any>(null);
  const [questionGroups, setQuestionGroups] = useState<any[]>([]);
  const [questionsByGroup, setQuestionsByGroup] = useState<Record<number, any[]>>({});

  const [selectedGroup, setSelectedGroup] = useState<number | null>(null);
  const [groupSearch, setGroupSearch] = useState('');
  const [randomSelectCount, setRandomSelectCount] = useState<string>('5');
  
  const [subscription, setSubscription] = useState<any>(null);

  const { showUpgradeModal } = useUpgradeModal();

  const [formData, setFormData] = useState({
    title: 'New Assessment',
    type: 'quiz',
    description: '',
    time_limit_minutes: 30,
    max_attempts: 1,
    allow_calculator: false,
    allow_dictionary: false,
    show_result_summary: false,
    pass_score: 70,
    question_count: 1,
    question_ids: [] as number[],
    tab_monitoring: false,
    proctoring_mode: 'disabled',
  });

  useEffect(() => {
    fetchData();
  }, [stageId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      // Fetch existing assessment for this stage
      const assessmentsRes = await employerApi.getAssessments(stageId);
      const existing = assessmentsRes.length > 0 ? assessmentsRes[0] : null;

      // Fetch both custom and global question groups
      const [customRes, globalRes] = await Promise.all([
        employerApi.getQuestionGroups({ type: 'custom', per_page: 100 }),
        employerApi.getQuestionGroups({ type: 'global', per_page: 100 })
      ]);
      const customData = Array.isArray(customRes) ? customRes : (customRes?.data || []);
      const globalData = Array.isArray(globalRes) ? globalRes : (globalRes?.data || []);
      const groupsData = [...customData, ...globalData];
      setQuestionGroups(groupsData);

      const subRes = await employerApi.getSubscription();
      setSubscription(subRes);

      if (existing) {
        // We need to fetch the full assessment to get selected question IDs
        const fullAss = await employerApi.getAssessment(existing.id);
        setAssessment(fullAss);
        setFormData({
          title: fullAss.title,
          type: fullAss.type,
          description: fullAss.description || '',
          time_limit_minutes: fullAss.time_limit_minutes || 30,
          max_attempts: fullAss.max_attempts || 1,
          allow_calculator: !!fullAss.allow_calculator,
          allow_dictionary: !!fullAss.allow_dictionary,
          show_result_summary: !!fullAss.show_result_summary,
          pass_score: fullAss.pass_score || 70,
          question_count: fullAss.question_count || (fullAss.questions?.length || 0),
          question_ids: fullAss.questions?.map((q: any) => q.id) || [],
          tab_monitoring: !!fullAss.tab_monitoring,
          proctoring_mode: fullAss.proctoring_mode || 'disabled',
        });
      } else {
        // Fetch pipeline to get stage type and default title
        try {
          const pipeline = await employerApi.getPipeline(Number(params.id));
          const stage = pipeline.stages?.find((s: any) => s.id === stageId);
          if (stage) {
            const jobTitle = pipeline.jobs && pipeline.jobs.length > 0 ? pipeline.jobs[0].title : pipeline.name;
            const defaultTitle = `${jobTitle} - ${stage.name}`;
            setFormData(prev => ({
              ...prev,
              title: defaultTitle,
              type: (stage.type === 'quiz' || stage.type === 'coding') ? stage.type : prev.type
            }));
          }
        } catch (e) {
          console.error('Failed to fetch pipeline stage', e);
        }
      }

      if (groupsData.length > 0) {
        await handleSelectGroup(groupsData[0].id);
      }

    } catch (error) {
      toast.error('Failed to load assessment data');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectGroup = async (groupId: number) => {
    setSelectedGroup(groupId);
    if (!questionsByGroup[groupId]) {
      try {
        const qRes = await employerApi.getAssessmentQuestions(groupId, { per_page: 100, status: 'active' });
        setQuestionsByGroup(prev => ({ ...prev, [groupId]: qRes.data || qRes }));
      } catch (error) {
        toast.error('Failed to load questions for group');
      }
    }
  };

  const handleTabMonitoringChange = (checked: boolean) => {
    const planFeatures = subscription?.subscription?.pricing_plan?.features || {};
      console.log(subscription?.subscription?.pricing_plan)
    if (checked && !planFeatures.tab_monitoring) {
      showUpgradeModal('Tabs Monitoring is not included in your current plan. Upgrade to a premium plan to unlock advanced assessment capabilities.');
      return;
    }
    setFormData(p => ({ ...p, tab_monitoring: checked }));
  };


  const handleWebcamModeChange = (mode: 'disabled' | 'snapshot' | 'video') => {
    const planFeatures = subscription?.subscription?.pricing_plan?.features || {};

    if (mode === 'snapshot' && !planFeatures.snapshot_proctoring) {
      showUpgradeModal('Snapshot Proctoring is not included in your current plan. Upgrade to a premium plan to unlock advanced assessment capabilities.');
      return;
    }

    if (mode === 'video' && !planFeatures.video_proctoring) {
      showUpgradeModal('Video Proctoring is not included in your current plan. Upgrade to a premium plan to unlock advanced assessment capabilities.');
      return;
    }

    setFormData(p => ({ ...p, proctoring_mode: mode }));
  };

  const toggleQuestion = (questionId: number) => {
    setFormData(prev => {
      const isSelected = prev.question_ids.includes(questionId);
      return {
        ...prev,
        question_ids: isSelected
          ? prev.question_ids.filter(id => id !== questionId)
          : [...prev.question_ids, questionId]
      };
    });
  };

  const handleAutoSelectRandom = () => {
    const count = parseInt(randomSelectCount);
    if (!count || count <= 0) {
      toast.error('Please enter a valid number of questions');
      return;
    }
    if (!selectedGroup) return;
    const currentQuestions = questionsByGroup[selectedGroup] || [];
    if (currentQuestions.length === 0) {
      toast.error('No questions available in this group');
      return;
    }

    const unselected = currentQuestions.filter(q => !formData.question_ids.includes(q.id));
    if (unselected.length === 0) {
      toast.error('All questions in this group are already selected');
      return;
    }

    const shuffled = [...unselected].sort(() => 0.5 - Math.random());
    const picked = shuffled.slice(0, count);
    const pickedIds = picked.map(q => q.id);

    setFormData((prev) => ({
      ...prev,
      question_ids: [...prev.question_ids, ...pickedIds],
    }));

    toast.success(`Randomly selected ${picked.length} questions from current group`);
  };

  const handleSave = async () => {
    if (!formData.title) return toast.error('Title is required');
    if (formData.question_ids.length === 0) return toast.error('Please select at least one question');
    if (formData.question_count > formData.question_ids.length) {
      return toast.error('Question count cannot be greater than the selected questions.');
    }

    setSaving(true);
    try {
      const payload = {
        ...formData,
        pipeline_stage_id: stageId,
      };

      if (assessment) {
        await employerApi.updateAssessment(assessment.id, payload);
        toast.success('Assessment updated');
      } else {
        const res = await employerApi.createAssessment(payload);
        setAssessment(res);
        toast.success('Assessment created');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to save assessment');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin text-blue-600" size={32} /></div>;

  return (
    <div className="max-w-6xl mx-auto pb-12 px-6">
      <button onClick={() => router.push(`/company/pipelines/${pipelineId}`)} className="flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-slate-900 mb-6 transition-colors">
        <ChevronLeft size={16} /> Back to Pipeline
      </button>

      <div className="flex flex-col md:flex-row justify-between items-start mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-primary">Configure Assessment</h1>
          <p className="text-slate-500 mt-1">Setup the test or quiz that candidates will take at this stage.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {assessment && (
            <Link
              href={`/company/attempts?assessmentId=${assessment.id}`}
              className="w-full md:w-auto justify-center h-11 px-6 bg-secondary/10 text-secondary hover:bg-secondary/20 border border-secondary font-black text-sm rounded-xl flex items-center gap-2 transition-all border border-teal-100"
            >
              <FileCheck size={16} />
              View Results
            </Link>
          )}
          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full md:w-auto justify-center h-11 px-8 bg-blue-600 hover:bg-blue-700 text-white font-black text-sm rounded-xl flex items-center gap-2 shadow-lg shadow-blue-200 transition-all disabled:opacity-50"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Save Assessment
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Settings Column */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <h3 className="font-bold text-slate-800 mb-4">Settings</h3>

            <div className="space-y-4">
              <div>
                <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 mb-1 block">Title</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={e => setFormData(p => ({ ...p, title: e.target.value }))}
                  className="w-full h-11 px-4 rounded-xl border-2 border-slate-100 outline-none font-bold text-sm focus:border-blue-600 bg-slate-50"
                />
              </div>
              
              <div>
                <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 mb-1 block">Description / Instructions</label>
                <textarea
                  value={formData.description}
                  onChange={e => setFormData(p => ({ ...p, description: e.target.value }))}
                  className="w-full p-4 rounded-xl border-2 border-slate-100 outline-none font-medium text-sm focus:border-blue-600 bg-slate-50 min-h-[100px]"
                />
              </div>

              <div>
                <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 mb-1 block">Assessment Type</label>
                <select
                  value={formData.type}
                  disabled
                  onChange={e => setFormData(p => ({ ...p, type: e.target.value }))}
                  className="w-full h-11 px-4 rounded-xl border-2 border-slate-100 outline-none font-bold text-sm bg-slate-100 text-slate-500 cursor-not-allowed"
                >
                  <option value="quiz">Quiz Assessment</option>
                  <option value="coding">Coding Challenge</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 mb-1 block">Time Limit (Minutes)</label>
                <input
                  type="number"
                  min="0"
                  value={formData.time_limit_minutes}
                  onChange={e => setFormData(p => ({ ...p, time_limit_minutes: parseInt(e.target.value) || 0 }))}
                  className="w-full h-11 px-4 rounded-xl border-2 border-slate-100 outline-none font-bold text-sm focus:border-blue-600 bg-slate-50"
                />
                <p className="text-[10px] text-slate-400 mt-1">Set to 0 for no time limit.</p>
              </div>

              <div>
                <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 mb-1 block">Max Attempts</label>
                <input
                  type="number"
                  min="1"
                  value={formData.max_attempts}
                  onChange={e => setFormData(p => ({ ...p, max_attempts: parseInt(e.target.value) || 1 }))}
                  className="w-full h-11 px-4 rounded-xl border-2 border-slate-100 outline-none font-bold text-sm focus:border-blue-600 bg-slate-50"
                />
              </div>

              <div>
                <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 mb-1 block">Passing Score (%)</label>
                <input
                  type="number"
                  min="1" max="100"
                  value={formData.pass_score}
                  onChange={e => setFormData(p => ({ ...p, pass_score: parseInt(e.target.value) || 70 }))}
                  className="w-full h-11 px-4 rounded-xl border-2 border-slate-100 outline-none font-bold text-sm focus:border-blue-600 bg-slate-50"
                />
              </div>

              <div>
                <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 mb-1 block">Questions to Show (Randomized)</label>
                <input
                  type="number"
                  min="1" max={formData.question_ids.length || 1}
                  value={formData.question_count}
                  onChange={e => setFormData(p => ({ ...p, question_count: parseInt(e.target.value) || 1 }))}
                  className="w-full h-11 px-4 rounded-xl border-2 border-slate-100 outline-none font-bold text-sm focus:border-blue-600 bg-slate-50"
                />
                <p className="text-[10px] text-slate-400 mt-1">Leave as {formData.question_ids.length} to show all selected questions.</p>
              </div>

              <div className="pt-2">
                <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 mb-3 block">Proctoring & Monitoring</label>
                
                <div className="space-y-4">
                  <label className={`flex items-start gap-3 cursor-pointer p-4 rounded-xl border-2 transition-all ${formData.tab_monitoring ? 'border-blue-600 bg-blue-50/30' : 'border-slate-100 hover:border-blue-200'}`}>
                    <input
                      type="checkbox"
                      checked={formData.tab_monitoring}
                      onChange={e => handleTabMonitoringChange(e.target.checked)}
                      className="mt-1 w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                    />
                    <div>
                      <span className="text-sm font-bold text-slate-800 block">Tab / Window Monitoring</span>
                      <span className="text-[11px] font-semibold text-slate-500 block mt-0.5">Detect when candidate leaves the assessment tab or minimizes browser.</span>
                    </div>
                  </label>

                  <div>
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 mb-2 block">Webcam Proctoring</label>
                    <div className="space-y-2">
                      <label className={`flex items-start gap-3 cursor-pointer p-3 rounded-xl border-2 transition-all ${formData.proctoring_mode === 'disabled' ? 'border-indigo-600 bg-indigo-50/30' : 'border-slate-100 hover:border-indigo-200'}`}>
                        <input
                          type="radio"
                          name="webcam_mode"
                          checked={formData.proctoring_mode === 'disabled'}
                          onChange={() => handleWebcamModeChange('disabled')}
                          className="mt-1 w-4 h-4 text-indigo-600 border-slate-300 focus:ring-indigo-500 cursor-pointer"
                        />
                        <div>
                          <span className="text-sm font-bold text-slate-800 block">Disabled</span>
                          <span className="text-[11px] font-semibold text-slate-500 block mt-0.5">Do not use webcam proctoring.</span>
                        </div>
                      </label>

                      <label className={`flex items-start gap-3 cursor-pointer p-3 rounded-xl border-2 transition-all ${formData.proctoring_mode === 'snapshot' ? 'border-indigo-600 bg-indigo-50/30' : 'border-slate-100 hover:border-indigo-200'}`}>
                        <input
                          type="radio"
                          name="webcam_mode"
                          checked={formData.proctoring_mode === 'snapshot'}
                          onChange={() => handleWebcamModeChange('snapshot')}
                          className="mt-1 w-4 h-4 text-indigo-600 border-slate-300 focus:ring-indigo-500 cursor-pointer"
                        />
                        <div>
                          <span className="text-sm font-bold text-slate-800 block">Webcam Picture Snapshots</span>
                          <span className="text-[11px] font-semibold text-slate-500 block mt-0.5">Take random photos during the assessment.</span>
                        </div>
                      </label>

                      <label className={`flex items-start gap-3 cursor-pointer p-3 rounded-xl border-2 transition-all ${formData.proctoring_mode === 'video' ? 'border-indigo-600 bg-indigo-50/30' : 'border-slate-100 hover:border-indigo-200'}`}>
                        <input
                          type="radio"
                          name="webcam_mode"
                          checked={formData.proctoring_mode === 'video'}
                          onChange={() => handleWebcamModeChange('video')}
                          className="mt-1 w-4 h-4 text-indigo-600 border-slate-300 focus:ring-indigo-500 cursor-pointer"
                        />
                        <div>
                          <span className="text-sm font-bold text-slate-800 block">Webcam Video Recording</span>
                          <span className="text-[11px] font-semibold text-slate-500 block mt-0.5">Record continuous video of the candidate.</span>
                        </div>
                      </label>
                    </div>
                  </div>
                </div>
              </div>

            </div>
            <div className="mt-4 mb-5">
              <label className="flex mb-2 text-[11px] font-black tracking-widest uppercase text-slate-500">Allow Features</label>
              <div className="flex flex-col gap-2">
                <div className="flex gap-6">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.allow_calculator}
                      onChange={e => setFormData(p => ({ ...p, allow_calculator: e.target.checked }))}
                      className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                    />
                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">Calculator</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={formData.allow_dictionary}
                      onChange={e => setFormData(p => ({ ...p, allow_dictionary: e.target.checked }))}
                      className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                    />
                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">Dictionary</span>
                  </label>
                </div>
                
                <label className="flex items-center gap-2 cursor-pointer mt-2 w-full">
                  <input 
                    type="checkbox" 
                    checked={formData.show_result_summary}
                    onChange={e => setFormData(p => ({ ...p, show_result_summary: e.target.checked }))}
                    className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                  />
                  <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">Show Result Summary to Candidate</span>
                </label>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 p-6 rounded-3xl border border-blue-100 flex flex-col items-center">
            <h3 className="font-bold text-blue-900 flex items-center gap-2">Selected Summary <CheckSquare size={18} /></h3>
            <p className="text-3xl font-black text-blue-600 mt-2">{formData.question_ids.length}</p>
            <p className="text-sm font-bold text-blue-800">Questions selected</p>
          </div>
        </div>

        {/* Question Selector Column */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col h-full">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-slate-800 text-lg">Question Selection</h3>
              <input
                type="text"
                placeholder="Search groups..."
                value={groupSearch}
                onChange={(e) => setGroupSearch(e.target.value)}
                className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-100 mb-6">
              <div>
                <h4 className="text-sm font-extrabold text-primary">Question Pool ({formData.question_ids.length} selected)</h4>
                <p className="text-[11px] text-slate-500">Select manually or enter a quantity to auto-pick random questions from group.</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
                  <input
                    type="number"
                    min={1}
                    max={selectedGroup ? (questionsByGroup[selectedGroup]?.length || 50) : 50}
                    value={randomSelectCount}
                    onChange={(e) => setRandomSelectCount(e.target.value)}
                    className="w-16 px-2 py-1 text-xs font-bold text-center border-0 focus:outline-none"
                    placeholder="Qty"
                  />
                  <button
                    type="button"
                    onClick={handleAutoSelectRandom}
                    className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg flex items-center gap-1 transition-all shadow-sm cursor-pointer whitespace-nowrap"
                  >
                    Pick Random
                  </button>
                </div>
                {formData.question_ids.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, question_ids: [] }))}
                    className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap"
                  >
                    Clear All
                  </button>
                )}
              </div>
            </div>

            {/* Group Selector */}
            <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar mb-6">
              {questionGroups.filter(g => g.name.toLowerCase().includes(groupSearch.toLowerCase())).map(group => (
                <button
                  key={group.id}
                  onClick={() => handleSelectGroup(group.id)}
                  className={`shrink-0 px-4 py-2 rounded-xl text-sm font-bold transition-colors ${selectedGroup === group.id
                      ? 'bg-primary text-white'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
                    }`}
                >
                  {group.name}
                  <span className="ml-2 opacity-60 text-xs">({group.questions_count})</span>
                </button>
              ))}
              {questionGroups.length === 0 && (
                <p className="text-sm text-slate-500">No question groups available. Please create one in the Question Bank first.</p>
              )}
            </div>

            {/* Questions List */}
            {selectedGroup && (
              <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                {questionsByGroup[selectedGroup]?.length === 0 ? (
                  <div className="text-center py-12 text-slate-500 text-sm">No questions in this group.</div>
                ) : (
                  questionsByGroup[selectedGroup]?.map(q => {
                    const isSelected = formData.question_ids.includes(q.id);
                    return (
                      <div
                        key={q.id}
                        onClick={() => toggleQuestion(q.id)}
                        className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${isSelected
                            ? 'border-blue-600 bg-blue-50/50 shadow-sm shadow-blue-100'
                            : 'border-slate-100 hover:border-blue-300'
                          }`}
                      >
                        <div className="flex gap-4">
                          <div className="shrink-0 mt-1">
                            <div className={`w-5 h-5 rounded border flex items-center justify-center ${isSelected ? 'bg-blue-600 border-blue-600' : 'border-slate-300 bg-white'}`}>
                              {isSelected && <CheckSquare size={12} className="text-white" />}
                            </div>
                          </div>
                          <div className="flex-1">
                            <div className="mb-2 pointer-events-none">
                              <MarkdownRenderer content={q.prompt} className="text-sm font-semibold text-slate-900" />
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-[10px] font-black uppercase tracking-widest bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md">
                                {q.type.replace('_', ' ')}
                              </span>
                              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                                {q.score} Points
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
