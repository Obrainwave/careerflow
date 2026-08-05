'use client';

import React, { useEffect, useState, useMemo, useRef } from 'react';
import {
  Search,
  Tag,
  ChevronDown,
  Briefcase,
  RotateCcw,
} from 'lucide-react';
import Link from 'next/link';
import { jobBoardApi, JobFilters } from '@/lib/api';
import { getImageUrl } from '@/lib/util';
import AdSlot from '../../components/AdSlot';
import { useCurrentAdPage } from '../../hooks/useCurrentAdPage';

interface Category {
  id: number;
  name: string;
  slug: string;
  parent_id?: number | null;
  children?: Category[];
}

interface BlogPost {
  id: number;
  title: string;
  slug: string;
  image?: string;
  thumbnail?: string;
}

interface BlogSidebarProps {
  filters: JobFilters;
  onFiltersChange: (filters: JobFilters) => void;
  onSearchCommit?: (query: string) => void;
  onCategoryCommit?: (categoryName: string) => void;
}

export default function BlogSidebar({ filters, onFiltersChange, onSearchCommit, onCategoryCommit }: BlogSidebarProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [recentPosts, setRecentPosts] = useState<BlogPost[]>([]);
  const [popularPosts, setPopularPosts] = useState<BlogPost[]>([]);
  const [loadingCats, setLoadingCats] = useState(true);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [loadingPopular, setLoadingPopular] = useState(true);
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});
  const [searchValue, setSearchValue] = useState(filters.q ?? '');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentPage = useCurrentAdPage();

  // Keep local search input in sync if parent resets filters
  useEffect(() => {
    setSearchValue(filters.q ?? '');
  }, [filters.q]);

  useEffect(() => {
    jobBoardApi
      .getCategories({ type: 'blog', per_page: 'all' })
      .then((res) => {
        const data = res?.data ?? res;
        setCategories(Array.isArray(data) ? data : []);
      })
      .catch(() => setCategories([]))
      .finally(() => setLoadingCats(false));

    jobBoardApi
      .getBlogPosts({ page: 1 })
      .then((res) => {
        const data = res?.data ?? res;
        setRecentPosts((Array.isArray(data) ? data : []).slice(0, 5));
      })
      .catch(() => setRecentPosts([]))
      .finally(() => setLoadingPosts(false));

    jobBoardApi
      .getBlogPosts({ page: 1, sort: 'popular' })
      .then((res) => {
        const data = res?.data ?? res;
        setPopularPosts((Array.isArray(data) ? data : []).slice(0, 5));
      })
      .catch(() => setPopularPosts([]))
      .finally(() => setLoadingPopular(false));
  }, []);

  const categoryTree = useMemo(() => {
    const map: Record<number, Category & { children: Category[] }> = {};
    const tree: (Category & { children: Category[] })[] = [];
    categories.forEach((cat) => { map[cat.id] = { ...cat, children: [] }; });
    categories.forEach((cat) => {
      if (cat.parent_id && map[cat.parent_id]) {
        map[cat.parent_id].children.push(map[cat.id]);
      } else if (!cat.parent_id) {
        tree.push(map[cat.id]);
      }
    });
    return tree;
  }, [categories]);

  const toggleExpand = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCategoryClick = (categoryId?: number, categoryName?: string) => {
    onFiltersChange({ ...filters, category_id: categoryId, page: 1 });
    if (categoryId && categoryName && onCategoryCommit) {
      onCategoryCommit(categoryName);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchValue(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      onFiltersChange({ ...filters, q: value.trim() || undefined, page: 1 });
    }, 400);
  };

  const handleReset = () => {
    setSearchValue('');
    onFiltersChange({});
  };

  const isFiltered = !!(filters.category_id || filters.q);

  const renderCategory = (cat: Category & { children: Category[] }, depth = 0): React.ReactNode => {
    const isActive = String(filters.category_id) === String(cat.id);
    const hasChildren = cat.children && cat.children.length > 0;
    const isExpanded = !!expandedIds[cat.id];

    return (
      <React.Fragment key={cat.id}>
        <div
          onClick={() => handleCategoryClick(cat.id, cat.name)}
          className="flex items-center gap-2 px-3 py-2 rounded-xl cursor-pointer transition-all group hover:bg-slate-50 relative"
          style={{
            paddingLeft: `${depth * 16 + 12}px`,
            background: isActive ? 'color-mix(in srgb, var(--primary) 4%, transparent)' : 'transparent',
            color: isActive ? 'var(--primary)' : 'color-mix(in srgb, var(--primary) 60%, transparent)',
          }}
        >
          <div className="flex items-center gap-3 flex-1 min-w-0">
            {depth === 0 ? (
              <Briefcase size={18} className={isActive ? 'text-secondary' : 'group-hover:text-secondary transition-colors'} />
            ) : (
              <div className="w-4 flex justify-center shrink-0">
                <div className="w-1.5 h-1.5 rounded-full bg-slate-200 group-hover:bg-secondary" />
              </div>
            )}
            <span className={`text-sm truncate ${depth === 0 ? 'font-bold' : 'font-medium'}`}>
              {cat.name}
            </span>
          </div>
          {hasChildren && (
            <button
              type="button"
              onClick={(e) => toggleExpand(cat.id, e)}
              className="p-1.5 hover:bg-slate-200/50 rounded-lg transition-all shrink-0 z-10"
            >
              <ChevronDown size={14} className={`transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>
        {hasChildren && isExpanded && (
          <div className="mt-0.5">
            {cat.children.map((child) => renderCategory(child as Category & { children: Category[] }, depth + 1))}
          </div>
        )}
      </React.Fragment>
    );
  };

  return (
    <aside className="space-y-6">
      <AdSlot page={currentPage} position="right_sidebar" />

      {/* Search */}
      <div
        className="rounded-[1rem] p-4 border shadow-sm"
        style={{
          background: 'var(--admin-card-bg)',
          borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)',
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <label className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'color-mix(in srgb, var(--primary) 40%, transparent)' }}>
            Search
          </label>
          {isFiltered && (
            <button
              onClick={handleReset}
              className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest transition-all text-slate-300 hover:text-red-500"
            >
              <RotateCcw size={11} /> Reset
            </button>
          )}
        </div>
        <div className="relative group">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-secondary transition-colors" />
          <input
            type="text"
            value={searchValue}
            onChange={handleSearchChange}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && e.currentTarget.value.trim() && onSearchCommit) {
                onSearchCommit(e.currentTarget.value.trim());
              }
            }}
            placeholder="Search articles..."
            className="w-full h-11 pl-10 pr-4 rounded-xl border-none outline-none font-medium text-sm transition-all"
            style={{ background: 'color-mix(in srgb, var(--primary) 4%, transparent)', color: 'var(--primary)' }}
          />
        </div>
      </div>

      {/* Categories */}
      <div
        className="rounded-[1rem] p-6 border shadow-sm"
        style={{
          background: 'var(--admin-card-bg)',
          borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)',
        }}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'color-mix(in srgb, var(--primary) 40%, transparent)' }}>
            Categories
          </h3>
          {loadingCats && <div className="w-3 h-3 border-2 border-slate-200 border-t-slate-900 rounded-full animate-spin" />}
        </div>

        <nav className="space-y-1">
          <div
            onClick={() => handleCategoryClick(undefined)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all group mb-2"
            style={{
              background: !filters.category_id ? 'color-mix(in srgb, var(--primary) 4%, transparent)' : 'transparent',
              color: !filters.category_id ? 'var(--primary)' : 'color-mix(in srgb, var(--primary) 60%, transparent)',
            }}
          >
            <Search size={18} />
            <span className="text-sm font-bold">All Categories</span>
          </div>
          <div className="max-h-[320px] overflow-y-auto pr-1 custom-scrollbar">
            {categoryTree.map((cat) => renderCategory(cat))}
          </div>
        </nav>
      </div>

      {/* Recent Posts */}
      <div
        className="rounded-[1rem] p-6 border shadow-sm"
        style={{
          background: 'var(--admin-card-bg)',
          borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)',
        }}
      >
        <h3 className="text-[10px] font-black uppercase tracking-widest mb-5" style={{ color: 'color-mix(in srgb, var(--primary) 40%, transparent)' }}>
          Recent Posts
        </h3>

        {loadingPosts ? (
          <div className="space-y-5">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex gap-3">
                <div className="w-14 h-14 rounded-lg bg-slate-100 animate-pulse shrink-0" />
                <div className="flex-1 space-y-2 pt-1">
                  <div className="h-3 w-full rounded-md bg-slate-100 animate-pulse" />
                  <div className="h-3 w-3/4 rounded-md bg-slate-100 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : recentPosts.length === 0 ? (
          <p className="text-xs text-slate-400">No posts yet.</p>
        ) : (
          <div className="space-y-5">
            {recentPosts.map((post) => {
              const thumb = post.thumbnail || post.image || null;
              return (
                <Link key={post.id} href={`/blog/${post.slug}`} className="flex gap-3 group">
                  {thumb ? (
                    <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0 border border-slate-100 bg-slate-50">
                      <img src={getImageUrl(thumb)} alt={post.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    </div>
                  ) : (
                    <div className="w-14 h-14 rounded-lg shrink-0 flex items-center justify-center" style={{ background: 'color-mix(in srgb, var(--secondary) 8%, transparent)' }}>
                      <Tag size={18} className="text-secondary opacity-40" />
                    </div>
                  )}
                  <div className="flex flex-col justify-center min-w-0">
                    <h4 className="text-[13px] font-bold text-slate-700 line-clamp-2 leading-snug group-hover:text-secondary transition-colors">
                      {post.title}
                    </h4>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Popular Posts */}
      <div
        className="rounded-[1rem] p-6 border shadow-sm"
        style={{
          background: 'var(--admin-card-bg)',
          borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)',
        }}
      >
        <h3 className="text-[10px] font-black uppercase tracking-widest mb-5" style={{ color: 'color-mix(in srgb, var(--primary) 40%, transparent)' }}>
          Popular Posts
        </h3>

        {loadingPopular ? (
          <div className="space-y-5">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex gap-3">
                <div className="w-14 h-14 rounded-lg bg-slate-100 animate-pulse shrink-0" />
                <div className="flex-1 space-y-2 pt-1">
                  <div className="h-3 w-full rounded-md bg-slate-100 animate-pulse" />
                  <div className="h-3 w-3/4 rounded-md bg-slate-100 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : popularPosts.length === 0 ? (
          <p className="text-xs text-slate-400">No popular posts yet.</p>
        ) : (
          <div className="space-y-5">
            {popularPosts.map((post) => {
              const thumb = post.thumbnail || post.image || null;
              return (
                <Link key={post.id} href={`/blog/${post.slug}`} className="flex gap-3 group">
                  {thumb ? (
                    <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0 border border-slate-100 bg-slate-50">
                      <img src={getImageUrl(thumb)} alt={post.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    </div>
                  ) : (
                    <div className="w-14 h-14 rounded-lg shrink-0 flex items-center justify-center" style={{ background: 'color-mix(in srgb, var(--secondary) 8%, transparent)' }}>
                      <Tag size={18} className="text-secondary opacity-40" />
                    </div>
                  )}
                  <div className="flex flex-col justify-center min-w-0">
                    <h4 className="text-[13px] font-bold text-slate-700 line-clamp-2 leading-snug group-hover:text-secondary transition-colors">
                      {post.title}
                    </h4>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
