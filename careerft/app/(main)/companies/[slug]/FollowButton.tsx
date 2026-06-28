'use client';

import React, { useState, useEffect } from 'react';
import { Heart, Check, Loader2 } from 'lucide-react';
import { jobBoardApi, authApi } from '@/lib/api';
import { useRouter } from 'next/navigation';

interface FollowButtonProps {
  slug: string;
  initialFollowersCount: number;
  initialIsFollowing?: boolean;
}

export default function FollowButton({
  slug,
  initialFollowersCount,
  initialIsFollowing = false,
}: FollowButtonProps) {
  const router = useRouter();
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [followersCount, setFollowersCount] = useState(initialFollowersCount);
  const [loading, setLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [checkedAuth, setCheckedAuth] = useState(false);

  useEffect(() => {
    authApi.me().then((user) => {
      setCurrentUser(user);
      setCheckedAuth(true);
      if (user) {
        jobBoardApi.getCompanyFollowStatus(slug).then((res) => {
          if (res) {
            setIsFollowing(!!res.is_following);
            if (typeof res.followers_count === 'number') {
              setFollowersCount(res.followers_count);
            }
          }
        }).catch((err) => console.error('Failed to fetch follow status:', err));
      }
    }).catch(() => {
      setCheckedAuth(true);
    });
  }, [slug]);

  const handleToggleFollow = async () => {
    if (!currentUser) {
      router.push(`/login?redirect=/companies/${slug}`);
      return;
    }

    if (loading) return;
    setLoading(true);

    // Optimistic UI update
    const previousState = isFollowing;
    const previousCount = followersCount;
    setIsFollowing(!previousState);
    setFollowersCount(previousState ? Math.max(0, previousCount - 1) : previousCount + 1);

    try {
      const res = await jobBoardApi.toggleFollowCompany(slug);
      if (res && res.success) {
        setIsFollowing(res.is_following);
        setFollowersCount(res.followers_count);
      } else {
        // Revert on failure
        setIsFollowing(previousState);
        setFollowersCount(previousCount);
      }
    } catch (err: any) {
      // Revert on error
      setIsFollowing(previousState);
      setFollowersCount(previousCount);
      console.error('Failed to update follow status:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <button
        onClick={handleToggleFollow}
        disabled={loading}
        className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all duration-300 flex items-center gap-2 shadow-sm ${isFollowing
          ? 'bg-primary text-white hover:bg-primary/80'
          : 'bg-secondary text-white hover:opacity-90 shadow-lg shadow-blue-500/20'
          }`}
      >
        {loading ? (
          <Loader2 size={18} className="animate-spin" />
        ) : isFollowing ? (
          <>
            <Check size={18} className="text-emerald-400" />
            <span>Unfollow</span>
          </>
        ) : (
          <>
            <Heart size={18} className="fill-white/20" />
            <span>Follow</span>
          </>
        )}
      </button>

      <div className="text-xs font-bold text-slate-500 bg-slate-100/80 px-3 py-2 rounded-xl border border-slate-200/50">
        <span className="text-slate-900 font-black tabular-nums">{followersCount}</span> Followers
      </div>
    </div>
  );
}
