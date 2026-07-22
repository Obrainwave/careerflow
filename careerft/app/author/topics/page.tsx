'use client';

import React, { useState, useEffect } from 'react';
import { Layers, DollarSign, Eye, CheckCircle2, ShieldAlert, ArrowRight } from 'lucide-react';
import { authorPortalApi } from '@/lib/api';
import toast from 'react-hot-toast';

export default function AuthorTopicsPage() {
  const [topics, setTopics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectingId, setSelectingId] = useState<number | null>(null);

  useEffect(() => {
    async function loadTopics() {
      try {
        const res = await authorPortalApi.getTopics();
        if (res && res.data) {
          setTopics(res.data);
        } else if (Array.isArray(res)) {
          setTopics(res);
        }
      } catch (err) {
        console.error('Failed to load author topics:', err);
      } finally {
        setLoading(false);
      }
    }

    loadTopics();
  }, []);

  const handleSelectTopic = async (topicId: number) => {
    setSelectingId(topicId);

    try {
      const res = await authorPortalApi.selectTopic(topicId);
      if (res && (res.status === 'success' || res.data)) {
        toast.success('Topic selected successfully! You can now write and submit content for this topic.');
        // Update local status
        setTopics(prev =>
          prev.map(t => (t.id === topicId ? { ...t, is_selected: true, slots_remaining: (t.slots_remaining || 1) - 1 } : t))
        );
      } else {
        toast.error(res?.error || 'Failed to select topic.');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Topic selection failed.');
    } finally {
      setSelectingId(null);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500 font-medium">Loading available author topics...</div>;
  }

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="bg-white rounded-[24px] p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Available Writing Topics</h1>
          <p className="text-xs text-slate-500 mt-1">Select open topics, write quality articles matching the guidelines, and get paid upon approval.</p>
        </div>
      </div>

      {/* Grid of Topics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {topics.map((topic) => {
          const isSelected = topic.is_selected;
          const slotsRemaining = topic.slots_remaining ?? topic.available_slots ?? 0;
          const isFull = slotsRemaining <= 0;

          return (
            <div
              key={topic.id}
              className="bg-white rounded-[24px] p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow"
            >
              <div>
                {/* Category & Slots Badge */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 px-3 py-1 rounded-full">
                    {topic.category?.name || 'General Tech'}
                  </span>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${isFull ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-900'}`}>
                    {isFull ? 'Full' : `${slotsRemaining} slots remaining`}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 leading-snug mb-2">{topic.topic}</h3>
                <p className="text-xs text-slate-500 line-clamp-3 mb-4">{topic.description}</p>

                {/* Constraints Specs Grid */}
                <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs mb-6">
                  <div>
                    <span className="text-slate-400 block text-[11px]">Min Words:</span>
                    <span className="font-bold text-slate-800">{topic.min_words || 800} words</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Max Plagiarism:</span>
                    <span className="font-bold text-slate-800">&lt; {topic.max_plagiarism_percent || 10}%</span>
                  </div>
                  <div className="col-span-2 pt-2 border-t border-slate-200/60 flex items-center justify-between">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Approval Pay:</span>
                      <span className="font-extrabold text-emerald-600">${topic.approval_amount || '50.00'}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-400 block text-[11px]">Per 100 Views:</span>
                      <span className="font-extrabold text-indigo-600">${topic.views_amount_per_100 || '2.50'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              {isSelected ? (
                <button
                  disabled
                  className="w-full py-3 bg-emerald-100 text-emerald-800 font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-default"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Topic Selected</span>
                </button>
              ) : isFull ? (
                <button
                  disabled
                  className="w-full py-3 bg-slate-100 text-slate-400 font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-not-allowed"
                >
                  <span>No Slots Available</span>
                </button>
              ) : (
                <button
                  onClick={() => handleSelectTopic(topic.id)}
                  disabled={selectingId === topic.id}
                  className="w-full py-3 bg-[#061276] hover:bg-[#081896] text-white font-bold text-xs rounded-xl transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <span>{selectingId === topic.id ? 'Selecting...' : 'Select Topic'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
