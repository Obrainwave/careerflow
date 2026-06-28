<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Message;
use App\Models\User;
use App\Events\MessageSent;
use App\Events\MessageDeleted;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class MessageController extends Controller
{
    /**
     * Fetch all conversation threads for the authenticated user.
     */
    public function conversations(Request $request)
    {
        try {
            $myId = $request->user()->id;

            // Fetch all messages involving the user, eager loading relationships
            $messages = Message::with(['sender', 'receiver', 'jobPosting.company'])
                ->where('sender_id', $myId)
                ->orWhere('receiver_id', $myId)
                ->latest()
                ->get();

            $threads = [];
            foreach ($messages as $message) {
                $otherUserId = $message->sender_id === $myId ? $message->receiver_id : $message->sender_id;
                $key = $message->job_posting_id . '_' . $otherUserId;

                if (!isset($threads[$key])) {
                    $otherUser = $message->sender_id === $myId ? $message->receiver : $message->sender;

                    if (!$otherUser || !$message->jobPosting) {
                        continue;
                    }

                    // Count unread messages in this thread sent by the other user
                    $unreadCount = Message::where('job_posting_id', $message->job_posting_id)
                        ->where('sender_id', $otherUserId)
                        ->where('receiver_id', $myId)
                        ->where('is_read', false)
                        ->count();

                    $threads[$key] = [
                        'job_posting_id' => $message->job_posting_id,
                        'job_title' => $message->jobPosting->title,
                        'company_name' => $message->jobPosting->company?->name ?? 'Unknown Company',
                        'company_logo' => $message->jobPosting->company?->logo,
                        'other_user' => [
                            'id' => $otherUser->id,
                            'name' => $otherUser->name,
                            'avatar' => $otherUser->avatar,
                            'email' => $otherUser->email,
                        ],
                        'latest_message' => [
                            'id' => $message->id,
                            'message' => $message->message,
                            'created_at' => $message->created_at,
                            'sender_id' => $message->sender_id,
                            'is_read' => $message->is_read,
                        ],
                        'unread_count' => $unreadCount,
                    ];
                }
            }

            return response()->json(array_values($threads));
        } catch (\Exception $e) {
            Log::error("Failed to fetch conversations: " . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch conversations'], 500);
        }
    }

    /**
     * Fetch conversation messages between two users for a specific job context.
     */
    public function index(Request $request, $jobId, $userId)
    {
        try {
            $myId = $request->user()->id;

            $messages = Message::where('job_posting_id', $jobId)
                ->where(function ($query) use ($myId, $userId) {
                    $query->where(function ($q) use ($myId, $userId) {
                        $q->where('sender_id', $myId)
                          ->where('receiver_id', $userId);
                    })->orWhere(function ($q) use ($myId, $userId) {
                        $q->where('sender_id', $userId)
                          ->where('receiver_id', $myId);
                    });
                })
                ->oldest()
                ->get();

            // Mark received unread messages as read
            Message::where('job_posting_id', $jobId)
                ->where('sender_id', $userId)
                ->where('receiver_id', $myId)
                ->where('is_read', false)
                ->update(['is_read' => true]);

            return response()->json($messages);
        } catch (\Exception $e) {
            Log::error("Failed to fetch messages: " . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch conversation history'], 500);
        }
    }

    /**
     * Send a new message and broadcast via Echo/Reverb.
     */
    public function store(Request $request)
    {
        try {
            $request->validate([
                'receiver_id' => 'required|exists:users,id',
                'job_posting_id' => 'required|exists:job_postings,id',
                'message' => 'required|string|max:10000',
            ]);

            // Check if this is a new conversation thread initiation
            $hasExistingMessages = Message::where('job_posting_id', $request->job_posting_id)
                ->where(function ($query) use ($request) {
                    $query->where(function ($q) use ($request) {
                        $q->where('sender_id', $request->user()->id)
                          ->where('receiver_id', $request->receiver_id);
                    })->orWhere(function ($q) use ($request) {
                        $q->where('sender_id', $request->receiver_id)
                          ->where('receiver_id', $request->user()->id);
                    });
                })
                ->exists();

            if (!$hasExistingMessages && $request->user()->account === 1) {
                $receiver = User::find($request->receiver_id);
                if ($receiver && $receiver->account === 2) {
                    $settings = $receiver->settings;
                    if ($settings && !$settings->receive_chats) {
                        return response()->json([
                            'error' => 'This employer has disabled receiving new direct chat inquiries from applicants.'
                        ], 403);
                    }
                }
            }

            $message = Message::create([
                'sender_id' => $request->user()->id,
                'receiver_id' => $request->receiver_id,
                'job_posting_id' => $request->job_posting_id,
                'message' => $request->message,
                'is_read' => false
            ]);

            // Broadcast on the presence channel safely
            try {
                broadcast(new MessageSent($message))->toOthers();
            } catch (\Exception $broadcastEx) {
                Log::warning("Realtime broadcast for message failed: " . $broadcastEx->getMessage());
            }

            return response()->json($message, 201);
        } catch (\Exception $e) {
            Log::error("Failed to send message: " . $e->getMessage());
            return response()->json(['error' => 'Failed to send message'], 500);
        }
    }

    /**
     * Get the total count of unread messages for the authenticated user.
     * Used by the in-app header badge.
     */
    public function unreadCount(Request $request)
    {
        try {
            $count = Message::where('receiver_id', $request->user()->id)
                ->where('is_read', false)
                ->count();

            return response()->json(['count' => $count]);
        } catch (\Exception $e) {
            Log::error("Failed to fetch unread message count: " . $e->getMessage());
            return response()->json(['count' => 0]);
        }
    }

    /**
     * Soft delete a message.
     */
    public function destroy(Request $request, $id)
    {
        try {
            $myId = $request->user()->id;

            // Only allow soft-deleting if they are sender or receiver of the message
            $message = Message::where(function ($query) use ($myId) {
                $query->where('sender_id', $myId)
                      ->orWhere('receiver_id', $myId);
            })->findOrFail($id);

            // Broadcast the soft deletion in real-time before actual deletion
            try {
                broadcast(new MessageDeleted($message))->toOthers();
            } catch (\Exception $broadcastEx) {
                Log::warning("Realtime broadcast for message deletion failed: " . $broadcastEx->getMessage());
            }

            $message->delete();

            return response()->json(['message' => 'Message soft deleted successfully']);
        } catch (\Exception $e) {
            Log::error("Failed to delete message #{$id}: " . $e->getMessage());
            return response()->json(['error' => 'Failed to delete message'], 500);
        }
    }
}
