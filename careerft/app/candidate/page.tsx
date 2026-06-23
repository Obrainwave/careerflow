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
  FileText
} from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { candidateApi } from '@/lib/api';
import { getImageUrl } from '@/lib/util';

export default function CandidateDashboard() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ applied: 0, interviewing: 0, saved: 0 });
  const [activities, setActivities] = useState<any[]>([]);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [savedJobIds, setSavedJobIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // 1. Fetch dashboard metrics
      const res = await candidateApi.getDashboardStats();
      if (res && res.status === 'success') {
        setStats(res.stats || { applied: 0, interviewing: 0, saved: 0 });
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
    <div className="space-y-6 animate-in fade-in duration-300">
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Recent Activity */}
        <section className="bg-white rounded-[2rem] p-6 md:p-8 border border-slate-100 space-y-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-md md:text-lg font-black text-primary flex items-center gap-2">
              <Clock className="text-secondary" size={20} />
              Recent Activity
            </h3>
            <Link href="/candidate/applications" className="text-xs font-black uppercase tracking-wider text-secondary hover:text-primary transition-all">
              View all
            </Link>
          </div>
          <div className="overflow-x-auto -mx-2 px-2 scrollbar-none">
            <div className="space-y-4 min-w-[480px] md:min-w-0">
              {activities.length > 0 ? (
                activities.map((act, i) => {
                  const details = getStatusDetails(act.status);
                  const Icon = details.icon;
                  return (
                    <div key={i} className="flex items-center gap-4 p-4 rounded-2xl hover:bg-slate-50 transition-all border border-transparent hover:border-slate-100 group">
                      <div className={`w-12 h-12 ${details.bg} ${details.color} border rounded-xl flex items-center justify-center shrink-0`}>
                        <Icon size={20} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-primary truncate text-sm">{act.title}</p>
                        <p className="text-xs text-slate-400 font-bold">{act.company} • {act.time}</p>
                      </div>
                      <div className="text-right shrink-0">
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
        <section className="bg-white rounded-[2rem] px-3 md:px-8 py-6 md:py-8 border border-slate-100 space-y-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm md:text-lg font-black text-primary flex items-center gap-2">
              <Sparkles className="text-secondary" size={20} />
              Recommended For You
            </h3>
            <Link href="/jobs" className="text-[10px] md:text-xs font-black uppercase tracking-wider text-secondary hover:text-primary transition-all">
              See more
            </Link>
          </div>
          <div className="overflow-x-auto -mx-2 px-2 scrollbar-none">
            <div className="space-y-4 min-w-[480px] md:min-w-0">
              {recommendations.length > 0 ? (
                recommendations.map((job, i) => {
                  const isSaved = savedJobIds.has(job.id);
                  return (
                    <div key={i} className="p-5 rounded-2xl bg-slate-50/50 border border-slate-100 space-y-3 hover:shadow-lg hover:shadow-slate-200/20 transition-all flex flex-col justify-between group">
                      <div className="flex justify-between items-start gap-4">
                        <div className="flex gap-4">
                          <div className="w-10 h-10 bg-white rounded-xl border border-slate-100 overflow-hidden flex items-center justify-center shrink-0 shadow-sm relative">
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
                          <div>
                            <Link href={`/jobs/${job.slug}`} className="font-black text-primary hover:text-secondary transition-all line-clamp-1 text-sm md:text-base">
                              {job.title}
                            </Link>
                            <p className="text-xs font-bold text-secondary">{job.company}</p>
                          </div>
                        </div>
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
                      <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 border-t border-slate-100/50 pt-2">
                        <span className="flex items-center gap-1 whitespace-nowrap">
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
