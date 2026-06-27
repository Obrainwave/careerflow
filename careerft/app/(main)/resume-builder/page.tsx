'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import ResumeHeader from '@/app/(main)/resume-builder/components/ResumeHeader';
import ResumeStepper from '@/app/(main)/resume-builder/components/ResumeStepper';
import ResumeSidebar from '@/app/(main)/resume-builder/components/ResumeSidebar';
import ResumeForm from '@/app/(main)/resume-builder/components/ResumeForm';
import ResumePreview from '@/app/(main)/resume-builder/components/ResumePreview';
import TemplateSelector from '@/app/(main)/resume-builder/components/TemplateSelector';
import GenerationProgress from '@/app/(main)/resume-builder/components/GenerationProgress';
import { apiRequest, authApi, candidateApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Sliders, X, UploadCloud, Loader2 } from 'lucide-react';


export type ExperienceItem = {
  company: string;
  role: string;
  from: string;
  to: string;
  description: string;
};

export type EducationItem = {
  institution: string;
  degree: string;
  from: string;
  to: string;
};

export type ProjectItem = {
  name: string;
  link?: string;
  description: string;
};

export type SocialLink = {
  platform: string;
  url: string;
};

export type CertificationItem = {
  name: string;
  issuer: string;
  date?: string;
};

export type ReferenceItem = {
  name: string;
  phone?: string;
};

export type ResumeDraft = {
  full_name: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  job_title: string;
  summary: string;
  experience: ExperienceItem[];
  education: EducationItem[];
  skills: string[];
  projects: ProjectItem[];
  certifications: CertificationItem[];
  languages: string[];
  references: ReferenceItem[];
  social_links: SocialLink[];
  hobbies: string[];
};

export type Section =
  | 'Template'
  | 'Personal Info'
  | 'Education'
  | 'Experience'
  | 'Skills'
  | 'Projects'
  | 'Certifications'
  | 'Languages'
  | 'References'
  | 'Hobbies'
  | 'Social Links';

export default function ResumeBuilderPage() {
  const router = useRouter();
  const [activeSection, setActiveSection] = useState<Section>('Template');
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isParsing, setIsParsing] = useState(false);

  // Map sections to steps
  const sectionToStep: Record<Section, number> = {
    'Template': 1,
    'Personal Info': 2,
    'Education': 3,
    'Experience': 4,
    'Skills': 5,
    'Projects': 6,
    'Certifications': 6,
    'Languages': 6,
    'References': 6,
    'Hobbies': 6,
    'Social Links': 6,
  };

  const activeStep = sectionToStep[activeSection];

  const sections: Section[] = [
    'Template',
    'Personal Info',
    'Education',
    'Experience',
    'Skills',
    'Projects',
    'Certifications',
    'Languages',
    'References',
    'Hobbies',
    'Social Links'
  ];

  const [draft, setDraft] = useState<ResumeDraft>({

    full_name: 'John David',
    email: 'johndavid@email.com',
    phone: '+234 801 234 5678',
    location: 'Lagos, Nigeria',
    website: 'https://johndavid.dev',
    job_title: 'Frontend Developer',
    summary: 'Passionate frontend developer with 3+ years of experience building responsive web applications using modern technologies.',
    experience: [
      { company: 'TechCorp', role: 'Frontend Developer', from: 'Jan 2022', to: 'Present', description: 'Working on core products...' },
      { company: 'DevStudio', role: 'Junior Frontend Developer', from: 'Jan 2020', to: 'Dec 2021', description: 'Built internal tools...' }
    ],
    education: [
      { institution: 'University of Lagos', degree: 'B.Sc. in Computer Science', from: '2016', to: '2020' }
    ],
    skills: ['React', 'Next.js', 'Tailwind CSS', 'TypeScript'],
    projects: [],
    certifications: [
      { name: 'Responsive Web Design', issuer: 'freeCodeCamp' }
    ],
    languages: ['English', 'Yoruba'],
    references: [],
    social_links: [
      { platform: 'LinkedIn', url: 'https://linkedin.com/in/johndavid' }
    ],
    hobbies: ['Chess', 'Coding', 'Gaming']
  });

  // --- Initial Data Loading ---
  useEffect(() => {
    const loadInitialData = async () => {
      const userStr = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
      const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;

      // 1. If not logged in, load from LocalStorage or use default
      if (!userStr || userStr === 'null' || !token || token === 'null') {
        const saved = localStorage.getItem('resume_builder_draft');
        const savedTemplate = localStorage.getItem('resume_builder_template_id');
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            // Migrate old string references to objects
            if (parsed.references && parsed.references.length > 0 && typeof parsed.references[0] === 'string') {
              parsed.references = parsed.references.map((r: string) => ({ name: r, phone: '' }));
            }
            // Migrate about_me to summary
            if (parsed.about_me && !parsed.summary) {
              parsed.summary = parsed.about_me;
            }
            if (!parsed.social_links) parsed.social_links = [];
            if (!parsed.hobbies) parsed.hobbies = [];
            setDraft(parsed);
          } catch (e) {
            console.error('Failed to load local draft');
          }
        }
        if (savedTemplate) {
          setSelectedTemplateId(Number(savedTemplate));
        }
        return;
      }

      // 2. If logged in, prioritize Server Data
      try {
        // A. Try to fetch the latest resume
        const resumes = await apiRequest('/resume');
        if (resumes && resumes.length > 0) {
          const latest = resumes[0];
          const mappedDraft: ResumeDraft = {
            full_name: latest.full_name || '',
            email: latest.email || '',
            phone: latest.phone || '',
            location: latest.location || '',
            website: latest.website || '',
            job_title: latest.job_title || '',
            summary: latest.summary || '',
            experience: Array.isArray(latest.experience) ? latest.experience : [],
            education: Array.isArray(latest.education) ? latest.education : [],
            skills: Array.isArray(latest.skills) ? latest.skills : [],
            projects: Array.isArray(latest.projects) ? latest.projects : [],
            certifications: Array.isArray(latest.certifications) ? latest.certifications : [],
            languages: Array.isArray(latest.languages) ? latest.languages : [],
            references: Array.isArray(latest.references) ? latest.references : [],
            social_links: Array.isArray(latest.social_links) ? latest.social_links : [],
            hobbies: Array.isArray(latest.hobbies) ? latest.hobbies : [],
          };
          setDraft(mappedDraft);
          if (latest.template_id) {
            setSelectedTemplateId(latest.template_id);
          }
          setResumeId(latest.id);
          localStorage.setItem('resume_builder_id', latest.id.toString());
          return;
        }

        // B. If no resume exists, populate with User table data and reset draft to defaults
        const userData = await authApi.me();
        if (userData) {
          setDraft({
            full_name: userData.name || 'John David',
            email: userData.email || 'johndavid@email.com',
            phone: userData.phone || '+234 801 234 5678',
            location: userData.location || 'Lagos, Nigeria',
            website: '',
            job_title: '',
            summary: userData.about || '',
            experience: [],
            education: [],
            skills: [],
            projects: [],
            certifications: [],
            languages: [],
            references: [],
            social_links: [],
            hobbies: []
          });
          setResumeId(null);
          localStorage.removeItem('resume_builder_id');
        }
      } catch (error) {
        console.error('Failed to load server data:', error);
        // Fallback to local storage if server fetch fails
        const saved = localStorage.getItem('resume_builder_draft');
        if (saved) {
          try {
            setDraft(JSON.parse(saved));
          } catch (e) { }
        }
      }
    };

    loadInitialData();
  }, []);

  // --- Persistence: Save to LocalStorage ---
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('resume_builder_draft', JSON.stringify(draft));
    }
  }, [draft]);

  useEffect(() => {
    if (typeof window !== 'undefined' && selectedTemplateId !== null) {
      localStorage.setItem('resume_builder_template_id', selectedTemplateId.toString());
    }
  }, [selectedTemplateId]);

  const handleUpdateDraft = (updates: Partial<ResumeDraft>) => {
    setDraft(prev => ({ ...prev, ...updates }));
  };

  const currentIndex = sections.indexOf(activeSection);
  const nextSection = sections[currentIndex + 1];
  const prevSection = sections[currentIndex - 1];

  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStatus, setGenerationStatus] = useState<'pending' | 'processing' | 'ready' | 'failed'>('pending');
  const [savingStatus, setSavingStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [resumeId, setResumeId] = useState<number | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string[]>>({});

  const isInitialMount = React.useRef(true);
  const autoSaveModalShown = React.useRef(false);

  // --- Auto-Save Logic ---
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    // Only auto-save if user is logged in
    const user = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;

    if (!user || user === 'null' || user === 'undefined' || !token || token === 'null' || token === 'undefined') {
      if (!autoSaveModalShown.current) {
        setShowAuthModal(true);
        autoSaveModalShown.current = true;
      }
      return;
    }

    const timer = setTimeout(async () => {
      setSavingStatus('saving');
      try {
        const res = await fetch('/api/backend/resume/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...draft,
            template_id: selectedTemplateId,
            id: resumeId,
            auto_save: true
          }),
        });

        if (res.ok) {
          const data = await res.json();
          // Capture ID if this was a new resume created or switched
          if (data.id) {
            setResumeId(data.id);
            localStorage.setItem('resume_builder_id', data.id.toString());
          }
          setSavingStatus('saved');
          setValidationErrors({});
          setTimeout(() => setSavingStatus('idle'), 3000);
        } else {
          const errBody = await res.json().catch(() => ({}));
          // Use warn instead of error to prevent Next.js dev overlay from interrupting the user
          // 422 is expected if the user is mid-typing and hasn't filled all required fields yet.
          if (res.status === 422) {
            console.warn('[AutoSave] Validation pending (user typing):', errBody);
            if (errBody.errors) {
              setValidationErrors(errBody.errors);
            }
          } else {
            console.warn('[AutoSave] Failed with status:', res.status, errBody);
          }
          setSavingStatus('error');
          if (res.status === 403 && errBody.error) {
            toast.error(errBody.error, { id: 'autosave-error' });
          }
        }
      } catch (error) {
        console.warn('[AutoSave] Network error:', error);
        setSavingStatus('error');
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [draft, selectedTemplateId, resumeId]);

  const handleManualSave = async () => {
    const user = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;

    if (!user || user === 'null' || user === 'undefined' || !token || token === 'null' || token === 'undefined') {
      setShowAuthModal(true);
      return;
    }

    setSavingStatus('saving');
    try {
      const res = await fetch('/api/backend/resume/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...draft,
          template_id: selectedTemplateId,
          id: resumeId,
          auto_save: true
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.id) {
          setResumeId(data.id);
          localStorage.setItem('resume_builder_id', data.id.toString());
        }
        setSavingStatus('saved');
        setValidationErrors({});
        toast.success('Draft saved successfully!');
        setTimeout(() => setSavingStatus('idle'), 3000);
      } else {
        const errBody = await res.json().catch(() => ({}));
        setSavingStatus('error');
        if (res.status === 422 && errBody.errors) {
          setValidationErrors(errBody.errors);
          toast.error('Please fix the validation errors in your form.');
        } else {
          toast.error(errBody.error || 'Failed to save draft');
        }
      }
    } catch (error) {
      console.error('Manual save error:', error);
      setSavingStatus('error');
      toast.error('An error occurred while saving');
    }
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check auth
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
    if (!token || token === 'null') {
      setShowAuthModal(true);
      return;
    }

    // Check size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size exceeds the 5MB limit.');
      return;
    }

    // Check type
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'pdf' && ext !== 'docx') {
      toast.error('Only PDF and DOCX files are allowed.');
      return;
    }

    setIsParsing(true);
    const toastId = toast.loading('Parsing resume & matching skills...');

    try {
      const responseData = await candidateApi.parseResume(file);
      if (responseData && responseData.success && responseData.data) {
        const data = responseData.data;
        const mergedDraft: ResumeDraft = {
          full_name: data.full_name || '',
          email: data.email || '',
          phone: data.phone || '',
          location: data.location || '',
          website: data.website || '',
          job_title: data.job_title || '',
          summary: data.summary || '',
          experience: Array.isArray(data.experience) ? data.experience : [],
          education: Array.isArray(data.education) ? data.education : [],
          skills: Array.isArray(data.skills) ? data.skills : [],
          projects: Array.isArray(data.projects) ? data.projects : [],
          certifications: Array.isArray(data.certifications) ? data.certifications : [],
          languages: Array.isArray(data.languages) ? data.languages : [],
          references: Array.isArray(data.references) ? data.references : [],
          social_links: Array.isArray(data.social_links) ? data.social_links : [],
          hobbies: Array.isArray(data.hobbies) ? data.hobbies : [],
        };

        setDraft(mergedDraft);
        toast.success('Resume parsed and form pre-filled successfully!', { id: toastId });
      } else {
        throw new Error('Invalid response format');
      }
    } catch (err: any) {
      console.error('Parsing error:', err);
      toast.error(err.message || 'An error occurred during resume parsing.', { id: toastId });
    } finally {
      setIsParsing(false);
      e.target.value = '';
    }
  };

  const handleSaveAndExit = async () => {
    const user = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;

    if (!user || user === 'null' || user === 'undefined' || !token || token === 'null' || token === 'undefined') {
      setShowAuthModal(true);
      return;
    }

    setSavingStatus('saving');
    try {
      const res = await fetch('/api/backend/resume/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          ...draft,
          template_id: selectedTemplateId,
          id: resumeId,
          auto_save: false
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.id) {
          setResumeId(data.id);
          localStorage.setItem('resume_builder_id', data.id.toString());
        }
        setSavingStatus('saved');
        setValidationErrors({});
        toast.success('Resume saved successfully!');
        setTimeout(() => {
          setSavingStatus('idle');
          router.push('/candidate/resumes');
        }, 1000);
      } else {
        const errBody = await res.json().catch(() => ({}));
        setSavingStatus('error');
        if (res.status === 422 && errBody.errors) {
          setValidationErrors(errBody.errors);
          toast.error('Please fix the validation errors in your form.');
        } else {
          toast.error(errBody.error || 'Failed to save resume');
        }
      }
    } catch (error) {
      console.error('Save and exit error:', error);
      setSavingStatus('error');
      toast.error('An error occurred while saving');
    }
  };

  const handleDownload = async () => {
    const user = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;

    if (!user || user === 'null' || user === 'undefined' || !token || token === 'null' || token === 'undefined') {
      setShowAuthModal(true);
      return;
    }

    try {
      setIsGenerating(true);
      setGenerationStatus('pending');

      const res = await fetch('/api/backend/resume/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...draft,
          template_id: selectedTemplateId,
          id: resumeId
        }),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        if (res.status === 422 && errBody.errors) {
          setValidationErrors(errBody.errors);
          throw new Error('Please fix the validation errors before generating your resume.');
        }
        throw new Error(errBody.error || 'Failed to start PDF generation');
      }

      const data = await res.json();
      setResumeId(data.id);
      setValidationErrors({});

      // Start polling
      startPolling(data.id);
    } catch (error: any) {
      console.error('Download error:', error);
      setIsGenerating(false);
      toast.error(error.message || 'Failed to initiate PDF generation. Please try again.');
    }
  };

  const startPolling = (id: number) => {
    const pollInterval = setInterval(async () => {
      try {
        const res = await apiRequest(`/resume/${id}/status`);
        setGenerationStatus(res.status);

        if (res.status === 'ready') {
          clearInterval(pollInterval);
          toast.success('Your resume is ready!');
        } else if (res.status === 'failed') {
          clearInterval(pollInterval);
          toast.error('Generation failed. Please try again.');
        }
      } catch (error) {
        console.error('Polling error:', error);
        clearInterval(pollInterval);
        setGenerationStatus('failed');
      }
    }, 2000);
  };

  const handleFinalDownload = async () => {
    if (!resumeId) return;

    try {
      const response = await fetch(`/api/backend/resume/${resumeId}/download`);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Download failed');
      }

      // If okay, get the blob and download
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${draft.full_name.replace(/\s+/g, '_')}_Resume.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast.success('Resume downloaded successfully!');
      setIsGenerating(false);
    } catch (error: any) {
      console.error('Final download error:', error);
      toast.error(error.message || 'Failed to download PDF. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <ResumeHeader
        onDownload={handleDownload}
        onSave={handleManualSave}
        onSaveAndExit={handleSaveAndExit}
        savingStatus={savingStatus}
      />

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="hidden md:block">
          <ResumeStepper activeStep={activeStep} />
        </div>

        {/* Mobile Section Trigger */}
        <div className="lg:hidden sticky top-20 z-30 mb-6">
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="flex items-center justify-center gap-3 w-full py-4 bg-[#071275] text-white font-black uppercase tracking-widest text-[11px] rounded-2xl shadow-xl hover:scale-[0.98] transition-all"
          >
            <Sliders size={16} />
            <span>Resume Sections</span>
            <span className="bg-secondary text-white px-2 py-0.5 rounded-md text-[9px] font-black">
              {activeSection}
            </span>
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sidebar / Mobile Drawer */}
          <div className={`
            fixed inset-0 z-50 lg:sticky lg:top-48 lg:inset-auto lg:z-auto lg:col-span-2 shrink-0
            ${isSidebarOpen ? 'pointer-events-auto' : 'pointer-events-none lg:pointer-events-auto'}
          `}>
            {/* Overlay */}
            <div
              className={`absolute inset-0 bg-slate-900/40 backdrop-blur-sm lg:hidden transition-opacity duration-300 ${isSidebarOpen ? 'opacity-100' : 'opacity-0'}`}
              onClick={() => setIsSidebarOpen(false)}
            />

            {/* Drawer Content */}
            <div className={`
              relative w-[85%] max-w-[320px] h-full bg-white p-6 overflow-y-auto lg:p-0 lg:w-full lg:bg-transparent lg:overflow-visible transition-transform duration-300 lg:transform-none
              ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
            `}>
              {/* Mobile Header */}
              <div className="flex items-center justify-between mb-8 lg:hidden">
                <h2 className="text-lg font-black text-[#071275]">Sections</h2>
                <button
                  onClick={() => setIsSidebarOpen(false)}
                  className="p-2 rounded-xl bg-slate-50 text-slate-400"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="self-start pb-10 lg:pb-0">
                <ResumeSidebar
                  activeSection={activeSection}
                  onSectionChange={(section) => {
                    setActiveSection(section);
                    setIsSidebarOpen(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              </div>
            </div>
          </div>

          {/* Form Area */}
          <div className="lg:col-span-5 bg-white rounded-3xl p-6 md:p-8 shadow-premium border border-soft min-h-[600px]">
            {activeSection === 'Template' ? (
              <div>
                {/* Upload Existing Resume Card */}
                <div className="mb-8 p-6 bg-gradient-to-br from-blue-50/70 to-indigo-50/20 rounded-3xl border border-dashed border-blue-200 shadow-sm relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-blue-100/20 rounded-full blur-2xl -mr-8 -mt-8 pointer-events-none" />

                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center text-blue-600 shadow-md border border-blue-100 shrink-0">
                      <UploadCloud size={24} />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-base font-black text-[#071275]">Upload Existing Resume</h3>
                      <p className="text-slate-500 text-xs mt-1">
                        Upload your PDF or DOCX file to automatically pre-fill the builder fields.
                      </p>
                    </div>
                  </div>

                  <div className="mt-5">
                    {isParsing ? (
                      <div className="flex flex-col items-center justify-center py-4 space-y-3 bg-white/50 rounded-2xl border border-blue-100">
                        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                        <p className="text-xs font-black text-blue-600 uppercase tracking-widest animate-pulse">
                          Parsing resume & matching skills...
                        </p>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center h-24 border border-dashed border-slate-200 rounded-2xl cursor-pointer hover:border-blue-400 hover:bg-white/50 transition-all bg-white/30">
                        <div className="flex flex-col items-center justify-center pt-5 pb-6">
                          <UploadCloud className="w-6 h-6 text-slate-400 mb-1" />
                          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                            Select PDF or DOCX file
                          </p>
                          <p className="text-[9px] text-slate-400 mt-0.5">Max size: 5MB</p>
                        </div>
                        <input
                          type="file"
                          className="hidden"
                          accept=".pdf,.docx"
                          onChange={handleResumeUpload}
                        />
                      </label>
                    )}
                  </div>
                </div>

                <div className="mb-8">
                  <h2 className="text-xl font-black text-primary">Choose your design</h2>
                  <p className="text-slate-500 text-sm mt-1">Select a template to start building your professional resume</p>
                </div>
                <TemplateSelector
                  selectedId={selectedTemplateId}
                  onSelect={setSelectedTemplateId}
                />
                <button
                  onClick={() => setActiveSection('Personal Info')}
                  className="w-full mt-8 py-3 bg-[var(--primary)] text-white rounded-xl font-bold hover:scale-105 transition-all shadow-premium"
                >
                  Continue to Personal Info →
                </button>
              </div>
            ) : (
              <div className="flex flex-col h-full">
                <div className="flex-1">
                  <ResumeForm
                    section={activeSection}
                    draft={draft}
                    onUpdate={handleUpdateDraft}
                    errors={validationErrors}
                  />
                </div>

                <div className="mt-12 pt-8 border-t border-soft flex items-center justify-between">
                  {prevSection ? (
                    <button
                      onClick={() => {
                        setActiveSection(prevSection);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="px-6 py-3 text-sm font-bold text-slate-500 hover:text-slate-900 transition-colors"
                    >
                      ← Back
                    </button>
                  ) : <div />}

                  {nextSection ? (
                    <button
                      onClick={() => {
                        setActiveSection(nextSection);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="px-8 py-3 bg-[var(--primary)] text-white rounded-xl font-bold hover:scale-105 transition-all shadow-premium"
                    >
                      Continue to {nextSection} →
                    </button>
                  ) : (
                    <div className="flex flex-col gap-2">
                      <button
                        onClick={handleSaveAndExit}
                        className="px-6 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl font-bold hover:bg-slate-50 hover:scale-105 transition-all shadow-premium"
                      >
                        Save & Exit
                      </button>
                      <button
                        onClick={handleDownload}
                        className="px-8 py-2.5 bg-secondary text-white rounded-xl font-bold hover:scale-105 transition-all shadow-premium"
                      >
                        Finish & Download Resume
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Preview Area */}
          <div className="lg:col-span-5 sticky top-48">
            <ResumePreview
              draft={draft}
              templateId={selectedTemplateId}
            />
          </div>
        </div>
      </main>

      <GenerationProgress
        isOpen={isGenerating}
        onClose={() => setIsGenerating(false)}
        status={generationStatus}
        resumeId={resumeId}
        onDownload={handleFinalDownload}
      />

      {/* Auth Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-premium relative animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setShowAuthModal(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-full transition-colors"
            >
              <X size={20} />
            </button>

            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Authentication Required</h3>
              <p className="text-sm text-slate-500">
                You need to log in to save and download your professional resume.
              </p>
            </div>

            <div className="space-y-3">
              <button
                onClick={() => router.push('/login?redirect=/resume-builder')}
                className="w-full py-3.5 bg-[var(--primary)] text-white rounded-xl font-bold hover:shadow-lg hover:-translate-y-0.5 transition-all"
              >
                Log In
              </button>
              <button
                onClick={() => router.push('/register?redirect=/resume-builder')}
                className="w-full py-3.5 bg-slate-50 text-slate-700 rounded-xl font-bold hover:bg-slate-100 transition-colors"
              >
                Create Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

