import React from 'react';

interface QuestionFiltersProps {
  filters: {
    search: string;
    type: string;
    difficulty: string;
  };
  setFilters: React.Dispatch<React.SetStateAction<{ search: string; type: string; difficulty: string; }>>;
  onFilter: (newFilters?: any) => void;
}

export default function QuestionFilters({ filters, setFilters, onFilter }: QuestionFiltersProps) {
  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm mb-3 flex flex-col md:flex-row gap-4 items-center">
      <input 
        type="text" 
        placeholder="Search questions..." 
        className="flex-1 h-10 px-4 rounded-lg border border-slate-200 text-sm outline-none focus:border-blue-600"
        value={filters.search}
        onChange={e => setFilters(p => ({ ...p, search: e.target.value }))}
        onKeyDown={e => e.key === 'Enter' && onFilter({ ...filters, search: e.currentTarget.value })}
      />
      <select 
        className="h-10 px-4 rounded-lg border border-slate-200 text-sm outline-none focus:border-blue-600 bg-white"
        value={filters.type}
        onChange={e => { 
          const newFilters = { ...filters, type: e.target.value };
          setFilters(newFilters); 
          onFilter(newFilters);
        }}
      >
        <option value="">All Types</option>
        <option value="mcq">Multiple Choice</option>
        <option value="multiselect">Multiple Select</option>
        <option value="true_false">True / False</option>
        <option value="essay">Essay</option>
        <option value="coding">Coding</option>
      </select>
      <select 
        className="h-10 px-4 rounded-lg border border-slate-200 text-sm outline-none focus:border-blue-600 bg-white"
        value={filters.difficulty}
        onChange={e => { 
          const newFilters = { ...filters, difficulty: e.target.value };
          setFilters(newFilters); 
          onFilter(newFilters);
        }}
      >
        <option value="">All Difficulties</option>
        <option value="easy">Easy</option>
        <option value="medium">Medium</option>
        <option value="hard">Hard</option>
      </select>
      <button onClick={() => onFilter(filters)} className="h-10 px-6 bg-primary hover:bg-secondary text-white font-medium text-sm rounded-lg transition-colors">
        Apply
      </button>
    </div>
  );
}
