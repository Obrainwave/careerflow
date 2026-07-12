'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Search, Building2, Mail, Phone, MapPin, Globe,
  Download, Trash2, Loader2, CheckCircle2, AlertCircle,
  RefreshCw, X, ChevronLeft, ChevronRight, Target, Copy
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { adminApi } from '@/lib/api';
import Link from 'next/link';

export default function CompanyHuntingPage() {
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [pages, setPages] = useState(2);
  const [filterKeyword, setFilterKeyword] = useState('');
  const [filterInput, setFilterInput] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleting, setDeleting] = useState(false);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTargetId, setModalTargetId] = useState<number | null>(null);
  const [modalIsBulk, setModalIsBulk] = useState(false);

  // Email modal state
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [emailTargetId, setEmailTargetId] = useState<number | null>(null);
  const [emailTargetAddress, setEmailTargetAddress] = useState<string>('');
  const [emailIsBulk, setEmailIsBulk] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);

  // Test Email State
  const [testEmail, setTestEmail] = useState('');
  const [testSending, setTestSending] = useState(false);
  const [testMessage, setTestMessage] = useState({ type: '', text: '' });


  const loadResults = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getScrapedCompanies({ keyword: filterKeyword, page: currentPage });
      setResults(res.data || []);
      setTotalPages(res.last_page || 1);
      setTotalCount(res.total || 0);
    } catch (err: any) {
      setError(err.message || 'Failed to load results.');
    } finally {
      setLoading(false);
    }
  }, [filterKeyword, currentPage]);

  useEffect(() => { loadResults(); }, [loadResults]);

  const handleSearch = async () => {
    if (!keyword.trim()) return;
    setSearching(true);
    setError('');
    setSuccess('');
    try {
      const res = await adminApi.searchCompanies({ keyword: keyword.trim(), pages });
      setSuccess(res.message || `Search complete! Found ${res.data?.length ?? 0} new companies.`);
      setCurrentPage(1);
      await loadResults();
    } catch (err: any) {
      setError(err.message || 'Search failed. Check your SerpAPI key.');
    } finally {
      setSearching(false);
    }
  };

  const handleFilter = () => {
    setFilterKeyword(filterInput);
    setCurrentPage(1);
  };

  const requestDelete = (id: number) => {
    setModalTargetId(id);
    setModalIsBulk(false);
    setModalOpen(true);
  };

  const requestBulkDelete = () => {
    if (selectedIds.length === 0) return;
    setModalTargetId(null);
    setModalIsBulk(true);
    setModalOpen(true);
  };

  const requestSendEmail = (id: number, emailAddress?: string) => {
    setEmailTargetId(id);
    setEmailTargetAddress(emailAddress || '');
    setEmailIsBulk(false);
    setEmailSubject('');
    setEmailBody('');
    setEmailModalOpen(true);
  };

  const requestBulkSendEmail = () => {
    if (selectedIds.length === 0) return;
    setEmailTargetId(null);
    setEmailIsBulk(true);
    setEmailSubject('');
    setEmailBody('');
    setEmailModalOpen(true);
  };

  const handleSendEmail = async () => {
    if (!emailSubject.trim() || !emailBody.trim()) {
      setError('Subject and body are required.');
      return;
    }

    setSendingEmail(true);
    try {
      const ids = emailIsBulk ? selectedIds : (emailTargetId ? [emailTargetId] : []);
      if (ids.length === 0) return;

      const res = await adminApi.sendScrappedCompanyEmail({ ids, subject: emailSubject, body: emailBody });
      setSuccess(res.message || 'Emails queued for sending.');
      if (emailIsBulk) setSelectedIds([]);
    } catch (err: any) {
      setError(err.message || 'Failed to send email.');
    } finally {
      setSendingEmail(false);
      setEmailModalOpen(false);
    }
  };

  const handleTestSend = async () => {
    if (!testEmail || !emailSubject.trim() || !emailBody.trim()) return;
    setTestSending(true);
    setTestMessage({ type: '', text: '' });
    try {
      const res = await adminApi.testSendScrappedCompanyEmail({
        email: testEmail,
        subject: emailSubject,
        body: emailBody
      });
      setTestMessage({ type: 'success', text: res.message || 'Test email queued!' });
    } catch (err: any) {
      setTestMessage({ type: 'error', text: err.message || 'Test email failed.' });
    } finally {
      setTestSending(false);
    }
  };

  const confirmDelete = async () => {
    if (modalIsBulk) {
      setDeleting(true);
      try {
        await adminApi.bulkDeleteScrapedCompanies(selectedIds);
        setSuccess(`${selectedIds.length} records deleted.`);
        setSelectedIds([]);
        await loadResults();
      } catch (err: any) {
        setError(err.message || 'Bulk delete failed.');
      } finally {
        setDeleting(false);
        setModalOpen(false);
      }
    } else if (modalTargetId !== null) {
      setDeleting(true);
      try {
        await adminApi.deleteScrapedCompany(modalTargetId);
        setResults(prev => prev.filter(r => r.id !== modalTargetId));
        setTotalCount(c => c - 1);
        setSelectedIds(prev => prev.filter(x => x !== modalTargetId));
        setSuccess('Record deleted.');
      } catch (err: any) {
        setError(err.message || 'Delete failed.');
      } finally {
        setDeleting(false);
        setModalOpen(false);
      }
    }
  };

  const toggleSelect = (id: number) =>
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const toggleSelectAll = () =>
    setSelectedIds(selectedIds.length === results.length ? [] : results.map(r => r.id));

  const withEmail = results.filter(r => r.email).length;
  const withPhone = results.filter(r => r.phone).length;
  const withWebsite = results.filter(r => r.website).length;

  const groupedResults = results.reduce((acc, curr) => {
    const kw = curr.keyword || 'Unknown Keyword';
    if (!acc[kw]) acc[kw] = [];
    acc[kw].push(curr);
    return acc;
  }, {} as Record<string, any[]>);

  return (
    <div className="space-y-4 animate-in fade-in-50 duration-500">

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-black tracking-tight text-[var(--primary)] flex items-center gap-2">
            <Target size={28} className="text-[var(--secondary)]" />
            Company Hunting
          </h1>
          <p className="text-sm text-slate-500 font-medium mt-1">
            Search Google via SerpAPI to scrape and extract company contact info for email outreach.
          </p>
        </div>
        <div className='flex gap-2'>
          <Link href="/admin/mail" className="flex items-center gap-2 px-5 py-2.5 bg-secondary text-white rounded-lg font-black text-xs uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-lg shadow-emerald-600/20">
            <Mail size={15} />
            Email Campaigns
          </Link>
          <button
            onClick={() => adminApi.exportScrapedCompanies(filterKeyword || undefined)}
            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white rounded-lg font-black text-xs uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-lg shadow-emerald-600/20"
          >
            <Download size={15} />
            Export CSV
          </button>
        </div>
      </div>

      {/* Search Panel */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
        <h2 className="text-xs font-black uppercase tracking-widest text-[var(--primary)]">🎯 Hunt Companies</h2>

        <div className="flex flex-col md:flex-row gap-3">
          <input
            type="text"
            value={keyword}
            onChange={e => setKeyword(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
            placeholder="e.g. software companies Lagos Nigeria, fintech startups UK…"
            className="flex-1 h-12 px-4 rounded-xl border border-slate-200 focus:border-[var(--secondary)] outline-none font-semibold text-sm bg-slate-50 transition-all"
          />

          <select
            value={pages}
            onChange={e => setPages(Number(e.target.value))}
            className="h-12 px-4 rounded-xl border border-slate-200 font-semibold text-sm bg-slate-50 outline-none cursor-pointer min-w-[160px]"
          >
            {[1, 2, 3, 4, 5].map(n => (
              <option key={n} value={n}>{n} page{n > 1 ? 's' : ''} (~{n * 10} results)</option>
            ))}
          </select>

          <button
            onClick={handleSearch}
            disabled={searching || !keyword.trim()}
            className="h-12 px-8 bg-[var(--primary)] text-white rounded-xl font-black text-sm uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-lg shadow-[var(--primary)]/20 disabled:opacity-60 disabled:scale-100 flex items-center gap-2 whitespace-nowrap"
          >
            {searching ? <Loader2 className="animate-spin" size={16} /> : <Search size={16} />}
            {searching ? 'Hunting…' : 'Hunt'}
          </button>
        </div>

        <AnimatePresence>
          {searching && (
            <motion.div
              initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-100 rounded-xl text-amber-700 text-sm font-semibold"
            >
              <Loader2 className="animate-spin shrink-0" size={16} />
              Searching Google via SerpAPI and extracting contacts with AI… this may take 20–40 seconds.
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Feedback */}
      <AnimatePresence>
        {error && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex items-center gap-3 p-4 bg-red-50 border border-red-100 rounded-xl text-red-700 text-sm font-semibold">
            <AlertCircle size={18} /> {error}
            <button onClick={() => setError('')} className="ml-auto"><X size={16} /></button>
          </motion.div>
        )}
        {success && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-100 rounded-xl text-emerald-700 text-sm font-semibold">
            <CheckCircle2 size={18} /> {success}
            <button onClick={() => setSuccess('')} className="ml-auto"><X size={16} /></button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {[
          { label: 'Total Records', value: totalCount, color: 'blue' },
          { label: 'With Email', value: withEmail, color: 'emerald' },
          { label: 'With Phone', value: withPhone, color: 'violet' },
          { label: 'With Website', value: withWebsite, color: 'amber' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{s.label}</p>
              <p className={`text-3xl font-black mt-1 text-${s.color}-600`}>{s.value}</p>
            </div>
            <div className={`p-3 rounded-xl bg-${s.color}-50 text-${s.color}-500`}>
              {s.label === 'Total Records' ? <Building2 size={22} /> :
                s.label === 'With Email' ? <Mail size={22} /> :
                  s.label === 'With Phone' ? <Phone size={22} /> :
                    <Globe size={22} />}
            </div>
          </div>
        ))}
      </div>

      {/* Results Table */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">

        {/* Table header row */}
        <div className="p-5 border-b border-slate-100 bg-slate-50/60 flex flex-col md:flex-row gap-3 items-start md:items-center justify-between">
          <h3 className="text-sm font-black text-[var(--primary)]">Scraped Contacts</h3>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <input
              type="text"
              value={filterInput}
              onChange={e => setFilterInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleFilter()}
              placeholder="Filter by keyword…"
              className="h-9 px-3 rounded-lg border border-slate-200 text-xs font-semibold bg-white outline-none focus:border-[var(--secondary)] w-48 transition-all"
            />
            <button onClick={handleFilter}
              className="h-9 px-3 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-bold text-slate-600 transition-all">
              Filter
            </button>
            {filterKeyword && (
              <button onClick={() => { setFilterKeyword(''); setFilterInput(''); setCurrentPage(1); }}
                className="h-9 px-3 bg-red-50 hover:bg-red-100 rounded-lg text-xs font-bold text-red-500 flex items-center gap-1 transition-all">
                <X size={12} /> Clear
              </button>
            )}
            <button onClick={loadResults} disabled={loading}
              className="h-9 px-3 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-bold text-slate-600 flex items-center gap-1 transition-all">
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        {/* Bulk delete bar */}
        <AnimatePresence>
          {selectedIds.length > 0 && (
            <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }}
              className="overflow-hidden bg-red-50 border-b border-red-100">
              <div className="px-5 py-3 flex items-center gap-4">
                <span className="text-xs font-black text-red-700">{selectedIds.length} selected</span>
                <button onClick={requestBulkDelete} disabled={deleting}
                  className="flex items-center gap-1.5 px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-black uppercase tracking-wider hover:bg-red-700 transition-all disabled:opacity-60">
                  {deleting ? <Loader2 className="animate-spin" size={12} /> : <Trash2 size={12} />}
                  Delete Selected
                </button>
                <button onClick={requestBulkSendEmail}
                  className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-black uppercase tracking-wider hover:bg-blue-700 transition-all">
                  <Mail size={12} /> Email Selected
                </button>
                <button onClick={() => setSelectedIds([])} className="ml-auto text-red-400 hover:text-red-600 text-xs font-bold">
                  Deselect All
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-black uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4">
                  <input type="checkbox"
                    checked={results.length > 0 && selectedIds.length === results.length}
                    onChange={toggleSelectAll}
                    className="rounded cursor-pointer" />
                </th>
                <th className="py-3 px-0">Company</th>
                <th className="py-3 px-0">Contact</th>
                <th className="py-3 px-0">Location</th>
                <th className="py-3 px-0">Scraped</th>
                <th className="py-3 pl-1 pr-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan={6} className="py-16 text-center">
                  <Loader2 className="animate-spin text-[var(--secondary)] mx-auto" size={32} />
                </td></tr>
              ) : results.length === 0 ? (
                <tr><td colSpan={6} className="py-16 text-center">
                  <div className="space-y-3">
                    <Target className="mx-auto text-slate-300" size={40} />
                    <p className="text-sm font-bold text-slate-400">
                      {filterKeyword ? 'No results for this filter.' : 'No companies scraped yet. Type a keyword and click Hunt!'}
                    </p>
                  </div>
                </td></tr>
              ) : (Object.entries(groupedResults) as [string, any[]][]).map(([groupKeyword, groupItems]) => (
                <React.Fragment key={groupKeyword}>
                  <tr className="bg-slate-100/50 border-b border-slate-100">
                    <td colSpan={6} className="py-2.5 px-4 text-xs font-black text-[var(--primary)] uppercase tracking-widest">
                      {groupKeyword} <span className="text-slate-400 font-semibold ml-2">({groupItems.length})</span>
                    </td>
                  </tr>
                  {groupItems.map((r) => (
                    <tr key={r.id} className={`hover:bg-slate-50/70 transition-colors ${selectedIds.includes(r.id) ? 'bg-blue-50/40' : ''}`}>
                      <td className="py-3 px-4">
                        <input type="checkbox" checked={selectedIds.includes(r.id)}
                          onChange={() => toggleSelect(r.id)} className="rounded cursor-pointer" />
                      </td>
                      <td className="py-3 px-0">
                        <span className="flex items-start gap-2 font-bold text-sm text-slate-800">
                          <Building2 size={14} className="text-slate-400 shrink-0 mt-0.5" />
                          <span className="max-w-[180px] break-words whitespace-normal leading-tight">{r.name || <span className="text-slate-300 font-normal italic">—</span>}</span>
                        </span>
                      </td>
                      <td className="py-3 px-0 space-y-1.5">
                        {r.email ? (
                          <a href={`mailto:${r.email}`} className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline max-w-[180px] truncate">
                            <Mail size={12} /> {r.email}
                          </a>
                        ) : null}
                        {r.phone ? (
                          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                            <Phone size={12} className="text-slate-400" /> {r.phone}
                          </span>
                        ) : null}
                        {!r.email && !r.phone && <span className="text-slate-300 text-xs italic">—</span>}
                      </td>
                      <td className="py-3 px-0 space-y-1.5">
                        {r.address ? (
                          <div
                            onClick={() => { navigator.clipboard.writeText(r.address); setSuccess('Address copied!'); }}
                            className="flex items-start gap-1.5 group cursor-pointer"
                            title="Click to copy address"
                          >
                            <MapPin size={12} className="text-slate-400 shrink-0 mt-0.5" />
                            <span className="text-xs text-slate-600 max-w-[150px] truncate group-hover:text-[var(--primary)] transition-colors">{r.address}</span>
                            <Copy size={12} className="text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mt-0.5" />
                          </div>
                        ) : null}
                        {r.website ? (
                          <a href={r.website} target="_blank" rel="noopener noreferrer"
                            className="flex items-center gap-1 text-xs font-semibold text-violet-600 hover:underline max-w-[140px] truncate">
                            <Globe size={12} /> {r.website.replace(/^https?:\/\//, '')}
                          </a>
                        ) : null}
                        {!r.address && !r.website && <span className="text-slate-300 text-xs italic">—</span>}
                      </td>

                      <td className="py-3 px-0 text-xs text-slate-400 font-medium whitespace-nowrap">
                        {r.created_at ? new Date(r.created_at).toLocaleDateString() : '—'}
                      </td>
                      <td className="py-3 pl-1 pr-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => requestSendEmail(r.id, r.email)}
                            className="p-2 bg-blue-50 hover:bg-blue-100 text-blue-500 hover:text-blue-600 rounded-lg transition-all" title="Send Email">
                            <Mail size={14} />
                          </button>
                          <button onClick={() => requestDelete(r.id)}
                            className="p-2 bg-red-50 hover:bg-red-100 text-red-400 hover:text-red-600 rounded-lg transition-all" title="Delete">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-5 border-t border-slate-100 bg-slate-50/40 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400">
              Page {currentPage} of {totalPages} · {totalCount} total
            </span>
            <div className="flex gap-2">
              <button onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
                className="h-9 px-3 border border-slate-200 rounded-lg text-xs font-bold disabled:opacity-40 hover:bg-slate-100 transition-all flex items-center gap-1">
                <ChevronLeft size={14} /> Prev
              </button>
              <button onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="h-9 px-3 border border-slate-200 rounded-lg text-xs font-bold disabled:opacity-40 hover:bg-slate-100 transition-all flex items-center gap-1">
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {modalOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100]"
              onClick={() => setModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] max-w-md bg-white rounded-3xl shadow-2xl z-[101] overflow-hidden"
            >
              <div className="p-6 text-center space-y-4">
                <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-2">
                  <Trash2 size={28} />
                </div>
                <h3 className="text-xl font-black text-slate-800">
                  {modalIsBulk ? `Delete ${selectedIds.length} Records?` : 'Delete this record?'}
                </h3>
                <p className="text-sm font-medium text-slate-500">
                  This action cannot be undone. Are you sure you want to permanently delete {modalIsBulk ? 'these items' : 'this item'}?
                </p>
                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => setModalOpen(false)}
                    disabled={deleting}
                    className="flex-1 h-12 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-sm transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmDelete}
                    disabled={deleting}
                    className="flex-1 h-12 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold text-sm transition-all shadow-lg shadow-red-500/20 flex items-center justify-center gap-2"
                  >
                    {deleting ? <Loader2 className="animate-spin" size={18} /> : 'Delete'}
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Email Modal */}
      <AnimatePresence>
        {emailModalOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100]"
              onClick={() => !sendingEmail && setEmailModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] max-w-lg bg-white rounded-3xl shadow-2xl z-[101] overflow-hidden"
            >
              <div className="p-6 space-y-4">
                <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                  <div className="w-10 h-10 bg-blue-50 text-blue-500 rounded-xl flex items-center justify-center">
                    <Mail size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-800">
                      {emailIsBulk ? `Email ${selectedIds.length} Companies` : 'Send Marketing Email'}
                    </h3>
                    <p className="text-xs font-semibold text-slate-500">
                      {emailIsBulk
                        ? 'Emails will be queued and sent in the background.'
                        : (emailTargetAddress ? `To: ${emailTargetAddress}` : 'No email address found for this company.')}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Subject Line</label>
                    <input type="text" value={emailSubject} onChange={e => setEmailSubject(e.target.value)}
                      placeholder="e.g. Partnership Opportunity"
                      className="w-full h-11 px-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:border-blue-500 transition-colors" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Email Body (HTML supported)</label>
                    <textarea value={emailBody} onChange={e => setEmailBody(e.target.value)}
                      placeholder="Hi there,<br><br>We are..."
                      className="w-full h-40 p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500 transition-colors resize-none" />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-3">
                  <label className="block text-xs font-bold text-slate-600">Send Test Email</label>
                  <div className="flex gap-2">
                    <input type="email" value={testEmail} onChange={e => setTestEmail(e.target.value)}
                      placeholder="test@example.com"
                      className="flex-1 h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500 transition-colors" />
                    <button type="button" onClick={handleTestSend} disabled={testSending || !testEmail || !emailSubject.trim() || !emailBody.trim()}
                      className="h-10 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5 disabled:opacity-50">
                      {testSending ? <Loader2 className="animate-spin" size={14} /> : <Mail size={14} />}
                      Test
                    </button>
                  </div>
                  {testMessage.text && (
                    <p className={`text-xs font-semibold ${testMessage.type === 'error' ? 'text-red-500' : 'text-green-500'}`}>
                      {testMessage.text}
                    </p>
                  )}
                </div>

                <div className="flex gap-3 pt-2 mt-4">
                  <button onClick={() => { setEmailModalOpen(false); setTestMessage({ type: '', text: '' }); }} disabled={sendingEmail}
                    className="flex-1 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-sm transition-all">
                    Cancel
                  </button>
                  <button onClick={handleSendEmail} disabled={sendingEmail || !emailSubject.trim() || !emailBody.trim()}
                    className="flex-1 h-11 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 disabled:opacity-50">
                    {sendingEmail ? <Loader2 className="animate-spin" size={16} /> : <Mail size={16} />}
                    {sendingEmail ? 'Queuing...' : 'Send Email'}
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </div>
  );
}
