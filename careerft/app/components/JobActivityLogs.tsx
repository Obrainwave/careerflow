'use client';

import React, { useState, useEffect } from 'react';
import { Sparkles, Search, Loader2, ChevronLeft, ChevronRight, Filter } from 'lucide-react';

interface JobActivityLogsProps {
  fetchLogs: (params: { page: number; search?: string; event_type?: string }) => Promise<any>;
  refreshTrigger?: number;
}

export default function JobActivityLogs({ fetchLogs, refreshTrigger = 0 }: JobActivityLogsProps) {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [eventType, setEventType] = useState('');

  // Debounce search query
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 500);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  useEffect(() => {
    loadLogs();
  }, [page, debouncedSearch, eventType, refreshTrigger]);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const response = await fetchLogs({
        page,
        search: debouncedSearch,
        event_type: eventType
      });
      setLogs(response.data || []);
      setTotalPages(response.last_page || 1);
    } catch (err) {
      console.error('Failed to load activity logs', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-8 bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <h3 className="text-lg font-black text-slate-700 flex items-center gap-2 shrink-0">
          <Sparkles size={20} className="text-blue-500" />
          Activity Logs
        </h3>

        <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
          {/* Search Input */}
          <div className="relative w-full sm:w-64">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search by candidate name..." 
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value);
                setPage(1); // reset to first page on search
              }}
              className="pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-blue-100 outline-none transition-all w-full"
            />
          </div>

          {/* Event Type Filter */}
          <div className="relative w-full sm:w-48">
            <Filter size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={eventType}
              onChange={(e) => {
                setEventType(e.target.value);
                setPage(1);
              }}
              className="pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-blue-100 outline-none transition-all w-full appearance-none cursor-pointer"
            >
              <option value="">All Event Types</option>
              <option value="stage_moved">Stage Moved</option>
              <option value="note_added">Note Added</option>
              <option value="email_sent">Email Sent</option>
            </select>
          </div>
        </div>
      </div>

      {loading && logs.length === 0 ? (
        <div className="h-32 flex items-center justify-center">
          <Loader2 className="animate-spin text-blue-500" size={24} />
        </div>
      ) : logs.length > 0 ? (
        <div className="space-y-4">
          {logs.map((log: any) => (
            <div key={log.id} className="flex gap-4 p-4 rounded-xl bg-slate-50/50 border border-slate-100">
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold shrink-0">
                {log.user?.name?.charAt(0) || 'A'}
              </div>
              <div>
                <p className="text-sm text-slate-700">
                  <span className="font-bold text-slate-900">{log.user?.name || 'Unknown User'}</span>
                  {' '}
                  {log.event_type === 'stage_moved' ? (
                    <>
                      moved <span className="font-bold">{log.application?.user?.name || 'Candidate'}</span> to a new stage
                    </>
                  ) : (
                    <>
                      performed <span className="font-bold">{log.event_type}</span> on <span className="font-bold">{log.application?.user?.name || 'Candidate'}</span>
                    </>
                  )}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  {new Date(log.created_at).toLocaleString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-slate-500 text-center py-8">No matching activity logs found.</p>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-6 pt-6 border-t border-slate-100">
          <p className="text-xs font-bold text-slate-500">
            Page {page} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1 || loading}
              className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages || loading}
              className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
