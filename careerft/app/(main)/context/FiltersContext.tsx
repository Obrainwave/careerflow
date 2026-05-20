'use client';

import React, { createContext, useContext, useState } from 'react';
import { JobFilters } from '../../../lib/api';
import { FlowType } from '../layout';

interface FiltersContextValue {
  filters: JobFilters;
  setFilters: React.Dispatch<React.SetStateAction<JobFilters>>;
  flow: FlowType;
  setFlow: React.Dispatch<React.SetStateAction<FlowType>>;
  isLoading: boolean;
  setIsLoading: React.Dispatch<React.SetStateAction<boolean>>;
}

const FiltersContext = createContext<FiltersContextValue | null>(null);

export function FiltersProvider({ children }: { children: React.ReactNode }) {
  const [filters, setFilters] = useState<JobFilters>({});
  const [flow, setFlow] = useState<FlowType>('jobs');
  const [isLoading, setIsLoading] = useState(false);

  return (
    <FiltersContext.Provider value={{ filters, setFilters, flow, setFlow, isLoading, setIsLoading }}>
      {children}
    </FiltersContext.Provider>
  );
}

export function useFilters() {
  const ctx = useContext(FiltersContext);
  if (!ctx) throw new Error('useFilters must be used inside FiltersProvider');
  return ctx;
}
