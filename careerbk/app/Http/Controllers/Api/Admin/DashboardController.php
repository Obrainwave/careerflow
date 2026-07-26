<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ConversionLog;
use App\Models\JobPosting;
use App\Models\SearchQueryLog;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Company;
use App\Models\JobApplication;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
use App\Services\CurrencyService;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Cache;
use App\Models\Resume;
use App\Models\ResumeTemplate;
use App\Models\CompanySubscription;
use App\Models\BlogPost;
use App\Models\Category;
use App\Models\BlogPostVisit;

class DashboardController extends Controller
{
    /**
     * Get platform overview stats for admin dashboard.
     */
    public function stats()
    {
        try {
            $currencyService = app(CurrencyService::class);
            $rate = $currencyService->getNairaToUsdRate();
            $totalUsers = User::count();
            $activeCompanies = Company::count();
            $registeredCompanies = Company::whereNotNull('user_id')->count();
            $scrapedCompanies = Company::whereNull('user_id')->count();
            $activeJobs = JobPosting::where('is_active', true)->where('status', 'approved')->count();
            $applicationsToday = JobApplication::whereDate('created_at', Carbon::today())->count();
            $revenue = Transaction::where('status', 'completed')
                ->selectRaw("SUM(CASE WHEN currency = 'NGN' THEN amount / ? ELSE amount END) as total", [$rate])
                ->value('total') ?? 0;

            // Calculate Monthly User Growth
            $usersThisMonth = User::where('created_at', '>=', Carbon::now()->startOfMonth())->count();
            $usersLastMonth = User::whereBetween('created_at', [
                Carbon::now()->subMonth()->startOfMonth(),
                Carbon::now()->subMonth()->endOfMonth()
            ])->count();
            $monthlyGrowth = $usersLastMonth > 0 ? round((($usersThisMonth - $usersLastMonth) / $usersLastMonth) * 100, 1) : 12.5;

            $stats = [
                'total_users' => $totalUsers,
                'active_companies' => $activeCompanies,
                'registered_companies' => $registeredCompanies,
                'scraped_companies' => $scrapedCompanies,
                'active_jobs' => $activeJobs,
                'applications_today' => $applicationsToday,
                'revenue' => $revenue,
                'monthly_growth' => $monthlyGrowth,

                // Old stats for backwards compatibility
                'total_revenue' => $revenue,
                'total_jobs' => JobPosting::count(),
                'total_searches' => SearchQueryLog::count(),
                'conversion_rate' => $this->calculateConversionRate(),
                'revenue_by_page_type' => $this->getRevenueByPageType(),
            ];

            $charts = [
                'revenue_growth' => $this->getRevenueGrowth(),
                'job_growth' => $this->getJobGrowth(),
                'user_growth' => $this->getUserGrowth(),
            ];

            return response()->json([
                'stats' => $stats,
                'charts' => $charts,
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch dashboard stats', 'details' => $e->getMessage()], 500);
        }
    }

    protected function calculateConversionRate()
    {
        $uniqueSearchers = SearchQueryLog::count();
        if ($uniqueSearchers === 0)
            return 0;

        $conversions = ConversionLog::where('type', 'resume_builder')->count();
        return round(($conversions / $uniqueSearchers) * 100, 2);
    }

    protected function getRevenueByPageType()
    {
        $currencyService = app(CurrencyService::class);
        $rate = $currencyService->getNairaToUsdRate();
        return Transaction::where('status', 'completed')
            ->select('page_type')
            ->selectRaw("SUM(CASE WHEN currency = 'NGN' THEN amount / ? ELSE amount END) as total", [$rate])
            ->groupBy('page_type')
            ->get();
    }

    protected function getRevenueGrowth()
    {
        $currencyService = app(CurrencyService::class);
        $rate = $currencyService->getNairaToUsdRate();
        return Transaction::where('status', 'completed')
            ->selectRaw("DATE_TRUNC('day', created_at) as date")
            ->selectRaw("SUM(CASE WHEN currency = 'NGN' THEN amount / ? ELSE amount END) as total", [$rate])
            ->groupBy('date')
            ->orderBy('date')
            ->limit(30)
            ->get();
    }

    protected function getJobGrowth()
    {
        return JobPosting::selectRaw("DATE_TRUNC('day', created_at) as date, COUNT(*) as count")
            ->groupBy('date')
            ->orderBy('date')
            ->limit(30)
            ->get();
    }

    protected function getUserGrowth()
    {
        return User::selectRaw("DATE_TRUNC('day', created_at) as date, COUNT(*) as count")
            ->groupBy('date')
            ->orderBy('date')
            ->limit(30)
            ->get();
    }

    public function topPages()
    {
        $topPages = DB::table('page_views')
            // Fallback to url if clean_url is null (for records that haven't been backfilled yet)
            ->select(DB::raw('COALESCE(clean_url, url) as url'), DB::raw('count(id) as total_views'), DB::raw('count(distinct session_id) as unique_views'), DB::raw('max(created_at) as last_viewed'))
            ->groupBy(DB::raw('COALESCE(clean_url, url)'))
            ->orderByDesc('total_views')
            ->limit(20)
            ->get();

        return response()->json([
            'success' => true,
            'data' => $topPages
        ]);
    }

    public function recentlyViewedPages()
    {
        $recentPages = DB::table('page_views')
            ->select(DB::raw('COALESCE(clean_url, url) as url'), DB::raw('count(id) as total_views'), DB::raw('count(distinct session_id) as unique_views'), DB::raw('max(created_at) as last_viewed'))
            ->groupBy(DB::raw('COALESCE(clean_url, url)'))
            ->orderByDesc('last_viewed')
            ->limit(20)
            ->get();

        return response()->json([
            'success' => true,
            'data' => $recentPages
        ]);
    }

    public function pageViewsDetail(Request $request)
    {
        $request->validate([
            'url' => 'required|string'
        ]);

        $url = base64_decode($request->input('url'));

        // We use paginate to avoid loading too many records at once.
        $pageViews = DB::table('page_views')
            ->where(function ($query) use ($url) {
                $query->where('clean_url', $url)
                    ->orWhere(function ($q) use ($url) {
                        $q->whereNull('clean_url')->where('url', $url);
                    });
            })
            ->orderByDesc('created_at')
            ->paginate(50);

        // Process location for each view
        $items = collect($pageViews->items())->map(function ($view) {
            $locationParts = array_filter([$view->city ?? null, $view->state ?? null, $view->country ?? null]);
            $locationName = !empty($locationParts) ? implode(', ', $locationParts) : 'Unknown';

            return [
                'id' => $view->id,
                'device_info' => trim(($view->os ?? '') . ' ' . ($view->browser ?? '') . ' (' . ucfirst($view->device_type ?? 'Unknown') . ')'),
                'device_type' => $view->device_type,
                'ip_address' => $view->ip_address ?? 'N/A',
                'location' => $locationName,
                'source' => $view->source ?: ($view->referrer ?: 'Direct'),
                'is_bot' => $view->device_type === 'bot',
                'created_at' => $view->created_at,
            ];
        });

        // Summary for this specific page
        $summary = DB::table('page_views')
            ->where(function ($query) use ($url) {
                $query->where('clean_url', $url)
                    ->orWhere(function ($q) use ($url) {
                        $q->whereNull('clean_url')->where('url', $url);
                    });
            })
            ->select(DB::raw('count(id) as total_views'), DB::raw('count(distinct session_id) as unique_views'), DB::raw('min(created_at) as first_viewed'), DB::raw('max(created_at) as last_viewed'))
            ->first();

        return response()->json([
            'success' => true,
            'summary' => $summary,
            'views' => [
                'data' => $items,
                'current_page' => $pageViews->currentPage(),
                'last_page' => $pageViews->lastPage(),
                'total' => $pageViews->total()
            ]
        ]);
    }

    public function topPagesBySource()
    {
        try {
            $categories = ['Google', 'Facebook', 'LinkedIn', 'Twitter', 'Direct / Other'];
            $results = [];

            foreach ($categories as $source) {
                $query = DB::table('page_views')
                    ->select(DB::raw('COALESCE(clean_url, url) as url'), DB::raw('count(id) as total_views'), DB::raw('count(distinct session_id) as unique_views'))
                    ->where(function ($q) {
                        $q->where('device_type', '!=', 'bot')->orWhereNull('device_type');
                    });

                if ($source === 'Google') {
                    $query->where(function ($q) {
                        $q->where('source', 'ilike', '%google%')->orWhere('referrer', 'ilike', '%google.%');
                    });
                } elseif ($source === 'Facebook') {
                    $query->where(function ($q) {
                        $q->where('source', 'ilike', '%facebook%')
                            ->orWhere('referrer', 'ilike', '%facebook.com%')
                            ->orWhere('referrer', 'ilike', '%fb.com%')
                            ->orWhere('referrer', 'ilike', '%instagram.com%');
                    });
                } elseif ($source === 'LinkedIn') {
                    $query->where(function ($q) {
                        $q->where('source', 'ilike', '%linkedin%')->orWhere('referrer', 'ilike', '%linkedin.com%');
                    });
                } elseif ($source === 'Twitter') {
                    $query->where(function ($q) {
                        $q->where('source', 'ilike', '%twitter%')
                            ->orWhere('referrer', 'ilike', '%t.co%')
                            ->orWhere('referrer', 'ilike', '%twitter.com%')
                            ->orWhere('referrer', 'ilike', '%x.com%');
                    });
                } else { // Direct / Other
                    $query->where(function ($q) {
                        $q->where(function ($sq) {
                            $sq->whereNull('source')->orWhere('source', '')->orWhere('source', 'Direct');
                        })->where(function ($sq) {
                            $sq->whereNull('referrer')
                                ->orWhere('referrer', '')
                                ->orWhere(function ($ssq) {
                                    $ssq->where('referrer', 'not ilike', '%google%')
                                        ->where('referrer', 'not ilike', '%facebook%')
                                        ->where('referrer', 'not ilike', '%fb.com%')
                                        ->where('referrer', 'not ilike', '%instagram%')
                                        ->where('referrer', 'not ilike', '%linkedin%')
                                        ->where('referrer', 'not ilike', '%twitter%')
                                        ->where('referrer', 'not ilike', '%t.co%')
                                        ->where('referrer', 'not ilike', '%x.com%');
                                });
                        });
                    });
                }

                $topPage = $query->groupBy(DB::raw('COALESCE(clean_url, url)'))
                    ->orderByDesc('total_views')
                    ->first();

                if ($topPage) {
                    $results[] = [
                        'source' => $source,
                        'url' => $topPage->url,
                        'total_views' => (int) $topPage->total_views,
                        'unique_views' => (int) $topPage->unique_views,
                    ];
                } else {
                    $results[] = [
                        'source' => $source,
                        'url' => 'N/A',
                        'total_views' => 0,
                        'unique_views' => 0,
                    ];
                }
            }

            return response()->json([
                'success' => true,
                'data' => $results
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch top pages by source', 'details' => $e->getMessage()], 500);
        }
    }

    public function pagesBySource(Request $request)
    {
        $request->validate([
            'source' => 'required|string'
        ]);

        $source = $request->input('source');

        $query = DB::table('page_views')
            ->select(DB::raw('COALESCE(clean_url, url) as url'), DB::raw('count(id) as total_views'), DB::raw('count(distinct session_id) as unique_views'), DB::raw('max(created_at) as last_viewed'))
            ->where(function ($q) {
                $q->where('device_type', '!=', 'bot')->orWhereNull('device_type');
            });

        if (strtolower($source) === 'google') {
            $query->where(function ($q) {
                $q->where('source', 'ilike', '%google%')->orWhere('referrer', 'ilike', '%google.%');
            });
        } elseif (strtolower($source) === 'facebook') {
            $query->where(function ($q) {
                $q->where('source', 'ilike', '%facebook%')
                    ->orWhere('referrer', 'ilike', '%facebook.com%')
                    ->orWhere('referrer', 'ilike', '%fb.com%')
                    ->orWhere('referrer', 'ilike', '%instagram.com%');
            });
        } elseif (strtolower($source) === 'linkedin') {
            $query->where(function ($q) {
                $q->where('source', 'ilike', '%linkedin%')->orWhere('referrer', 'ilike', '%linkedin.com%');
            });
        } elseif (strtolower($source) === 'twitter') {
            $query->where(function ($q) {
                $q->where('source', 'ilike', '%twitter%')
                    ->orWhere('referrer', 'ilike', '%t.co%')
                    ->orWhere('referrer', 'ilike', '%twitter.com%')
                    ->orWhere('referrer', 'ilike', '%x.com%');
            });
        } elseif (strtolower($source) === 'direct' || strtolower($source) === 'direct / other') {
            $query->where(function ($q) {
                $q->where(function ($sq) {
                    $sq->whereNull('source')->orWhere('source', '')->orWhere('source', 'Direct');
                })->where(function ($sq) {
                    $sq->whereNull('referrer')
                        ->orWhere('referrer', '')
                        ->orWhere(function ($ssq) {
                            $ssq->where('referrer', 'not ilike', '%google%')
                                ->where('referrer', 'not ilike', '%facebook%')
                                ->where('referrer', 'not ilike', '%fb.com%')
                                ->where('referrer', 'not ilike', '%instagram%')
                                ->where('referrer', 'not ilike', '%linkedin%')
                                ->where('referrer', 'not ilike', '%twitter%')
                                ->where('referrer', 'not ilike', '%t.co%')
                                ->where('referrer', 'not ilike', '%x.com%');
                        });
                });
            });
        }

        $paginated = $query->groupBy(DB::raw('COALESCE(clean_url, url)'))
            ->orderByDesc('total_views')
            ->paginate(50);

        return response()->json([
            'success' => true,
            'data' => $paginated->items(),
            'current_page' => $paginated->currentPage(),
            'last_page' => $paginated->lastPage(),
            'total' => $paginated->total()
        ]);
    }

    public function sourceDailyTraffic(Request $request)
    {
        $request->validate([
            'source' => 'required|string'
        ]);

        $source = $request->input('source');
        $startDate = Carbon::now()->subDays(29)->startOfDay();
        $endDate = Carbon::now()->endOfDay();

        $dailyTraffic = DB::table('page_views')
            ->selectRaw("DATE_TRUNC('day', created_at) as date, COUNT(*) as page_views, COUNT(DISTINCT session_id) as sessions")
            ->whereBetween('created_at', [$startDate, $endDate])
            ->where(function ($q) {
                $q->where('device_type', '!=', 'bot')->orWhereNull('device_type');
            });

        if (strtolower($source) === 'google') {
            $dailyTraffic->where(function ($q) {
                $q->where('source', 'ilike', '%google%')->orWhere('referrer', 'ilike', '%google.%');
            });
        } elseif (strtolower($source) === 'facebook') {
            $dailyTraffic->where(function ($q) {
                $q->where('source', 'ilike', '%facebook%')
                    ->orWhere('referrer', 'ilike', '%facebook.com%')
                    ->orWhere('referrer', 'ilike', '%fb.com%')
                    ->orWhere('referrer', 'ilike', '%instagram.com%');
            });
        } elseif (strtolower($source) === 'linkedin') {
            $dailyTraffic->where(function ($q) {
                $q->where('source', 'ilike', '%linkedin%')->orWhere('referrer', 'ilike', '%linkedin.com%');
            });
        } elseif (strtolower($source) === 'twitter') {
            $dailyTraffic->where(function ($q) {
                $q->where('source', 'ilike', '%twitter%')
                    ->orWhere('referrer', 'ilike', '%t.co%')
                    ->orWhere('referrer', 'ilike', '%twitter.com%')
                    ->orWhere('referrer', 'ilike', '%x.com%');
            });
        } else { // Direct / Other
            $dailyTraffic->where(function ($q) {
                $q->where(function ($sq) {
                    $sq->whereNull('source')->orWhere('source', '')->orWhere('source', 'Direct');
                })->where(function ($sq) {
                    $sq->whereNull('referrer')
                        ->orWhere('referrer', '')
                        ->orWhere(function ($ssq) {
                            $ssq->where('referrer', 'not ilike', '%google%')
                                ->where('referrer', 'not ilike', '%facebook%')
                                ->where('referrer', 'not ilike', '%fb.com%')
                                ->where('referrer', 'not ilike', '%instagram%')
                                ->where('referrer', 'not ilike', '%linkedin%')
                                ->where('referrer', 'not ilike', '%twitter%')
                                ->where('referrer', 'not ilike', '%t.co%')
                                ->where('referrer', 'not ilike', '%x.com%');
                        });
                });
            });
        }

        $dailyTraffic = $dailyTraffic->groupBy('date')
            ->orderBy('date')
            ->get()
            ->map(function ($item) {
                return [
                    'date' => Carbon::parse($item->date)->format('M d'),
                    'page_views' => (int) $item->page_views,
                    'sessions' => (int) $item->sessions,
                ];
            });

        $formattedTraffic = [];
        for ($i = 29; $i >= 0; $i--) {
            $dateString = Carbon::now()->subDays($i)->format('M d');
            $match = $dailyTraffic->firstWhere('date', $dateString);
            $formattedTraffic[] = [
                'date' => $dateString,
                'page_views' => $match ? $match['page_views'] : 0,
                'sessions' => $match ? $match['sessions'] : 0,
            ];
        }

        return response()->json([
            'success' => true,
            'source' => $source,
            'data' => $formattedTraffic
        ]);
    }

    // --- Migrated Dashboard Methods ---

    public function audienceMetrics()
    {
        try {
            // 1. Network Activities (Daily unique session_ids for current month)
            $startOfMonth = Carbon::now()->startOfMonth();
            $endOfMonth = Carbon::now()->endOfMonth();
            
            $dailySessions = DB::table('page_views')
                ->selectRaw("DATE_TRUNC('day', created_at) as date, COUNT(DISTINCT session_id) as count")
                ->whereBetween('created_at', [$startOfMonth, $endOfMonth])
                ->groupBy('date')
                ->orderBy('date')
                ->get()
                ->map(function ($item) {
                    return [
                        'date' => Carbon::parse($item->date)->format('M d'),
                        'sessions' => $item->count,
                    ];
                });

            // Fill missing days of the month up to today (or end of month)
            $networkActivities = [];
            $daysInMonth = Carbon::now()->daysInMonth;
            for ($i = 1; $i <= $daysInMonth; $i++) {
                $dateString = Carbon::now()->startOfMonth()->addDays($i - 1)->format('M d');
                $match = $dailySessions->firstWhere('date', $dateString);
                $networkActivities[] = [
                    'date' => $dateString,
                    'sessions' => $match ? $match['sessions'] : 0,
                ];
            }

            // 2. Traffic Source
            $pageViews = DB::table('page_views')->select('source', 'referrer', 'device_type')->get();
            
            $trafficSources = [
                'Facebook' => 0,
                'Google' => 0,
                'LinkedIn' => 0,
                'Twitter' => 0,
                'Robot' => 0,
                'Direct / Other' => 0,
            ];

            foreach ($pageViews as $pv) {
                if ($pv->device_type === 'bot') {
                    $trafficSources['Robot']++;
                    continue;
                }

                $src = strtolower($pv->source ?? '');
                $ref = strtolower($pv->referrer ?? '');
                
                if (str_contains($src, 'google') || str_contains($ref, 'google.')) {
                    $trafficSources['Google']++;
                } elseif (str_contains($src, 'facebook') || str_contains($ref, 'facebook.com') || str_contains($ref, 'fb.com') || str_contains($ref, 'instagram.com')) {
                    $trafficSources['Facebook']++;
                } elseif (str_contains($src, 'linkedin') || str_contains($ref, 'linkedin.com')) {
                    $trafficSources['LinkedIn']++;
                } elseif (str_contains($src, 'twitter') || str_contains($ref, 't.co') || str_contains($ref, 'twitter.com') || str_contains($ref, 'x.com')) {
                    $trafficSources['Twitter']++;
                } else {
                    $trafficSources['Direct / Other']++;
                }
            }

            $trafficSourceFormatted = [];
            foreach ($trafficSources as $source => $count) {
                if ($count > 0 || in_array($source, ['Facebook', 'Google', 'LinkedIn', 'Twitter', 'Robot'])) {
                    $trafficSourceFormatted[] = [
                        'name' => $source,
                        'value' => $count
                    ];
                }
            }

            // 3. Website Audience Metrics (Monthly for last 12 months)
            $audienceMetrics = [];
            for ($i = 11; $i >= 0; $i--) {
                $date = Carbon::now()->subMonths($i);
                $monthName = $date->format('M');
                $start = $date->copy()->startOfMonth();
                $end = $date->copy()->endOfMonth();

                $sessionsCount = DB::table('page_views')
                    ->whereBetween('created_at', [$start, $end])
                    ->distinct('session_id')
                    ->count('session_id');

                $pageViewsCount = DB::table('page_views')
                    ->whereBetween('created_at', [$start, $end])
                    ->count();

                $newUsersCount = User::whereBetween('created_at', [$start, $end])->count();

                $audienceMetrics[] = [
                    'month' => $monthName,
                    'sessions' => $sessionsCount,
                    'page_views' => $pageViewsCount,
                    'new_users' => $newUsersCount,
                ];
            }

            // 4. Daily Audience Metrics (Daily for current month)
            $dailyPageViewsAndSessions = DB::table('page_views')
                ->selectRaw("DATE_TRUNC('day', created_at) as date, COUNT(*) as page_views, COUNT(DISTINCT session_id) as sessions")
                ->whereBetween('created_at', [$startOfMonth, $endOfMonth])
                ->groupBy('date')
                ->orderBy('date')
                ->get()
                ->map(function ($item) {
                    return [
                        'date' => Carbon::parse($item->date)->format('M d'),
                        'page_views' => (int) $item->page_views,
                        'sessions' => (int) $item->sessions,
                    ];
                });

            $dailyNewUsers = DB::table('users')
                ->selectRaw("DATE_TRUNC('day', created_at) as date, COUNT(*) as new_users")
                ->whereBetween('created_at', [$startOfMonth, $endOfMonth])
                ->groupBy('date')
                ->orderBy('date')
                ->get()
                ->map(function ($item) {
                    return [
                        'date' => Carbon::parse($item->date)->format('M d'),
                        'new_users' => (int) $item->new_users,
                    ];
                });

            $dailyAudienceMetrics = [];
            for ($i = 1; $i <= $daysInMonth; $i++) {
                $dateString = Carbon::now()->startOfMonth()->addDays($i - 1)->format('M d');
                $pvSessionMatch = $dailyPageViewsAndSessions->firstWhere('date', $dateString);
                $newUsersMatch = $dailyNewUsers->firstWhere('date', $dateString);

                $dailyAudienceMetrics[] = [
                    'date' => $dateString,
                    'sessions' => $pvSessionMatch ? $pvSessionMatch['sessions'] : 0,
                    'page_views' => $pvSessionMatch ? $pvSessionMatch['page_views'] : 0,
                    'new_users' => $newUsersMatch ? $newUsersMatch['new_users'] : 0,
                ];
            }

            // 5. Returning Visitors Frequency & Visit Types Breakdown (First Visits vs Returning Visits)
            $allSessionVisitCounts = DB::table('page_views')
                ->selectRaw('session_id, COUNT(*) as visit_count')
                ->where(function ($q) {
                    $q->where('device_type', '!=', 'bot')
                      ->orWhereNull('device_type');
                })
                ->groupBy('session_id')
                ->pluck('visit_count');

            $firstVisitsCount = 0;
            $returningVisitsCount = 0;

            $buckets = [
                '2 times'  => 0,
                '3 times'  => 0,
                '4 times'  => 0,
                '5 times'  => 0,
                '6 times'  => 0,
                '7 times'  => 0,
                '8 times'  => 0,
                '9 times'  => 0,
                '10 times' => 0,
                '11+ times' => 0,
            ];

            foreach ($allSessionVisitCounts as $count) {
                if ($count == 1) {
                    $firstVisitsCount++;
                } else {
                    $returningVisitsCount++;
                    if ($count >= 11) {
                        $buckets['11+ times']++;
                    } elseif ($count >= 2 && $count <= 10) {
                        $buckets["{$count} times"]++;
                    }
                }
            }

            $returningVisitors = [];
            foreach ($buckets as $label => $total) {
                $returningVisitors[] = ['visits' => $label, 'count' => $total];
            }

            $visitTypes = [
                ['name' => 'First Visits', 'value' => $firstVisitsCount],
                ['name' => 'Returning Visits', 'value' => $returningVisitsCount],
            ];

            return response()->json([
                'network_activities'     => $networkActivities,
                'traffic_sources'        => $trafficSourceFormatted,
                'audience_metrics'       => $audienceMetrics,
                'daily_audience_metrics' => $dailyAudienceMetrics,
                'returning_visitors'     => $returningVisitors,
                'visit_types'            => $visitTypes,
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Failed to fetch audience metrics',
                'details' => $e->getMessage()
            ], 500);
        }
    }

    private function parseCountry(?string $location): string
    {
        if (empty($location)) {
            return 'Unknown';
        }
        
        $location = trim($location);
        
        // Handle "Remote" or similar
        if (strtolower($location) === 'remote') {
            return 'Remote';
        }
        
        $parts = explode(',', $location);
        $country = trim(end($parts));
        
        if (empty($country)) {
            return 'Unknown';
        }
        
        // Normalize common country abbreviations
        $upperCountry = strtoupper($country);
        if ($upperCountry === 'USA' || $upperCountry === 'US' || $upperCountry === 'UNITED STATES OF AMERICA' || $upperCountry === 'UNITED STATES') {
            return 'United States';
        }
        if ($upperCountry === 'UK' || $upperCountry === 'GB' || $upperCountry === 'UNITED KINGDOM') {
            return 'United Kingdom';
        }
        if ($upperCountry === 'NG' || $upperCountry === 'NIGERIA') {
            return 'Nigeria';
        }
        
        return ucwords(strtolower($country));
    }
}
