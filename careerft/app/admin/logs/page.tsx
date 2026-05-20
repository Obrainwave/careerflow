'use client';

import React, { useState, useEffect } from 'react';
import { 
  Clock, 
  Search, 
  Trash2, 
  AlertCircle, 
  Info, 
  AlertTriangle, 
  FileText,
  Loader2,
  Filter,
  Terminal,
  RefreshCw
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';

interface LogEntry {
  date: string;
  env: string;
  level: string;
  message: string;
}

export default function AdminLogsPage() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState('all');
  const [isClearing, setIsClearing] = useState(false);
  const [showClearModal, setShowClearModal] = useState(false);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getLogs({
        page,
        search,
        level: level === 'all' ? undefined : level
      });
      setLogs(data.data);
      setMeta(data);
    } catch (err) {
      toast.error('Failed to load system logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [page, level]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchLogs();
  };

  const handleClearLogs = async () => {
    setIsClearing(true);
    try {
      await adminApi.clearLogs();
      toast.success('Logs cleared');
      setLogs([]);
      setMeta(null);
      setShowClearModal(false);
    } catch (err) {
      toast.error('Failed to clear logs');
    } finally {
      setIsClearing(false);
    }
  };

  const getLevelBadge = (lvl: string) => {
    switch (lvl.toLowerCase()) {
      case 'error':
        return <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-red-50 text-red-600 text-[10px] font-black uppercase tracking-widest border border-red-100"><AlertCircle size={10} /> Error</span>;
      case 'warning':
        return <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-50 text-amber-600 text-[10px] font-black uppercase tracking-widest border border-amber-100"><AlertTriangle size={10} /> Warning</span>;
      case 'info':
        return <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-blue-50 text-blue-600 text-[10px] font-black uppercase tracking-widest border border-blue-100"><Info size={10} /> Info</span>;
      default:
        return <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-50 text-slate-500 text-[10px] font-black uppercase tracking-widest border border-slate-100">{lvl}</span>;
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-[#071275] tracking-tight flex items-center gap-3">
            <Clock size={32} className="text-blue-600" />
            System Logs
          </h1>
          <p className="text-slate-500 font-medium mt-1">Monitor real-time application behavior and errors.</p>
        </div>
        
        <div className="flex items-center gap-4">
          <button 
            onClick={fetchLogs}
            className="p-2 bg-white border border-slate-100 text-slate-500 rounded-[10px] hover:bg-slate-50 transition-all shadow-sm"
            title="Refresh Logs"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
          <button 
            onClick={() => setShowClearModal(true)}
            disabled={isClearing}
            className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-[10px] text-[10px] font-black uppercase tracking-widest text-xs shadow-sm hover:bg-red-100 transition-all disabled:opacity-50"
          >
            {isClearing ? <Loader2 className="animate-spin" size={15} /> : <Trash2 size={15} />}
            Clear All Logs
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col md:flex-row gap-6">
        <form onSubmit={handleSearch} className="flex-1 relative group">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-500 transition-colors" size={20} />
          <input 
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search log messages, dates, or stack traces..."
            className="w-full pl-14 pr-6 py-3 bg-slate-50 rounded-xl border border-transparent focus:border-blue-500 focus:bg-white transition-all text-sm font-bold"
          />
        </form>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 rounded-xl border border-slate-100">
            <Filter size={16} className="text-slate-400" />
            <select 
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="bg-transparent text-xs font-black uppercase tracking-widest text-[#071275] focus:outline-none cursor-pointer"
            >
              <option value="all">All Levels</option>
              <option value="error">Errors Only</option>
              <option value="warning">Warnings</option>
              <option value="info">Info</option>
              <option value="debug">Debug</option>
            </select>
          </div>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-[#0f172a] rounded-[1.5rem] shadow-2xl overflow-hidden border border-slate-800">
        <div className="flex items-center gap-3 px-8 py-4 border-b border-slate-800 bg-[#1e293b]/50">
          <Terminal size={16} className="text-blue-400" />
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Terminal Output / Storage:logs/laravel.log</span>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-[#1e293b]/30 border-b border-slate-800">
                <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500 w-48">Timestamp</th>
                <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500 w-32">Level</th>
                <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500">Message</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {loading ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={3} className="px-8 py-4">
                      <div className="h-4 bg-slate-800/50 rounded animate-pulse w-full" />
                    </td>
                  </tr>
                ))
              ) : logs.length > 0 ? (
                logs.map((log, i) => (
                  <tr key={i} className="hover:bg-[#1e293b]/50 transition-colors group">
                    <td className="px-8 py-4 align-top">
                      <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap">
                        {log.date}
                      </span>
                    </td>
                    <td className="px-8 py-4 align-top">
                      {getLevelBadge(log.level)}
                    </td>
                    <td className="px-8 py-4">
                      <div className="flex flex-col gap-1">
                        <span className="text-[13px] font-mono text-slate-300 leading-relaxed break-all">
                          {log.message}
                        </span>
                        <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">
                          Env: {log.env}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={3} className="px-8 py-20 text-center">
                    <div className="flex flex-col items-center gap-4 text-slate-600">
                      <FileText size={48} className="opacity-10" />
                      <p className="text-sm font-bold tracking-tight">No system logs found matching your criteria.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {meta && meta.last_page > 1 && (
          <div className="px-8 py-6 border-t border-slate-800 bg-[#1e293b]/30 flex items-center justify-between">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
              Showing {logs.length} of {meta.total} entries • Page {meta.current_page} of {meta.last_page}
            </p>
            <div className="flex gap-2">
              <button 
                disabled={meta.current_page === 1}
                onClick={() => setPage(meta.current_page - 1)}
                className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-700 disabled:opacity-30 transition-all"
              >
                Prev
              </button>
              <button 
                disabled={meta.current_page === meta.last_page}
                onClick={() => setPage(meta.current_page + 1)}
                className="px-4 py-2 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-500/20 disabled:opacity-30 transition-all"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Clear Confirmation Modal */}
      {showClearModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-6 py-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowClearModal(false)} />
          <div className="relative bg-white w-full max-w-sm rounded-[1.5rem] shadow-2xl px-8 py-6 animate-in zoom-in-95 duration-200 text-center border border-slate-100">
            <div className="w-13 h-13 rounded-xl bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-3 shadow-sm">
              <AlertCircle size={30} />
            </div>
            <h2 className="text-xl mdtext-2xl font-black text-[#071275] mb-2 tracking-tight">Wipe Logs?</h2>
            <p className="text-slate-500 font-medium mb-6 leading-relaxed">
              Are you sure you want to clear all system logs? This action is permanent and cannot be undone.
            </p>
            <div className="flex gap-4">
              <button 
                onClick={() => setShowClearModal(false)}
                className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl font-black uppercase tracking-widest text-[10px] hover:bg-slate-200 transition-all"
              >
                Cancel
              </button>
              <button 
                onClick={handleClearLogs}
                disabled={isClearing}
                className="flex-1 py-3 bg-red-500 text-white rounded-xl font-black uppercase tracking-widest text-[10px] shadow-xl shadow-red-500/20 hover:bg-red-600 transition-all disabled:opacity-50"
              >
                {isClearing ? <Loader2 className="animate-spin mx-auto" size={18} /> : 'Wipe All'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
