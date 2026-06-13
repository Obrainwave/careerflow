<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdvertBooking;
use Illuminate\Http\Request;
use Carbon\Carbon;
use Storage;

class AdvertBookingController extends Controller
{
    /**
     * List all bookings in review queue.
     */
    public function index(Request $request)
    {
        try {
            $query = AdvertBooking::with(['advertSlot', 'company', 'transaction']);

            if ($request->filled('status')) {
                $query->where('status', $request->status);
            } else {
                // Return review queue first by default
                $query->orderByRaw("CASE WHEN status = 'pending_review' THEN 0 ELSE 1 END");
            }

            $bookings = $query->latest()->paginate(15);
            return response()->json($bookings);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch advert bookings'], 500);
        }
    }

    /**
     * Store a manually placed advert banner by Admin
     */
    public function store(Request $request)
    {
        try {
            $request->validate([
                'advert_slot_id' => 'required|exists:advert_slots,id',
                'advertiser_name' => 'required|string|max:255',
                'media_file' => 'required|image|mimes:jpeg,png,jpg,gif|max:10240',
                'media_url' => 'nullable|url|max:1024',
                'days_purchased' => 'required|integer|min:1|max:365',
            ]);

            // Check if active advert exists
            $activeBookingExists = AdvertBooking::where('advert_slot_id', $request->advert_slot_id)
                ->where('status', 'active')
                ->where('starts_at', '<=', Carbon::now())
                ->where('ends_at', '>=', Carbon::now())
                ->exists();

            if ($activeBookingExists) {
                return response()->json([
                    'error' => 'An active advert is already running in this slot. You must deactivate it first.'
                ], 400);
            }

            $slot = \App\Models\AdvertSlot::findOrFail($request->advert_slot_id);
            
            $file = $request->file('media_file');
            $filename = time() . '_' . \Illuminate\Support\Str::random(10) . '.' . $file->getClientOriginalExtension();
            $path = $file->storeAs('adverts', $filename, 'public');

            $startsAt = Carbon::now();
            $endsAt = Carbon::now()->addDays((int) $request->days_purchased);

            $booking = AdvertBooking::create([
                'advert_slot_id' => $slot->id,
                'advertiser_name' => $request->advertiser_name,
                'advertiser_email' => $request->user()->email ?? 'admin@careerflow.com',
                'media_file' => '/storage/' . $path,
                'media_url' => $request->media_url,
                'days_purchased' => (int) $request->days_purchased,
                'amount_paid' => 0, // Admin manual placement is free
                'currency_paid' => 'USD', // Required by database schema
                'status' => 'active',
                'starts_at' => $startsAt,
                'ends_at' => $endsAt,
                'admin_notes' => 'Manually placed by Admin.',
            ]);

            $slot->update(['is_vacant' => false]);

            return response()->json([
                'success' => true,
                'booking' => $booking,
                'message' => 'Advert placed successfully.'
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['errors' => $e->errors()], 422);
        } catch (\Exception $e) {
            \Log::error('Admin AdvertBooking store failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to place advert', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Approve creative booking and go live.
     */
    public function approve(Request $request, $id)
    {
        try {
            $booking = AdvertBooking::findOrFail($id);

            if ($booking->status !== 'pending_review' && $booking->status !== 'rejected') {
                return response()->json(['error' => 'Only bookings pending review or rejected can be approved.'], 400);
            }

            // Check if there is an active advert currently running in the same advert slot
            $activeBookingExists = AdvertBooking::where('advert_slot_id', $booking->advert_slot_id)
                ->where('id', '!=', $booking->id)
                ->where('status', 'active')
                ->where('starts_at', '<=', Carbon::now())
                ->where('ends_at', '>=', Carbon::now())
                ->exists();

            if ($activeBookingExists) {
                return response()->json([
                    'error' => 'An active advert is already running in this slot. You must deactivate the current active campaign first or wait for it to expire before approving this new booking.'
                ], 400);
            }

            $startsAt = Carbon::now();
            $endsAt = Carbon::now()->addDays($booking->days_purchased);

            $booking->update([
                'status' => 'active',
                'starts_at' => $startsAt,
                'ends_at' => $endsAt,
                'admin_notes' => $request->admin_notes ?? 'Creative approved by admin.',
            ]);

            // Sync vacancy to ad slot
            $slot = $booking->advertSlot;
            if ($slot) {
                $slot->update(['is_vacant' => false]);
            }

            return response()->json([
                'success' => true,
                'booking' => $booking,
                'message' => 'Advert booking approved and is now live!'
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to approve booking', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Deactivate an active campaign immediately.
     */
    public function deactivate(Request $request, $id)
    {
        try {
            $booking = AdvertBooking::findOrFail($id);

            if ($booking->status !== 'active') {
                return response()->json(['error' => 'Only active bookings can be deactivated.'], 400);
            }

            $booking->update([
                'status' => 'completed',
                'ends_at' => Carbon::now(), // End immediately
                'admin_notes' => $request->admin_notes ?? 'Campaign deactivated by admin.',
            ]);

            // Mark slot as vacant again
            $slot = $booking->advertSlot;
            if ($slot) {
                $slot->update(['is_vacant' => true]);
            }

            return response()->json([
                'success' => true,
                'booking' => $booking,
                'message' => 'Advert campaign deactivated and slot is now vacant!'
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to deactivate booking', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Reject creative booking.
     */
    public function reject(Request $request, $id)
    {
        try {
            $booking = AdvertBooking::findOrFail($id);

            if ($booking->status !== 'pending_review') {
                return response()->json(['error' => 'Only bookings pending review can be rejected.'], 400);
            }

            $request->validate([
                'admin_notes' => 'required|string|max:1000',
            ]);

            $booking->update([
                'status' => 'rejected',
                'admin_notes' => $request->admin_notes,
            ]);

            // Mark slot as vacant again
            $slot = $booking->advertSlot;
            if ($slot) {
                $slot->update(['is_vacant' => true]);
            }

            return response()->json([
                'success' => true,
                'booking' => $booking,
                'message' => 'Advert creative rejected.'
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['errors' => $e->errors()], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to reject booking', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Delete creative booking and clean up banner image file from storage.
     */
    public function destroy($id)
    {
        try {
            $booking = AdvertBooking::findOrFail($id);

            // Clean up the image file from storage disk if exists
            if ($booking->media_file) {
                $path = parse_url($booking->media_file, PHP_URL_PATH);
                if ($path && str_starts_with($path, '/storage/')) {
                    $relativePath = substr($path, 9); // strip '/storage/'
                    if (Storage::disk('public')->exists($relativePath)) {
                        Storage::disk('public')->delete($relativePath);
                    }
                } elseif ($path && str_starts_with($path, '/uploads/')) {
                    $localPath = public_path(ltrim($path, '/'));
                    if (file_exists($localPath)) {
                        @unlink($localPath);
                    }
                }
            }

            // Sync vacancy to ad slot - mark as vacant again
            $slot = $booking->advertSlot;
            if ($slot) {
                $slot->update(['is_vacant' => true]);
            }

            $booking->delete();

            return response()->json([
                'success' => true,
                'message' => 'Advert booking and creative banner deleted successfully.'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Failed to delete advert booking',
                'details' => $e->getMessage()
            ], 500);
        }
    }
}
