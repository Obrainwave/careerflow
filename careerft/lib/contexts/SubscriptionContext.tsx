'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';

interface FeatureUsages {
  [key: string]: number;
}

interface SubscriptionData {
  id: number;
  plan: {
    name: string;
    features: {
      technical_tests: boolean;
      job_analytics: boolean;
      priority_support: boolean;
      instant_job_posting: boolean;
      tab_monitoring: boolean;
      snapshot_proctoring: boolean;
      video_proctoring: boolean;
      question_bank: boolean;
      max_job_posts: number;
      max_applicants_per_job: number;
      max_question_bank: number;
      keyword_matching: boolean;
      ai_scoring: boolean;
      monthly_ai_credits: number;
    };
  };
  usages: FeatureUsages;
  status: string;
  expires_at: string | null;
}

interface SubscriptionContextType {
  subscription: SubscriptionData | null;
  loading: boolean;
  refreshSubscription: () => Promise<void>;
}

const SubscriptionContext = createContext<SubscriptionContextType>({
  subscription: null,
  loading: true,
  refreshSubscription: async () => {},
});

export const SubscriptionProvider = ({ children }: { children: React.ReactNode }) => {
  const [subscription, setSubscription] = useState<SubscriptionData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchSubscription = async () => {
    try {
      const res = await apiRequest('/employer/subscription');
      // The endpoint returns { subscription: ..., usage: ... }
      const subData = res.subscription || res;
      
      // Eloquent returns pricing_plan, map it to plan for easier frontend use
      if (subData.pricing_plan) {
        subData.plan = subData.pricing_plan;
      }
      
      // Map API usage to the expected format
      if (res.usage) {
        subData.usages = {
           max_job_posts: res.usage.jobs_posted || 0,
           // other usages can be mapped here as we implement them
        };
      } else if (!subData.usages) {
        subData.usages = {};
      }

      setSubscription(subData);
    } catch (err) {
      console.error('Failed to load subscription context', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscription();
  }, []);

  return (
    <SubscriptionContext.Provider value={{ subscription, loading, refreshSubscription: fetchSubscription }}>
      {children}
    </SubscriptionContext.Provider>
  );
};

export const useSubscription = () => useContext(SubscriptionContext);
