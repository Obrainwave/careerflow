'use client';

import React, { useEffect, useState } from 'react';
import { 
  Monitor, 
  Wifi, 
  Leaf, 
  HeartPulse, 
  MapPin, 
  ChevronDown,
  Search,
  Briefcase,
  FileText,
  Plane,
  RotateCcw,
  DollarSign,
} from 'lucide-react';
import { jobBoardApi, JobFilters } from '../../../lib/api';
import { FlowType } from '../layout';
import AdSlot from './AdSlot';
import { useCurrentAdPage } from '../hooks/useCurrentAdPage';

const DEFAULT_CATEGORIES = [
  { icon: Monitor, label: 'Tech', slug: 'tech' },
  { icon: Wifi,    label: 'Remote', slug: 'remote' },
  { icon: Leaf,    label: 'Green Energy', slug: 'green-energy' },
  { icon: HeartPulse, label: 'Healthcare', slug: 'healthcare' },
  { icon: MapPin,  label: 'Austin', slug: 'austin' },
  { icon: MapPin,  label: 'Lagos', slug: 'lagos' },
];

const BLOG_CATEGORIES = [
  { icon: FileText, label: 'Career Advice', slug: 'advice' },
  { icon: Monitor, label: 'Interview Tips', slug: 'tips' },
  { icon: Wifi,    label: 'Remote Work', slug: 'remote' },
];

const JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Freelance', 'Internship', 'Temporary', 'Volunteer', 'Other'];
const JOB_LOCATIONS = ['Remote', 'On-site', 'Hybrid', 'Other'];

interface LeftSidebarProps {
  filters: JobFilters;
  onFiltersChange: (filters: JobFilters) => void;
  flow: FlowType;
  onFlowChange: (flow: FlowType) => void;
}

export default function LeftSidebar({ filters, onFiltersChange, flow, onFlowChange }: LeftSidebarProps) {
  const [categories, setCategories] = useState<{ id: number; name: string; slug: string; parent_id?: number | null }[]>([]);
  const [locations, setLocations] = useState<{ id: number; name: string; slug: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});
  const [salaryRange, setSalaryRange] = useState([filters.salary_min ?? 10000, filters.salary_max ?? 200000]);
  const [travelCostRange, setTravelCostRange] = useState([filters.cost_min ?? 100, filters.cost_max ?? 5000]);
  const currentPage = useCurrentAdPage();

  useEffect(() => {
    const fetchCategories = async () => {
      setLoading(true);
      try {
        const type = flow === 'jobs' ? 'job' : flow === 'blog' ? 'blog' : 'travel';
        const res = await jobBoardApi.getCategories({ type, per_page: 'all' });
        const data = res.data || res; // Handle paginated or direct array
        setCategories(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Failed to fetch categories:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
    jobBoardApi.getLocations().then(setLocations).catch(() => {});
  }, [flow]);

  const handleCategoryClick = (categoryId?: number) => {
    onFiltersChange({ ...filters, category_id: categoryId, page: 1 });
  };

  const toggleExpand = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleLocationToggle = (location: string) => {
    const current = filters.location;
    onFiltersChange({
      ...filters,
      location: current === location.toLowerCase() ? undefined : location.toLowerCase(),
      page: 1,
    });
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

  const handleTravelCostCommit = () => {
    onFiltersChange({
      ...filters,
      cost_min: travelCostRange[0],
      cost_max: travelCostRange[1],
      page: 1,
    });
  };

  const handleResetFilters = () => {
    setSalaryRange([50000, 200000]);
    setTravelCostRange([500, 5000]);
    onFiltersChange({ page: 1 });
  };

  const isFiltered = !!(filters.category_id || filters.location || filters.type || filters.q || filters.cost_of_living ||
    (filters.cost_min && filters.cost_min !== 500) || (filters.cost_max && filters.cost_max !== 5000) ||
    (filters.salary_min && filters.salary_min !== 50000) ||
    (filters.salary_max && filters.salary_max !== 200000));

  // Build category tree
  const categoryTree = React.useMemo(() => {
    const map: Record<number, any> = {};
    const tree: any[] = [];
    
    categories.forEach(cat => {
      map[cat.id] = { ...cat, children: [] };
    });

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
    const IconComp = depth === 0 ? (flow === 'jobs' ? Briefcase : flow === 'blog' ? FileText : MapPin) : ChevronDown;
    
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
              <IconComp size={18} className={isActive ? 'text-[var(--accent)]' : 'group-hover:text-[var(--accent)] transition-colors'} />
            ) : (
              <div className="w-4 flex justify-center shrink-0">
                <div className="w-1.5 h-1.5 rounded-full bg-slate-200 group-hover:bg-[var(--accent)]" />
              </div>
            )}
            <span className={`text-sm truncate ${depth === 0 ? 'font-bold' : 'font-medium'}`}>{cat.name}</span>
          </div>

          {hasChildren && (
            <button
              type="button"
              onClick={(e) => toggleExpand(cat.id, e)}
              className="p-1.5 hover:bg-slate-200/50 rounded-lg transition-all shrink-0 z-10"
              title={isExpanded ? 'Collapse' : 'Expand'}
            >
              <ChevronDown
                size={14}
                className={`transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
              />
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
    <div className="space-y-8 sticky top-24 pb-8 h-[calc(100vh-6rem)] overflow-y-auto hidden-scrollbar">
      <AdSlot page={currentPage} position="left_sidebar" />
      {/* Flow Switcher */}
      <div 
        className="rounded-[1rem] p-2 border shadow-sm flex items-center gap-1"
        style={{ background: 'var(--admin-card-bg)', borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)' }}
      >
        {(['jobs', 'blog', 'travel'] as FlowType[]).map((f) => {
          const Icon = f === 'jobs' ? Briefcase : f === 'blog' ? FileText : Plane;
          const isActive = flow === f;
          return (
            <button
              key={f}
              onClick={() => onFlowChange(f)}
              className="flex-1 flex items-center justify-center py-2.5 rounded-xl transition-all gap-2"
              style={{ 
                background: isActive ? 'var(--primary)' : 'transparent',
                color: isActive ? 'white' : 'color-mix(in srgb, var(--primary) 40%, transparent)'
              }}
            >
              <Icon size={16} />
              <span className="text-[10px] font-bold uppercase tracking-widest">{f}</span>
            </button>
          );
        })}
      </div>

      {/* Travel Filters Card */}
      {flow === 'travel' && (
        <div
          className="rounded-[1rem] p-6 border shadow-sm"
          style={{ background: 'var(--admin-card-bg)', borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)' }}
        >
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-xs font-bold uppercase tracking-widest" style={{ color: 'color-mix(in srgb, var(--primary) 40%, transparent)' }}>
              <DollarSign size={11} className="inline -mt-0.5 mr-1" />
              Cost of Living
            </h3>
            {isFiltered && (
              <button
                onClick={handleResetFilters}
                className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest transition-all text-slate-300 hover:text-red-500"
              >
                <RotateCcw size={11} />
                Reset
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
      )}

      {/* Main Categories Card */}
        {flow === 'jobs' && (
        <>
          {/* Jobs Filters Card */}
          <div 
            className="rounded-[1rem] p-6 border shadow-sm"
            style={{ background: 'var(--admin-card-bg)', borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)' }}
          >
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-xs font-bold uppercase tracking-widest" style={{ color: 'color-mix(in srgb, var(--primary) 40%, transparent)' }}>
                Filters
              </h3>
              {isFiltered && (
                <button
                  onClick={handleResetFilters}
                  className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest transition-all text-slate-300 hover:text-red-500"
                >
                  <RotateCcw size={11} />
                  Reset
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
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" size={16} style={{ color: 'color-mix(in srgb, var(--primary) 40%, transparent)' }} />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold" style={{ color: 'var(--primary)' }}>Salary Range</label>
                  <span className="text-[10px] font-bold" style={{ color: 'var(--secondary)' }}>
                    ${(salaryRange[0] / 1000).toFixed(0)}k – ${(salaryRange[1] / 1000).toFixed(0)}k+
                  </span>
                </div>
                <input 
                  type="range" 
                  min={30000}
                  max={400000}
                  step={10000}
                  value={salaryRange[1]}
                  onChange={e => setSalaryRange([salaryRange[0], Number(e.target.value)])}
                  onMouseUp={handleSalaryCommit}
                  onTouchEnd={handleSalaryCommit}
                  className="w-full h-1.5 rounded-lg appearance-none cursor-pointer"
                  style={{
                    accentColor: 'var(--secondary)',
                    background: `linear-gradient(to right, var(--secondary) ${((salaryRange[1] - 30000) / 370000) * 100}%, #e2e8f0 ${((salaryRange[1] - 30000) / 370000) * 100}%)`,
                  }}
                />
              </div>

              <div className="space-y-4">
                <div className="space-y-3">
                  <label className="text-xs font-bold" style={{ color: 'var(--primary)' }}>Job Type</label>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                    {JOB_TYPES.map((type) => {
                      const isActive = filters.type === type.toLowerCase();
                      return (
                        <label key={type} className="flex items-center gap-3 cursor-pointer group" onClick={() => handleTypeToggle(type)}>
                          <div 
                            className="w-5 h-5 rounded border-2 flex items-center justify-center transition-all"
                            style={{ 
                              borderColor: isActive ? 'var(--secondary)' : 'color-mix(in srgb, var(--primary) 15%, transparent)',
                              background: isActive ? 'var(--secondary)' : 'transparent'
                            }}
                          >
                            {isActive && <div className="w-2 h-2 rounded-[1px] bg-white" />}
                          </div>
                          <span className="text-sm font-medium select-none truncate" style={{ color: isActive ? 'var(--primary)' : 'color-mix(in srgb, var(--primary) 70%, transparent)' }}>
                            {type}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
      <div 
        className="rounded-[1rem] p-6 border shadow-sm"
        style={{ background: 'var(--admin-card-bg)', borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)' }}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xs font-bold uppercase tracking-widest" style={{ color: 'color-mix(in srgb, var(--primary) 40%, transparent)' }}>
            {flow === 'jobs' ? 'Niche Categories' : flow === 'blog' ? 'Blog Topics' : 'Destinations'}
          </h3>
          <div className="flex items-center gap-2">
            {isFiltered && flow !== 'jobs' && (
              <button
                onClick={handleResetFilters}
                title="Reset filters"
                className="p-1.5 rounded-lg transition-all hover:bg-red-50 hover:text-red-500 text-slate-300"
              >
                <RotateCcw size={13} />
              </button>
            )}
            {loading && <div className="w-3 h-3 border-2 border-slate-200 border-t-slate-900 rounded-full animate-spin" />}
          </div>
        </div>
        
        <nav>
          {/* "All" item — always visible, not scrolled */}
          <div 
            onClick={() => handleCategoryClick(undefined)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all group mb-2"
            style={{ 
              background: !filters.category_id ? 'color-mix(in srgb, var(--primary) 4%, transparent)' : 'transparent',
              color: !filters.category_id ? 'var(--primary)' : 'color-mix(in srgb, var(--primary) 60%, transparent)'
            }}
          >
            <Search size={18} />
            <span className="text-sm font-bold">All {flow === 'jobs' ? 'Categories' : flow === 'blog' ? 'Topics' : 'Places'}</span>
          </div>

          {/* Scrollable category list */}
          <div
            className="space-y-1 overflow-y-auto pr-1"
            style={{
              maxHeight: '320px',
              scrollbarWidth: 'thin',
              scrollbarColor: 'color-mix(in srgb, var(--primary) 12%, transparent) transparent',
            }}
          >
            {categoryTree.map(cat => renderCategory(cat))}

            {categories.length === 0 && !loading && (
              <p className="px-3 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-center border border-dashed rounded-xl border-slate-100">
                No categories found
              </p>
            )}
          </div>
        </nav>
      </div>
    </div>
  );
}
