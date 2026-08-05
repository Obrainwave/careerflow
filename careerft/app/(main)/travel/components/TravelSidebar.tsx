'use client';

import React, { useEffect, useState, useMemo } from 'react';
import {
  Search,
  ChevronDown,
  Globe,
  RotateCcw,
  DollarSign,
} from 'lucide-react';
import { jobBoardApi, JobFilters } from '@/lib/api';
import AdSlot from '../../components/AdSlot';
import { useCurrentAdPage } from '../../hooks/useCurrentAdPage';

interface Category {
  id: number;
  name: string;
  slug: string;
  parent_id?: number | null;
  children?: Category[];
}



interface TravelSidebarProps {
  filters: JobFilters;
  onFiltersChange: (filters: JobFilters) => void;
}

export default function TravelSidebar({ filters, onFiltersChange }: TravelSidebarProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCats, setLoadingCats] = useState(true);
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});
  const currentPage = useCurrentAdPage();
  const [travelCostRange, setTravelCostRange] = useState([
    filters.cost_min ?? 0,
    filters.cost_max ?? 5000,
  ]);

  useEffect(() => {
    jobBoardApi
      .getCategories({ type: 'travel', per_page: 'all' })
      .then((res) => {
        const data = res?.data ?? res;
        setCategories(Array.isArray(data) ? data : []);
      })
      .catch(() => setCategories([]))
      .finally(() => setLoadingCats(false));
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

  const handleCategoryClick = (categoryId?: number) => {
    onFiltersChange({ ...filters, category_id: categoryId, page: 1 });
  };

  const handleTravelCostCommit = () => {
    onFiltersChange({
      ...filters,
      cost_min: travelCostRange[0],
      cost_max: travelCostRange[1],
      page: 1,
    });
  };

  const handleReset = () => {
    setTravelCostRange([0, 5000]);
    onFiltersChange({});
  };

  const isFiltered = !!(filters.category_id || filters.cost_min || filters.cost_max || filters.q);

  const renderCategory = (cat: Category & { children: Category[] }, depth = 0): React.ReactNode => {
    const isActive = String(filters.category_id) === String(cat.id);
    const hasChildren = cat.children && cat.children.length > 0;
    const isExpanded = !!expandedIds[cat.id];

    return (
      <React.Fragment key={cat.id}>
        <div
          onClick={() => handleCategoryClick(cat.id)}
          className="flex items-center gap-2 px-3 py-2 rounded-xl cursor-pointer transition-all group hover:bg-slate-50"
          style={{
            paddingLeft: `${depth * 16 + 12}px`,
            background: isActive ? 'color-mix(in srgb, var(--primary) 4%, transparent)' : 'transparent',
            color: isActive ? 'var(--primary)' : 'color-mix(in srgb, var(--primary) 60%, transparent)',
          }}
        >
          <div className="flex items-center gap-3 flex-1 min-w-0">
            {depth === 0 ? (
              <Globe size={18} className={isActive ? 'text-secondary' : 'group-hover:text-secondary transition-colors'} />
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

      {/* Search Input */}
      <div
        className="rounded-[1rem] p-6 border shadow-sm"
        style={{
          background: 'var(--admin-card-bg)',
          borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)',
        }}
      >
        <div className="space-y-3">
          <label className="text-xs font-bold" style={{ color: 'var(--primary)' }}>
            Search Destinations
          </label>
          <div className="relative group">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors"
              size={16}
            />
            <input
              type="text"
              placeholder="City or country..."
              value={filters.q ?? ''}
              onChange={(e) => onFiltersChange({ ...filters, q: e.target.value || undefined, page: 1 })}
              className="w-full h-11 pl-10 pr-4 rounded-xl border-none outline-none font-medium text-sm transition-all"
              style={{
                background: 'color-mix(in srgb, var(--primary) 4%, transparent)',
                color: 'var(--primary)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Cost of Living Slider */}
      <div
        className="rounded-[1rem] p-6 border shadow-sm"
        style={{
          background: 'var(--admin-card-bg)',
          borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)',
        }}
      >
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'color-mix(in srgb, var(--primary) 40%, transparent)' }}>
            <DollarSign size={11} className="inline -mt-0.5 mr-1" />
            Cost of Living
          </h3>
          {isFiltered && (
            <button
              onClick={handleReset}
              className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest transition-all text-slate-300 hover:text-red-500"
            >
              <RotateCcw size={11} /> Reset
            </button>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400">Monthly Budget</span>
            <span className="text-[10px] font-bold" style={{ color: 'var(--secondary)' }}>
              ${travelCostRange[0].toLocaleString()} – ${travelCostRange[1].toLocaleString()}{travelCostRange[1] >= 5000 ? '+' : ''}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={5000}
            step={100}
            value={travelCostRange[1]}
            onChange={e => setTravelCostRange([travelCostRange[0], Number(e.target.value)])}
            onMouseUp={handleTravelCostCommit}
            onTouchEnd={handleTravelCostCommit}
            className="w-full h-1.5 rounded-lg appearance-none cursor-pointer"
            style={{
              accentColor: 'var(--secondary)',
              background: `linear-gradient(to right, var(--secondary) ${(travelCostRange[1] / 5000) * 100}%, #e2e8f0 ${(travelCostRange[1] / 5000) * 100}%)`,
            }}
          />
          <div className="flex justify-between text-[9px] font-bold text-slate-300">
            <span>$0</span>
            <span>$1k</span>
            <span>$2.5k</span>
            <span>$5k+</span>
          </div>
        </div>
      </div>

      {/* Destination Categories */}
      <div
        className="rounded-[1rem] p-6 border shadow-sm"
        style={{
          background: 'var(--admin-card-bg)',
          borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)',
        }}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'color-mix(in srgb, var(--primary) 40%, transparent)' }}>
            Regions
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
            <span className="text-sm font-bold">All Destinations</span>
          </div>

          <div className="max-h-[320px] overflow-y-auto pr-1 custom-scrollbar">
            {categoryTree.length === 0 && !loadingCats ? (
              <p className="text-xs text-slate-400 px-3">No regions yet.</p>
            ) : (
              categoryTree.map((cat) => renderCategory(cat))
            )}
          </div>
        </nav>
      </div>
    </aside>
  );
}
