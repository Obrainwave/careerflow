'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Save,
  Loader2,
  Lock,
  Upload,
  Image as ImageIcon,
  Globe,
  FileText,
  UploadCloud,
  Plus,
  Trash2,
  Briefcase,
  GraduationCap,
  Wrench,
  FolderGit2,
  Award,
  Languages as LanguagesIcon,
  Users,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Heart,
  Share2
} from 'lucide-react';
import toast from 'react-hot-toast';
import { authApi, candidateApi } from '@/lib/api';
import { calculateProfileCompleteness } from '@/lib/profileCompleteness';

export default function CandidateProfilePage() {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<'profile' | 'resume'>('profile');

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'resume' || (typeof window !== 'undefined' && window.location.hash === '#resume')) {
      setActiveTab('resume');
    }
  }, [searchParams]);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  // Personal Info Form State
  const [profileData, setProfileData] = useState({
    name: '',
    phone: '',
    website: '',
    location: '',
    avatar: '',
    email: ''
  });

  // Password state
  const [passwordData, setPasswordData] = useState({
    current_password: '',
    password: '',
    password_confirmation: ''
  });

  // Avatar Upload States
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>('');

  // Resume State
  const [resumeId, setResumeId] = useState<number | null>(null);
  const [templateId, setTemplateId] = useState<number>(1);
  const [savingResume, setSavingResume] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [resumeData, setResumeData] = useState({
    job_title: '',
    summary: '',
    experience: [] as any[],
    education: [] as any[],
    skills: [] as string[],
    projects: [] as any[],
    certifications: [] as any[],
    languages: [] as string[],
    references: [] as any[],
    social_links: [] as any[],
    hobbies: [] as string[],
  });

  // Input helpers for tags
  const [skillInput, setSkillInput] = useState('');
  const [languageInput, setLanguageInput] = useState('');
  const [hobbyInput, setHobbyInput] = useState('');

  // Accordion open/close state (section keys)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    summary: false,
    experience: false,
    education: false,
    skills: false,
    projects: false,
    certifications: false,
    languages: false,
    references: false,
    social_links: false,
    hobbies: false,
  });

  const toggleSection = (key: string) => {
    setOpenSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    loadCandidateData();
  }, []);

  const loadCandidateData = async () => {
    setLoading(true);
    try {
      // 1. Load user details from localStorage
      const savedUser = localStorage.getItem('user');
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        setProfileData({
          name: parsed.name || '',
          phone: parsed.phone || '',
          website: parsed.website || '',
          location: parsed.location || '',
          avatar: parsed.avatar || '',
          email: parsed.email || ''
        });
      }

      // 2. Load primary resume details
      const res = await candidateApi.getMyResumes();
      const list = res.data || res;
      if (Array.isArray(list) && list.length > 0) {
        const prim = list[0];
        setResumeId(prim.id);
        setTemplateId(prim.template_id || 1);
        setResumeData({
          job_title: prim.job_title || '',
          summary: prim.summary || '',
          experience: Array.isArray(prim.experience) ? prim.experience : [],
          education: Array.isArray(prim.education) ? prim.education : [],
          skills: Array.isArray(prim.skills) ? prim.skills : [],
          projects: Array.isArray(prim.projects) ? prim.projects : [],
          certifications: Array.isArray(prim.certifications) ? prim.certifications : [],
          languages: Array.isArray(prim.languages) ? prim.languages : [],
          references: Array.isArray(prim.references) ? prim.references : [],
          social_links: Array.isArray(prim.social_links) ? prim.social_links : [],
          hobbies: Array.isArray(prim.hobbies) ? prim.hobbies : [],
        });
      }
    } catch (err) {
      console.error('Failed to load candidate profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setProfileData(prev => ({ ...prev, [name]: value }));
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const dataPayload = new FormData();
      dataPayload.append('name', profileData.name);
      dataPayload.append('phone', profileData.phone || '');
      dataPayload.append('website', profileData.website || '');
      dataPayload.append('location', profileData.location || '');

      if (selectedFile) {
        dataPayload.append('avatar_file', selectedFile);
      }

      const res = await authApi.updateProfile(dataPayload);
      if (res && res.status === 'success') {
        toast.success('Personal profile details updated successfully!');
        const savedUser = localStorage.getItem('user');
        if (savedUser) {
          const parsed = JSON.parse(savedUser);
          const updated = { ...parsed, ...res.user };
          localStorage.setItem('user', JSON.stringify(updated));
          window.dispatchEvent(new Event('userUpdated'));
          setProfileData(prev => ({
            ...prev,
            website: res.user.website || prev.website,
            avatar: res.user.avatar || prev.avatar
          }));
        }
        setSelectedFile(null);
        setImagePreviewUrl('');
      } else {
        toast.error(res?.message || 'Failed to update profile.');
      }
    } catch (err: any) {
      toast.error(err.message || 'An error occurred while updating profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordData.password !== passwordData.password_confirmation) {
      toast.error('New password and confirmation do not match.');
      return;
    }
    setChangingPassword(true);
    try {
      const res = await authApi.changePassword(passwordData);
      if (res && res.status === 'success') {
        toast.success('Password changed successfully!');
        setPasswordData({ current_password: '', password: '', password_confirmation: '' });
      } else {
        toast.error(res?.message || 'Failed to change password.');
      }
    } catch (err: any) {
      toast.error(err.message || 'Validation failed. Ensure new password meets requirements.');
    } finally {
      setChangingPassword(false);
    }
  };

  // Resume File Upload & Import Handler (exact logic from resume builder)
  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size exceeds the 5MB limit.');
      return;
    }

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'pdf' && ext !== 'docx') {
      toast.error('Only PDF and DOCX files are allowed.');
      return;
    }

    setIsParsing(true);
    const toastId = toast.loading('Parsing resume file and matching skills...');

    try {
      const responseData = await candidateApi.parseResume(file);
      if (responseData && responseData.success && responseData.data) {
        const data = responseData.data;
        setResumeData({
          job_title: data.job_title || resumeData.job_title || '',
          summary: data.summary || resumeData.summary || '',
          experience: Array.isArray(data.experience) && data.experience.length > 0 ? data.experience : resumeData.experience,
          education: Array.isArray(data.education) && data.education.length > 0 ? data.education : resumeData.education,
          skills: Array.isArray(data.skills) && data.skills.length > 0 ? data.skills : resumeData.skills,
          projects: Array.isArray(data.projects) && data.projects.length > 0 ? data.projects : resumeData.projects,
          certifications: Array.isArray(data.certifications) && data.certifications.length > 0 ? data.certifications : resumeData.certifications,
          languages: Array.isArray(data.languages) && data.languages.length > 0 ? data.languages : resumeData.languages,
          references: Array.isArray(data.references) && data.references.length > 0 ? data.references : resumeData.references,
          social_links: Array.isArray(data.social_links) && data.social_links.length > 0 ? data.social_links : resumeData.social_links,
          hobbies: Array.isArray(data.hobbies) && data.hobbies.length > 0 ? data.hobbies : resumeData.hobbies,
        });
        toast.success('Resume imported and pre-filled successfully!', { id: toastId });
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

  const handleSaveResumeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingResume(true);
    try {
      const payload = {
        id: resumeId,
        template_id: templateId || 1,
        full_name: profileData.name,
        email: profileData.email,
        phone: profileData.phone,
        location: profileData.location,
        website: profileData.website,
        job_title: resumeData.job_title,
        summary: resumeData.summary,
        experience: resumeData.experience,
        education: resumeData.education,
        skills: resumeData.skills,
        projects: resumeData.projects,
        certifications: resumeData.certifications,
        languages: resumeData.languages,
        references: resumeData.references,
        social_links: resumeData.social_links,
        hobbies: resumeData.hobbies,
      };

      const res = await candidateApi.saveResume(payload);
      if (res) {
        toast.success('Resume details saved successfully!');
        if (res.id) setResumeId(res.id);
        window.dispatchEvent(new Event('resumeUpdated'));
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to save resume details');
    } finally {
      setSavingResume(false);
    }
  };

  // --- Helpers for Dynamic Lists ---
  // Work Experience
  const addExperience = () => setResumeData(p => ({ ...p, experience: [...p.experience, { company: '', role: '', from: '', to: '', description: '' }] }));
  const updateExperience = (idx: number, field: string, val: string) => setResumeData(p => { const u = [...p.experience]; u[idx] = { ...u[idx], [field]: val }; return { ...p, experience: u }; });
  const removeExperience = (idx: number) => setResumeData(p => ({ ...p, experience: p.experience.filter((_, i) => i !== idx) }));

  // Education
  const addEducation = () => setResumeData(p => ({ ...p, education: [...p.education, { institution: '', degree: '', from: '', to: '' }] }));
  const updateEducation = (idx: number, field: string, val: string) => setResumeData(p => { const u = [...p.education]; u[idx] = { ...u[idx], [field]: val }; return { ...p, education: u }; });
  const removeEducation = (idx: number) => setResumeData(p => ({ ...p, education: p.education.filter((_, i) => i !== idx) }));

  // Projects
  const addProject = () => setResumeData(p => ({ ...p, projects: [...p.projects, { name: '', link: '', description: '' }] }));
  const updateProject = (idx: number, field: string, val: string) => setResumeData(p => { const u = [...p.projects]; u[idx] = { ...u[idx], [field]: val }; return { ...p, projects: u }; });
  const removeProject = (idx: number) => setResumeData(p => ({ ...p, projects: p.projects.filter((_, i) => i !== idx) }));

  // Certifications
  const addCertification = () => setResumeData(p => ({ ...p, certifications: [...p.certifications, { name: '', issuer: '', date: '' }] }));
  const updateCertification = (idx: number, field: string, val: string) => setResumeData(p => { const u = [...p.certifications]; u[idx] = { ...u[idx], [field]: val }; return { ...p, certifications: u }; });
  const removeCertification = (idx: number) => setResumeData(p => ({ ...p, certifications: p.certifications.filter((_, i) => i !== idx) }));

  // References
  const addReference = () => setResumeData(p => ({ ...p, references: [...p.references, { name: '', phone: '' }] }));
  const updateReference = (idx: number, field: string, val: string) => setResumeData(p => { const u = [...p.references]; u[idx] = { ...u[idx], [field]: val }; return { ...p, references: u }; });
  const removeReference = (idx: number) => setResumeData(p => ({ ...p, references: p.references.filter((_, i) => i !== idx) }));

  // Social Links
  const addSocialLink = () => setResumeData(p => ({ ...p, social_links: [...p.social_links, { platform: '', url: '' }] }));
  const updateSocialLink = (idx: number, field: string, val: string) => setResumeData(p => { const u = [...p.social_links]; u[idx] = { ...u[idx], [field]: val }; return { ...p, social_links: u }; });
  const removeSocialLink = (idx: number) => setResumeData(p => ({ ...p, social_links: p.social_links.filter((_, i) => i !== idx) }));

  // Tag helper functions (Skills, Languages, Hobbies)
  const addTagItem = (key: 'skills' | 'languages' | 'hobbies', inputVal: string, clearFn: () => void) => {
    if (!inputVal.trim()) return;
    const items = inputVal.split(',').map(s => s.trim()).filter(s => s.length > 0);
    setResumeData(prev => ({
      ...prev,
      [key]: Array.from(new Set([...(prev[key] || []), ...items]))
    }));
    clearFn();
  };

  const removeTagItem = (key: 'skills' | 'languages' | 'hobbies', item: string) => {
    setResumeData(prev => ({
      ...prev,
      [key]: (prev[key] || []).filter(s => s !== item)
    }));
  };

  if (loading) {
    return (
      <div className="py-24 text-center">
        <Loader2 className="animate-spin text-secondary mx-auto mb-3" size={32} />
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Loading details...</p>
      </div>
    );
  }

  const completionPct = calculateProfileCompleteness(profileData, resumeData);

  const activeAvatarPreview = imagePreviewUrl || (profileData.avatar ? (profileData.avatar.startsWith('/') ? `http://localhost:8300${profileData.avatar}` : profileData.avatar) : '');

  return (
    <div className="max-w-4xl mx-auto space-y-4 animate-in fade-in duration-300 pb-20">
      {/* Header */}
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-primary tracking-tight">Candidate Account & Profile</h1>
          <p className="text-slate-500 font-medium mt-1 text-xs md:text-sm">Manage your account credentials and update your resume sections to increase your profile completion score.</p>
        </div>

        {/* Profile Completeness Score Card */}
        <div className="bg-gradient-to-r from-secondary via-primary to-accent rounded-3xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-10 -translate-y-10 w-64 h-64 bg-secondary/20 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-lg">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 bg-green-100 text-green-500 border border-secondary/30 rounded-full text-[10px] font-black uppercase tracking-wider">
                  Live Status Score
                </span>
                {completionPct >= 80 && (
                  <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full text-[10px] font-black uppercase tracking-wider">
                    High Match Ready
                  </span>
                )}
              </div>
              <h3 className="text-xl md:text-2xl font-black text-white tracking-tight">
                Profile Completeness: <span className={`${completionPct >= 80 ? 'text-green-500' : `${completionPct < 80 && completionPct >= 40 ? 'text-orange-400' : 'text-red-500'}`}`}>{completionPct}%</span>
              </h3>
              <p className="text-slate-300 text-xs md:text-sm leading-relaxed">
                {completionPct === 100
                  ? 'Awesome job! Your profile and resume are 100% complete. Employers can easily discover your credentials.'
                  : 'Complete all account and resume sections below to boost your application visibility and match rate with employers!'}
              </p>
            </div>

            {/* Progress Circle / Bar representation */}
            <div className="w-full md:w-56 shrink-0 bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10 space-y-2">
              <div className="flex justify-between items-center text-xs font-bold text-slate-100">
                <span>Score Progress</span>
                <span className="font-black text-white">{completionPct} / 100</span>
              </div>
              <div className="w-full h-3 bg-white/20 rounded-full overflow-hidden p-0.5">
                <div
                  className="h-full bg-gradient-to-r from-red-300 via-orange-400 to-green-600 rounded-full transition-all duration-700 shadow-sm"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Tab Selector Buttons */}
        <div className="flex items-center gap-2 p-1 rounded-2xl shrink-0 self-start md:self-auto">
          <button
            onClick={() => setActiveTab('profile')}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'profile' ? 'bg-white text-primary shadow-md' : 'bg-slate-100 text-slate-600 hover:text-slate-900'}`}
          >
            <User size={18} />
            Profile <span className='md:block hidden'>Details</span>
          </button>
          <button
            onClick={() => setActiveTab('resume')}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'resume' ? 'bg-white text-primary shadow-md' : 'bg-slate-100 text-slate-600 hover:text-slate-900'}`}
          >
            <FileText size={18} />
            Resume <span className='md:block hidden'>Data</span>
          </button>
        </div>
      </div>

      {/* TAB 1: PROFILE DETAILS */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <form onSubmit={handleProfileSubmit} className="bg-white rounded-3xl border border-slate-100 p-6 md:p-8 space-y-6 shadow-sm">
              <h3 className="text-md font-black text-primary border-b border-slate-100 pb-3 flex items-center gap-2">
                <User className="text-secondary" size={18} />
                Personal Information
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                    <input
                      type="text"
                      name="name"
                      value={profileData.name}
                      onChange={handleProfileChange}
                      required
                      placeholder="e.g. John Doe"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-primary focus:outline-none focus:ring-1 focus:ring-secondary transition-all bg-slate-50/50"
                    />
                  </div>
                </div>

                <div className="space-y-1.5 opacity-60">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Email Address (Read-only)</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                    <input
                      type="email"
                      value={profileData.email}
                      disabled
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-primary bg-slate-100 cursor-not-allowed"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Phone Number</label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                    <input
                      type="text"
                      name="phone"
                      value={profileData.phone}
                      onChange={handleProfileChange}
                      placeholder="e.g. +234 803 123 4567"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-primary focus:outline-none focus:ring-1 focus:ring-secondary transition-all bg-slate-50/50"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Personal Website / Portfolio</label>
                  <div className="relative">
                    <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                    <input
                      type="url"
                      name="website"
                      value={profileData.website}
                      onChange={handleProfileChange}
                      placeholder="e.g. https://myportfolio.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-primary focus:outline-none focus:ring-1 focus:ring-secondary transition-all bg-slate-50/50"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Location Address</label>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                  <input
                    type="text"
                    name="location"
                    value={profileData.location}
                    onChange={handleProfileChange}
                    placeholder="e.g. Victoria Island, Lagos"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-primary focus:outline-none focus:ring-1 focus:ring-secondary transition-all bg-slate-50/50"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-100">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Profile Avatar Photo</label>
                <div className="flex flex-col md:flex-row gap-5 items-start">
                  <div className="w-20 h-20 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-center overflow-hidden shrink-0 shadow-sm relative">
                    {activeAvatarPreview ? (
                      <img
                        src={activeAvatarPreview}
                        alt="Profile Avatar"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://placehold.co/150?text=Avatar';
                        }}
                      />
                    ) : (
                      <ImageIcon className="text-slate-300" size={24} />
                    )}
                  </div>

                  <div className="space-y-3 flex-1 w-full">
                    <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-slate-200 rounded-2xl cursor-pointer bg-slate-50 hover:bg-slate-100 transition-all">
                      <div className="flex flex-col items-center justify-center pt-3 pb-3 text-center px-4">
                        <Upload className="w-5 h-5 mb-2.5 text-slate-400" />
                        <p className="text-xs font-bold text-slate-500">
                          {selectedFile ? <span className="text-secondary">{selectedFile.name}</span> : <span>Click to upload profile photo</span>}
                        </p>
                        <p className="text-[9px] font-semibold text-slate-400 mt-1">PNG, JPG or JPEG (Max 2MB)</p>
                      </div>
                      <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-3 border-t border-slate-100">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-6 py-3 bg-secondary text-white rounded-xl font-black text-xs uppercase tracking-widest hover:scale-105 active:scale-95 transition-all flex items-center gap-2 shadow-lg shadow-secondary/15 disabled:opacity-50"
                >
                  {savingProfile ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                  Save Profile <span className='md:block hidden'>Details</span>
                </button>
              </div>
            </form>
          </div>

          <div>
            <form onSubmit={handlePasswordSubmit} className="bg-white rounded-3xl border border-slate-100 p-6 md:p-8 space-y-6 shadow-sm">
              <h3 className="text-md font-black text-primary border-b border-slate-100 pb-3 flex items-center gap-2">
                <Lock className="text-secondary" size={18} />
                Change Password
              </h3>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Current Password</label>
                  <input
                    type="password"
                    name="current_password"
                    value={passwordData.current_password}
                    onChange={handlePasswordChange}
                    required
                    placeholder="Enter current password..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-primary focus:outline-none focus:ring-1 focus:ring-secondary transition-all bg-slate-50/50"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">New Password</label>
                  <input
                    type="password"
                    name="password"
                    value={passwordData.password}
                    onChange={handlePasswordChange}
                    required
                    placeholder="Enter new password..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-primary focus:outline-none focus:ring-1 focus:ring-secondary transition-all bg-slate-50/50"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Confirm Password</label>
                  <input
                    type="password"
                    name="password_confirmation"
                    value={passwordData.password_confirmation}
                    onChange={handlePasswordChange}
                    required
                    placeholder="Confirm new password..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-primary focus:outline-none focus:ring-1 focus:ring-secondary transition-all bg-slate-50/50"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-3 border-t border-slate-100">
                <button
                  type="submit"
                  disabled={changingPassword}
                  className="w-full py-3 bg-primary text-white rounded-xl font-black text-xs uppercase tracking-widest hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-2 shadow-lg shadow-primary/10 disabled:opacity-50"
                >
                  {changingPassword ? <Loader2 className="animate-spin" size={16} /> : <Lock size={16} />}
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAB 2: RESUME DETAILS (ACCORDION LAYOUT COVERING ALL 10 SECTIONS) */}
      {activeTab === 'resume' && (
        <form onSubmit={handleSaveResumeSubmit} className="space-y-3">
          {/* File Import Box */}
          <div className="bg-gradient-to-br from-blue-50/80 via-indigo-50/30 to-purple-50/50 rounded-3xl border border-blue-100 p-6 md:p-8 space-y-4 shadow-sm">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h3 className="text-md font-black text-primary flex items-center gap-2">
                  <UploadCloud className="text-secondary" size={20} />
                  Import Data from Existing Resume
                </h3>
                <p className="text-[11px] md:text-xs font-bold text-slate-500 mt-1">
                  Upload your PDF or DOCX file to automatically extract and pre-fill all 10 resume sections!
                </p>
              </div>
              <button
                type="submit"
                disabled={savingResume}
                className="px-6 py-3 bg-secondary text-white rounded-xl font-black text-xs uppercase tracking-widest hover:scale-105 active:scale-95 transition-all flex items-center gap-2 shadow-lg shadow-secondary/15 disabled:opacity-50 self-end md:self-auto"
              >
                {savingResume ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                Save Resume <span className='md:block hidden'>Data</span>
              </button>
            </div>

            {isParsing ? (
              <div className="flex flex-col items-center justify-center py-6 space-y-3 bg-white/80 rounded-2xl border border-blue-100 shadow-sm">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                <p className="text-xs font-black text-blue-600 uppercase tracking-widest animate-pulse">
                  Parsing resume file & pre-filling sections...
                </p>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center h-24 border-2 border-dashed border-blue-200 rounded-2xl cursor-pointer hover:border-blue-500 hover:bg-white/80 transition-all bg-white/60">
                <div className="flex flex-col items-center justify-center pt-3 pb-3 text-center">
                  <UploadCloud className="w-6 h-6 text-secondary mb-1" />
                  <p className="text-[8px] md:text-xs font-black uppercase tracking-widest text-slate-700">
                    Select PDF or DOCX file to import
                  </p>
                  <p className="text-[9px] text-slate-400 font-bold mt-0.5">Max file size: 5MB</p>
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

          {/* ACCORDION 1: JOB TITLE & SUMMARY */}
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm transition-all">
            <button
              type="button"
              onClick={() => toggleSection('summary')}
              className="w-full px-6 py-5 flex items-center justify-between bg-white hover:bg-slate-50/80 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <User size={20} />
                </div>
                <div className="text-left">
                  <h4 className="font-black text-primary text-sm md:text-base">Job Title & Summary</h4>
                  <p className="text-xs text-slate-400 font-medium">Headline and personal statement</p>
                </div>
              </div>
              {openSections.summary ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
            </button>

            {openSections.summary && (
              <div className="px-6 pb-6 pt-2 border-t border-slate-50 space-y-4 animate-in fade-in duration-200">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">Target Job Title *</label>
                  <input
                    type="text"
                    placeholder="e.g. Senior Full-Stack Software Engineer"
                    value={resumeData.job_title}
                    onChange={(e) => setResumeData({ ...resumeData, job_title: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:border-secondary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">Professional Summary</label>
                  <textarea
                    rows={4}
                    placeholder="A short summary of your background, career achievements, and aspirations..."
                    value={resumeData.summary}
                    onChange={(e) => setResumeData({ ...resumeData, summary: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:border-secondary"
                  />
                </div>
              </div>
            )}
          </div>

          {/* ACCORDION 2: WORK EXPERIENCE */}
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm transition-all">
            <button
              type="button"
              onClick={() => toggleSection('experience')}
              className="w-full px-6 py-5 flex items-center justify-between bg-white hover:bg-slate-50/80 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                  <Briefcase size={20} />
                </div>
                <div className="text-left">
                  <h4 className="font-black text-primary text-sm md:text-base">Work Experience</h4>
                  <p className="text-xs text-slate-400 font-medium">{resumeData.experience.length} roles recorded</p>
                </div>
              </div>
              {openSections.experience ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
            </button>

            {openSections.experience && (
              <div className="px-6 pb-6 pt-2 border-t border-slate-50 space-y-4 animate-in fade-in duration-200">
                <div className="flex justify-end">
                  <button type="button" onClick={addExperience} className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1">
                    <Plus size={14} /> Add Role
                  </button>
                </div>

                {resumeData.experience.map((exp, idx) => (
                  <div key={idx} className="p-5 rounded-2xl bg-slate-50/60 border border-slate-200 space-y-3 relative">
                    <button type="button" onClick={() => removeExperience(idx)} className="absolute top-4 right-4 text-slate-400 hover:text-red-500">
                      <Trash2 size={16} />
                    </button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Company</label>
                        <input type="text" placeholder="e.g. Acme Corp" value={exp.company || ''} onChange={(e) => updateExperience(idx, 'company', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Role / Title</label>
                        <input type="text" placeholder="e.g. Senior Developer" value={exp.role || ''} onChange={(e) => updateExperience(idx, 'role', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">From</label>
                        <input type="text" placeholder="e.g. Jan 2021" value={exp.from || ''} onChange={(e) => updateExperience(idx, 'from', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">To</label>
                        <input type="text" placeholder="e.g. Present" value={exp.to || ''} onChange={(e) => updateExperience(idx, 'to', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Description & Key Achievements</label>
                      <textarea rows={2} placeholder="Summary of responsibilities..." value={exp.description || ''} onChange={(e) => updateExperience(idx, 'description', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800" />
                    </div>
                  </div>
                ))}
                {resumeData.experience.length === 0 && <p className="text-xs text-slate-400 font-bold text-center py-4">No experience items added.</p>}
              </div>
            )}
          </div>

          {/* ACCORDION 3: EDUCATION */}
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm transition-all">
            <button
              type="button"
              onClick={() => toggleSection('education')}
              className="w-full px-6 py-5 flex items-center justify-between bg-white hover:bg-slate-50/80 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
                  <GraduationCap size={20} />
                </div>
                <div className="text-left">
                  <h4 className="font-black text-primary text-sm md:text-base">Education</h4>
                  <p className="text-xs text-slate-400 font-medium">{resumeData.education.length} academic degrees recorded</p>
                </div>
              </div>
              {openSections.education ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
            </button>

            {openSections.education && (
              <div className="px-6 pb-6 pt-2 border-t border-slate-50 space-y-4 animate-in fade-in duration-200">
                <div className="flex justify-end">
                  <button type="button" onClick={addEducation} className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1">
                    <Plus size={14} /> Add Education
                  </button>
                </div>

                {resumeData.education.map((edu, idx) => (
                  <div key={idx} className="p-5 rounded-2xl bg-slate-50/60 border border-slate-200 space-y-3 relative">
                    <button type="button" onClick={() => removeEducation(idx)} className="absolute top-4 right-4 text-slate-400 hover:text-red-500">
                      <Trash2 size={16} />
                    </button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Institution</label>
                        <input type="text" placeholder="e.g. University of Lagos" value={edu.institution || ''} onChange={(e) => updateEducation(idx, 'institution', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Degree / Qualification</label>
                        <input type="text" placeholder="e.g. B.Sc. Computer Science" value={edu.degree || ''} onChange={(e) => updateEducation(idx, 'degree', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800" />
                      </div>
                    </div>
                  </div>
                ))}
                {resumeData.education.length === 0 && <p className="text-xs text-slate-400 font-bold text-center py-4">No education items added.</p>}
              </div>
            )}
          </div>

          {/* ACCORDION 4: SKILLS & TECHNOLOGIES */}
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm transition-all">
            <button
              type="button"
              onClick={() => toggleSection('skills')}
              className="w-full px-6 py-5 flex items-center justify-between bg-white hover:bg-slate-50/80 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <Wrench size={20} />
                </div>
                <div className="text-left">
                  <h4 className="font-black text-primary text-sm md:text-base">Skills</h4>
                  <p className="text-xs text-slate-400 font-medium">{resumeData.skills.length} competencies listed</p>
                </div>
              </div>
              {openSections.skills ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
            </button>

            {openSections.skills && (
              <div className="px-6 pb-6 pt-2 border-t border-slate-50 space-y-4 animate-in fade-in duration-200">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Add skills separated by commas (e.g. React, TypeScript, Node.js)"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTagItem('skills', skillInput, () => setSkillInput('')); } }}
                    className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:border-secondary"
                  />
                  <button type="button" onClick={() => addTagItem('skills', skillInput, () => setSkillInput(''))} className="px-5 py-2.5 bg-secondary text-white rounded-xl text-xs font-bold uppercase tracking-wider">
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  {resumeData.skills.map((sk, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                      {sk}
                      <button type="button" onClick={() => removeTagItem('skills', sk)} className="hover:text-red-500">×</button>
                    </span>
                  ))}
                  {resumeData.skills.length === 0 && <p className="text-xs text-slate-400 font-bold">No skills added yet.</p>}
                </div>
              </div>
            )}
          </div>

          {/* ACCORDION 5: PROJECTS */}
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm transition-all">
            <button
              type="button"
              onClick={() => toggleSection('projects')}
              className="w-full px-6 py-5 flex items-center justify-between bg-white hover:bg-slate-50/80 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                  <FolderGit2 size={20} />
                </div>
                <div className="text-left">
                  <h4 className="font-black text-primary text-sm md:text-base">Projects</h4>
                  <p className="text-xs text-slate-400 font-medium">{resumeData.projects.length} portfolio projects</p>
                </div>
              </div>
              {openSections.projects ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
            </button>

            {openSections.projects && (
              <div className="px-6 pb-6 pt-2 border-t border-slate-50 space-y-4 animate-in fade-in duration-200">
                <div className="flex justify-end">
                  <button type="button" onClick={addProject} className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1">
                    <Plus size={14} /> Add Project
                  </button>
                </div>

                {resumeData.projects.map((proj, idx) => (
                  <div key={idx} className="p-5 rounded-2xl bg-slate-50/60 border border-slate-200 space-y-3 relative">
                    <button type="button" onClick={() => removeProject(idx)} className="absolute top-4 right-4 text-slate-400 hover:text-red-500">
                      <Trash2 size={16} />
                    </button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Project Name</label>
                        <input type="text" placeholder="e.g. CareerFlow Web Platform" value={proj.name || ''} onChange={(e) => updateProject(idx, 'name', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Project Link / URL</label>
                        <input type="url" placeholder="e.g. https://github.com/myproject" value={proj.link || ''} onChange={(e) => updateProject(idx, 'link', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Description</label>
                      <textarea rows={2} placeholder="Project summary and tools used..." value={proj.description || ''} onChange={(e) => updateProject(idx, 'description', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800" />
                    </div>
                  </div>
                ))}
                {resumeData.projects.length === 0 && <p className="text-xs text-slate-400 font-bold text-center py-4">No projects added.</p>}
              </div>
            )}
          </div>

          {/* ACCORDION 6: CERTIFICATIONS */}
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm transition-all">
            <button
              type="button"
              onClick={() => toggleSection('certifications')}
              className="w-full px-6 py-5 flex items-center justify-between bg-white hover:bg-slate-50/80 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
                  <Award size={20} />
                </div>
                <div className="text-left">
                  <h4 className="font-black text-primary text-sm md:text-base">Certifications</h4>
                  <p className="text-xs text-slate-400 font-medium">{resumeData.certifications.length} credentials earned</p>
                </div>
              </div>
              {openSections.certifications ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
            </button>

            {openSections.certifications && (
              <div className="px-6 pb-6 pt-2 border-t border-slate-50 space-y-4 animate-in fade-in duration-200">
                <div className="flex justify-end">
                  <button type="button" onClick={addCertification} className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1">
                    <Plus size={14} /> Add Certification
                  </button>
                </div>

                {resumeData.certifications.map((cert, idx) => (
                  <div key={idx} className="p-5 rounded-2xl bg-slate-50/60 border border-slate-200 space-y-3 relative">
                    <button type="button" onClick={() => removeCertification(idx)} className="absolute top-4 right-4 text-slate-400 hover:text-red-500">
                      <Trash2 size={16} />
                    </button>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Certification Name</label>
                        <input type="text" placeholder="e.g. AWS Solutions Architect" value={cert.name || ''} onChange={(e) => updateCertification(idx, 'name', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Issuing Authority</label>
                        <input type="text" placeholder="e.g. Amazon Web Services" value={cert.issuer || ''} onChange={(e) => updateCertification(idx, 'issuer', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Issue Date</label>
                        <input type="text" placeholder="e.g. Nov 2023" value={cert.date || ''} onChange={(e) => updateCertification(idx, 'date', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800" />
                      </div>
                    </div>
                  </div>
                ))}
                {resumeData.certifications.length === 0 && <p className="text-xs text-slate-400 font-bold text-center py-4">No certifications added.</p>}
              </div>
            )}
          </div>

          {/* ACCORDION 7: LANGUAGES */}
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm transition-all">
            <button
              type="button"
              onClick={() => toggleSection('languages')}
              className="w-full px-6 py-5 flex items-center justify-between bg-white hover:bg-slate-50/80 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
                  <LanguagesIcon size={20} />
                </div>
                <div className="text-left">
                  <h4 className="font-black text-primary text-sm md:text-base">Languages</h4>
                  <p className="text-xs text-slate-400 font-medium">{resumeData.languages.length} languages listed</p>
                </div>
              </div>
              {openSections.languages ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
            </button>

            {openSections.languages && (
              <div className="px-6 pb-6 pt-2 border-t border-slate-50 space-y-4 animate-in fade-in duration-200">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Add languages (e.g. English, French, Spanish)"
                    value={languageInput}
                    onChange={(e) => setLanguageInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTagItem('languages', languageInput, () => setLanguageInput('')); } }}
                    className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:border-secondary"
                  />
                  <button type="button" onClick={() => addTagItem('languages', languageInput, () => setLanguageInput(''))} className="px-5 py-2.5 bg-secondary text-white rounded-xl text-xs font-bold uppercase tracking-wider">
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  {resumeData.languages.map((lang, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-50 text-sky-700 border border-sky-100">
                      {lang}
                      <button type="button" onClick={() => removeTagItem('languages', lang)} className="hover:text-red-500">×</button>
                    </span>
                  ))}
                  {resumeData.languages.length === 0 && <p className="text-xs text-slate-400 font-bold">No languages added yet.</p>}
                </div>
              </div>
            )}
          </div>

          {/* ACCORDION 8: REFERENCES */}
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm transition-all">
            <button
              type="button"
              onClick={() => toggleSection('references')}
              className="w-full px-6 py-5 flex items-center justify-between bg-white hover:bg-slate-50/80 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
                  <Users size={20} />
                </div>
                <div className="text-left">
                  <h4 className="font-black text-primary text-sm md:text-base">References</h4>
                  <p className="text-xs text-slate-400 font-medium">{resumeData.references.length} professional references</p>
                </div>
              </div>
              {openSections.references ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
            </button>

            {openSections.references && (
              <div className="px-6 pb-6 pt-2 border-t border-slate-50 space-y-4 animate-in fade-in duration-200">
                <div className="flex justify-end">
                  <button type="button" onClick={addReference} className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1">
                    <Plus size={14} /> Add Reference
                  </button>
                </div>

                {resumeData.references.map((ref, idx) => (
                  <div key={idx} className="p-5 rounded-2xl bg-slate-50/60 border border-slate-200 space-y-3 relative">
                    <button type="button" onClick={() => removeReference(idx)} className="absolute top-4 right-4 text-slate-400 hover:text-red-500">
                      <Trash2 size={16} />
                    </button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Reference Name</label>
                        <input type="text" placeholder="e.g. Dr. Jane Smith" value={ref.name || ''} onChange={(e) => updateReference(idx, 'name', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Contact Phone</label>
                        <input type="text" placeholder="e.g. +1 555 123 4567" value={ref.phone || ''} onChange={(e) => updateReference(idx, 'phone', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800" />
                      </div>
                    </div>
                  </div>
                ))}
                {resumeData.references.length === 0 && <p className="text-xs text-slate-400 font-bold text-center py-4">No references added.</p>}
              </div>
            )}
          </div>

          {/* ACCORDION 9: SOCIAL LINKS */}
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm transition-all">
            <button
              type="button"
              onClick={() => toggleSection('social_links')}
              className="w-full px-6 py-5 flex items-center justify-between bg-white hover:bg-slate-50/80 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center font-bold">
                  <Share2 size={20} />
                </div>
                <div className="text-left">
                  <h4 className="font-black text-primary text-sm md:text-base">Social Links</h4>
                  <p className="text-xs text-slate-400 font-medium">{resumeData.social_links.length} profiles linked</p>
                </div>
              </div>
              {openSections.social_links ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
            </button>

            {openSections.social_links && (
              <div className="px-6 pb-6 pt-2 border-t border-slate-50 space-y-4 animate-in fade-in duration-200">
                <div className="flex justify-end">
                  <button type="button" onClick={addSocialLink} className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1">
                    <Plus size={14} /> Add Link
                  </button>
                </div>

                {resumeData.social_links.map((soc, idx) => (
                  <div key={idx} className="p-5 rounded-2xl bg-slate-50/60 border border-slate-200 space-y-3 relative">
                    <button type="button" onClick={() => removeSocialLink(idx)} className="absolute top-4 right-4 text-slate-400 hover:text-red-500">
                      <Trash2 size={16} />
                    </button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Platform</label>
                        <input type="text" placeholder="e.g. LinkedIn, GitHub" value={soc.platform || ''} onChange={(e) => updateSocialLink(idx, 'platform', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">URL</label>
                        <input type="url" placeholder="e.g. https://linkedin.com/in/username" value={soc.url || ''} onChange={(e) => updateSocialLink(idx, 'url', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800" />
                      </div>
                    </div>
                  </div>
                ))}
                {resumeData.social_links.length === 0 && <p className="text-xs text-slate-400 font-bold text-center py-4">No social links added.</p>}
              </div>
            )}
          </div>

          {/* ACCORDION 10: HOBBIES & INTERESTS */}
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm transition-all">
            <button
              type="button"
              onClick={() => toggleSection('hobbies')}
              className="w-full px-6 py-5 flex items-center justify-between bg-white hover:bg-slate-50/80 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-pink-50 text-pink-600 flex items-center justify-center font-bold">
                  <Heart size={20} />
                </div>
                <div className="text-left">
                  <h4 className="font-black text-primary text-sm md:text-base">Hobbies & Interests</h4>
                  <p className="text-xs text-slate-400 font-medium">{resumeData.hobbies.length} personal interests</p>
                </div>
              </div>
              {openSections.hobbies ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
            </button>

            {openSections.hobbies && (
              <div className="px-6 pb-6 pt-2 border-t border-slate-50 space-y-4 animate-in fade-in duration-200">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Add hobbies separated by commas (e.g. Chess, Photography, Traveling)"
                    value={hobbyInput}
                    onChange={(e) => setHobbyInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTagItem('hobbies', hobbyInput, () => setHobbyInput('')); } }}
                    className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:border-secondary"
                  />
                  <button type="button" onClick={() => addTagItem('hobbies', hobbyInput, () => setHobbyInput(''))} className="px-5 py-2.5 bg-secondary text-white rounded-xl text-xs font-bold uppercase tracking-wider">
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  {resumeData.hobbies.map((hob, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-pink-50 text-pink-700 border border-pink-100">
                      {hob}
                      <button type="button" onClick={() => removeTagItem('hobbies', hob)} className="hover:text-red-500">×</button>
                    </span>
                  ))}
                  {resumeData.hobbies.length === 0 && <p className="text-xs text-slate-400 font-bold">No hobbies added yet.</p>}
                </div>
              </div>
            )}
          </div>

          {/* Sticky Bottom Save Bar */}
          <div className="sticky bottom-16 md:bottom-6 z-30 bg-white/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200 shadow-xl flex items-center justify-between gap-4">
            <p className="text-xs font-bold text-slate-500 hidden md:block">Make sure to save your changes to update your profile completeness score!</p>
            <button
              type="submit"
              disabled={savingResume}
              className="w-full md:w-auto px-8 py-3 bg-secondary text-white rounded-xl font-black text-xs uppercase tracking-widest hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-2 shadow-lg shadow-secondary/20 disabled:opacity-50"
            >
              {savingResume ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
              Save All
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
