import { useCallback } from 'react';
import { useSubscription } from '@/lib/contexts/SubscriptionContext';
import { useUpgradeModal } from '@/components/employer/UpgradeModalContext'; // I need to create this context

type FeatureKey = 
  | 'technical_tests'
  | 'job_analytics'
  | 'priority_support'
  | 'instant_job_posting'
  | 'tab_monitoring'
  | 'snapshot_proctoring'
  | 'video_proctoring'
  | 'question_bank'
  | 'keyword_matching'
  | 'ai_scoring';

type LimitKey =
  | 'max_job_posts'
  | 'max_applicants_per_job'
  | 'max_question_bank'
  | 'monthly_ai_credits';

export const useFeatureGuard = () => {
  const { subscription, loading } = useSubscription();
  const { showUpgradeModal } = useUpgradeModal(); // Need to implement this

  const checkFeature = useCallback((feature: FeatureKey): boolean => {
    if (loading || !subscription) return false;
    return !!subscription.plan?.features?.[feature];
  }, [subscription, loading]);

  const checkLimit = useCallback((limit: LimitKey): { isAllowed: boolean; limit: number; used: number } => {
    if (loading || !subscription) return { isAllowed: false, limit: 0, used: 0 };
    
    const maxAllowed = subscription.plan?.features?.[limit];
    // Default to 0 if undefined, but preserve -1 and other values
    const limitValue = maxAllowed !== undefined ? maxAllowed : 0;
    const currentUsed = subscription.usages?.[limit] || 0;
    
    const isUnlimited = limitValue === -1 || limitValue >= 999999;
    
    return {
      isAllowed: isUnlimited || currentUsed < limitValue,
      limit: limitValue,
      used: currentUsed
    };
  }, [subscription, loading]);

  const requireFeature = useCallback((feature: FeatureKey, onAllow?: () => void) => {
    if (loading) return; // Wait until loaded
    
    if (checkFeature(feature)) {
      onAllow?.();
    } else {
      showUpgradeModal(`Upgrade required to access ${feature.replace(/_/g, ' ')}`);
    }
  }, [checkFeature, showUpgradeModal, loading]);

  const requireLimit = useCallback((limit: LimitKey, onAllow?: () => void) => {
    if (loading) return;
    
    const { isAllowed, limit: max, used } = checkLimit(limit);
    if (isAllowed) {
      onAllow?.();
    } else {
      showUpgradeModal(`You have reached your limit of ${max} for ${limit.replace(/_/g, ' ')}. Please upgrade your plan.`);
    }
  }, [checkLimit, showUpgradeModal, loading]);

  return {
    checkFeature,
    checkLimit,
    requireFeature,
    requireLimit,
    loading
  };
};
