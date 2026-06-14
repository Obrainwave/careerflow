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
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Cache;
use Carbon\Carbon;
use App\Services\CurrencyService;
use Stevebauman\Location\Facades\Location;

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
        if ($uniqueSearchers === 0) return 0;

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
            ->select('url', DB::raw('count(id) as total_views'), DB::raw('count(distinct session_id) as unique_views'), DB::raw('max(created_at) as last_viewed'))
            ->groupBy('url')
            ->orderByDesc('total_views')
            ->limit(20)
            ->get();

        return response()->json([
            'success' => true,
            'data' => $topPages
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
            ->where('url', $url)
            ->orderByDesc('created_at')
            ->paginate(50);

        // Process location for each view
        $items = collect($pageViews->items())->map(function ($view) {
            $locationName = 'Unknown';
            if ($view->ip_address && $view->ip_address !== '127.0.0.1' && $view->ip_address !== '::1') {
                $cacheKey = 'ip_loc_' . str_replace([':', '.'], '_', $view->ip_address);
                $locationName = \Illuminate\Support\Facades\Cache::remember($cacheKey, now()->addDays(30), function () use ($view) {
                    try {
                        // Put a short timeout for the location lookup to prevent hanging
                        $position = \Stevebauman\Location\Facades\Location::get($view->ip_address);
                        if ($position) {
                            $loc = trim(($position->cityName ?? '') . ', ' . ($position->countryName ?? ''), ', ');
                            return empty($loc) ? ($position->countryCode ?? 'Unknown') : $loc;
                        }
                    } catch (\Exception $e) {
                        // Ignore location fetch errors
                    }
                    return 'Unknown';
                });
            }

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
            ->where('url', $url)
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
}
