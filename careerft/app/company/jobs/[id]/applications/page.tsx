'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  DndContext,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  useDraggable,
  useDroppable
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { employerApi, authApi } from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Loader2, User, FileText, Calendar, MoreVertical, Search, Users, Sparkles, CheckCircle2, XCircle, X, MapPin, Phone, Globe, Briefcase, ExternalLink, Download, Mail, ArrowRight } from 'lucide-react';
import ChatDrawer from '@/app/components/ChatDrawer';
import SponsorJobModal from '@/app/company/jobs/components/SponsorJobModal';
import Link from 'next/link';
import JobActivityLogs from '@/app/components/JobActivityLogs';

// Syncs with Tailwind's lg (1024px) breakpoint.
// Disabling DnD based on touch points breaks touch-enabled Windows laptops (like HP or Surface).
function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    // Initial check
    checkMobile();
    // Add resize listener
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  return isMobile;
}

// --- Sub-components (could be moved to separate files later) ---

function KanbanCard({ application, stages, job, isDragging = false, isOverlay = false, onStageChange, onDelete, onChat, onViewResume }: any) {
  const isMobile = useIsMobile();
  const [showMenu, setShowMenu] = useState(false);
  const [showStageSubMenu, setShowStageSubMenu] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  // DnD is desktop-only. Disable the draggable hook entirely on touch devices
  // so dnd-kit never competes with the browser's native scroll handler.
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: application.id,
    disabled: isOverlay || isMobile,
    data: { application }
  });

  const style = (!isOverlay && !isMobile && transform)
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : {};

  return (
    <div
      ref={!isOverlay ? setNodeRef : null}
      style={style}
      {...(!isOverlay && !isMobile ? attributes : {})}
      {...(!isOverlay && !isMobile ? listeners : {})}
      className={`bg-white p-4 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all relative ${isMobile ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'
        } ${isDragging ? 'opacity-50 ring-2 ring-blue-500' : ''}`}
    >
      <div className="flex items-start justify-between mb-3 relative">
        <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400">
          <User size={20} />
        </div>
        <div className="relative">
          <button
            type="button"
            className="p-1 hover:bg-slate-50 rounded-lg text-slate-500 transition-colors"
            onPointerDown={e => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              setShowMenu(!showMenu);
              setShowStageSubMenu(false);
            }}
          >
            <MoreVertical size={16} />
          </button>

          {showMenu && (
            <div
              className="absolute right-0 mt-1 w-48 bg-white border border-slate-100 rounded-2xl shadow-xl z-50 py-1.5 animate-in fade-in slide-in-from-top-2 duration-150"
              onPointerDown={e => e.stopPropagation()}
            >
              {/* Change Stage sub-trigger */}
              <button
                type="button"
                className="w-full px-4 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center justify-between"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowStageSubMenu(!showStageSubMenu);
                }}
              >
                <span>Change Stage</span>
                <span className="text-[10px] text-slate-400">→</span>
              </button>

              {showStageSubMenu && (
                <div className="border-t border-slate-50 bg-slate-50/50 py-1 px-1.5 space-y-0.5 max-h-40 overflow-y-auto">
                  {stages.map((stage: any) => (
                    <button
                      key={stage.id}
                      type="button"
                      disabled={application.stage === stage.id}
                      className={`w-full px-3 py-1.5 text-left text-[10px] font-black uppercase tracking-wider rounded-lg transition-colors ${application.stage === stage.id
                        ? 'text-slate-400 bg-transparent'
                        : 'text-slate-700 hover:bg-white hover:text-slate-700 shadow-sm border border-transparent hover:border-slate-100'
                        }`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onStageChange(application.id, stage.id);
                        setShowMenu(false);
                        setShowStageSubMenu(false);
                      }}
                    >
                      {stage.title}
                    </button>
                  ))}
                </div>
              )}

              {/* View Candidate Details */}
              <Link
                href={`/company/applications/${application.id}`}
                className="w-full px-4 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 flex"
                onClick={(e) => {
                  e.stopPropagation();
                }}
              >
                View Candidate Details
              </Link>

              {/* Chat Applicant */}
              <button
                type="button"
                className="w-full px-4 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-50"
                onClick={(e) => {
                  e.stopPropagation();
                  onChat(application);
                  setShowMenu(false);
                }}
              >
                Chat Candidate
              </button>

              <div className="border-t border-slate-50 my-1" />

              {/* Delete Application */}
              <button
                type="button"
                className="w-full px-4 py-2 text-left text-xs font-black text-red-600 hover:bg-red-50/50"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsDeleteOpen(true);
                  setShowMenu(false);
                }}
              >
                Delete Application
              </button>
            </div>
          )}
        </div>
      </div>

      <h4 className="font-black text-slate-700 text-sm mb-1">{application.user?.name}</h4>
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
        <Calendar size={10} />
        Applied {new Date(application.created_at).toLocaleDateString()}
      </p>

      <div className="mt-2 flex flex-col gap-1.5">
        {(job?.keyword_scoring_enabled ?? application.job_posting?.keyword_scoring_enabled) && application.keyword_score != null && (
          <span className="p-1.5 bg-purple-50 text-purple-700 border border-purple-100 text-[9px] font-black uppercase tracking-widest rounded-md flex items-center gap-1">
            <Sparkles size={10} /> Keyword Match: {application.keyword_score}%
          </span>
        )}
        {(job?.ai_scoring_enabled ?? application.job_posting?.ai_scoring_enabled) && application.ai_score != null && (
          <span className="p-1.5 bg-orange-50 text-orange-700 border border-orange-100 text-[9px] font-black uppercase tracking-widest rounded-md flex items-center gap-1">
            <Sparkles size={10} /> AI Score: {application.ai_score}/100
          </span>
        )}
      </div>

      {(application.resume || application.resume_id) && (
        <div className="mt-3 pt-3 border-t border-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2 text-[10px] font-black text-blue-600 uppercase tracking-widest">
            <FileText size={12} />
            Resume
          </div>
          <button
            type="button"
            className="text-[10px] font-black text-slate-400 hover:text-blue-600 cursor-pointer border-none bg-transparent outline-none"
            onPointerDown={e => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              if (application.resume) {
                onViewResume(application.resume);
              } else {
                window.open(`/api/backend/resume/${application.resume_id}/download`, '_blank');
              }
            }}
          >
            VIEW →
          </button>
        </div>
      )}

      {/* ── Mobile-only: tap-to-move stage pills ── */}
      {/* Hidden on desktop where DnD handles this instead */}
      <div className="lg:hidden mt-4 pt-3 border-t border-slate-100">
        <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest mb-2">Move to stage</p>
        <div className="flex gap-1.5 overflow-x-auto pb-5">
          {stages.map((stage: any) => {
            const isCurrentStage = application.stage === stage.id;
            // Map stage ids to Tailwind colour tokens
            const activeColors: Record<string, string> = {
              applied: 'bg-blue-500   text-white border-blue-500',
              shortlisted: 'bg-purple-500 text-white border-purple-500',
              interview: 'bg-amber-500  text-white border-amber-500',
              offer: 'bg-emerald-500 text-white border-emerald-500',
              hired: 'bg-green-600  text-white border-green-600',
              rejected: 'bg-red-500    text-white border-red-500',
            };
            return (
              <button
                key={stage.id}
                type="button"
                disabled={isCurrentStage}
                onPointerDown={e => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!isCurrentStage) {
                    onStageChange(application.id, stage.id);
                  }
                }}
                className={`shrink-0 px-2.5 py-1 rounded-lg border text-[9px] font-black uppercase tracking-wider transition-all ${isCurrentStage
                  ? (activeColors[stage.id] || 'bg-slate-600 text-white border-slate-600') + ' opacity-90 shadow-sm'
                  : 'bg-slate-50 border-slate-200 text-slate-500 active:scale-95'
                  }`}
              >
                {isCurrentStage ? '✓ ' : ''}{stage.title}
              </button>
            );
          })}
        </div>
      </div>

      {isDeleteOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200"
          onPointerDown={e => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            setIsDeleteOpen(false);
          }}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl border border-slate-100 shadow-2xl p-6 md:p-8 space-y-6 animate-in zoom-in-95 duration-200"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-100 flex items-center justify-center text-red-600 shrink-0">
                <XCircle size={24} />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-black text-slate-700 leading-tight">Delete Application</h3>
                <p className="text-xs font-medium text-slate-500">
                  This action is permanent and cannot be undone.
                </p>
              </div>
            </div>

            {/* Modal Content */}
            <p className="text-sm font-semibold text-slate-600 leading-relaxed">
              Are you sure you want to permanently delete and reject the application from <span className="font-black text-slate-700">{application.user?.name}</span>?
            </p>

            {/* Modal Actions */}
            <div className="flex items-center gap-3 justify-end pt-2">
              <button
                type="button"
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-black uppercase tracking-wider text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors"
                onClick={() => setIsDeleteOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-5 py-2.5 rounded-xl bg-red-600 text-xs font-black uppercase tracking-wider text-white hover:bg-red-700 hover:shadow-lg hover:shadow-red-500/20 active:scale-95 transition-all"
                onClick={() => {
                  onDelete(application.id);
                  setIsDeleteOpen(false);
                }}
              >
                Delete Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function KanbanColumn({ stage, children, activeId }: any) {
  const { setNodeRef } = useDroppable({
    id: stage.id,
  });

  return (
    <div
      ref={setNodeRef}
      className={`flex-1 rounded-3xl bg-slate-50/50 border border-slate-100/50 p-3 space-y-3 min-h-[500px] transition-colors ${activeId ? 'bg-slate-100/50' : ''}`}
    >
      {children}
    </div>
  );
}

const STAGE_COLORS = [
  'bg-blue-500',
  'bg-purple-500',
  'bg-amber-500',
  'bg-emerald-500',
  'bg-green-600',
  'bg-red-500',
  'bg-indigo-500',
  'bg-pink-500',
  'bg-cyan-500',
  'bg-teal-500',
];

export default function JobApplicationsKanban() {
  const params = useParams();
  const [stages, setStages] = useState<any[]>([]);
  const jobId = params.id as string;
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [activeChatApp, setActiveChatApp] = useState<any>(null);
  const [activeResume, setActiveResume] = useState<any>(null);
  const [mobileActiveStage, setMobileActiveStage] = useState<string>('applied');
  const [jobTitle, setJobTitle] = useState<string>('Job Application');
  const [job, setJob] = useState<any | null>(null);
  const [isSponsorOpen, setIsSponsorOpen] = useState(false);
  const [refreshLogs, setRefreshLogs] = useState(0);

  useEffect(() => {
    fetchApplications();
    fetchJobDetails();
    authApi.me().then(user => {
      if (user) setCurrentUser(user);
    });
  }, [jobId]);

  const fetchJobDetails = async () => {
    try {
      const jobData = await employerApi.getJob(Number(jobId));
      if (jobData) {
        setJob(jobData);
        if (jobData.title) {
          setJobTitle(jobData.title);
        }
        if (jobData.pipeline && jobData.pipeline.stages && jobData.pipeline.stages.length > 0) {
          const dynamicStages = jobData.pipeline.stages
            .sort((a: any, b: any) => a.order - b.order)
            .map((s: any, index: number) => ({
              id: String(s.id),
              title: s.name,
              color: STAGE_COLORS[index % STAGE_COLORS.length]
            }));
          setStages(dynamicStages);
          setMobileActiveStage(dynamicStages[0].id);
        } else {
          setStages([
            { id: 'applied', title: 'Applied', color: 'bg-blue-500' },
            { id: 'shortlisted', title: 'Shortlisted', color: 'bg-purple-500' },
            { id: 'interview', title: 'Interview', color: 'bg-amber-500' },
            { id: 'offer', title: 'Offer', color: 'bg-emerald-500' },
            { id: 'hired', title: 'Hired', color: 'bg-green-600' },
            { id: 'rejected', title: 'Rejected', color: 'bg-red-500' },
          ]);
        }
      }
    } catch (e) {
      console.error('Failed to load job details', e);
    }
  };

  const fetchApplications = async () => {
    try {
      const data = await employerApi.getJobApplications(Number(jobId));
      const mappedData = data.map((app: any) => ({
        ...app,
        stage: app.pipeline_stage_id ? String(app.pipeline_stage_id) : (app.stage || 'applied')
      }));
      setApplications(mappedData);
    } catch (err) {
      toast.error('Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  // Desktop-only sensors. Mobile uses the tap-to-move pill tray on each card.
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragStart = (event: any) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = async (event: any) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    const activeAppId = active.id;
    const overId = String(over.id);

    // Resolve the target stage from:
    //   1. A KanbanColumn droppable  → bare stage id  (e.g. "applied")
    //   2. A MobileDropZone droppable → namespaced id  (e.g. "mobile-drop-applied")
    //   3. A card droppable          → look up the card's current stage
    let overStage: string | undefined;

    if (stages.find(s => s.id === overId)) {
      overStage = overId;
    } else if (overId.startsWith('mobile-drop-')) {
      const stageId = overId.replace('mobile-drop-', '');
      if (stages.find(s => s.id === stageId)) overStage = stageId;
    } else {
      overStage = applications.find(a => a.id === overId || a.id === over.id)?.stage;
    }

    if (overStage) {
      const app = applications.find(a => a.id === activeAppId);
      if (app && app.stage !== overStage) {
        // Optimistic update
        setApplications(prev => prev.map(a => a.id === activeAppId ? { ...a, stage: overStage } : a));
        setMobileActiveStage(overStage as string);

        try {
          const payload: any = isNaN(Number(overStage)) ? { stage: overStage } : { pipeline_stage_id: Number(overStage) };
          await employerApi.updateApplication(activeAppId, payload);
          const stageName = stages.find(s => s.id === overStage)?.title || overStage;
          toast.success(`Moved to ${stageName}`);
          setRefreshLogs(prev => prev + 1);
        } catch (err) {
          toast.error('Failed to update stage');
          fetchApplications(); // Revert
        }
      }
    }
  };

  const handleManualStageChange = async (appId: number, newStage: string) => {
    // Optimistic update
    setApplications(prev => prev.map(a => a.id === appId ? { ...a, stage: newStage } : a));
    setMobileActiveStage(newStage);

    try {
      const payload: any = isNaN(Number(newStage)) ? { stage: newStage } : { pipeline_stage_id: Number(newStage) };
      await employerApi.updateApplication(appId, payload);
      const stageName = stages.find(s => s.id === newStage)?.title || newStage;
      toast.success(`Moved to ${stageName}`);
      setRefreshLogs(prev => prev + 1);
    } catch (err) {
      toast.error('Failed to update stage');
      fetchApplications(); // Revert
    }
  };

  const handleDeleteApplication = async (appId: number) => {
    // Optimistic update (remove from state)
    setApplications(prev => prev.filter(a => a.id !== appId));

    try {
      await employerApi.deleteApplication(appId);
      toast.success('Application deleted successfully');
      setRefreshLogs(prev => prev + 1);
    } catch (err) {
      toast.error('Failed to delete application');
      fetchApplications(); // Revert
    }
  };

  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center">
        <Loader2 className="animate-spin text-blue-500" size={32} />
      </div>
    );
  }

  const activeApp = activeId ? applications.find(a => a.id === activeId) : null;

  const filteredApplications = applications.filter(app => {
    const name = app.user?.name?.toLowerCase() || '';
    const email = app.user?.email?.toLowerCase() || '';
    const coverLetter = app.cover_letter?.toLowerCase() || '';
    const q = searchQuery.toLowerCase();
    return name.includes(q) || email.includes(q) || coverLetter.includes(q);
  });

  const totalApps = filteredApplications.length;
  const dynamicStats = stages.slice(0, 5).map((stage, idx) => {
    const count = filteredApplications.filter(a => a.stage === stage.id).length;
    const bgColors = ['bg-blue-50/40', 'bg-purple-50/40', 'bg-amber-50/40', 'bg-emerald-50/40', 'bg-red-50/40'];
    const borderColors = ['border-blue-100', 'border-purple-100', 'border-amber-100', 'border-emerald-100', 'border-red-100'];
    const iconColors = ['text-blue-600', 'text-purple-600', 'text-amber-600', 'text-emerald-600', 'text-red-600'];
    const icons = [FileText, Sparkles, Calendar, CheckCircle2, XCircle];
    return {
      label: stage.title,
      value: count,
      icon: icons[idx % icons.length],
      bgColor: bgColors[idx % bgColors.length],
      borderColor: borderColors[idx % borderColors.length],
      iconColor: iconColors[idx % iconColors.length],
      desc: `Candidates in ${stage.title}`
    };
  });

  const stats = [
    {
      label: 'Total Applicants',
      value: totalApps,
      icon: Users,
      bgColor: 'bg-slate-50/50',
      borderColor: 'border-slate-200/60',
      iconColor: 'text-slate-600',
      desc: 'All received profiles'
    },
    ...dynamicStats
  ];

  return (
    <div className="min-h-full flex flex-col space-y-8 animate-in fade-in duration-500 overflow-y-auto lg:overflow-y-visible pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-700 flex items-center gap-3">
            <span>Hiring Pipeline</span>
            <span className="text-sm font-semibold text-slate-400 border-l border-slate-200 pl-3">{jobTitle}</span>
          </h1>
          {/* Desktop hint: DnD. Mobile hint: tap-to-move pills on each card. */}
          <p className="hidden lg:block text-xs mt-1 text-slate-500 font-bold uppercase tracking-wider">Drag cards to move candidates between stages</p>
          <p className="lg:hidden text-xs mt-1 text-slate-500 font-bold uppercase tracking-wider">Tap a stage pill on any card to move a candidate</p>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* Sponsor Button */}
          {job?.is_promoted ? (
            <button
              onClick={() => setIsSponsorOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-700 font-black text-xs rounded-xl shadow-sm transition-all shrink-0 cursor-pointer"
              title="View Sponsor Details"
            >
              <Sparkles size={14} className="text-amber-500 fill-amber-500 animate-pulse" />
              <span>Sponsored Details</span>
            </button>
          ) : (
            <button
              onClick={() => setIsSponsorOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-650 font-black text-xs rounded-xl shadow-sm transition-all shrink-0 cursor-pointer"
              title="Sponsor Job Posting"
            >
              <Sparkles size={14} className="text-slate-400" />
              <span>Sponsor Job</span>
            </button>
          )}

          <div className="relative w-full sm:w-64">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search candidates..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-blue-100 outline-none transition-all w-full"
            />
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="flex lg:grid lg:grid-cols-6 overflow-x-auto lg:overflow-x-visible gap-2 pb-4 lg:pb-0 custom-scrollbar snap-x snap-mandatory">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div
              key={idx}
              className={`p-4 md:p-5 rounded-2xl border ${stat.borderColor} ${stat.bgColor} flex items-center justify-between shadow-sm hover:shadow-md transition-all hover:scale-[1.02] duration-300 shrink-0 w-[calc((100%-32px)/3)] min-w-[120px] lg:w-auto snap-start`}
            >
              <div className="space-y-1 overflow-hidden min-w-0">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest truncate">{stat.label}</p>
                <p className="text-xl md:text-2xl font-black text-slate-700">{stat.value}</p>
                <p className="text-[9px] font-semibold text-slate-500 truncate">{stat.desc}</p>
              </div>
              <Icon size={18} className={stat.iconColor} />
            </div>
          );
        })}
      </div>

      {/* Mobile Stage Selector */}
      <div className="flex lg:hidden overflow-x-auto gap-2 pb-2 custom-scrollbar shrink-0">
        {stages.map((stage: any) => {
          const count = filteredApplications.filter(a => a.stage === stage.id).length;
          const isActive = mobileActiveStage === stage.id;
          return (
            <button
              key={stage.id}
              onClick={() => setMobileActiveStage(stage.id)}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider shrink-0 transition-all flex items-center gap-1.5 border cursor-pointer ${isActive
                ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/10'
                : 'bg-white text-slate-500 border-slate-200 hover:text-slate-700'
                }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-white' : stage.color}`} />
              {stage.title}
              <span className={`px-1.5 py-0.2 rounded text-[10px] ${isActive ? 'bg-white/20 text-white font-black' : 'bg-slate-100 text-slate-400'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex-1 flex gap-6 overflow-x-auto pb-8 custom-scrollbar">
          {stages.map((stage: any) => {
            const stageApps = filteredApplications.filter(a => a.stage === stage.id);
            const isStageActive = mobileActiveStage === stage.id;
            return (
              <div
                key={stage.id}
                className={`w-70 shrink-0 flex-col space-y-4 ${isStageActive ? 'flex' : 'hidden lg:flex'}`}
              >
                <div className="flex items-center justify-between px-2">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${stage.color}`} />
                    <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-700">{stage.title}</h3>
                    <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-[10px] font-black text-slate-400">
                      {stageApps.length}
                    </span>
                  </div>
                </div>

                <KanbanColumn stage={stage} activeId={activeId}>
                  {stageApps.map((app) => (
                    <KanbanCard
                      key={app.id}
                      application={app}
                      stages={stages}
                      job={job}
                      onStageChange={handleManualStageChange}
                      onDelete={handleDeleteApplication}
                      onChat={setActiveChatApp}
                      onViewResume={setActiveResume}
                    />
                  ))}

                  {/* Drop zone helper */}
                  {stageApps.length === 0 && (
                    <div className="h-32 border-2 border-dashed border-slate-200 rounded-2xl flex items-center justify-center pointer-events-none">
                      <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Drop Here</p>
                    </div>
                  )}
                </KanbanColumn>
              </div>
            );
          })}
        </div>

        <DragOverlay dropAnimation={null}>
          {activeId ? (
            // Clamp to 288px on mobile so the overlay never overflows the
            // viewport and pointer events still land on drop targets.
            <div className="w-72 sm:w-80 cursor-grabbing">
              <KanbanCard
                application={activeApp}
                stages={stages}
                job={job}
                isDragging
                isOverlay
                onStageChange={handleManualStageChange}
                onDelete={handleDeleteApplication}
                onChat={setActiveChatApp}
                onViewResume={setActiveResume}
              />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {activeChatApp && currentUser && (
        <ChatDrawer
          isOpen={!!activeChatApp}
          onClose={() => setActiveChatApp(null)}
          jobId={Number(jobId)}
          jobTitle={jobTitle}
          partnerId={Number(activeChatApp.user?.id || activeChatApp.user_id || activeChatApp.candidate_id || activeChatApp.candidate?.user_id || activeChatApp.candidate?.id)}
          partnerName={activeChatApp.user?.name || activeChatApp.candidate?.name || activeChatApp.candidate_name || "Candidate"}
          currentUser={currentUser}
        />
      )}

      {activeResume && (
        <ResumePreviewModal
          resume={activeResume}
          onClose={() => setActiveResume(null)}
        />
      )}

      <SponsorJobModal
        isOpen={isSponsorOpen}
        onClose={() => setIsSponsorOpen(false)}
        job={job}
      />

      {/* Activity Logs Component */}
      <JobActivityLogs
        fetchLogs={(params) => employerApi.getJobActivityLogs(Number(jobId), params)}
        refreshTrigger={refreshLogs}
      />

    </div>
  );
}

// --- Resume Preview Modal Component ---
function ResumePreviewModal({ resume, onClose }: { resume: any; onClose: () => void }) {
  if (!resume) return null;

  // Safely parse JSON array attributes
  const parseJson = (val: any) => {
    if (!val) return [];
    if (typeof val === 'string') {
      try {
        return JSON.parse(val);
      } catch (e) {
        return [];
      }
    }
    return Array.isArray(val) ? val : [];
  };

  const experience = parseJson(resume.experience);
  const education = parseJson(resume.education);
  const skills = parseJson(resume.skills);
  const projects = parseJson(resume.projects);
  const certifications = parseJson(resume.certifications);
  const languages = parseJson(resume.languages);
  const socialLinks = parseJson(resume.social_links);

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 md:p-6 animate-in fade-in duration-200">
      <div className="w-full max-w-4xl bg-white rounded-3xl border border-slate-100 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-200">

        {/* Header Section */}
        <div className="p-6 md:p-8 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-6 shrink-0 bg-slate-50/50">
          <div className="flex items-start gap-4 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-blue-600 flex items-center justify-center text-white font-black text-xl shadow-md shadow-blue-500/20 shrink-0">
              {resume.full_name?.charAt(0) || 'R'}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-black text-slate-700 leading-tight truncate">
                {resume.full_name}
              </h2>
              <p className="text-xs font-black uppercase tracking-wider text-blue-600 mt-1">
                {resume.job_title || 'Candidate'}
              </p>

              {/* Contact meta */}
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-500 font-bold uppercase tracking-wider">
                {resume.location && (
                  <span className="flex items-center gap-1 normal-case tracking-normal font-semibold">
                    <MapPin size={13} className="text-slate-400 shrink-0" />
                    {resume.location}
                  </span>
                )}
                {resume.email && (
                  <span className="flex items-center gap-1 lowercase tracking-normal font-semibold text-slate-500">
                    <Mail size={13} className="text-slate-400 shrink-0" />
                    <a href={`mailto:${resume.email}`} className="hover:text-blue-600 transition-colors truncate">{resume.email}</a>
                  </span>
                )}
                {resume.phone && (
                  <span className="flex items-center gap-1 normal-case tracking-normal font-semibold">
                    <Phone size={13} className="text-slate-400 shrink-0" />
                    {resume.phone}
                  </span>
                )}
                {resume.website && (
                  <span className="flex items-center gap-1 normal-case tracking-normal font-semibold">
                    <Globe size={13} className="text-slate-400 shrink-0" />
                    <a href={resume.website} target="_blank" rel="noopener noreferrer" className="hover:text-blue-600 transition-colors flex items-center gap-0.5">
                      Website <ExternalLink size={10} className="shrink-0" />
                    </a>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-3 self-end md:self-center shrink-0">
            <a
              href={`/api/backend/resume/${resume.id}/download`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all shadow-md shadow-blue-500/10 hover:shadow-lg active:scale-95 cursor-pointer"
            >
              <Download size={14} />
              Download PDF
            </a>
            <button
              onClick={onClose}
              className="p-2.5 border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-400 hover:text-slate-650 transition-all active:scale-95 cursor-pointer"
              title="Close modal"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable Content Workspace */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 md:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

            {/* Left and Middle Content Columns (2/3 width) */}
            <div className="lg:col-span-2 space-y-8">

              {/* Summary Statement */}
              {resume.summary && (
                <div className="space-y-2">
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">Professional Summary</h3>
                  <p className="text-sm font-medium leading-relaxed text-slate-600 bg-slate-50/60 border border-slate-100 rounded-2xl p-4">
                    {resume.summary}
                  </p>
                </div>
              )}

              {/* Work Experience */}
              <div className="space-y-4">
                <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                  <Briefcase size={14} className="text-slate-400" />
                  Work Experience
                </h3>
                {experience.length === 0 ? (
                  <p className="text-xs font-bold text-slate-400 italic">No experience history listed.</p>
                ) : (
                  <div className="relative border-l border-slate-100 ml-3.5 pl-6 space-y-6">
                    {experience.map((exp: any, idx: number) => (
                      <div key={idx} className="relative group">
                        {/* Timeline point */}
                        <div className="absolute -left-[31px] top-1.5 w-3.5 h-3.5 rounded-full border-2 border-blue-500 bg-white group-hover:bg-blue-500 transition-colors shadow-sm" />

                        <div className="space-y-1">
                          <div className="flex items-start justify-between flex-wrap gap-2">
                            <h4 className="text-sm font-black text-slate-700 leading-tight">
                              {exp.role || exp.job_title}
                            </h4>
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-md">
                              {exp.start_date} – {exp.end_date || 'Present'}
                            </span>
                          </div>
                          <p className="text-xs font-bold text-blue-600">
                            {exp.company} {exp.location ? `• ${exp.location}` : ''}
                          </p>
                          {exp.description && (
                            <p className="text-xs font-semibold text-slate-500 leading-relaxed mt-2 whitespace-pre-line">
                              {exp.description}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Education Section */}
              <div className="space-y-4">
                <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                  <User size={14} className="text-slate-400" />
                  Education
                </h3>
                {education.length === 0 ? (
                  <p className="text-xs font-bold text-slate-400 italic">No education history listed.</p>
                ) : (
                  <div className="relative border-l border-slate-100 ml-3.5 pl-6 space-y-6">
                    {education.map((edu: any, idx: number) => (
                      <div key={idx} className="relative group">
                        {/* Timeline point */}
                        <div className="absolute -left-[31px] top-1.5 w-3.5 h-3.5 rounded-full border-2 border-slate-300 bg-white group-hover:bg-slate-400 transition-colors shadow-sm" />

                        <div className="space-y-1">
                          <div className="flex items-start justify-between flex-wrap gap-2">
                            <h4 className="text-sm font-black text-slate-700 leading-tight">
                              {edu.degree || edu.field_of_study}
                            </h4>
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-md">
                              {edu.start_date} – {edu.end_date || 'Present'}
                            </span>
                          </div>
                          <p className="text-xs font-bold text-slate-500">
                            {edu.school || edu.institution} {edu.location ? `• ${edu.location}` : ''}
                          </p>
                          {edu.description && (
                            <p className="text-xs font-semibold text-slate-550 leading-relaxed mt-2">
                              {edu.description}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Projects Section */}
              {projects.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                    <FileText size={14} className="text-slate-400" />
                    Projects
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {projects.map((proj: any, idx: number) => (
                      <div key={idx} className="p-4 bg-slate-50/50 border border-slate-100 rounded-2xl space-y-1.5 hover:shadow-md transition-all">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-black text-slate-700 truncate pr-2">{proj.name}</h4>
                          {proj.url && (
                            <a href={proj.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-700 text-[10px] font-black flex items-center gap-0.5 uppercase tracking-wider shrink-0">
                              Link <ExternalLink size={10} />
                            </a>
                          )}
                        </div>
                        {proj.description && (
                          <p className="text-[11px] font-semibold text-slate-500 leading-relaxed">
                            {proj.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar Columns (1/3 width) */}
            <div className="space-y-6 border-t lg:border-t-0 lg:border-l border-slate-100 pt-6 lg:pt-0 lg:pl-8">

              {/* Skills */}
              <div className="space-y-2">
                <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">Skills</h3>
                {skills.length === 0 ? (
                  <p className="text-xs font-bold text-slate-400 italic">No skills listed.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {skills.map((skill: any, idx: number) => {
                      const skillName = typeof skill === 'string' ? skill : skill.name;
                      return (
                        <span key={idx} className="px-2.5 py-1 bg-blue-50/70 border border-blue-100 text-blue-700 text-[10px] font-black uppercase tracking-wider rounded-lg shadow-sm">
                          {skillName}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Languages */}
              {languages.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">Languages</h3>
                  <div className="space-y-2">
                    {languages.map((lang: any, idx: number) => {
                      const langName = typeof lang === 'string' ? lang : (lang.language || lang.name || 'Unknown');
                      const langProficiency = typeof lang === 'string' ? 'Fluent' : (lang.proficiency || lang.level || 'Fluent');
                      return (
                        <div key={idx} className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-slate-700">{langName}</span>
                          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 bg-slate-50 px-2 py-0.5 rounded-md border border-slate-100">
                            {langProficiency}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Certifications */}
              {certifications.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">Certifications</h3>
                  <div className="space-y-2">
                    {certifications.map((cert: any, idx: number) => (
                      <div key={idx} className="p-3 bg-slate-50/40 border border-slate-100 rounded-xl space-y-1">
                        <h4 className="text-[11px] font-black text-slate-700 leading-tight">{cert.name}</h4>
                        <div className="flex justify-between items-center text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                          <span>{cert.issuer}</span>
                          <span>{cert.date}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Social Links */}
              {socialLinks.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">Social Connections</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {socialLinks.map((link: any, idx: number) => (
                      <a
                        key={idx}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 border border-slate-200 rounded-xl flex items-center justify-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-slate-500 hover:text-blue-600 hover:bg-slate-50 transition-colors shadow-sm"
                      >
                        <Globe size={11} />
                        {link.platform || 'Profile'}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
