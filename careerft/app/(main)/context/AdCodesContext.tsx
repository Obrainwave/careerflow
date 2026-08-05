'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { jobBoardApi } from '@/lib/api';

export interface AdCode {
  id: number;
  name: string;
  ad_type: string;
  code: string;
  position: string;
  pages: string[];
  is_active: boolean;
  priority: number;
}

interface AdCodesContextType {
  ads: AdCode[];
  loading: boolean;
  getAdsForSlot: (page: string, position: string) => AdCode[];
}

const AdCodesContext = createContext<AdCodesContextType>({
  ads: [],
  loading: true,
  getAdsForSlot: () => [],
});

export function AdCodesProvider({ children }: { children: React.ReactNode }) {
  const [ads, setAds] = useState<AdCode[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAds = async () => {
    try {
      const data = await jobBoardApi.getActiveAdCodes();
      setAds(data);
    } catch (err) {
      console.error('Failed to load ad codes:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAds();
    
    // Refresh every 5 minutes
    const interval = setInterval(fetchAds, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const getAdsForSlot = (page: string, position: string) => {
    return ads
      .filter((ad) => ad.position === position && (ad.pages.includes(page) || ad.pages.includes('all')))
      .sort((a, b) => b.priority - a.priority); // Highest priority first
  };

  return (
    <AdCodesContext.Provider value={{ ads, loading, getAdsForSlot }}>
      {children}
    </AdCodesContext.Provider>
  );
}

export function useAdCodes() {
  return useContext(AdCodesContext);
}
