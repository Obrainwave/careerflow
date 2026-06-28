'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Clock,
  CheckCircle2,
  Search,
  Bookmark,
  Briefcase,
  MapPin,
  Loader2,
  Sparkles,
  BookmarkCheck,
  FileText,
  TrendingUp,
  BarChart2,
  Zap,
  X
} from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { candidateApi } from '@/lib/api';
import { getImageUrl } from '@/lib/util';
import { calculateProfileCompleteness } from '@/lib/profileCompleteness';

export default function CandidateDashboard() {
  const [user, setUser] = useState<any>(null);
  const [resume, setResume] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [stats, setStats] = useState({ applied: 0, interviewing: 0, saved: 0 });
  const [weeklyInsights, setWeeklyInsights] = useState<any>(null);
  const [activities, setActivities] = useState<any[]>([]);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [savedJobIds, setSavedJobIds] = useState<Set<number>>(new Set());

  const loadResumeData = async () => {
    try {
      const res = await candidateApi.getMyResumes();
      const list = res.data || res;
      if (Array.isArray(list) && list.length > 0) {
        setResume(list[0]);
      }
    } catch (e) {
      // ignore silently
    }
  };

  useEffect(() => {
    const loadUserData = () => {
      const savedUser = localStorage.getItem('user');
      if (savedUser) {
        setUser(JSON.parse(savedUser));
      }
    };
    loadUserData();
    loadResumeData();
    fetchDashboardData();

    window.addEventListener('userUpdated', loadUserData);
    window.addEventListener('resumeUpdated', loadResumeData);
    return () => {
      window.removeEventListener('userUpdated', loadUserData);
      window.removeEventListener('resumeUpdated', loadResumeData);
    };
  }, []);

  const profileCompleteness = calculateProfileCompleteness(user, resume);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // 1. Fetch dashboard metrics
      const res = await candidateApi.getDashboardStats();
      if (res && res.status === 'success') {
        setStats(res.stats || { applied: 0, interviewing: 0, saved: 0 });
        setWeeklyInsights(res.weekly_insights || null);
        setActivities(res.activities || []);
        setRecommendations(res.recommendations || []);
      }

      // 2. Fetch saved jobs list to track bookmarked items
      const savedRes = await candidateApi.getSavedJobs();
      if (Array.isArray(savedRes)) {
        setSavedJobIds(new Set(savedRes.map((j: any) => j.job_posting_id)));
      } else if (savedRes && Array.isArray(savedRes.data)) {
        setSavedJobIds(new Set(savedRes.data.map((j: any) => j.job_posting_id)));
      }
    } catch (err) {
      console.error('Failed to load candidate dashboard metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSaveJob = async (jobId: number, jobTitle: string) => {
    try {
      const res = await candidateApi.toggleSaveJob(jobId);
      if (res) {
        const isSaving = res.saved;
        if (isSaving) {
          toast.success(`"${jobTitle}" saved successfully!`);
        } else {
          toast.success(`"${jobTitle}" removed from saved jobs.`);
        }

        setSavedJobIds(prev => {
          const next = new Set(prev);
          if (isSaving) {
            next.add(jobId);
          } else {
            next.delete(jobId);
          }
          return next;
        });

        // Update local stats counter
        setStats(prev => ({
          ...prev,
          saved: isSaving ? prev.saved + 1 : Math.max(0, prev.saved - 1)
        }));
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to toggle job bookmark.');
    }
  };

  const getStatusDetails = (status: string) => {
    const lower = status.toLowerCase();
    if (lower.includes('interview')) {
      return { icon: Clock, color: 'text-amber-500', bg: 'bg-amber-50 border-amber-100/50' };
    }
    if (lower.includes('shortlisted') || lower.includes('hired') || lower.includes('offer')) {
      return { icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-50 border-emerald-100/50' };
    }
    if (lower.includes('rejected')) {
      return { icon: Search, color: 'text-rose-500', bg: 'bg-rose-50 border-rose-100/50' };
    }
    return { icon: Briefcase, color: 'text-blue-600', bg: 'bg-blue-50 border-blue-100/50' };
  };

  if (!user) return null;

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        {/* Welcome Card Skeleton */}
        <div className="bg-slate-100 rounded-[1.5rem] h-48 border border-slate-200" />

        {/* Columns Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white rounded-[2rem] p-8 border border-slate-100 h-96" />
          <div className="bg-white rounded-[2rem] p-8 border border-slate-100 h-96" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {/* Profile Completeness Alert Banner (Shown if completeness < 85% and not dismissed in current session) */}
      {!bannerDismissed && profileCompleteness < 85 && (
        <div className="bg-gradient-to-r from-amber-500 via-indigo-600 to-primary rounded-2xl p-4 sm:p-5 text-white shadow-md border border-amber-400/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative overflow-hidden">
          <div className="absolute -right-6 -bottom-6 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-start gap-3.5 min-w-0 flex-1 relative z-10">
            <div className="w-10 h-10 sm:w-11 sm:h-11 bg-white/15 backdrop-blur-md rounded-xl border border-white/20 flex items-center justify-center shrink-0 mt-0.5 sm:mt-0 shadow-inner">
              <TrendingUp className="w-5 h-5 sm:w-6 sm:h-6 text-amber-300" />
            </div>
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 bg-amber-400/20 text-amber-200 border border-amber-300/30 text-[10px] font-black uppercase tracking-wider rounded-md">
                  Action Required
                </span>
                <span className="text-xs font-bold text-white/90">
                  {profileCompleteness}% Profile Completeness
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-black text-white leading-tight">
                Stand Out to Top Employers! Update Your Resume & Skill Data
              </h3>
              <p className="text-xs text-white/80 leading-relaxed max-w-2xl">
                Candidates with completed resumes and targeted skill tags get up to 4x more employer interview invitations and smart job recommendations.
              </p>
            </div>
          </div>
          <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-3 shrink-0 relative z-10 pt-1 sm:pt-0">
            <Link
              href="/candidate/profile?tab=resume"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white text-primary hover:bg-amber-50 font-black rounded-xl text-xs shadow-md transition-all whitespace-nowrap"
            >
              Update Resume Data <ArrowRight size={14} />
            </Link>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss banner"
              className="p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
            >
              <X size={18} />
            </button>
          </div>
        </div>
      )}

      {/* Welcome Card */}
      <div className="bg-primary rounded-[1.5rem] p-8 border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-8 relative overflow-hidden">
        <div className="relative z-10 space-y-4">
          <h1 className="text-2xl md:text-3xl font-black text-white">Welcome, {user.name.split(' ')[0]}! 👋</h1>
          {recommendations.length > 0 && (
            <p className="text-white/80 font-medium max-w-md">
              You have <Link href="/jobs" className="text-accent hover:text-blue-400 font-bold transition-all hover:underline">{recommendations.length} new job matches</Link> based on your preferences and recent activity.
            </p>
          )}
          <div className="flex flex-wrap gap-3 mt-3">
            <Link href="/jobs" className="inline-flex w-full md:w-auto justify-center items-center gap-2 bg-white text-primary px-6 py-2 md:py-3 rounded-xl md:rounded-2xl font-bold hover:bg-secondary hover:text-white transition-all">
              Explore Jobs <Briefcase size={18} />
            </Link>
            <Link href="/resume-builder" className="inline-flex w-full md:w-auto justify-center items-center gap-2 bg-white text-secondary px-6 py-2 md:py-3 rounded-xl md:rounded-2xl font-bold hover:bg-secondary hover:text-white transition-all">
              New Resume <FileText size={18} />
            </Link>
          </div>
        </div>
        <div className="relative z-10 w-full md:w-auto flex md:grid md:grid-cols-3 gap-3 md:gap-4 overflow-x-auto md:overflow-visible pb-2 md:pb-0 scrollbar-none snap-x snap-mandatory">
          <Link href="/candidate/applications" className="flex-1 min-w-[100px] md:min-w-0 bg-slate-50 hover:bg-blue-50/50 p-3 md:p-6 rounded-xl md:rounded-2xl text-center snap-start shrink-0 transition-colors border border-transparent hover:border-blue-100 group">
            <p className="text-2xl md:text-3xl font-black text-primary group-hover:text-white group-hover:scale-105 transition-transform">{stats.applied}</p>
            <p className="text-[10px] md:text-xs font-bold text-slate-400 uppercase tracking-widest mt-1 group-hover:text-white transition-colors">Applications</p>
          </Link>
          <Link href="/candidate/applications?stage=interview" className="flex-1 min-w-[100px] md:min-w-0 bg-slate-50 hover:bg-amber-50/50 p-3 md:p-6 rounded-xl md:rounded-2xl text-center snap-start shrink-0 transition-colors border border-transparent hover:border-amber-100 group">
            <p className="text-2xl md:text-3xl font-black text-secondary group-hover:text-white group-hover:scale-105 transition-transform">{stats.interviewing}</p>
            <p className="text-[10px] md:text-xs font-bold text-slate-400 uppercase tracking-widest mt-1 group-hover:text-white transition-colors">Interviews</p>
          </Link>
          <Link href="/candidate/saved" className="flex-1 min-w-[100px] md:min-w-0 bg-slate-50 hover:bg-blue-50/50 p-3 md:p-6 rounded-xl md:rounded-2xl text-center snap-start shrink-0 transition-colors border border-transparent hover:border-blue-100 group">
            <p className="text-2xl md:text-3xl font-black text-blue-600 group-hover:text-white group-hover:scale-105 transition-transform">{stats.saved}</p>
            <p className="text-[10px] md:text-xs font-bold text-slate-400 uppercase tracking-widest mt-1 group-hover:text-white transition-colors">Saved Jobs</p>
          </Link>
        </div>
        {/* Decoration */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50 rounded-full -mr-20 -mt-20 opacity-50" />
      </div>

      {/* Weekly Insights & Activity Chart (Full Width Row on Top) */}
      <section className="bg-white rounded-xl p-6 md:p-8 border border-slate-100 space-y-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-black text-primary flex items-center gap-2">
              <Zap className="text-amber-500 fill-amber-500/20" size={22} />
              Weekly Insights
            </h3>
            <p className="text-xs text-slate-400 font-bold mt-0.5">Automated comparison of your internal platform jobs vs tracked applications</p>
          </div>
          <div className="flex flex-wrap items-center pl-8 md:pl-0 gap-2 md:gap-4 text-xs font-bold">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-md bg-blue-600 shadow-sm" />
              <span className="text-slate-600">Internal Jobs</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-md bg-orange-500 shadow-sm" />
              <span className="text-slate-600">Application Tracker</span>
            </div>
          </div>
        </div>

        {weeklyInsights ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Automated Insight Sentences */}
            <div className="lg:col-span-5 bg-gradient-to-br from-blue-50/80 via-indigo-50/50 to-orange-50/50 p-5 rounded-2xl border border-blue-100/50 space-y-3.5">
              <div className="flex items-start gap-3">
                <div className="w-2.5 h-2.5 rounded-full bg-blue-600 mt-1.5 shrink-0 animate-ping" />
                <p className="text-xs md:text-sm font-bold text-slate-700 leading-relaxed">
                  You applied to <span className="text-blue-600 font-black text-base">{weeklyInsights.applied_this_week} jobs</span> this week across all sources!
                </p>
              </div>
              <div className="flex items-start gap-3 border-t border-blue-100/60 pt-3">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                <p className="text-xs md:text-sm font-bold text-slate-700 leading-relaxed">
                  Your interview rate {weeklyInsights.rate_increased ? 'increased' : 'stands'} from{' '}
                  <span className="text-slate-500 font-bold">{weeklyInsights.prev_interview_rate}%</span> to{' '}
                  <span className="text-emerald-600 font-black text-base">{weeklyInsights.current_interview_rate}%</span>.
                </p>
              </div>
            </div>

            {/* Dual-Bar Weekly Comparison Chart */}
            <div className="lg:col-span-7 bg-slate-50/60 p-5 rounded-2xl border border-slate-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">4-Week Application Comparison</p>
                <span className="text-[10px] font-black text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-100">● Yellow Dot = Interview Secured</span>
              </div>

              <div className="grid grid-cols-4 gap-2 md:gap-4 items-end h-40 pt-8 pb-2 px-2">
                {weeklyInsights.chart_weeks?.map((item: any, idx: number) => {
                  const maxVal = Math.max(
                    ...weeklyInsights.chart_weeks.flatMap((w: any) => [w.internal_apps, w.tracker_apps]),
                    1
                  );
                  const intHeight = Math.max(12, Math.min(100, (item.internal_apps / maxVal) * 100));
                  const trkHeight = Math.max(12, Math.min(100, (item.tracker_apps / maxVal) * 100));

                  return (
                    <div key={idx} className="flex flex-col items-center h-full justify-end group">
                      <div className="flex items-end justify-center gap-1 w-full max-w-[48px] mx-auto h-full">
                        {/* Internal Apps Bar */}
                        <div className="w-1/2 flex flex-col items-center h-full justify-end">
                          <span className="text-[9px] font-black text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity mb-1">
                            {item.internal_apps}
                          </span>
                          <div
                            className="w-full bg-gradient-to-t from-blue-700 to-blue-600 rounded-t-sm transition-all duration-500 shadow-sm relative"
                            style={{ height: `${intHeight}%` }}
                          />
                        </div>

                        {/* Tracker Apps Bar */}
                        <div className="w-1/2 flex flex-col items-center h-full justify-end">
                          <span className="text-[9px] font-black text-orange-600 opacity-0 group-hover:opacity-100 transition-opacity mb-1">
                            {item.tracker_apps}
                          </span>
                          <div
                            className="w-full bg-gradient-to-t from-orange-500 to-amber-500 rounded-t-sm transition-all duration-500 shadow-sm relative"
                            style={{ height: `${trkHeight}%` }}
                          >
                            {item.interviews > 0 && (
                              <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-amber-400 border border-white shadow-sm" title={`${item.interviews} interviews`} />
                            )}
                          </div>
                        </div>
                      </div>

                      <span className="text-[10px] font-bold text-slate-400 truncate w-full text-center mt-2">
                        {item.week}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="py-8 text-center text-xs font-bold text-slate-400">Loading insights...</div>
        )}
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Recent Activity */}
        <section className="bg-white rounded-xl px-4 sm:px-6 md:px-8 py-6 md:py-8 border border-slate-100 shadow-sm flex flex-col max-h-[400px] md:max-h-[500px]">
          <div className="flex items-center justify-between mb-6 shrink-0">
            <h3 className="text-sm md:text-lg font-black text-primary flex items-center gap-2">
              <Clock className="text-secondary" size={20} />
              Recent Activity
            </h3>
            <Link href="/candidate/applications" className="text-[10px] md:text-xs font-black uppercase tracking-wider text-secondary hover:text-primary transition-all">
              View all
            </Link>
          </div>
          <div className="flex-1 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
            <div className="space-y-3">
              {activities.length > 0 ? (
                activities.map((act, i) => {
                  const details = getStatusDetails(act.status);
                  const Icon = details.icon;
                  return (
                    <div key={i} className="px-2.5 py-3.5 md:px-4 md:py-4 rounded-2xl bg-slate-50/50 hover:bg-slate-50 transition-all border border-slate-100/60 group flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className={`w-8 h-8 md:w-11 md:h-11 ${details.bg} ${details.color} border rounded-lg md:rounded-xl flex items-center justify-center shrink-0 mt-0.5 sm:mt-0`}>
                          <Icon className="w-4 h-4 md:h-5 md:w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2 sm:block">
                            <p className="font-bold text-primary text-xs sm:text-sm leading-snug break-words">{act.title}</p>
                            <span className={`sm:hidden text-[7px] md:text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg border ${details.bg} ${details.color} whitespace-nowrap shrink-0`}>
                              {act.status}
                            </span>
                          </div>
                          <p className="text-[11px] sm:text-xs text-slate-500 font-medium mt-1 break-words">
                            {act.company} <span className="text-slate-300 mx-1">•</span> {act.time}
                          </p>
                        </div>
                      </div>
                      <div className="hidden sm:block text-right shrink-0">
                        <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-lg border ${details.bg} ${details.color} whitespace-nowrap`}>
                          {act.status}
                        </span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-12 border border-dashed border-slate-100 rounded-2xl bg-slate-50/50">
                  <Briefcase className="text-slate-300 mx-auto mb-2" size={32} />
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">No recent applications</p>
                  <Link href="/jobs" className="text-xs text-secondary font-black hover:underline mt-2 block">
                    Find your first job match
                  </Link>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Recommended Jobs */}
        <section className="bg-white rounded-xl px-4 sm:px-6 md:px-8 py-6 md:py-8 border border-slate-100 shadow-sm flex flex-col max-h-[400px] md:max-h-[500px]">
          <div className="flex items-center justify-between mb-6 shrink-0">
            <h3 className="text-sm md:text-lg font-black text-primary flex items-center gap-2">
              <Sparkles className="text-secondary" size={20} />
              Recommended For You
            </h3>
            <Link href="/jobs" className="text-[10px] md:text-xs font-black uppercase tracking-wider text-secondary hover:text-primary transition-all">
              See more
            </Link>
          </div>
          <div className="flex-1 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
            <div className="space-y-3">
              {recommendations.length > 0 ? (
                recommendations.map((job, i) => {
                  const isSaved = savedJobIds.has(job.id);
                  return (
                    <div key={i} className="px-2 md:px-4 py-4 rounded-2xl bg-slate-50/50 border border-slate-100 space-y-3 hover:shadow-lg hover:shadow-slate-200/20 transition-all flex flex-col justify-between group">
                      <div className="flex justify-between items-start gap-4">
                        <div className="flex gap-3 min-w-0 flex-1">
                          <div className="w-8 h-8 md:w-10 md:h-10 bg-white rounded-xl border border-slate-100 overflow-hidden flex items-center justify-center shrink-0 shadow-sm relative">
                            {job.logo ? (
                              <img
                                src={getImageUrl(job.logo)}
                                alt={job.company}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Briefcase className="text-slate-300" size={20} />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <Link href={`/jobs/${job.slug}`} className="font-black text-primary hover:text-secondary transition-all line-clamp-1 text-sm md:text-base block">
                              {job.title}
                            </Link>
                            <p className="text-xs font-bold text-secondary truncate">{job.company}</p>
                          </div>
                        </div>
                        <div className="flex flex-col md:flex-row items-center gap-2 shrink-0">
                          {job.match_score != null && job.match_score > 0 && (
                            <span className="text-[9px] font-black px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-600 border border-emerald-100 whitespace-nowrap">
                              {Math.min(job.match_score, 100)}% match
                            </span>
                          )}
                          <button
                            onClick={() => handleToggleSaveJob(job.id, job.title)}
                            className={`p-2 rounded-xl transition-all shadow-sm shrink-0 ${isSaved
                              ? 'bg-secondary text-white shadow-secondary/10'
                              : 'bg-white text-slate-300 hover:text-secondary border border-slate-100 hover:border-slate-200'
                              }`}
                          >
                            {isSaved ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 border-t border-slate-100/50 pt-2">
                        <span className="flex items-center gap-1 whitespace-nowrap uppercase">
                          <MapPin size={12} />
                          {job.location}
                        </span>
                        <span className="text-slate-600 bg-white px-2 py-0.5 rounded-md border border-slate-100 shadow-sm whitespace-nowrap">{job.salary}</span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-12 border border-dashed border-slate-100 rounded-2xl bg-slate-50/50">
                  <Sparkles className="text-slate-300 mx-auto mb-2" size={32} />
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">No recommendations yet</p>
                  <p className="text-[10px] font-medium text-slate-400 mt-1 max-w-[200px] mx-auto">We'll recommend positions once listings are active!</p>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
