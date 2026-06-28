'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Users,
  Search,
  MessageSquare,
  MapPin,
  GraduationCap,
  Briefcase,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  Eye,
  X,
  Mail,
  Phone,
  Globe,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Bot
} from 'lucide-react';
import { employerApi, authApi } from '@/lib/api';
import { getImageUrl } from '@/lib/util';
import ChatDrawer from '@/app/components/ChatDrawer';
import { useUpgradeModal } from '@/components/employer/UpgradeModalContext';
import { useFeatureGuard } from '@/lib/hooks/useFeatureGuard';
import toast from 'react-hot-toast';

interface CandidateFollower {
  id: number;
  name: string;
  email: string;
  phone?: string;
  location?: string;
  avatar?: string;
  about?: string;
  website?: string;
  followed_at?: string;
  profile_completion_score: number;
  job_title?: string;
  summary?: string;
  skills: any[];
  education: any[];
  has_resume: boolean;
  resume_id?: number;
  company_job_id?: number;
  company_job_title?: string;
}

export default function CompanyFollowersPage() {
  const router = useRouter();
  const [followers, setFollowers] = useState<CandidateFollower[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalFollowers, setTotalFollowers] = useState(0);

  // Modal & Chat State
  const [selectedCandidate, setSelectedCandidate] = useState<CandidateFollower | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [activeChatCandidate, setActiveChatCandidate] = useState<CandidateFollower | null>(null);

  // AI Scoring & Subscription Quotas State
  const [subscription, setSubscription] = useState<any>(null);
  const [listedJobs, setListedJobs] = useState<any[]>([]);
  const [isScoringConfigOpen, setIsScoringConfigOpen] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<number | ''>('');
  const [supplementaryPrompt, setSupplementaryPrompt] = useState('');
  const [scoringLoading, setScoringLoading] = useState(false);
  const [aiEvaluation, setAiEvaluation] = useState<any>(null);
  const { showUpgradeModal } = useUpgradeModal();
  const { requireFeature, requireLimit } = useFeatureGuard();

  useEffect(() => {
    authApi.me().then((user) => {
      if (user) setCurrentUser(user);
    });
    employerApi.getSubscription().then((sub) => {
      setSubscription(sub);
    }).catch(() => { });
  }, []);

  const handleOpenCandidateModal = (candidate: CandidateFollower) => {
    setAiEvaluation(null);
    setSelectedCandidate(candidate);
  };

  const handleCloseCandidateModal = () => {
    setAiEvaluation(null);
    setSelectedCandidate(null);
    setIsScoringConfigOpen(false);
  };

  const handleOpenAiScoringConfig = () => {
    if (!selectedCandidate) return;

    requireFeature('ai_scoring', () => {
      requireLimit('monthly_ai_credits', async () => {
        try {
          const res = await employerApi.getJobs();
          if (res && (res.data || Array.isArray(res))) {
            setListedJobs(res.data || res);
          }
        } catch (e) {
          console.error('Failed to load company jobs:', e);
        }

        setSupplementaryPrompt('');
        setSelectedJobId('');
        setIsScoringConfigOpen(true);
      });
    });
  };

  const handleExecuteAiScoring = async () => {
    if (!selectedCandidate) return;
    setScoringLoading(true);
    try {
      const payload: { job_posting_id?: number; prompt?: string } = {};
      if (selectedJobId !== '') payload.job_posting_id = Number(selectedJobId);
      if (supplementaryPrompt.trim()) payload.prompt = supplementaryPrompt.trim();

      const res = await employerApi.scoreCandidateFollower(selectedCandidate.id, payload);
      if (res) {
        setAiEvaluation(res);
        setIsScoringConfigOpen(false);
        employerApi.getSubscription().then((sub) => setSubscription(sub)).catch(() => { });
      }
    } catch (err: any) {
      if (err?.status === 403 || err?.message?.includes('403') || err?.error === 'AI_SCORING_NOT_INCLUDED' || err?.error === 'AI_CREDITS_EXHAUSTED') {
        setIsScoringConfigOpen(false);
        showUpgradeModal(err?.message || 'AI Candidate Scoring is not included in your current subscription plan or your monthly AI credits have been exhausted.');
      } else {
        toast.error(err?.message || 'Failed to generate AI candidate evaluation. Please try again.');
      }
    } finally {
      setScoringLoading(false);
    }
  };

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchFollowers = async () => {
    setLoading(true);
    try {
      const res = await employerApi.getCompanyFollowers(page, debouncedSearch);
      if (res && res.data) {
        setFollowers(res.data);
        setTotalPages(res.last_page || 1);
        setTotalFollowers(res.total || 0);
      }
    } catch (err) {
      console.error('Failed to fetch followers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFollowers();
  }, [page, debouncedSearch]);

  const handleStartChat = (candidate: CandidateFollower) => {
    handleCloseCandidateModal();
    setActiveChatCandidate(candidate);
  };

  const getScoreBadge = (score: number) => {
    if (score >= 80) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (score >= 50) return 'bg-blue-50 text-blue-700 border-blue-200';
    return 'bg-amber-50 text-amber-700 border-amber-200';
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-secondary mb-1">
            <UserCheck size={16} /> Candidate Network
          </div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight" style={{ color: 'var(--primary)' }}>
            Company Followers
          </h1>
          <p className="mt-1 font-medium text-sm text-slate-500">
            Candidates following your company profile and interested in future opportunities.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-2xl bg-white border border-slate-100 shadow-sm flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center font-black">
              <Users size={18} />
            </div>
            <div>
              <div className="text-lg font-black text-slate-900 tabular-nums">{totalFollowers}</div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Followers</div>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Stats Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search followers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs font-medium rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all"
          />
        </div>

        <div className="text-xs font-bold text-slate-500">
          Showing <span className="text-slate-900">{followers.length}</span> followers
        </div>
      </div>

      {/* Minimal Followers Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-white border border-slate-100 p-4 animate-pulse space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-slate-200 shrink-0" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-3/4 bg-slate-200 rounded" />
                  <div className="h-3 w-1/2 bg-slate-200 rounded" />
                </div>
              </div>
              <div className="h-6 bg-slate-100 rounded-lg" />
              <div className="h-8 bg-slate-100 rounded-xl" />
            </div>
          ))}
        </div>
      ) : followers.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {followers.map((candidate) => {
            const badgeClass = getScoreBadge(candidate.profile_completion_score);

            return (
              <div
                key={candidate.id}
                className="group relative rounded-2xl bg-white border border-slate-100 shadow-sm p-4 flex flex-col justify-between hover:shadow-md hover:border-slate-200 transition-all duration-200"
              >
                <div className="space-y-3">
                  {/* Avatar & Minimal Info */}
                  <div className="flex items-center gap-3">
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-slate-100 border border-slate-100 shrink-0 flex items-center justify-center font-black text-base text-slate-700 shadow-xs">
                      {candidate.avatar ? (
                        <img
                          src={getImageUrl(candidate.avatar)}
                          alt={candidate.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        candidate.name.charAt(0).toUpperCase()
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold text-sm text-slate-900 group-hover:text-secondary transition-colors truncate">
                        {candidate.name}
                      </h3>
                      <p className="text-xs font-medium text-slate-500 truncate mt-0.5">
                        {candidate.job_title || 'Candidate'}
                      </p>
                    </div>
                  </div>

                  {/* Minimal Profile Completeness Bar */}
                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-slate-400 font-bold text-[10px] uppercase tracking-wider">Completeness</span>
                      <span className="text-slate-700 tabular-nums">{candidate.profile_completion_score}%</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-secondary rounded-full transition-all duration-500"
                        style={{ width: `${candidate.profile_completion_score}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="pt-3 mt-3 border-t border-slate-100 flex items-center gap-2">
                  <button
                    onClick={() => handleOpenCandidateModal(candidate)}
                    className="flex-1 py-1.5 px-2 rounded-xl bg-slate-100/80 hover:bg-slate-200/80 text-slate-700 font-bold text-xs transition-colors flex items-center justify-center gap-1.5"
                    title="View Full Profile"
                  >
                    <Eye size={14} />
                    <span>Profile</span>
                  </button>

                  <button
                    onClick={() => handleStartChat(candidate)}
                    className="flex-1 py-1.5 px-2 rounded-xl bg-secondary text-white hover:opacity-90 font-bold text-xs transition-all flex items-center justify-center gap-1.5 shadow-xs"
                    title="Start Chat"
                  >
                    <MessageSquare size={14} />
                    <span>Chat</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl p-10 border border-slate-100 text-center flex flex-col items-center justify-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-pink-50 text-pink-500 flex items-center justify-center text-2xl">
            <Users size={24} />
          </div>
          <h3 className="text-base font-bold text-slate-800">No followers found</h3>
          <p className="text-xs text-slate-400 max-w-xs mx-auto">
            {debouncedSearch
              ? 'No candidate followers match your search.'
              : 'When candidates follow your company, they will appear here.'}
          </p>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between bg-white px-5 py-3 rounded-xl border border-slate-100 text-xs font-bold">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1.5 rounded-lg border disabled:opacity-40 flex items-center gap-1 hover:bg-slate-50"
          >
            <ChevronLeft size={14} /> Prev
          </button>

          <span className="text-slate-500">
            Page {page} of {totalPages}
          </span>

          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-3 py-1.5 rounded-lg border disabled:opacity-40 flex items-center gap-1 hover:bg-slate-50"
          >
            Next <ChevronRight size={14} />
          </button>
        </div>
      )}

      {/* Premium Full Profile Candidate Modal */}
      {selectedCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header Banner */}
            <div className="px-6 py-3 bg-primary text-white relative flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl overflow-hidden bg-white/10 border border-white/20 shrink-0 flex items-center justify-center font-black text-2xl text-white">
                  {selectedCandidate.avatar ? (
                    <img
                      src={getImageUrl(selectedCandidate.avatar)}
                      alt={selectedCandidate.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    selectedCandidate.name.charAt(0).toUpperCase()
                  )}
                </div>
                <div>
                  <h2 className="text-xl font-black tracking-tight text-white">{selectedCandidate.name}</h2>
                  <p className="text-xs text-slate-300 font-semibold flex items-center gap-1.5 mt-1">
                    <Briefcase size={14} className="text-secondary" />
                    {selectedCandidate.job_title || 'Candidate'}
                  </p>
                </div>
              </div>

              <button
                onClick={handleCloseCandidateModal}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body (Scrollable) */}
            <div className="p-6 overflow-y-auto space-y-6 custom-scrollbar">
              {/* Profile Completeness Section */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <Sparkles size={18} className="text-secondary" />
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Profile Completeness Score</h4>
                    <p className="text-[11px] text-slate-500 font-medium">Calculated from verified profile and resume fields</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="w-24 h-2.5 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full bg-secondary rounded-full"
                      style={{ width: `${selectedCandidate.profile_completion_score}%` }}
                    />
                  </div>
                  <span className="text-sm font-black text-slate-900 tabular-nums">
                    {selectedCandidate.profile_completion_score}%
                  </span>
                </div>
              </div>

              {/* Full AI Scoring Results Card */}
              {aiEvaluation && (
                <div className="p-5 rounded-2xl bg-gradient-to-br from-primary via-blue-900 to-violet-500 text-white shadow-xl space-y-4 animate-fadeIn border border-indigo-500/30">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <div className="flex items-center gap-2">
                      <Sparkles className="text-amber-400" size={20} />
                      <h4 className="text-sm font-black uppercase tracking-wider text-purple-200">AI Full Candidate Evaluation</h4>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-black text-amber-400 tabular-nums">{aiEvaluation.score}<span className="text-xs text-purple-300 font-normal">/100</span></span>
                      <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${aiEvaluation.recommendation === 'strong_match' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                        }`}>
                        {aiEvaluation.recommendation.replace('_', ' ')}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-purple-300">Executive AI Summary</p>
                    <p className="text-xs leading-relaxed text-purple-100 font-medium">{aiEvaluation.summary}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1.5">
                      <p className="text-[10px] font-black uppercase tracking-widest text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 size={12} /> Key Strengths
                      </p>
                      <ul className="space-y-1 text-xs text-purple-100">
                        {aiEvaluation.strengths.map((st: string, i: number) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span className="text-emerald-400 font-bold">•</span>
                            <span>{st}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1.5">
                      <p className="text-[10px] font-black uppercase tracking-widest text-amber-400 flex items-center gap-1">
                        <AlertCircle size={12} /> Screening Points
                      </p>
                      <ul className="space-y-1 text-xs text-purple-100">
                        {aiEvaluation.concerns.map((cn: string, i: number) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span className="text-amber-400 font-bold">•</span>
                            <span>{cn}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* Contact & Location Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-3">
                  <Mail size={16} className="text-slate-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Email</p>
                    <p className="text-xs font-bold text-slate-800 truncate">{selectedCandidate.email}</p>
                  </div>
                </div>

                {selectedCandidate.phone && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-3">
                    <Phone size={16} className="text-slate-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Phone</p>
                      <p className="text-xs font-bold text-slate-800 truncate">{selectedCandidate.phone}</p>
                    </div>
                  </div>
                )}

                {selectedCandidate.location && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-3">
                    <MapPin size={16} className="text-slate-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Location</p>
                      <p className="text-xs font-bold text-slate-800 truncate">{selectedCandidate.location}</p>
                    </div>
                  </div>
                )}

                {selectedCandidate.followed_at && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-3">
                    <Calendar size={16} className="text-slate-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Followed On</p>
                      <p className="text-xs font-bold text-slate-800 truncate">{selectedCandidate.followed_at}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Professional Summary */}
              {selectedCandidate.summary && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Professional Summary</h4>
                  <div
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs leading-relaxed text-slate-700 font-medium"
                    dangerouslySetInnerHTML={{ __html: selectedCandidate.summary }}
                  />
                </div>
              )}

              {/* Skills */}
              {Array.isArray(selectedCandidate.skills) && selectedCandidate.skills.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Candidate Skills</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedCandidate.skills.map((skill: any, idx: number) => (
                      <span
                        key={idx}
                        className="px-3 py-1 rounded-lg bg-secondary/10 text-secondary text-xs font-bold border border-secondary/20"
                      >
                        {typeof skill === 'string' ? skill : skill.name || skill.skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Education */}
              {Array.isArray(selectedCandidate.education) && selectedCandidate.education.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Education History</h4>
                  <div className="space-y-2">
                    {selectedCandidate.education.map((edu: any, idx: number) => (
                      <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-3">
                        <GraduationCap size={18} className="text-slate-400 shrink-0" />
                        <div>
                          <p className="text-xs font-bold text-slate-800">
                            {typeof edu === 'string' ? edu : `${edu.degree || edu.qualification || 'Degree'} ${edu.field ? `in ${edu.field}` : ''}`}
                          </p>
                          {typeof edu !== 'string' && (edu.institution || edu.school) && (
                            <p className="text-[11px] font-semibold text-slate-500">{edu.institution || edu.school}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
              <button
                onClick={handleCloseCandidateModal}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/60 transition-colors"
              >
                Close
              </button>

              <button
                onClick={handleOpenAiScoringConfig}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-primary to-indigo-700 hover:from-blue-700 hover:to-primary text-white font-bold text-xs transition-all flex items-center gap-2 shadow-md shadow-purple-500/20 active:scale-95"
              >
                <Sparkles size={15} className="text-amber-300" />
                <span>Score with AI</span>
              </button>

              <button
                onClick={() => handleStartChat(selectedCandidate)}
                className="px-5 py-2.5 rounded-xl bg-secondary text-white hover:opacity-90 font-bold text-xs transition-all flex items-center gap-2 shadow-md shadow-blue-500/20"
              >
                <MessageSquare size={15} />
                <span>Start Conversation</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dedicated AI Scoring Configuration Small Modal */}
      {isScoringConfigOpen && selectedCandidate && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-fadeIn">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                  <Sparkles size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">AI Scoring Configuration</h3>
                  <p className="text-[11px] text-slate-500 font-semibold">Evaluate {selectedCandidate.name}</p>
                </div>
              </div>
              <button
                onClick={() => setIsScoringConfigOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              {/* Optional Listed Job Selection */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  Target Listed Job <span className="text-slate-400 text-[10px] lowercase font-normal">(optional)</span>
                </label>
                <select
                  value={selectedJobId}
                  onChange={(e) => setSelectedJobId(e.target.value ? Number(e.target.value) : '')}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all"
                >
                  <option value="">-- General Candidate Evaluation --</option>
                  {listedJobs.map((job: any) => (
                    <option key={job.id} value={job.id}>
                      {job.title} ({job.location || 'Remote'})
                    </option>
                  ))}
                </select>
              </div>

              {/* Optional Supplementary Prompt Textarea */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  Supplementary Prompt <span className="text-slate-400 text-[10px] lowercase font-normal">(optional)</span>
                </label>
                <textarea
                  value={supplementaryPrompt}
                  onChange={(e) => setSupplementaryPrompt(e.target.value)}
                  placeholder="e.g., Score this candidate against Chief Accountant Officer job, focusing on tax compliance & financial audit experience..."
                  rows={4}
                  className="w-full p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all resize-none placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
              <button
                onClick={() => setIsScoringConfigOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteAiScoring}
                disabled={scoringLoading}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-primary hover:from-blue-700 hover:to-primary text-white font-bold text-xs transition-all flex items-center gap-2 shadow-md shadow-purple-500/20 active:scale-95 disabled:opacity-50"
              >
                {scoringLoading ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Evaluating AI Tokens...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={15} className="text-amber-300" />
                    <span>Run AI Evaluation</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Realtime Chat Drawer Integration */}
      {activeChatCandidate && activeChatCandidate.company_job_id && currentUser && (
        <ChatDrawer
          isOpen={!!activeChatCandidate}
          onClose={() => setActiveChatCandidate(null)}
          jobId={Number(activeChatCandidate.company_job_id)}
          jobTitle={activeChatCandidate.company_job_title || 'General Inquiry'}
          partnerId={Number(activeChatCandidate.id)}
          partnerName={activeChatCandidate.name}
          currentUser={currentUser}
        />
      )}
    </div>
  );
}
