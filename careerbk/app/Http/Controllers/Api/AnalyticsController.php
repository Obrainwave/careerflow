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

        \Illuminate\Support\Facades\Log::debug('Analytics track headers', [
            'remote_addr'      => $_SERVER['REMOTE_ADDR'] ?? 'not set',
            'x_forwarded_for'  => $request->header('X-Forwarded-For') ?? 'not set',
            'x_real_ip'        => $request->header('X-Real-IP') ?? 'not set',
            'cf_connecting_ip' => $request->header('CF-Connecting-IP') ?? 'not set',
            'request_ip'       => $request->ip(),
        ]);

        DB::table('page_views')->insert([
            'url'         => substr($request->input('url'), 0, 500),
            'referrer'    => substr($request->input('referrer') ?? '', 0, 500),
            'source'      => substr($request->input('source') ?? '', 0, 100),
            'medium'      => substr($request->input('medium') ?? '', 0, 100),
            'campaign'    => substr($request->input('campaign') ?? '', 0, 100),
            'session_id'  => $request->input('session_id'),
            'ip_address'  => ($request->header('CF-Connecting-IP') ?: null)
                            ?? ($request->header('X-Real-IP') ?: null)
                            ?? $request->ip(),
            'user_agent'  => $ua,
            'device_type' => $deviceType,
            'created_at'  => now(),
            'updated_at'  => now(),
        ]);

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
            ['is_guest' => true]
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
