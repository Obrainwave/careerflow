'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Bookmark } from 'lucide-react';
import toast from 'react-hot-toast';
import ApplicationDrawer from './ApplicationDrawer';
import { candidateApi } from '@/lib/api';

interface Props {
  job: {
    id: number;
    title: string;
    slug: string;
    resume_required?: boolean;
    has_applied?: boolean;
    company: { name: string } | null;
    application_type?: 'internal' | 'external';
    external_url?: string;
  };
  user: any | null;
}

export default function ApplyButton({ job, user }: Props) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [hasApplied, setHasApplied] = useState(!!job.has_applied);
  const [isSaved, setIsSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (user && user.role === 'user') {
      candidateApi.checkJobSaved(job.id)
        .then(res => {
          setIsSaved(!!res.saved);
        })
        .catch(err => console.error('Failed to check save status:', err));
    }
  }, [job.id, user]);

  const handleApply = () => {
    if (!user) {
      toast.error('Please login to apply for this position');
      router.push(`/login?redirect=/jobs/${job.slug}`);
      return;
    }
    if (user.role !== 'user') {
      toast.error('Only job seekers can apply for positions');
      return;
    }
    setIsDrawerOpen(true);
  };

  const handleToggleSave = async () => {
    if (!user) {
      toast.error('Please login to save this position');
      router.push(`/login?redirect=/jobs/${job.slug}`);
      return;
    }
    if (user.role !== 'user') {
      return;
    }
    if (saving) return;

    setSaving(true);
    try {
      const res = await candidateApi.toggleSaveJob(job.id);
      setIsSaved(res.saved);
      if (res.saved) {
        toast.success('Job saved successfully!');
      } else {
        toast.success('Job removed from saved list');
      }
    } catch (err) {
      toast.error('Failed to update saved status');
    } finally {
      setSaving(false);
    }
  };

  const handleSuccess = () => {
    setHasApplied(true);
    router.refresh();
  };

  return (
    <>
      <div className="flex items-center gap-3 w-full">
        {job.application_type === 'external' && job.external_url ? (
          <a
            href={job.external_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 text-white py-3.5 rounded-xl font-bold text-sm md:text-base text-center transition-all shadow-lg hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center"
            style={{ 
              background: 'var(--secondary)', 
              boxShadow: '0 4px 14px color-mix(in srgb, var(--secondary) 30%, transparent)' 
            }}
          >
            Apply on Company Site →
          </a>
        ) : (
          <button
            onClick={handleApply}
            disabled={hasApplied}
            className={`flex-1 text-white py-3.5 rounded-xl font-bold text-sm md:text-base transition-all shadow-lg ${hasApplied ? 'opacity-50 cursor-not-allowed grayscale' : 'hover:scale-[1.02] active:scale-[0.98]'}`}
            style={{ 
              background: hasApplied ? '#64748b' : 'var(--secondary)', 
              boxShadow: hasApplied ? 'none' : '0 4px 14px color-mix(in srgb, var(--secondary) 30%, transparent)' 
            }}
          >
            {hasApplied ? '✓ Already Applied' : 'Apply for this Position'}
          </button>
        )}

        {(!user || user.role === 'user') && (
          <button
            onClick={handleToggleSave}
            disabled={saving}
            className={`p-3.5 rounded-xl border transition-all flex items-center justify-center hover:scale-[1.05] active:scale-[0.95] ${isSaved ? 'bg-blue-50 border-blue-200 text-blue-600 shadow-md shadow-blue-500/10' : 'bg-white border-slate-200 text-slate-400 hover:text-slate-600'}`}
            title={isSaved ? 'Remove from Saved Jobs' : 'Save Job Opportunity'}
          >
            <Bookmark size={20} className={isSaved ? 'fill-blue-600' : ''} />
          </button>
        )}
      </div>

      <ApplicationDrawer 
        isOpen={isDrawerOpen} 
        onClose={() => setIsDrawerOpen(false)} 
        job={job} 
        onSuccess={handleSuccess}
      />
    </>
  );
}
