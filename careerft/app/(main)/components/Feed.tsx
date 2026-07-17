'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { JobCard, BlogCard, AdUnit, DestinationCard, LiveAdvertBanner } from '../components/Cards';
import { jobBoardApi, JobFilters } from '@/lib/api';
import { getImageUrl, getCategoryTaxonomy, getCategoryTaxonomyArray, formatSalary, getCurrencySymbol } from '@/lib/util';
import { Loader2, Sparkles, ChevronLeft, ChevronRight } from 'lucide-react';
import { FlowType } from '../layout';

interface ApiJob {
  id: number;
  title: string;
  slug: string;
  description: string;
  salary_metadata: {
    min?: number;
    max?: number;
    currency?: string;
    location?: string;
    type?: string;
    period?: string;
  } | null;
  company: { name: string; logo?: string } | null;
  category: { name: string } | null;
  location: string | null;
  type: string | null;
  created_at: string;
  is_promoted?: boolean;
  is_homepage_featured?: boolean;
  active_promotions?: Array<{ promotion_package?: { name?: string } }>;
}


interface ApiBlog {
  excerpt: any;
  id: number;
  title: string;
  slug: string;
  content: string;
  category: { id?: number; name: string; parent_id?: number | null } | null;
  category_id?: number;
  image: string | null;
  author_name?: string | null;
  author?: {
    name: string;
    avatar?: string;
    title?: string;
    specialty?: string;
    about?: string;
    website?: string;
    social_media?: Array<{ platform: string; url: string }>;
  } | null;
  created_at: string;
  reading_time?: number;
  tags?: string[];
}

interface ApiDestination {
  id: number;
  name: string;
  slug: string;
  country: string | null;
  cost_of_living: string | null;
  internet_speed: string | null;
  description: string | null;
  excerpt: string | null;
  thumbnail: string | null;
  external_link?: string | null;
  category: { id: number; name: string } | null;
  affiliates?: { name: string; type: string; deep_link: string }[];
}


function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const h = Math.floor(diff / 3600000);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

// ─────────────────────────────────────────────────────────────────────────────
// PinnedCarousel
// Shows pinned/featured jobs with a distinct indigo background.
// Auto-slides every 1.5s. Pauses on hover.
// ─────────────────────────────────────────────────────────────────────────────
function PinnedCarousel({ jobs }: { jobs: ApiJob[] }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const total = jobs.length;
  const next = useCallback(() => setCurrent(c => (c + 1) % total), [total]);
  const prev = useCallback(() => setCurrent(c => (c - 1 + total) % total), [total]);

  useEffect(() => {
    if (total <= 1 || paused) return;
    timerRef.current = setInterval(next, 2000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [total, paused, next, current]);

  const job = jobs[current];

  return (
    <div
      className="mb-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 p-4"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Section header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-indigo-100 flex items-center justify-center">
            <span className="text-[13px]">📌</span>
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest text-indigo-700">
            Pinned Opportunities
          </span>
          {total > 1 && (
            <span className="text-[9px] font-bold text-slate-400 ml-1">
              {current + 1} / {total}
            </span>
          )}
        </div>

        {total > 1 && (
          <div className="flex items-center gap-1">
            <button onClick={prev} className="w-6 h-6 rounded-lg bg-indigo-100 hover:bg-indigo-200 border border-indigo-200 flex items-center justify-center text-indigo-600 transition-colors">
              <ChevronLeft size={13} />
            </button>
            <button onClick={next} className="w-6 h-6 rounded-lg bg-indigo-100 hover:bg-indigo-200 border border-indigo-200 flex items-center justify-center text-indigo-600 transition-colors">
              <ChevronRight size={13} />
            </button>
          </div>
        )}
      </div>

      <div className="relative overflow-hidden rounded-xl">
        <JobCard
          key={`pinned-${job.slug || job.id}`}
          title={job.title}
          company={job.company?.name ?? 'Unknown Company'}
          logo={job.company?.logo}
          location={job.location ?? 'Remote'}
          salary={formatSalary(job.salary_metadata)}
          postedAt={timeAgo(job.created_at)}
          type={job.type ?? 'Full-time'}
          tags={[job.category?.name ?? 'General', job.type ?? 'Full-time'].filter(Boolean)}
          slug={job.slug}
          isPromoted={false}
          isFeatured={false}
        />
      </div>

      {total > 1 && (
        <div className="flex items-center justify-center gap-1.5 mt-2.5">
          {jobs.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className={`rounded-full transition-all duration-300 ${i === current
                ? 'w-5 h-1.5 bg-indigo-500'
                : 'w-1.5 h-1.5 bg-indigo-200 hover:bg-indigo-400'
                }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}


// ─────────────────────────────────────────────────────────────────────────────
// FeaturedCarousel
// Auto-slides through featured jobs every 4s. Pauses on hover.
// Shows dots + prev/next controls when more than one job.
// ─────────────────────────────────────────────────────────────────────────────
function FeaturedCarousel({ jobs }: { jobs: ApiJob[] }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const total = jobs.length;

  const next = useCallback(() => setCurrent(c => (c + 1) % total), [total]);
  const prev = useCallback(() => setCurrent(c => (c - 1 + total) % total), [total]);

  // Auto-slide (only when multiple jobs)
  useEffect(() => {
    if (total <= 1 || paused) return;
    timerRef.current = setInterval(next, 4000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [total, paused, next, current]);

  const job = jobs[current];

  return (
    <div
      className="mb-4"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Section header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-amber-100 flex items-center justify-center">
            <Sparkles size={13} className="text-amber-600 fill-amber-400" />
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest text-amber-700">
            Featured Opportunities
          </span>
          {total > 1 && (
            <span className="text-[9px] font-bold text-slate-400 ml-1">
              {current + 1} / {total}
            </span>
          )}
        </div>

        {/* Prev / Next controls — only when multiple jobs */}
        {total > 1 && (
          <div className="flex items-center gap-1">
            <button
              onClick={prev}
              className="w-6 h-6 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-100 flex items-center justify-center text-amber-600 transition-colors"
            >
              <ChevronLeft size={13} />
            </button>
            <button
              onClick={next}
              className="w-6 h-6 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-100 flex items-center justify-center text-amber-600 transition-colors"
            >
              <ChevronRight size={13} />
            </button>
          </div>
        )}
      </div>

      {/* Card — animate slide-in on index change */}
      <div className="relative overflow-hidden">
        <JobCard
          key={`featured-${job.slug || job.id}`}
          title={job.title}
          company={job.company?.name ?? 'Unknown Company'}
          logo={job.company?.logo}
          location={job.location ?? 'Remote'}
          salary={formatSalary(job.salary_metadata)}
          postedAt={timeAgo(job.created_at)}
          type={job.type ?? 'Full-time'}
          tags={[job.category?.name ?? 'General', job.type ?? 'Full-time'].filter(Boolean)}
          slug={job.slug}
          isFeatured={true}
          isPromoted={true}
          promotionPackageName={job.active_promotions?.[0]?.promotion_package?.name}
        />
      </div>

      {/* Dot indicators */}
      {total > 1 && (
        <div className="flex items-center justify-center gap-1.5 mt-2.5">
          {jobs.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className={`rounded-full transition-all duration-300 ${i === current
                ? 'w-5 h-1.5 bg-amber-500'
                : 'w-1.5 h-1.5 bg-amber-200 hover:bg-amber-400'
                }`}
            />
          ))}
        </div>
      )}

      <div className="mt-3 border-t border-dashed border-slate-100" />
    </div>
  );
}

interface FeedProps {
  filters: JobFilters;
  flow?: FlowType;
  hideBlogs?: boolean;
  onLoadingChange?: (isLoading: boolean) => void;
  onMetaChange?: (meta: { total: number; from: number; to: number }) => void;
  variant?: 'list' | 'grid';
  showTaxonomy?: boolean;
}

export function JobBoardFeed({ filters, flow = 'jobs', hideBlogs = true, onLoadingChange, onMetaChange, variant = 'list', showTaxonomy = false }: FeedProps) {
  const [jobs, setJobs] = useState<ApiJob[]>([]);
  const [blogs, setBlogs] = useState<ApiBlog[]>([]);
  const [destinations, setDestinations] = useState<ApiDestination[]>([]);
  const [pinnedJobs, setPinnedJobs] = useState<ApiJob[]>([]);
  const [featuredJobs, setFeaturedJobs] = useState<ApiJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchingMore, setFetchingMore] = useState(false);
  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState(false);
  const [isPersonalized, setIsPersonalized] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);

  useEffect(() => {
    if (showTaxonomy && flow === 'blog') {
      jobBoardApi.getCategories({ type: 'blog', per_page: 'all' })
        .then(res => {
          const data = res?.data ?? res;
          setCategories(Array.isArray(data) ? data : []);
        })
        .catch(err => console.error('Failed to load categories for taxonomy:', err));
    }
  }, [showTaxonomy, flow]);

  const fetchData = useCallback(async (activeFilters: JobFilters, currentPage: number, currentFlow: FlowType) => {
    if (currentPage === 1) setLoading(true);
    else setFetchingMore(true);

    onLoadingChange?.(true);
    try {
      if (currentFlow === 'jobs') {
        let guestPrefsParam: string | undefined;
        if (!activeFilters.q && !activeFilters.category_id && !activeFilters.location && !activeFilters.type && !activeFilters.salary_min && !activeFilters.salary_max && !activeFilters.company_id) {
          try {
            const stored = localStorage.getItem('guest_preferences');
            if (stored) {
              const arr: string[] = JSON.parse(stored);
              if (arr.length > 0) {
                guestPrefsParam = arr.join(', ');
              }
            }
          } catch (_) { }
        }

        const jobsRes = await jobBoardApi.getJobs({
          ...activeFilters,
          page: currentPage,
          ...(guestPrefsParam ? { guest_preferences: guestPrefsParam } : {})
        });
        const newJobs = jobsRes.data ?? [];
        setJobs(prev => currentPage === 1 ? newJobs : [...prev, ...newJobs]);
        setHasMore(jobsRes.next_page_url != null);
        setIsPersonalized(!!jobsRes.personalized);

        if (onMetaChange) {
          onMetaChange({
            total: jobsRes.total ?? 0,
            from: jobsRes.from ?? 0,
            to: jobsRes.to ?? 0
          });
        }

        // Fetch homepage-featured jobs on the first page only (no filters active)
        if (currentPage === 1 && !activeFilters.q && !activeFilters.category_id) {
          try {
            const [featured, pinned] = await Promise.all([
              jobBoardApi.getFeaturedJobs(),
              jobBoardApi.getPinnedJobs(),
            ]);
            setFeaturedJobs(Array.isArray(featured) ? featured : []);
            setPinnedJobs(Array.isArray(pinned) ? pinned : []);
          } catch {
            setFeaturedJobs([]);
            setPinnedJobs([]);
          }
        } else if (currentPage === 1) {
          setFeaturedJobs([]);
          setPinnedJobs([]);
        }

        if (!hideBlogs) {
          const blogsRes = await jobBoardApi.getBlogPosts({ ...activeFilters });
          const newBlogs = blogsRes.data ?? [];
          setBlogs(prev => currentPage === 1 ? newBlogs : [...prev, ...newBlogs]);
        } else {
          setBlogs([]);
        }
        if (currentPage === 1) setDestinations([]);
      } else if (currentFlow === 'blog') {
        let blogPrefsParam: string | undefined;
        if (!activeFilters.q && !activeFilters.category_id) {
          try {
            const stored = localStorage.getItem('blog_preferences');
            if (stored) {
              const arr: string[] = JSON.parse(stored);
              if (arr.length > 0) {
                blogPrefsParam = arr.join(', ');
              }
            }
          } catch (_) { }
        }

        const blogsRes = await jobBoardApi.getBlogPosts({ 
          ...activeFilters, 
          page: currentPage,
          ...(blogPrefsParam ? { blog_preferences: blogPrefsParam } : {})
        });
        const newBlogs = blogsRes.data ?? [];
        setBlogs(prev => currentPage === 1 ? newBlogs : [...prev, ...newBlogs]);
        if (currentPage === 1) {
          setJobs([]);
          setDestinations([]);
        }
        setHasMore(blogsRes.next_page_url != null);

        if (onMetaChange) {
          onMetaChange({
            total: blogsRes.total ?? 0,
            from: blogsRes.from ?? 0,
            to: blogsRes.to ?? 0
          });
        }
      } else if (currentFlow === 'travel') {
        const destRes = await jobBoardApi.getDestinations({
          category_id: activeFilters.category_id,
          search: activeFilters.q,
          cost_of_living: activeFilters.cost_of_living,
          cost_min: activeFilters.cost_min,
          cost_max: activeFilters.cost_max,
          page: currentPage,
        });

        if (onMetaChange) {
          onMetaChange({
            total: destRes.total ?? 0,
            from: destRes.from ?? 0,
            to: destRes.to ?? 0
          });
        }

        // Fetch affiliates for the destinations and attach them
        const dests = destRes.data ?? [];
        if (dests.length > 0) {
          try {
            const affRes = await jobBoardApi.getAffiliates();
            const affiliates = affRes.data || [];

            dests.forEach((d: any) => {
              d.affiliates = affiliates.filter((a: any) => a.destination_id === d.id || !a.destination_id);
            });
          } catch (e) {
            console.error("Failed to load affiliates", e);
          }
        }

        setDestinations(prev => currentPage === 1 ? dests : [...prev, ...dests]);
        if (currentPage === 1) {
          setJobs([]);
          setBlogs([]);
        }
        setHasMore(destRes.next_page_url != null);
      } else {
        setJobs([]);
        setBlogs([]);
        setDestinations([]);
        setHasMore(false);
      }
    } catch (err) {
      console.error(err);
      setJobs([]);
      setBlogs([]);
      setDestinations([]);
    } finally {
      setLoading(false);
      setFetchingMore(false);
      onLoadingChange?.(false);
    }
  }, []);

  useEffect(() => {
    setPage(1);
    fetchData(filters, 1, flow);
  }, [filters, flow, fetchData]);

  const loadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchData(filters, nextPage, flow);
  };

  // --- Render ---

  if (loading && page === 1) {
    if (flow === 'jobs') {
      return (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="rounded-2xl p-5 md:p-6 border shadow-sm bg-white flex flex-col md:flex-row items-start md:items-center gap-5 md:gap-6 border-slate-100">
              <div className="flex items-start gap-4 w-full md:w-auto">
                <div className="w-10 h-10 md:w-14 md:h-14 rounded-xl bg-slate-100 animate-pulse shrink-0" />
                <div className="flex-1 md:hidden">
                  <div className="h-4 w-32 bg-slate-100 animate-pulse rounded mb-2" />
                  <div className="h-3 w-24 bg-slate-100 animate-pulse rounded" />
                </div>
              </div>
              <div className="flex-1 min-w-0 w-full">
                <div className="flex gap-2 mb-3">
                  <div className="h-4 w-12 bg-slate-100 animate-pulse rounded" />
                  <div className="h-4 w-16 bg-slate-100 animate-pulse rounded" />
                </div>
                <div className="hidden md:block">
                  <div className="h-5 w-48 bg-slate-100 animate-pulse rounded mb-2" />
                  <div className="h-4 w-32 bg-slate-100 animate-pulse rounded mb-4" />
                </div>
                <div className="flex gap-4">
                  <div className="h-3 w-20 bg-slate-100 animate-pulse rounded" />
                  <div className="h-3 w-20 bg-slate-100 animate-pulse rounded" />
                </div>
              </div>
              <div className="hidden md:flex flex-col items-end gap-2 shrink-0">
                <div className="h-8 w-24 bg-slate-100 animate-pulse rounded-xl" />
                <div className="h-3 w-16 bg-slate-100 animate-pulse rounded" />
              </div>
            </div>
          ))}
        </div>
      );
    } else if (flow === 'blog') {
      return (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="rounded-[1rem] border shadow-sm bg-white overflow-hidden flex flex-col md:flex-row md:max-h-[260px] border-slate-100">
              <div className="w-full md:w-72 h-48 md:h-auto shrink-0 bg-slate-100 animate-pulse" />
              <div className="px-6 py-3 md:px-8 md:py-4 flex-1 flex flex-col justify-center">
                <div className="hidden md:flex gap-2 mb-3">
                  <div className="h-6 w-20 bg-slate-100 animate-pulse rounded-lg" />
                  <div className="h-6 w-16 bg-slate-100 animate-pulse rounded-lg" />
                </div>
                <div className="h-6 w-64 bg-slate-100 animate-pulse rounded mb-4" />
                <div className="space-y-2 mb-6">
                  <div className="h-4 w-full bg-slate-100 animate-pulse rounded" />
                  <div className="h-4 w-5/6 bg-slate-100 animate-pulse rounded" />
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-100 animate-pulse" />
                    <div className="space-y-1">
                      <div className="h-3 w-24 bg-slate-100 animate-pulse rounded" />
                      <div className="h-2 w-16 bg-slate-100 animate-pulse rounded" />
                    </div>
                  </div>
                  <div className="h-3 w-16 bg-slate-100 animate-pulse rounded" />
                </div>
              </div>
            </div>
          ))}
        </div>
      );
    } else if (flow === 'travel') {
      const isGrid = variant === 'grid';
      return (
        <div className={isGrid ? "grid grid-cols-1 md:grid-cols-2 gap-6" : "space-y-3"}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="rounded-[1rem] border shadow-sm bg-white overflow-hidden flex flex-col relative border-slate-100">
              <div className="h-64 overflow-hidden relative bg-slate-100 animate-pulse">
                <div className="absolute bottom-6 left-8 flex flex-col gap-2">
                  <div className="h-4 w-16 bg-slate-200/50 animate-pulse rounded" />
                  <div className="h-4 w-24 bg-slate-200/50 animate-pulse rounded" />
                  <div className="h-8 w-48 bg-slate-200/50 animate-pulse rounded" />
                </div>
                <div className="absolute top-6 right-6 flex flex-col gap-2">
                  <div className="h-6 w-20 bg-slate-200/50 animate-pulse rounded-xl" />
                  <div className="h-6 w-20 bg-slate-200/50 animate-pulse rounded-xl" />
                </div>
              </div>
              <div className="p-8 space-y-4">
                <div className="h-4 w-full bg-slate-100 animate-pulse rounded" />
                <div className="h-4 w-5/6 bg-slate-100 animate-pulse rounded" />
                <div className="h-4 w-2/3 bg-slate-100 animate-pulse rounded" />
              </div>
            </div>
          ))}
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4">
        <Loader2 size={32} className="animate-spin" style={{ color: 'var(--secondary)' }} />
        <p className="text-sm font-medium" style={{ color: 'color-mix(in srgb, var(--primary) 50%, transparent)' }}>
          Loading insights...
        </p>
      </div>
    );
  }

  if (jobs.length === 0 && blogs.length === 0 && destinations.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4 text-center">
        <div className="text-5xl">🔍</div>
        <h3 className="text-xl font-bold" style={{ color: 'var(--primary)' }}>No results found</h3>
        <p className="text-sm max-w-xs" style={{ color: 'color-mix(in srgb, var(--primary) 50%, transparent)' }}>
          Try adjusting your filters or broadening your search.
        </p>
      </div>
    );
  }

  // Construct feed based on flow
  const feed: Array<{ type: 'job'; item: ApiJob } | { type: 'blog'; item: ApiBlog } | { type: 'destination'; item: ApiDestination } | { type: 'ad' }> = [];

  if (flow === 'jobs') {
    if (jobs.length > 0) {
      let blogIdx = 0;
      jobs.forEach((job, i) => {
        feed.push({ type: 'job', item: job });
        if (!hideBlogs && ((i === 0) || (i + 1) % 3 === 0) && blogIdx < blogs.length) {
          feed.push({ type: 'blog', item: blogs[blogIdx++] });
        }
        if ((i + 1) % 5 === 0) {
          feed.push({ type: 'ad' });
        }
      });
      if (!hideBlogs) {
        while (blogIdx < blogs.length) {
          feed.push({ type: 'blog', item: blogs[blogIdx++] });
        }
      }
    } else if (!hideBlogs) {
      if (blogs.length > 0) {
        feed.push({ type: 'notice' as any });
      }
      blogs.forEach(blog => feed.push({ type: 'blog', item: blog }));
    }
  } else if (flow === 'blog') {
    blogs.forEach((blog, i) => {
      feed.push({ type: 'blog', item: blog });
      if ((i + 1) % 4 === 0) {
        feed.push({ type: 'ad' });
      }
    });
  } else if (flow === 'travel') {
    destinations.forEach((dest, i) => {
      feed.push({ type: 'destination', item: dest });
      if ((i + 1) % 3 === 0) {
        feed.push({ type: 'ad' });
      }
    });
  }

  const isGridFlow = flow === 'travel' && variant === 'grid';

  return (
    <div className={isGridFlow ? "grid grid-cols-1 md:grid-cols-2 gap-6" : "space-y-3"}>
      {isPersonalized && flow === 'jobs' && (
        <div className="flex items-center gap-2 px-4 py-2 bg-indigo-50 border border-indigo-100 rounded-xl text-indigo-700 text-xs font-bold w-fit">
          <Sparkles size={14} className="text-indigo-500" />
          Showing jobs personalized for you
        </div>
      )}

      {/* ── Pinned Jobs Carousel ─────────────────────────────────────────────── */}
      {flow === 'jobs' && pinnedJobs.length > 0 && (
        <PinnedCarousel jobs={pinnedJobs} />
      )}

      {/* ── Featured Jobs Carousel ──────────────────────────────────────────── */}
      {flow === 'jobs' && featuredJobs.length > 0 && (
        <FeaturedCarousel jobs={featuredJobs} />
      )}

      {feed.map((entry, idx) => {
        if (entry.type === 'job') {
          const job = entry.item;
          return (
            <JobCard
              key={`job-${job.slug || job.id || idx}`}
              title={job.title}
              company={job.company?.name ?? 'Unknown Company'}
              logo={job.company?.logo}
              location={job.location ?? 'Remote'}
              salary={formatSalary(job.salary_metadata)}
              postedAt={timeAgo(job.created_at)}
              type={job.type ?? 'Full-time'}
              tags={[job.category?.name ?? 'General', job.type ?? 'Full-time'].filter(Boolean)}
              slug={job.slug}
              isPromoted={job.is_promoted && !job.is_homepage_featured}
              isFeatured={false}
              promotionPackageName={job.active_promotions?.[0]?.promotion_package?.name}
            />
          );
        }
        if (entry.type === 'blog') {
          const post = entry.item;
          // Extract first image from content if available (regex for <img src="...">)
          const imgMatch = post.content.match(/<img[^>]+src="([^">]+)"/);
          const featuredImage = post.image ? getImageUrl(post.image) : (imgMatch ? imgMatch[1] : `https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?auto=format&fit=crop&q=80&w=800&sig=${post.id}`);

          return (
            <BlogCard
              key={`blog-${post.id}`}
              title={post.title}
              category={showTaxonomy && (post.category_id || post.category?.id) && getCategoryTaxonomyArray(post.category_id || post.category?.id, categories).length > 0 ? (
                <span className="inline-flex items-center">
                  {getCategoryTaxonomyArray(post.category_id || post.category?.id, categories).map((name, idx) => (
                    <React.Fragment key={name}>
                      {idx > 0 && <ChevronRight size={15} className="mx-1.5 shrink-0 opacity-80 font-bold" />}
                      <span>{name}</span>
                    </React.Fragment>
                  ))}
                </span>
              ) : (
                post.category?.name ?? 'General'
              )}
              readTime={`${post.reading_time || 5} min`}
              date={new Date(post.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              excerpt={post.excerpt ? (post.excerpt.length > 140 ? post.excerpt.substring(0, 140) + '...' : post.excerpt) : ''}
              image={featuredImage}
              slug={post.slug}
              tags={post.tags}
              author={post.author ? {
                name: post.author.name,
                avatar: post.author.avatar,
                title: post.author.title
              } : undefined}
              author_name={post.author_name ?? undefined}
            />
          );
        }
        if (entry.type === 'destination') {
          const dest = entry.item;
          return (
            <DestinationCard
              key={`dest-${dest.id}`}
              name={dest.name}
              country={dest.country ?? 'Global Hub'}
              costOfLiving={dest.cost_of_living ?? ''}
              internetSpeed={dest.internet_speed ?? ''}
              image={dest.thumbnail || `https://images.unsplash.com/photo-1506929562872-bb421503ef21?auto=format&fit=crop&q=80&w=1200&sig=${dest.id}`}
              description={dest.description ?? 'A popular destination for remote work and digital nomads.'}
              excerpt={dest.excerpt}
              category={dest.category?.name}
              slug={dest.slug}
              externalLink={dest.external_link}
            />
          );
        }
        if ((entry as any).type === 'notice') {
          return (
            <div key="no-jobs-notice" className="p-8 rounded-3xl border-2 border-dashed border-slate-100 bg-slate-50/50 text-center space-y-2 animate-in fade-in duration-500">
              <h4 className="text-sm font-black text-slate-900 uppercase tracking-widest">No matching roles found</h4>
              <p className="text-xs text-slate-400 font-bold">We couldn't find jobs for your search, but here are some career insights you might find useful.</p>
            </div>
          );
        }
        // In-feed advert: try live creative first, fall back to house ad
        const adPlacement = flow === 'blog' ? 'infeed-blog' : (flow === 'travel' ? 'infeed-travel-deals' : 'infeed');
        return <LiveAdvertBanner key={`ad-${idx}`} placement={adPlacement} fallbackSlot={adPlacement} />;

      })}

      {hasMore && (
        <div className="pt-4 flex justify-center">
          <button
            onClick={loadMore}
            disabled={fetchingMore}
            className="px-8 py-3 rounded-xl font-bold border border-secondary text-secondary transition-all hover:bg-slate-50 flex items-center gap-2 disabled:opacity-50"
          >
            {fetchingMore && <Loader2 size={16} className="animate-spin" />}
            {fetchingMore ? 'Loading...' : `Load More ${flow === 'jobs' ? 'Roles' : flow === 'travel' ? 'Destinations' : 'Posts'}`}
          </button>
        </div>
      )}
    </div>
  );
}
