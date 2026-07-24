<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Stevebauman\Location\Facades\Location;

class AnalyticsController extends Controller
{
    public function track(Request $request)
    {
        $request->validate([
            'url' => 'required|string',
            'session_id' => 'required|string',
            'referrer' => 'nullable|string',
            'source' => 'nullable|string',
            'medium' => 'nullable|string',
            'campaign' => 'nullable|string',
        ]);

        $ua = $request->header('User-Agent', '');
        
        $deviceType = 'desktop';
        if (preg_match('/bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram/i', $ua)) {
            $deviceType = 'bot';
        } elseif (preg_match('/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i', $ua)) {
            $deviceType = 'tablet';
        } elseif (preg_match('/Mobile|iP(hone|od)|Android|BlackBerry|IEMobile|Kindle|Silk-Accelerated|(hpw|web)OS|Opera M(obi|ini)/', $ua)) {
            $deviceType = 'mobile';
        }

        // Leftmost IP in X-Forwarded-For is always the original client IP.
        // X-Real-IP and $request->ip() contain the last proxy (server IP), not the client.
        $xForwardedFor = $request->header('X-Forwarded-For');
        $clientIp = $xForwardedFor
            ? trim(explode(',', $xForwardedFor)[0])
            : $request->ip();
        // Cloudflare override — CF-Connecting-IP is always the true browser IP
        $clientIp = ($request->header('CF-Connecting-IP') ?: null) ?? $clientIp;

        $originalUrl = $request->input('url');
        $cleanUrl = $originalUrl;
        
        // Remove only known marketing parameters from the clean_url, keeping functional parameters
        // This preserves the raw originalUrl for attribution/historical integrity
        if (str_contains($cleanUrl, '?')) {
            $parsedUrl = parse_url($cleanUrl);
            if (isset($parsedUrl['query'])) {
                parse_str($parsedUrl['query'], $queryParams);
                $trackingParams = ['fbclid', 'gclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', '_gl'];
                foreach ($trackingParams as $param) {
                    unset($queryParams[$param]);
                }
                $cleanUrl = $parsedUrl['path'] ?? '/';
                if (!empty($queryParams)) {
                    $cleanUrl .= '?' . http_build_query($queryParams);
                }
            } else {
                $cleanUrl = $parsedUrl['path'] ?? '/';
            }
        }

        $pageViewId = DB::table('page_views')->insertGetId([
            'url'         => substr($originalUrl, 0, 500),
            'clean_url'   => substr($cleanUrl, 0, 500),
            'referrer'    => substr($request->input('referrer') ?? '', 0, 500),
            'source'      => substr($request->input('source') ?? '', 0, 100),
            'medium'      => substr($request->input('medium') ?? '', 0, 100),
            'campaign'    => substr($request->input('campaign') ?? '', 0, 100),
            'session_id'  => $request->input('session_id'),
            'ip_address'  => $clientIp,
            'user_agent'  => $ua,
            'device_type' => $deviceType,
            'created_at'  => now(),
            'updated_at'  => now(),
        ]);

        // Eagerly resolve geolocation after the HTTP response has been sent to the user
        // This prevents the external IP lookup from slowing down the page load
        if ($deviceType !== 'bot' && $clientIp) {
            dispatch(new \App\Jobs\ProcessPageViewLocation($pageViewId, $clientIp))->afterResponse();
        }

        return response()->json(['success' => true]);
    }

    public function stats()
    {
        $totalViews = DB::table('page_views')->count();
        $uniqueViews = DB::table('page_views')->distinct('session_id')->count('session_id');

        return response()->json([
            'total_page_views' => $totalViews,
            'unique_page_views' => $uniqueViews,
        ]);
    }

    public function broadcastingAuth(Request $request)
    {
        $request->validate([
            'channel_name' => 'required|string',
            'socket_id' => 'required|string',
            'session_id' => 'required|string', // Pass unique session id from frontend
        ]);

        $ua = $request->header('User-Agent', '');
        $isBot = (bool) preg_match('/bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|headlesschrome|puppeteer|selenium|phantomjs|lighthouse|bytespider|gptbot|claudebot|bingbot|googlebot/i', $ua);

        $pusher = new \Pusher\Pusher(
            config('broadcasting.connections.reverb.key'),
            config('broadcasting.connections.reverb.secret'),
            config('broadcasting.connections.reverb.app_id'),
            [
                'host'   => config('broadcasting.connections.reverb.options.host'),
                'port'   => config('broadcasting.connections.reverb.options.port'),
                'scheme' => config('broadcasting.connections.reverb.options.scheme'),
            ]
        );

        $auth = $pusher->presence_auth(
            $request->channel_name,
            $request->socket_id,
            $request->session_id,
            [
                'is_guest' => true,
                'is_bot'   => $isBot,
            ]
        );

        return response()->json(json_decode($auth));
    }

    public function logVital(Request $request)
    {
        // Just log the web vital metric instead of throwing 500
        \Illuminate\Support\Facades\Log::info('Web Vital:', $request->all());
        return response()->json(['success' => true]);
    }
}
