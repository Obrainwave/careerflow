'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { Search, Rocket, User, LogOut, Briefcase, BookOpen, Globe, Building2, Loader2, X, PlusCircle, Menu } from 'lucide-react';
import { AuthUser, logout } from '../../../lib/auth-client';
import { jobBoardApi } from '@/lib/api';

interface HeaderProps {
  onSearch?: (q: string) => void;
  searchQuery?: string;
  flow?: 'jobs' | 'blog' | 'travel';
}

interface SearchResults {
  jobs: { slug: string; title: string; company: { name: string } | null; location: string | null }[];
  blogs: { slug: string; title: string; category: { name: string } | null }[];
  destinations: { slug: string; name: string; country: string | null }[];
  companies: { slug: string; name: string; logo: string | null; website: string | null }[];
}

export default function Header({ onSearch, searchQuery = '', flow = 'jobs' }: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [inputValue, setInputValue] = useState(searchQuery);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Search dropdown state
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<SearchResults | null>(null);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const mobileInputRef = useRef<HTMLInputElement | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setInputValue(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        setUser(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced search across all content types
  const runSearch = useCallback(async (q: string) => {
    if (!q || q.trim().length < 2) {
      setResults(null);
      setIsSearchOpen(false);
      return;
    }

    setIsSearching(true);
    setIsSearchOpen(true);

    try {
      // Single fast request — no AI/embeddings, instant typeahead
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

  const getPlaceholder = () => {
    if (flow === 'jobs') return 'Search jobs, companies, skills...';
    if (flow === 'blog') return 'Search articles, guides, insights...';
    if (flow === 'travel') return 'Search destinations, countries...';
    return 'Search...';
  };

  const publicLinks = [
    { label: 'Blog', href: '/blog' },
    { label: 'Jobs', href: '/jobs' },
    { label: 'Travel & Visa', href: '/travel' },
    { label: 'Resume Builder', href: '/resume-builder' },
    { label: 'Interviews', href: '/interviews', isNew: true },
    { label: 'About', href: '/about' },
    { label: 'Contact', href: '/contact' },
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputValue(val);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => runSearch(val), 300);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsSearchOpen(false);
      setIsMobileSearchOpen(false);
      setInputValue('');
      setResults(null);
    }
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch?.(inputValue);
    setIsSearchOpen(false);
  };

  const handleAction = () => {
    if (user) {
      if (user.role === 'admin' || user.role === 'superadmin') {
        router.push('/admin');
      } else if (user.role === 'company') {
        router.push('/company/jobs/create');
      } else if (user.role === 'user') {
        router.push('/jobs');
      } else if (user.role === 'interviewer') {
        router.push('/interviewer');
      } else {
        router.push('/candidate');
      }
    } else {
      router.push('/login');
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
  };

  const hasResults = results && (
    results.jobs.length > 0 ||
    results.blogs.length > 0 ||
    results.destinations.length > 0 ||
    results.companies.length > 0
  );

  const showDropdown = isSearchOpen && inputValue.trim().length >= 2;

  return (
    <header className="sticky top-0 z-50 w-full bg-white border-b border-slate-100">
      <div className="max-w-[1280px] mx-auto px-1 sm:px-2 lg:px-4 h-20 flex items-center justify-between gap-4 md:gap-8">

        {/* Left Side: Logo & Nav */}
        <div className="flex items-center gap-1 md:gap-12">
          {/* Mobile: hamburger menu left of logo */}
          <div className="md:hidden">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="p-2.5 rounded-xl text-slate-600 hover:bg-slate-50 transition-all"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
          </div>
          <Link href="/" className="flex items-center gap-3 shrink-0 group">
            <img
              src="/logos/logo.png"
              alt="CareerFlow Logo"
              className="h-10 md:h-12 w-auto transition-transform group-hover:scale-105 duration-300"
            />
          </Link>

          <nav className="hidden lg:flex items-center gap-5">
            {[
              { label: 'Blog', href: '/blog' },
              { label: 'Jobs', href: '/jobs' },
              { label: 'Travel & Visa', href: '/travel' },
              { label: 'Resume Builder', href: '/resume-builder' },
              { label: 'Interviews', href: '/interviews', isNew: true },
            ].map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`flex items-center gap-1.5 text-[14px] font-bold transition-colors ${isActive ? 'text-[#1a45d0]' : 'text-slate-600 hover:text-[#1a45d0]'}`}
                >
                  {item.label}
                  {"isNew" in item && item.isNew && (
                    <span className="px-1.5 py-0.5 rounded-full bg-red-100 text-red-600 text-[9px] font-bold uppercase tracking-wider">New</span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Center: Global Search Bar */}
        <div ref={searchRef} className="max-w-[350px] flex-1 relative hidden md:block">
          <form onSubmit={handleSubmit}>
            {/* Search Icon */}
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 z-10 pointer-events-none">
              {isSearching
                ? <Loader2 size={16} className="animate-spin text-[#1a45d0]" />
                : <Search size={16} />
              }
            </div>

            <input
              type="text"
              value={inputValue}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              onFocus={() => inputValue.trim().length >= 2 && setIsSearchOpen(true)}
              placeholder={getPlaceholder()}
              className="w-full h-11 pl-11 pr-10 rounded-xl border-none outline-none font-medium transition-all bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#1a45d0]/10 text-slate-700 placeholder:text-slate-400"
            />

            {/* Clear button */}
            {inputValue && (
              <button
                type="button"
                onClick={handleClear}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-300 hover:text-slate-500 hover:bg-slate-100 transition-all"
              >
                <X size={14} />
              </button>
            )}
          </form>

          {/* Dropdown */}
          {showDropdown && (
            <div className="absolute top-[calc(100%+8px)] left-0 right-0 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-150">

              {/* Loading skeleton */}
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

              {/* No results */}
              {!isSearching && results && !hasResults && (
                <div className="px-5 py-8 text-center">
                  <div className="text-2xl mb-2">🔍</div>
                  <p className="text-sm font-semibold text-slate-700">No results for "{inputValue}"</p>
                  <p className="text-xs text-slate-400 mt-1">Try a different keyword</p>
                </div>
              )}

              {/* Results */}
              {results && hasResults && (
                <div className="max-h-[420px] overflow-y-auto py-2">

                  {/* Jobs Section */}
                  {results.jobs.length > 0 && (
                    <div>
                      <div className="px-4 pt-3 pb-1 flex items-center gap-2">
                        <Briefcase size={11} className="text-[#1a45d0]" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Jobs</span>
                      </div>
                      {results.jobs.map((job) => (
                        <Link
                          key={job.slug}
                          href={`/jobs/${job.slug}`}
                          onClick={handleResultClick}
                          className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 transition-colors group"
                        >
                          <div className="w-8 h-8 rounded-lg bg-[#1a45d0]/8 flex items-center justify-center shrink-0">
                            <Briefcase size={14} className="text-[#1a45d0]" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-slate-800 truncate group-hover:text-[#1a45d0] transition-colors">
                              {job.title}
                            </p>
                            <p className="text-xs text-slate-400 truncate">
                              {job.company?.name ?? 'Company'}{job.location ? ` · ${job.location}` : ''}
                            </p>
                          </div>
                        </Link>
                      ))}
                      {(results.blogs.length > 0 || results.destinations.length > 0) && (
                        <div className="mx-4 my-1 border-t border-slate-50" />
                      )}
                    </div>
                  )}

                  {/* Blog Section */}
                  {results.blogs.length > 0 && (
                    <div>
                      <div className="px-4 pt-3 pb-1 flex items-center gap-2">
                        <BookOpen size={11} className="text-emerald-500" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Articles</span>
                      </div>
                      {results.blogs.map((post) => (
                        <Link
                          key={post.slug}
                          href={`/blog/${post.slug}`}
                          onClick={handleResultClick}
                          className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 transition-colors group"
                        >
                          <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
                            <BookOpen size={14} className="text-emerald-500" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-slate-800 truncate group-hover:text-emerald-600 transition-colors">
                              {post.title}
                            </p>
                            <p className="text-xs text-slate-400 truncate">
                              {post.category?.name ?? 'Article'}
                            </p>
                          </div>
                        </Link>
                      ))}
                      {results.destinations.length > 0 && (
                        <div className="mx-4 my-1 border-t border-slate-50" />
                      )}
                    </div>
                  )}

                  {/* Travel Section */}
                  {results.destinations.length > 0 && (
                    <div>
                      <div className="px-4 pt-3 pb-1 flex items-center gap-2">
                        <Globe size={11} className="text-violet-500" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Career Path</span>
                      </div>
                      {results.destinations.map((dest) => (
                        <Link
                          key={dest.slug}
                          href={`/travel/${dest.slug}`}
                          onClick={handleResultClick}
                          className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 transition-colors group"
                        >
                          <div className="w-8 h-8 rounded-lg bg-violet-50 flex items-center justify-center shrink-0">
                            <Globe size={14} className="text-violet-500" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-slate-800 truncate group-hover:text-violet-600 transition-colors">
                              {dest.name}
                            </p>
                            <p className="text-xs text-slate-400 truncate">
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
                      <div className="px-4 pt-3 pb-1 flex items-center gap-2">
                        <Building2 size={11} className="text-amber-500" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Companies</span>
                      </div>
                      {results.companies.map((comp) => (
                        <Link
                          key={comp.slug}
                          href={`/companies/${comp.slug}`}
                          onClick={handleResultClick}
                          className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 transition-colors group"
                        >
                          <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center shrink-0">
                            <Building2 size={14} className="text-amber-500" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-slate-800 truncate group-hover:text-amber-600 transition-colors">
                              {comp.name}
                            </p>
                            <p className="text-xs text-slate-400 truncate">
                              {comp.website ?? 'Company'}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}

                  {/* Footer: See all results */}
                  <div className="border-t border-slate-50 mt-1 px-4 py-2.5">
                    <button
                      onClick={() => { onSearch?.(inputValue); setIsSearchOpen(false); }}
                      className="w-full text-center text-xs font-bold text-[#1a45d0] hover:text-[#1538a8] transition-colors py-1"
                    >
                      See all results for "{inputValue}" →
                    </button>
                  </div>

                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Side: Actions */}
        <div className="flex items-center gap-2 md:gap-6 shrink-0">
          {/* Mobile: search icon */}
          <div className="md:hidden">
            <button
              onClick={() => {
                setIsMobileSearchOpen(true);
                // focus after open
                setTimeout(() => mobileInputRef.current?.focus(), 50);
              }}
              className="p-2.5 rounded-xl text-slate-600 hover:bg-slate-50 transition-all"
              aria-label="Search"
            >
              <Search size={18} />
            </button>
          </div>
          {(!loading && (!user || (user.role !== 'admin' && user.role !== 'superadmin'))) ? (
            <button
              onClick={handleAction}
              className="hidden md:flex bg-[#1a45d0] text-white px-5 py-2.5 rounded-xl font-bold text-[14px] transition-all hover:bg-[#1538a8] active:scale-95 shadow-sm items-center gap-2"
            >
              {user?.role === 'user' ? (
                <>
                  <Briefcase size={18} />
                  <span>Explore Jobs</span>
                </>
              ) : (
                <>
                  <PlusCircle size={18} />
                  <span>Post a Job</span>
                </>
              )}
            </button>
          ) : (
            <button
              onClick={handleAction}
              className="bg-[#1a45d0] text-white px-3 md:px-5 py-2.5 rounded-xl font-bold text-[14px] transition-all hover:bg-[#1538a8] active:scale-95 shadow-sm"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <div className="flex items-center gap-2">
                  <Rocket size={18} />
                  <span className="hidden md:block">Dashboard</span>
                </div>
              )}
            </button>
          )}
          {!loading && user && (
            <div className="flex items-center gap-1">
              {user && (
                <Link
                  href={user.role === 'company' ? '/company' : user.role === 'user' ? '/candidate' : user.role === 'interviewer' ? '/interviewer' : '/admin'}
                  className="p-2.5 rounded-xl text-slate-400 hover:text-[#1a45d0] hover:bg-slate-50 transition-all active:scale-95"
                  title="My Dashboard"
                >
                  <User size={20} />
                </Link>
              )}
              <button
                onClick={handleLogout}
                className="p-2.5 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all active:scale-95"
                title="Logout"
              >
                <LogOut size={20} />
              </button>
            </div>
          )}
          {!loading && !user && (
            <div className="flex items-center gap-1 mr-2">
              <Link href="/login" className="text-[14px] font-bold text-slate-700 hover:text-[#1a45d0]">
                Sign In
              </Link>
              <span className="text-slate-400">|</span>
              <Link href="/register" className="text-[14px] font-bold text-slate-700 hover:text-[#1a45d0]">
                Sign Up
              </Link>
            </div>
          )}
        </div>

      </div>

      {/* Mobile Menu Drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
          />

          <aside className="absolute left-0 top-0 h-full w-[78%] max-w-xs bg-white shadow-2xl border-r border-slate-100 p-4 transform animate-in slide-in-from-left-3 duration-200 flex flex-col">
            <div className="flex items-center justify-between mb-2">
              <Link href="/" className="flex items-center gap-3">
                <img src="/logos/logo.png" alt="CareerFlow" className="h-9 w-auto" />
              </Link>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 rounded-md text-slate-600 hover:bg-slate-50 transition-colors"
                aria-label="Close menu"
              >
                <X size={18} />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto divide-y divide-slate-100">
              <div className="py-2 space-y-1">
                {publicLinks.map(item => {
                  const Icon = item.label === 'Blog' ? BookOpen : item.label === 'Jobs' ? Briefcase : item.label === 'Travel & Visa' ? Globe : User;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-2.5 py-2 px-2 rounded-md hover:bg-slate-50 transition-colors text-slate-800 font-semibold"
                    >
                      <span className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
                        <Icon size={15} />
                      </span>
                      <span className="flex items-center gap-2">
                        {item.label}
                        {"isNew" in item && item.isNew && (
                          <span className="px-1.5 py-0.5 rounded-full bg-red-100 text-red-600 text-[9px] font-bold uppercase tracking-wider">New</span>
                        )}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </nav>

            <div className="mb-15 pt-4 border-t border-slate-100">
              <div className="flex flex-col gap-2">
                {!user && (
                  <div className="flex flex-row gap-1">
                    <Link href="/login" onClick={() => setIsMobileMenuOpen(false)} className="w-full text-center py-2 rounded-md font-bold text-[#1a45d0] border border-[#1a45d0]/10">
                      Sign In
                    </Link>
                    <Link href="/register" onClick={() => setIsMobileMenuOpen(false)} className="w-full text-center py-2 rounded-md font-bold text-white bg-primary">
                      Sign Up
                    </Link>
                  </div>
                )}

                {user && (
                  <div className="flex flex-row gap-1">
                    <Link href={user.role === 'company' ? '/company' : '/candidate'} onClick={() => setIsMobileMenuOpen(false)} className="w-full text-center py-2 rounded-md font-bold text-white bg-primary">
                      Account
                    </Link>
                    <button onClick={() => { handleLogout(); setIsMobileMenuOpen(false); }} className="w-full text-center rounded-md py-2 font-semibold bg-red-100 text-red-500">
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Mobile Search Modal */}
      {isMobileSearchOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setIsMobileSearchOpen(false)} />
          <div className="absolute left-1/2 top-14 -translate-x-1/2 w-[92%] max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-100 p-4">
            <form onSubmit={handleSubmit}>
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 z-10">
                  {isSearching ? <Loader2 size={16} className="animate-spin text-[#1a45d0]" /> : <Search size={16} />}
                </div>
                <input
                  ref={mobileInputRef}
                  type="text"
                  value={inputValue}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyDown}
                  onFocus={() => inputValue.trim().length >= 2 && setIsSearchOpen(true)}
                  placeholder={getPlaceholder()}
                  className="w-full h-11 pl-11 pr-10 rounded-xl border-none outline-none font-medium transition-all bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#1a45d0]/10 text-slate-700 placeholder:text-slate-400"
                />
                {inputValue && (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-300 hover:text-slate-500 hover:bg-slate-100 transition-all"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </form>

            {/* Mobile results area uses same structure as dropdown */}
            <div className="mt-3">
              {isSearching && !results && (
                <div className="p-2 space-y-2">
                  {[1, 2].map(i => (
                    <div key={i} className="flex items-center gap-3 animate-pulse">
                      <div className="w-8 h-8 rounded-lg bg-slate-100" />
                      <div className="flex-1 space-y-1">
                        <div className="h-3 bg-slate-100 rounded w-3/4" />
                        <div className="h-2 bg-slate-100 rounded w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!isSearching && results && results.jobs.length === 0 && results.blogs.length === 0 && results.destinations.length === 0 && (
                <div className="px-4 py-6 text-center">
                  <div className="text-2xl mb-2">🔍</div>
                  <p className="text-sm font-semibold text-slate-700">No results for "{inputValue}"</p>
                </div>
              )}

              {results && (
                <div className="max-h-[50vh] overflow-y-auto">
                  {results.jobs.length > 0 && (
                    <div>
                      <div className="px-2 pt-2 pb-1 flex items-center gap-2">
                        <Briefcase size={11} className="text-[#1a45d0]" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Jobs</span>
                      </div>
                      {results.jobs.map(job => (
                        <Link key={job.slug} href={`/jobs/${job.slug}`} onClick={() => { handleResultClick(); setIsMobileSearchOpen(false); }} className="flex items-center gap-3 px-3 py-2 hover:bg-slate-50 transition-colors">
                          <div className="w-8 h-8 rounded-lg bg-[#1a45d0]/8 flex items-center justify-center shrink-0">
                            <Briefcase size={14} className="text-[#1a45d0]" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-slate-800 truncate">{job.title}</p>
                            <p className="text-xs text-slate-400 truncate">{job.company?.name ?? 'Company'}{job.location ? ` · ${job.location}` : ''}</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}

                  {results.blogs.length > 0 && (
                    <div>
                      <div className="px-2 pt-2 pb-1 flex items-center gap-2">
                        <BookOpen size={11} className="text-emerald-500" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Articles</span>
                      </div>
                      {results.blogs.map(post => (
                        <Link key={post.slug} href={`/blog/${post.slug}`} onClick={() => { handleResultClick(); setIsMobileSearchOpen(false); }} className="flex items-center gap-3 px-3 py-2 hover:bg-slate-50 transition-colors">
                          <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
                            <BookOpen size={14} className="text-emerald-500" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-slate-800 truncate">{post.title}</p>
                            <p className="text-xs text-slate-400 truncate">{post.category?.name ?? 'Article'}</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}

                  {results.destinations.length > 0 && (
                    <div>
                      <div className="px-2 pt-2 pb-1 flex items-center gap-2">
                        <Globe size={11} className="text-violet-500" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Career Path</span>
                      </div>
                      {results.destinations.map(dest => (
                        <Link key={dest.slug} href={`/travel/${dest.slug}`} onClick={() => { handleResultClick(); setIsMobileSearchOpen(false); }} className="flex items-center gap-3 px-3 py-2 hover:bg-slate-50 transition-colors">
                          <div className="w-8 h-8 rounded-lg bg-violet-50 flex items-center justify-center shrink-0">
                            <Globe size={14} className="text-violet-500" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-slate-800 truncate">{dest.name}</p>
                            <p className="text-xs text-slate-400 truncate">{dest.country ?? 'Destination'}</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
