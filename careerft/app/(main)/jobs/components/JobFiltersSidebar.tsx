'use client';

import React, { useEffect, useState, useMemo } from 'react';
import {
  ChevronDown,
  Search,
  Briefcase,
  RotateCcw,
} from 'lucide-react';
import { jobBoardApi, JobFilters } from '@/lib/api';
import { getCurrencySymbol } from '@/lib/util';
import AdSlot from '../../components/AdSlot';
import { useCurrentAdPage } from '../../hooks/useCurrentAdPage';

const JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Freelance', 'Internship', 'Temporary', 'Volunteer', 'Other'];
const JOB_LOCATIONS = ['Remote', 'On-site', 'Hybrid', 'Other'];

interface JobFiltersSidebarProps {
  filters: JobFilters;
  onFiltersChange: (filters: JobFilters) => void;
  onSearchCommit?: (query: string) => void;
}

export default function JobFiltersSidebar({ filters, onFiltersChange, onSearchCommit }: JobFiltersSidebarProps) {
  const [categories, setCategories] = useState<{ id: number; name: string; slug: string; parent_id?: number | null }[]>([]);
  const [companies, setCompanies] = useState<{ id: number; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});
  const [visitorCurrency, setVisitorCurrency] = useState('USD');
  const [salaryRange, setSalaryRange] = useState([filters.salary_min ?? 0, filters.salary_max ?? 300000]);
  const currentPage = useCurrentAdPage();

  const currencyConfig = useMemo(() => {
    if (visitorCurrency === 'NGN') {
      return { min: 0, max: 5000000, step: 50000, divider: 1000000, suffix: 'M' };
    }
    if (['EUR', 'GBP', 'CHF'].includes(visitorCurrency)) {
      return { min: 0, max: 250000, step: 500, divider: 1000, suffix: 'k' };
    }
    return { min: 0, max: 300000, step: 500, divider: 1000, suffix: 'k' };
  }, [visitorCurrency]);

  useEffect(() => {
    const fetchInitialData = async () => {
      setLoading(true);
      try {
        const [catRes, compRes, curRes] = await Promise.all([
          jobBoardApi.getCategories({ type: 'job', per_page: 'all' }),
          jobBoardApi.getCompanies(20),
          jobBoardApi.getVisitorCurrency().catch(() => ({ data: { visitor_currency: 'USD' } }))
        ]);

        const catData = catRes.data || catRes;
        setCategories(Array.isArray(catData) ? catData : []);

        const compData = compRes.data || compRes;
        setCompanies(Array.isArray(compData) ? compData : []);

        const currencyData = curRes.data || curRes;
        const fetchedCurrency = currencyData.visitor_currency || 'USD';
        setVisitorCurrency(fetchedCurrency);

        if (!filters.salary_max) {
          if (fetchedCurrency === 'NGN') setSalaryRange([filters.salary_min ?? 0, 5000000]);
          else if (['EUR', 'GBP', 'CHF'].includes(fetchedCurrency)) setSalaryRange([filters.salary_min ?? 0, 250000]);
          else setSalaryRange([filters.salary_min ?? 0, 300000]);
        }
      } catch (err) {
        console.error('Failed to fetch initial data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchInitialData();
  }, []);

  const handleCategoryClick = (categoryId?: number) => {
    onFiltersChange({ ...filters, category_id: categoryId, page: 1 });
  };

  const toggleExpand = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleLocationChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onFiltersChange({ ...filters, location: e.target.value || undefined, page: 1 });
  };

  const handleTypeToggle = (type: string) => {
    const current = filters.type;
    onFiltersChange({
      ...filters,
      type: current === type.toLowerCase() ? undefined : type.toLowerCase(),
      page: 1,
    });
  };

  const handleSalaryCommit = () => {
    onFiltersChange({
      ...filters,
      salary_min: salaryRange[0],
      salary_max: salaryRange[1],
      page: 1,
    });
  };

  const handleResetFilters = () => {
    setSalaryRange([currencyConfig.min, currencyConfig.max]);
    onFiltersChange({ page: 1 });
  };

  const isFiltered = !!(filters.category_id || filters.location || filters.type || filters.q || filters.company_id ||
    (filters.salary_min && filters.salary_min > currencyConfig.min) ||
    (filters.salary_max && filters.salary_max < currencyConfig.max));

  const categoryTree = React.useMemo(() => {
    const map: Record<number, any> = {};
    const tree: any[] = [];
    categories.forEach(cat => { map[cat.id] = { ...cat, children: [] }; });
    categories.forEach(cat => {
      if (cat.parent_id && map[cat.parent_id]) {
        map[cat.parent_id].children.push(map[cat.id]);
      } else if (!cat.parent_id) {
        tree.push(map[cat.id]);
      }
    });
    return tree;
  }, [categories]);

  const renderCategory = (cat: any, depth = 0) => {
    const isActive = String(filters.category_id) === String(cat.id);
    const hasChildren = cat.children && cat.children.length > 0;
    const isExpanded = !!expandedIds[cat.id];

    return (
      <React.Fragment key={cat.id}>
        <div
          onClick={() => handleCategoryClick(cat.id)}
          className="flex items-center gap-2 px-3 py-2 rounded-xl cursor-pointer transition-all group hover:bg-slate-50 relative"
          style={{
            paddingLeft: `${depth * 16 + 12}px`,
            background: isActive ? 'color-mix(in srgb, var(--primary) 4%, transparent)' : 'transparent',
            color: isActive ? 'var(--primary)' : 'color-mix(in srgb, var(--primary) 60%, transparent)'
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
            <span className={`text-sm truncate ${depth === 0 ? 'font-bold' : 'font-medium'}`}>{cat.name}</span>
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
            {cat.children.map((child: any) => renderCategory(child, depth + 1))}
          </div>
        )}
      </React.Fragment>
    );
  };

  return (
    <div className="space-y-6">
      <AdSlot page={currentPage} position="left_sidebar" />

      {/* Search Input */}
      <div className="rounded-[1rem] p-6 border shadow-sm" style={{ background: 'var(--admin-card-bg)', borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)' }}>
        <div className="space-y-3">
          <label className="text-xs font-bold" style={{ color: 'var(--primary)' }}>Keyword</label>
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors" size={16} />
            <input
              id="job-search-input"
              type="text"
              placeholder="Search jobs..."
              value={filters.q ?? ''}
              onChange={(e) => onFiltersChange({ ...filters, q: e.target.value || undefined, page: 1 })}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && e.currentTarget.value.trim() && onSearchCommit) {
                  onSearchCommit(e.currentTarget.value.trim());
                }
              }}
              className="w-full h-11 pl-10 pr-4 rounded-xl border-none outline-none font-medium text-sm transition-all"
              style={{ background: 'color-mix(in srgb, var(--primary) 4%, transparent)', color: 'var(--primary)' }}
            />
          </div>
        </div>
      </div>

      {/* Filters Card */}
      <div className="rounded-[1rem] p-6 border shadow-sm" style={{ background: 'var(--admin-card-bg)', borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)' }}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-xs font-bold uppercase tracking-widest" style={{ color: 'color-mix(in srgb, var(--primary) 40%, transparent)' }}>Filters</h3>
          {isFiltered && (
            <button onClick={handleResetFilters} className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest transition-all text-slate-300 hover:text-red-500">
              <RotateCcw size={11} /> Reset
            </button>
          )}
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-bold" style={{ color: 'var(--primary)' }}>Location</label>
            <div className="relative">
              <select
                value={filters.location ?? ''}
                onChange={handleLocationChange}
                className="w-full h-11 px-4 rounded-xl border-none outline-none appearance-none font-medium text-sm"
                style={{ background: 'color-mix(in srgb, var(--primary) 4%, transparent)', color: 'var(--primary)' }}
              >
                <option value="">Any Location</option>
                {JOB_LOCATIONS.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" size={16} />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold" style={{ color: 'var(--primary)' }}>Salary Range</label>
              <span className="text-[10px] font-bold" style={{ color: 'var(--secondary)' }}>
                {getCurrencySymbol(visitorCurrency)}{Number(Math.max(0, salaryRange[0] / currencyConfig.divider).toFixed(1))}{currencyConfig.suffix} – {getCurrencySymbol(visitorCurrency)}{Number(Math.max(0, salaryRange[1] / currencyConfig.divider).toFixed(1))}{currencyConfig.suffix}+
              </span>
            </div>
            <div className="relative h-5 mt-6">
              <div
                className="absolute -ml-4 w-8 text-center text-[10px] font-bold text-white bg-slate-800 rounded px-1 py-0.5 transition-opacity z-10"
                style={{
                  top: '-24px',
                  left: `calc(${((salaryRange[0] - currencyConfig.min) / (currencyConfig.max - currencyConfig.min)) * 100}% + ${8 - (((salaryRange[0] - currencyConfig.min) / (currencyConfig.max - currencyConfig.min)) * 16)}px)`
                }}
              >
                {getCurrencySymbol(visitorCurrency)}{Number(Math.max(0, salaryRange[0] / currencyConfig.divider).toFixed(1))}{currencyConfig.suffix}
                <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800"></div>
              </div>

              <div
                className="absolute -ml-4 w-8 text-center text-[10px] font-bold text-white bg-slate-800 rounded px-1 py-0.5 transition-opacity z-10"
                style={{
                  top: '-24px',
                  left: `calc(${((salaryRange[1] - currencyConfig.min) / (currencyConfig.max - currencyConfig.min)) * 100}% + ${8 - (((salaryRange[1] - currencyConfig.min) / (currencyConfig.max - currencyConfig.min)) * 16)}px)`
                }}
              >
                {getCurrencySymbol(visitorCurrency)}{Number(Math.max(0, salaryRange[1] / currencyConfig.divider).toFixed(1))}{currencyConfig.suffix}{salaryRange[1] === currencyConfig.max ? '+' : ''}
                <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800"></div>
              </div>

              <div className="absolute top-0 w-full h-1.5 bg-slate-200 rounded-lg pointer-events-none">
                <div
                  className="absolute h-full bg-secondary rounded-lg transition-all"
                  style={{
                    left: `${((salaryRange[0] - currencyConfig.min) / (currencyConfig.max - currencyConfig.min)) * 100}%`,
                    right: `${100 - ((salaryRange[1] - currencyConfig.min) / (currencyConfig.max - currencyConfig.min)) * 100}%`
                  }}
                />
              </div>

              <input
                type="range"
                min={currencyConfig.min}
                max={currencyConfig.max}
                step={currencyConfig.step}
                value={salaryRange[0]}
                onChange={e => {
                  const val = Math.min(Number(e.target.value), salaryRange[1] - currencyConfig.step);
                  setSalaryRange([val, salaryRange[1]]);
                }}
                onMouseUp={handleSalaryCommit}
                onTouchEnd={handleSalaryCommit}
                className="absolute top-0 w-full h-1.5 appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-secondary [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-secondary [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:border-none z-20"
              />

              <input
                type="range"
                min={currencyConfig.min}
                max={currencyConfig.max}
                step={currencyConfig.step}
                value={salaryRange[1]}
                onChange={e => {
                  const val = Math.max(Number(e.target.value), salaryRange[0] + currencyConfig.step);
                  setSalaryRange([salaryRange[0], val]);
                }}
                onMouseUp={handleSalaryCommit}
                onTouchEnd={handleSalaryCommit}
                className="absolute top-0 w-full h-1.5 appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-secondary [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-secondary [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:border-none z-30"
              />
            </div>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">{getCurrencySymbol(visitorCurrency)}</span>
                <input
                  type="number"
                  value={salaryRange[0]}
                  onChange={e => setSalaryRange([Math.min(Number(e.target.value), salaryRange[1]), salaryRange[1]])}
                  onBlur={handleSalaryCommit}
                  onKeyDown={e => e.key === 'Enter' && handleSalaryCommit()}
                  className="w-full h-9 pl-7 pr-3 text-xs font-bold rounded-lg border-none outline-none appearance-none"
                  style={{ background: 'color-mix(in srgb, var(--primary) 4%, transparent)', color: 'var(--primary)' }}
                  placeholder="Min"
                />
              </div>
              <span className="text-slate-400 font-bold">-</span>
              <div className="relative flex-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">{getCurrencySymbol(visitorCurrency)}</span>
                <input
                  type="number"
                  value={salaryRange[1]}
                  onChange={e => setSalaryRange([salaryRange[0], Math.max(Number(e.target.value), salaryRange[0])])}
                  onBlur={handleSalaryCommit}
                  onKeyDown={e => e.key === 'Enter' && handleSalaryCommit()}
                  className="w-full h-9 pl-7 pr-3 text-xs font-bold rounded-lg border-none outline-none appearance-none"
                  style={{ background: 'color-mix(in srgb, var(--primary) 4%, transparent)', color: 'var(--primary)' }}
                  placeholder="Max"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <label className="text-xs font-bold" style={{ color: 'var(--primary)' }}>Job Type</label>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
              {JOB_TYPES.map((type) => {
                const isActive = filters.type === type.toLowerCase();
                return (
                  <label key={type} className="flex items-center gap-3 cursor-pointer group" onClick={() => handleTypeToggle(type)}>
                    <div className="w-5 h-5 rounded border-2 flex items-center justify-center transition-all" style={{ borderColor: isActive ? 'var(--secondary)' : 'color-mix(in srgb, var(--primary) 15%, transparent)', background: isActive ? 'var(--secondary)' : 'transparent' }}>
                      {isActive && <div className="w-2 h-2 rounded-[1px] bg-white" />}
                    </div>
                    <span className="text-sm font-medium select-none truncate" style={{ color: isActive ? 'var(--primary)' : 'color-mix(in srgb, var(--primary) 70%, transparent)' }}>{type}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold" style={{ color: 'var(--primary)' }}>Company</label>
            <div className="relative">
              <select
                value={filters.company_id ?? ''}
                onChange={(e) => onFiltersChange({ ...filters, company_id: e.target.value || undefined, page: 1 })}
                className="w-full h-11 px-4 rounded-xl border-none outline-none appearance-none font-medium text-sm"
                style={{ background: 'color-mix(in srgb, var(--primary) 4%, transparent)', color: 'var(--primary)' }}
              >
                <option value="">All Companies</option>
                {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" size={16} />
            </div>
          </div>
        </div>
      </div>

      {/* Categories Card */}
      <div className="rounded-[1rem] p-6 border shadow-sm" style={{ background: 'var(--admin-card-bg)', borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)' }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xs font-bold uppercase tracking-widest" style={{ color: 'color-mix(in srgb, var(--primary) 40%, transparent)' }}>Categories</h3>
          {loading && <div className="w-3 h-3 border-2 border-slate-200 border-t-slate-900 rounded-full animate-spin" />}
        </div>
        <nav className="space-y-1">
          <div
            onClick={() => handleCategoryClick(undefined)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all group mb-2"
            style={{ background: !filters.category_id ? 'color-mix(in srgb, var(--primary) 4%, transparent)' : 'transparent', color: !filters.category_id ? 'var(--primary)' : 'color-mix(in srgb, var(--primary) 60%, transparent)' }}
          >
            <Search size={18} />
            <span className="text-sm font-bold">All Categories</span>
          </div>
          <div className="max-h-[320px] overflow-y-auto pr-1 custom-scrollbar">
            {categoryTree.map(cat => renderCategory(cat))}
          </div>
        </nav>
      </div>
    </div>
  );
}
