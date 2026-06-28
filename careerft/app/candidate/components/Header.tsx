'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Search, Bell, Menu, User, Settings, Briefcase, LogOut, Home, X, Loader2, BookOpen, Globe, Building2 } from 'lucide-react';
import { getImageUrl, toLower } from '@/lib/util';
import { logout as clientLogout } from '@/lib/auth-client';
import NotificationDropdown from '@/app/components/shared/NotificationDropdown';
import ChatUnreadBadge from '@/app/components/shared/ChatUnreadBadge';
import toast from 'react-hot-toast';
import { jobBoardApi } from '@/lib/api';

interface HeaderProps {
  user: {
    email: string;
    name: string;
    avatar?: string;
  };
  onMenuClick: () => void;
}

interface SearchResults {
  jobs: { slug: string; title: string; company: { name: string } | null; location: string | null }[];
  blogs: { slug: string; title: string; category: { name: string } | null }[];
  destinations: { slug: string; name: string; country: string | null }[];
  companies: { slug: string; name: string; logo: string | null; website: string | null }[];
}

export default function Header({ user, onMenuClick }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // Global Search State
  const [inputValue, setInputValue] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<SearchResults | null>(null);
  const searchRef = useRef<HTMLDivElement | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onResize = () => setIsMobile(typeof window !== 'undefined' ? window.innerWidth < 768 : false);
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [menuOpen]);

  // Debounced global search across jobs, blogs, travels, and companies
  const runSearch = useCallback(async (q: string) => {
    if (!q || q.trim().length < 2) {
      setResults(null);
      setIsSearchOpen(false);
      return;
    }

    setIsSearching(true);
    setIsSearchOpen(true);

    try {
      const data = await jobBoardApi.globalSearch(q);
      setResults({
        jobs: (data.jobs || []).slice(0, 10),
        blogs: (data.blogs || []).slice(0, 10),
        destinations: (data.destinations || []).slice(0, 10),
        companies: (data.companies || []).slice(0, 10),
      });
    } catch {
      setResults({ jobs: [], blogs: [], destinations: [], companies: [] });
    } finally {
      setIsSearching(false);
    }
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputValue(val);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => runSearch(val), 300);
  };

  const handleResultClick = () => {
    setIsSearchOpen(false);
    setResults(null);
    setInputValue('');
  };

  const handleClear = () => {
    setInputValue('');
    setResults(null);
    setIsSearchOpen(false);
    if (debounceRef.current) clearTimeout(debounceRef.current);
  };

  const hasResults = results && (
    results.jobs.length > 0 ||
    results.blogs.length > 0 ||
    results.destinations.length > 0 ||
    results.companies.length > 0
  );

  const showDropdown = isSearchOpen && inputValue.trim().length >= 2;

  // lock body scroll on mobile drawer
  useEffect(() => {
    if (menuOpen && isMobile) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = prev; };
    }
    return;
  }, [menuOpen, isMobile]);

  const doLogout = async () => {
    setMenuOpen(false);
    try {
      await clientLogout();
    } catch (e) {
      toast.error('Failed to logout.');
    }
  };

  return (
    <header className="h-20 bg-white border-b border-slate-100 flex items-center justify-between px-3 md:px-8 sticky top-0 z-30">
      <div className="flex items-center gap-1">
        <button
          onClick={onMenuClick}
          className="p-2 lg:hidden text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
        >
          <Menu size={24} />
        </button>

        <Link href="/" className="flex items-center gap-2">
          <img src="/logos/logo.png" alt="Logo" className="h-10 w-auto" />
        </Link>
        <div className="h-8 w-px bg-slate-100 hidden md:block" />
        <h2 className="text-lg font-black text-primary hidden md:block">My Dashboard</h2>
      </div>

      <div className="flex items-center gap-1 md:gap-3">
        {/* Global Search Component */}
        <div ref={searchRef} className="relative hidden md:block w-64 lg:w-80">
          <div className="relative">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
              {isSearching ? <Loader2 size={16} className="animate-spin text-blue-600" /> : <Search size={16} />}
            </div>
            <input
              type="text"
              value={inputValue}
              onChange={handleInputChange}
              onFocus={() => inputValue.trim().length >= 2 && setIsSearchOpen(true)}
              placeholder="Search jobs, blogs, travels..."
              className="w-full pl-9 pr-8 py-2 bg-slate-50 border-none rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
            />
            {inputValue && (
              <button
                type="button"
                onClick={handleClear}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-slate-400 hover:bg-slate-200"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Search Dropdown */}
          {showDropdown && (
            <div className="absolute top-[calc(100%+8px)] left-0 right-0 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-150 text-left">
              {isSearching && !results && (
                <div className="p-4 space-y-3">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="flex items-center gap-3 animate-pulse">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 shrink-0" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3 bg-slate-100 rounded w-3/4" />
                        <div className="h-2 bg-slate-100 rounded w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!isSearching && results && !hasResults && (
                <div className="px-5 py-6 text-center">
                  <div className="text-xl mb-1">🔍</div>
                  <p className="text-sm font-semibold text-slate-700">No results for "{inputValue}"</p>
                  <p className="text-xs text-slate-400 mt-0.5">Try a different keyword</p>
                </div>
              )}

              {results && hasResults && (
                <div className="max-h-[380px] overflow-y-auto py-2">
                  {/* Jobs Section */}
                  {results.jobs.length > 0 && (
                    <div>
                      <div className="px-4 pt-2 pb-1 flex items-center gap-2">
                        <Briefcase size={11} className="text-blue-600" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Jobs</span>
                      </div>
                      {results.jobs.map((job) => (
                        <Link
                          key={job.slug}
                          href={`/jobs/${job.slug}`}
                          onClick={handleResultClick}
                          className="flex items-center gap-3 px-4 py-2 hover:bg-slate-50 transition-colors group"
                        >
                          <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                            <Briefcase size={13} className="text-blue-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-slate-800 truncate group-hover:text-blue-600 transition-colors">
                              {job.title}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {job.company?.name ?? 'Company'}{job.location ? ` · ${job.location}` : ''}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}

                  {/* Blog Section */}
                  {results.blogs.length > 0 && (
                    <div>
                      <div className="px-4 pt-2 pb-1 flex items-center gap-2 border-t border-slate-50 mt-1">
                        <BookOpen size={11} className="text-emerald-500" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Articles</span>
                      </div>
                      {results.blogs.map((post) => (
                        <Link
                          key={post.slug}
                          href={`/blog/${post.slug}`}
                          onClick={handleResultClick}
                          className="flex items-center gap-3 px-4 py-2 hover:bg-slate-50 transition-colors group"
                        >
                          <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
                            <BookOpen size={13} className="text-emerald-500" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-slate-800 truncate group-hover:text-emerald-600 transition-colors">
                              {post.title}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {post.category?.name ?? 'Article'}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}

                  {/* Travel Section */}
                  {results.destinations.length > 0 && (
                    <div>
                      <div className="px-4 pt-2 pb-1 flex items-center gap-2 border-t border-slate-50 mt-1">
                        <Globe size={11} className="text-violet-500" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Travel & Visa</span>
                      </div>
                      {results.destinations.map((dest) => (
                        <Link
                          key={dest.slug}
                          href={`/travel/${dest.slug}`}
                          onClick={handleResultClick}
                          className="flex items-center gap-3 px-4 py-2 hover:bg-slate-50 transition-colors group"
                        >
                          <div className="w-7 h-7 rounded-lg bg-violet-50 flex items-center justify-center shrink-0">
                            <Globe size={13} className="text-violet-500" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-slate-800 truncate group-hover:text-violet-600 transition-colors">
                              {dest.name}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {dest.country ?? 'Destination'}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}

                  {/* Companies Section */}
                  {results.companies.length > 0 && (
                    <div>
                      <div className="px-4 pt-2 pb-1 flex items-center gap-2 border-t border-slate-50 mt-1">
                        <Building2 size={11} className="text-amber-500" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Companies</span>
                      </div>
                      {results.companies.map((comp) => (
                        <Link
                          key={comp.slug}
                          href={`/companies/${comp.slug}`}
                          onClick={handleResultClick}
                          className="flex items-center gap-3 px-4 py-2 hover:bg-slate-50 transition-colors group"
                        >
                          <div className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center shrink-0">
                            <Building2 size={13} className="text-amber-500" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-slate-800 truncate group-hover:text-amber-600 transition-colors">
                              {comp.name}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {comp.website ?? 'Company'}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
        <ChatUnreadBadge messagesHref="/candidate/messages" />
        <NotificationDropdown />
        <div className="flex items-center gap-3 pl-4 border-l border-slate-100">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-[#071275]">{user.name}</p>
            <p className="text-xs text-slate-400 font-medium">{toLower(user.email)}</p>
          </div>
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen(v => !v)}
              className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-black overflow-hidden relative focus:outline-none focus:ring-2 focus:ring-blue-300"
              aria-expanded={menuOpen}
              aria-label="User menu"
            >
              {user.avatar ? (
                <img
                  src={getImageUrl(user.avatar)}
                  alt={user.name}
                  className="w-full h-full object-cover"
                  onError={(e) => { (e.target as HTMLImageElement).src = 'https://placehold.co/150?text=' + user.name.charAt(0); }}
                />
              ) : (
                <span>{user.name.charAt(0)}</span>
              )}
            </button>

            {menuOpen && (
              isMobile ? (
                <div className="fixed inset-0 z-40">
                  <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
                  <div className="absolute left-0 right-0 bottom-0 mx-auto max-w-lg rounded-t-2xl bg-white shadow-2xl p-5 max-h-[85vh] overflow-auto animate-slide-up">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="w-14 h-14 rounded-lg bg-slate-100 overflow-hidden flex items-center justify-center">
                        {user.avatar ? (
                          <img src={getImageUrl(user.avatar)} alt={user.name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-lg font-black text-slate-700">{user.name.charAt(0)}</span>
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-lg text-slate-900">{user.name}</p>
                        <p className="text-sm text-slate-500">{toLower(user.email)}</p>
                      </div>
                      <button onClick={() => setMenuOpen(false)} className="ml-auto p-2 text-slate-500"><X size={20} /></button>
                    </div>

                    <nav className="grid gap-1">
                      <Link href="/candidate" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50">
                        <Home size={18} />
                        <span className="font-medium">Dashboard</span>
                      </Link>
                      <Link href="/candidate/applications" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50">
                        <Briefcase size={18} />
                        <span className="font-medium">Applications</span>
                      </Link>
                      <Link href="/candidate/profile" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50">
                        <User size={18} />
                        <span className="font-medium">Profile</span>
                      </Link>
                      <Link href="/candidate/settings" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50">
                        <Settings size={18} />
                        <span className="font-medium">Settings</span>
                      </Link>

                    </nav>

                    <div className="mt-4 mb-12">
                      <button onClick={doLogout} className="w-full bg-red-600 text-white py-2.5 rounded-lg hover:bg-red-700 flex items-center justify-center gap-2">
                        <LogOut size={16} />
                        <span className="font-semibold">Sign out</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-slate-100 z-40">
                  <div className="p-3 border-b border-slate-100">
                    <p className="font-bold text-slate-900 text-sm">{user.name}</p>
                    <p className="text-xs text-slate-500">{toLower(user.email)}</p>
                  </div>
                  <nav className="flex flex-col">
                    <Link href="/candidate" onClick={() => setMenuOpen(false)} className="px-4 py-2 hover:bg-slate-50">Dashboard</Link>
                    <Link href="/candidate/profile" onClick={() => setMenuOpen(false)} className="px-4 py-2 hover:bg-slate-50">Profile</Link>
                    <Link href="/candidate/settings" onClick={() => setMenuOpen(false)} className="px-4 py-2 hover:bg-slate-50">Settings</Link>
                    <Link href="/candidate/applications" onClick={() => setMenuOpen(false)} className="px-4 py-2 hover:bg-slate-50">Applications</Link>
                    <button onClick={doLogout} className="w-full text-left px-4 py-2 text-red-600 hover:bg-red-50">Logout</button>
                  </nav>
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
