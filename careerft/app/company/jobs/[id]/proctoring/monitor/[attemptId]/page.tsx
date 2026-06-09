'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { employerApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Loader2, ArrowLeft, Video, Camera, Clock, AlertCircle, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import MarkdownRenderer from '@/app/components/MarkdownRenderer';

export default function ProctoringMonitorPage() {
  const params = useParams();
  const attemptId = Number(params.attemptId);
  const jobId = Number(params.id);

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    fetchData();
    // Poll for updates if in progress
    const interval = setInterval(() => {
      if (data?.attempt?.status === 'in_progress') {
        fetchData(false);
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [attemptId, data?.attempt?.status]);

  const fetchData = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      const res = await employerApi.getProctoringMonitor(attemptId);
      setData(res);
    } catch (err) {
      toast.error('Failed to load monitor data');
    } finally {
      setLoading(false);
    }
  };

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'tab_switch':
        return <AlertCircle size={16} className="text-amber-500" />;
      case 'window_blur':
        return <Clock size={16} className="text-blue-500" />;
      case 'snapshot':
        return <Camera size={16} className="text-slate-500" />;
      case 'video_chunk':
        return <Video size={16} className="text-slate-500" />;
      case 'camera_disconnect':
        return <ShieldAlert size={16} className="text-rose-500" />;
      case 'mic_disconnect':
        return <ShieldAlert size={16} className="text-orange-500" />;
      default:
        return <ShieldAlert size={16} className="text-slate-400" />;
    }
  };

  if (loading && !data) {
    return (
      <div className="flex justify-center items-center h-screen bg-[#F8FAFC]">
        <Loader2 className="animate-spin text-secondary" size={32} />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex justify-center items-center h-screen bg-[#F8FAFC]">
        <div className="text-center">
          <ShieldAlert size={48} className="text-slate-300 mx-auto mb-4" />
          <h2 className="text-xl font-black text-slate-700">No Proctoring Data Found</h2>
          <p className="text-slate-500 mt-2">This attempt does not have any proctoring data yet.</p>
        </div>
      </div>
    );
  }

  const { attempt, session, events = [] } = data;
  const snapshots = events.filter((e: any) => e.event_type === 'snapshot' && e.file_path);
  const videos = events.filter((e: any) => e.event_type === 'video_chunk' && e.file_path);
  const suspiciousEvents = events.filter((e: any) => ['tab_switch', 'window_blur', 'camera_disconnect', 'mic_disconnect'].includes(e.event_type));

  const formatTime = (isoString: string) => {
    return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-0">
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 space-y-8 animate-in fade-in duration-500">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href={`/company/jobs/${jobId}/proctoring`} className="p-2 bg-white rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors">
              <ArrowLeft size={20} className="text-slate-500" />
            </Link>
            <div>
              <h1 className="text-2xl font-black text-primary flex items-center gap-2">
                Monitoring: {attempt.application?.user?.name || 'Candidate'}
                {attempt.status === 'in_progress' && (
                  <span className="flex items-center gap-1.5 px-2 py-0.5 bg-emerald-50 text-emerald-600 rounded-md text-xs uppercase tracking-widest border border-emerald-100">
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                    Live
                  </span>
                )}
              </h1>
              <p className="text-sm text-slate-500 font-medium">Session ID: {session?.id ?? 'No session yet'} | Status: <span className="capitalize">{attempt.status.replace('_', ' ')}</span></p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <Link 
              href={`/company/attempts/${attempt.id}`}
              className="px-5 py-2.5 bg-secondary text-white rounded-xl font-bold text-sm hover:bg-secondary/90 transition-all shadow-sm flex items-center gap-2"
            >
              View Result Details
            </Link>
            {attempt.application_id && (
              <Link 
                href={`/company/applications/${attempt.application_id}`}
                className="px-5 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl font-bold text-sm hover:bg-slate-50 transition-all shadow-sm flex items-center gap-2"
              >
                Candidate Details
              </Link>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Media Evidence */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Snapshots */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
                  <Camera size={20} className="text-slate-400" />
                  Snapshots
                </h2>
                <span className="text-xs font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded-lg border border-slate-100">
                  {snapshots.length} Images
                </span>
              </div>
              
              {snapshots.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 max-h-[400px] overflow-y-auto pr-2">
                  {snapshots.map((snap: any) => (
                    <div key={snap.id} className="relative group rounded-xl overflow-hidden border border-slate-200 bg-slate-50 aspect-video">
                      <img 
                        src={`/api/backend/employer/proctoring/files/${snap.id}`} 
                        alt="Proctoring Snapshot" 
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          // Handle broken images gracefully
                          (e.target as HTMLImageElement).src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="%23cbd5e1" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>';
                        }}
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-2 pt-6">
                        <p className="text-[10px] text-white font-bold">{formatTime(snap.occurred_at)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  <Camera size={32} className="text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-400">No snapshots available yet</p>
                </div>
              )}
            </div>

            {/* Videos */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
                  <Video size={20} className="text-slate-400" />
                  Video Chunks
                </h2>
                <span className="text-xs font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded-lg border border-slate-100">
                  {videos.length} Clips
                </span>
              </div>
              
              {videos.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto pr-2">
                  {videos.map((vid: any) => (
                    <div key={vid.id} className="relative rounded-xl overflow-hidden border border-slate-200 bg-black">
                      <video 
                        src={`/api/backend/employer/proctoring/files/${vid.id}`} 
                        controls 
                        className="w-full h-auto max-h-48"
                      />
                      <div className="absolute top-2 left-2 bg-black/60 px-2 py-1 rounded backdrop-blur-sm">
                        <p className="text-[10px] text-white font-bold">{formatTime(vid.occurred_at)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  <Video size={32} className="text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-400">No video clips available yet</p>
                </div>
              )}
            </div>

          </div>

          {/* Right Column: Event Log */}
          <div className="space-y-6">
            
            {/* Suspicious Activity Summary */}
            <div className="bg-amber-50 rounded-2xl shadow-sm border border-amber-100 p-6">
              <h3 className="text-sm font-black text-amber-800 uppercase tracking-widest mb-4 flex items-center gap-2">
                <ShieldAlert size={16} />
                Suspicious Events
              </h3>
              <div className="text-4xl font-black text-amber-600 mb-2 text-center">{suspiciousEvents.length}</div>
              <p className="text-xs font-bold text-amber-700/70 leading-relaxed">
                Tab switches, window blurs, or other unexpected actions detected during the session.
              </p>
            </div>

            {/* Full Event Timeline */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 flex flex-col h-[600px]">
              <div className="p-4 border-b border-slate-100 bg-slate-50/50 shrink-0">
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                  <Clock size={16} className="text-slate-400" />
                  Event Timeline
                </h3>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {events.filter((e: any) => e.event_type !== 'snapshot_captured' && e.event_type !== 'video_chunk_uploaded').length === 0 ? (
                  <p className="text-center text-sm font-medium text-slate-400 mt-4">No suspicious events logged.</p>
                ) : (
                  events.filter((e: any) => e.event_type !== 'snapshot_captured' && e.event_type !== 'video_chunk_uploaded').map((event: any) => {
                    let description = '';
                    if (event.event_type === 'tab_switch') {
                      description = event.metadata?.state === 'left_tab' ? 'Candidate left the exam tab.' : 'Candidate returned to the exam tab.';
                    } else if (event.event_type === 'window_blur') {
                      description = event.metadata?.state === 'window_lost_focus' ? 'Exam window lost focus (switched application).' : 'Exam window regained focus.';
                    } else if (event.event_type === 'camera_disconnect') {
                      description = event.metadata?.state === 'darkness_detected' ? 'Camera was blocked or environment became too dark.' : 'Camera disconnected.';
                    } else {
                      description = 'Suspicious activity detected.';
                    }

                    return (
                      <div key={event.id} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <div className="w-8 h-8 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                            {getEventIcon(event.event_type)}
                          </div>
                          <div className="w-px h-full bg-slate-100 my-1" />
                        </div>
                        <div className="pb-4 flex-1">
                          <p className="text-xs font-bold text-slate-400 mb-0.5">{formatTime(event.occurred_at)}</p>
                          <p className="text-sm font-bold text-slate-700 capitalize">
                            {event.event_type.replace(/_/g, ' ')}
                          </p>
                          <div className="mt-2 p-3 bg-slate-50 rounded-lg border border-slate-100">
                            <p className="text-sm text-slate-600 font-medium">
                              {description}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
