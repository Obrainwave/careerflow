'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  FileText,
  Layers,
  PenSquare,
  BarChart3,
  Wallet,
  Settings,
  Search,
  Bell,
  MessageSquare,
  ChevronDown,
  LogOut,
  UserCheck,
  AlertCircle,
  Sparkles
} from 'lucide-react';
import { authApi, authorPortalApi } from '@/lib/api';
import { logout } from '@/lib/auth-client';
import { getImageUrl } from '@/lib/util';

interface AuthorLayoutProps {
  children: React.ReactNode;
}

export default function AuthorLayout({ children }: AuthorLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [authorProfile, setAuthorProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function loadAuthorData() {
      try {
        const currentUser = await authApi.me();
        if (!currentUser) {
          router.push('/login');
          return;
        }

        if (isMounted) setUser(currentUser);

        // Fetch author profile metadata
        try {
          const profileData = await authorPortalApi.getProfile();
          if (isMounted && profileData) {
            // API returns the author object directly (not nested under .data)
            setAuthorProfile(profileData.data ?? profileData);
          }
        } catch (e) {
          console.error('Failed to fetch author profile:', e);
        }
      } catch (err) {
        console.error('Failed to load author auth state:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadAuthorData();
    return () => {
      isMounted = false;
    };
  }, [router]);

  const navItems = [
    { label: 'Dashboard', href: '/author', icon: LayoutDashboard, requiresApproval: false },
    { label: 'My Articles', href: '/author/submissions', icon: FileText, requiresApproval: false },
    { label: 'Topics', href: '/author/topics', icon: Layers, requiresApproval: true },
    { label: 'Write Post', href: '/author/submit', icon: PenSquare, requiresApproval: true },
    { label: 'Analytics', href: '/author/analytics', icon: BarChart3, requiresApproval: false },
    { label: 'Earnings & Wallet', href: '/author/wallet', icon: Wallet, requiresApproval: false },
    { label: 'Profile Settings', href: '/author/profile', icon: Settings, requiresApproval: false },
  ];

  const isApproved = authorProfile?.is_approved ?? false;

  useEffect(() => {
    if (!loading && authorProfile && !authorProfile.is_profile_complete && pathname !== '/author/profile') {
      router.push('/author/profile');
    }
  }, [loading, authorProfile, pathname, router]);

  useEffect(() => {
    const handleProfileUpdate = (e: any) => {
      if (e.detail) {
        setAuthorProfile(e.detail);
      }
    };
    window.addEventListener('author-profile-updated', handleProfileUpdate);
    return () => window.removeEventListener('author-profile-updated', handleProfileUpdate);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#061276] flex items-center justify-center text-white">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-accent border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-300 font-medium text-sm">Loading Your Portal...</p>
        </div>
      </div>
    );
  }

  if (authorProfile && !authorProfile.is_profile_complete && pathname !== '/author/profile') {
    return (
      <div className="min-h-screen bg-[#061276] flex items-center justify-center text-white">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-accent border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-300 font-medium text-sm">Redirecting to complete profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#061276] p-1 md:p-3 font-sans text-slate-800 flex flex-col justify-between">
      <div className="max-w-[1600px] w-full mx-auto bg-primary rounded-[28px] overflow-hidden border border-white/10 flex flex-col md:flex-row h-[calc(100vh-24px)] md:h-[calc(100vh-28px)] shadow-2xl">

        {/* Sidebar Container */}
        <aside className="w-full md:w-68 bg-primary text-white flex flex-col justify-between border-r border-white/10 shrink-0 overflow-y-auto">
          <div className="p-5">
            {/* Logo */}
            <div className=" border-b border-slate-500 pb-2 w-full mb-6">
              <Link href="/" className="flex flex-col gap-1.5 px-2 group inline-block">
                <img
                  src="/logos/logo.png"
                  alt="Careerflow Logo"
                  className="h-10 w-auto object-contain transition-opacity group-hover:opacity-90"
                  style={{ filter: 'brightness(0) invert(1)' }}
                />
                {/* <span className="text-[11px] tracking-widest uppercase text-amber-400 font-bold ml-1">
                Author Portal
              </span> */}
              </Link>
            </div>
            {/* Status Pill */}
            <div className="mb-6 px-2">
              {isApproved ? (
                <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-2.5 flex items-center gap-2 text-emerald-300 text-xs font-medium">
                  <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Approved Author</span>
                </div>
              ) : (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-2.5 flex items-center gap-2 text-amber-300 text-xs font-medium">
                  <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Pending Approval</span>
                </div>
              )}
            </div>

            {/* Navigation Links */}
            <nav className="space-y-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href || (item.href !== '/author' && pathname.startsWith(item.href));
                const isDisabled = item.requiresApproval && !isApproved;

                if (isDisabled) {
                  return (
                    <div
                      key={item.href}
                      className="flex items-center gap-3 px-4 py-3 rounded-xl text-white/40 cursor-not-allowed text-sm font-medium opacity-60"
                      title="Requires account approval"
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </div>
                  );
                }

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium ${isActive
                      ? 'bg-accent text-white shadow-md font-semibold translate-x-1'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                      }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Footer */}
          <div className="p-5 border-t border-white/10 flex items-center justify-between text-xs text-white/40 mt-auto">
            <span>Careerflow OS</span>
            <span>Version 1.0.1</span>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 bg-[#F8FAFC] md:rounded-l-[18px] flex flex-col overflow-hidden">

          {/* Top Bar */}
          <header className="bg-white border-b border-slate-200/80 px-6 py-2 flex items-center justify-between gap-4 shrink-0">
            {/* Search Box */}
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search topics, articles..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-100 border border-transparent rounded-full text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-slate-300 transition-all"
              />
            </div>

            {/* Header Right Actions */}
            <div className="flex items-center gap-4 shrink-0">
              <button
                type="button"
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors relative"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full"></span>
              </button>

              <button
                type="button"
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors"
              >
                <MessageSquare className="w-4 h-4" />
              </button>

              {/* User Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full hover:bg-slate-100 transition-colors"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold flex items-center justify-center text-xs overflow-hidden border border-slate-200 shadow-sm">
                    {authorProfile?.avatar || user?.avatar ? (
                      <img src={getImageUrl(authorProfile?.avatar || user?.avatar)} alt={user?.name} className="w-full h-full object-cover" />
                    ) : (
                      user?.name?.charAt(0) || 'A'
                    )}
                  </div>
                  <span className="text-xs font-semibold text-slate-800 hidden sm:inline-block">
                    {user?.name || 'Author Account'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                </button>

                {showProfileMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="px-4 py-2 border-b border-slate-100">
                      <p className="text-xs font-bold text-slate-800 truncate">{user?.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                    </div>
                    <Link
                      href="/author/profile"
                      onClick={() => setShowProfileMenu(false)}
                      className="flex items-center gap-2 px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 font-medium"
                    >
                      <Settings className="w-3.5 h-3.5 text-slate-400" />
                      <span>Profile Settings</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => logout()}
                      className="w-full flex items-center gap-2 px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 font-medium text-left"
                    >
                      <LogOut className="w-3.5 h-3.5 text-rose-500" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Page Body Viewport */}
          <div className="flex-1 overflow-y-auto p-4 md:p-6">
            {children}
          </div>

        </main>
      </div>
    </div>
  );
}
