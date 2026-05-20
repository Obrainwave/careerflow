<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;

class LogController extends Controller
{
    public function index(Request $request)
    {
        $logPath = storage_path('logs/laravel.log');
        
        if (!File::exists($logPath)) {
            return response()->json([]);
        }

        $logContent = File::get($logPath);
        
        // Match log entries: [2024-05-16 14:00:00] local.INFO: message
        $pattern = '/^\[(?P<date>.*)\]\s(?P<env>\w+)\.(?P<level>\w+):\s(?P<message>.*)/m';
        
        preg_match_all($pattern, $logContent, $matches, PREG_SET_ORDER);

        $logs = array_map(function ($match) {
            return [
                'date'    => $match['date'],
                'env'     => $match['env'],
                'level'   => strtolower($match['level']),
                'message' => trim($match['message']),
            ];
        }, $matches);

        // Reverse to show newest first
        $logs = array_reverse($logs);

        // Simple filtering
        if ($level = $request->query('level')) {
            $logs = array_values(array_filter($logs, fn($l) => $l['level'] === strtolower($level)));
        }

        if ($search = $request->query('search')) {
            $logs = array_values(array_filter($logs, fn($l) => 
                stripos($l['message'], $search) !== false || 
                stripos($l['date'], $search) !== false
            ));
        }

        // Pagination
        $perPage = 50;
        $page = (int) $request->query('page', 1);
        $total = count($logs);
        $offset = ($page - 1) * $perPage;
        $pagedLogs = array_slice($logs, $offset, $perPage);

        return response()->json([
            'data' => $pagedLogs,
            'current_page' => $page,
            'last_page' => ceil($total / $perPage),
            'total' => $total
        ]);
    }

    public function clear()
    {
        $logPath = storage_path('logs/laravel.log');
        if (File::exists($logPath)) {
            File::put($logPath, '');
        }
        return response()->json(['message' => 'Logs cleared successfully']);
    }
}
