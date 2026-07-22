<?php

namespace App\Http\Controllers\Api\Admin;

use App\Models\User;
use App\Models\Wallet;
use App\Models\AuthorPaymentInfo;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use App\Http\Controllers\Controller;
use App\Models\Author;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;

class AuthorController extends Controller
{
    public function index(Request $request)
    {
        try {
            $query = Author::with(['user', 'wallet', 'paymentInfo']);

            if ($request->has('q') && !empty($request->q)) {
                $query->where('name', 'like', '%' . $request->q . '%')
                      ->orWhere('title', 'like', '%' . $request->q . '%');
            }

            $perPage = $request->input('per_page', 20);
            $authors = $query->latest()->paginate($perPage);

            return response()->json($authors);
        } catch (\Exception $e) {
            Log::error('Admin/AuthorController@index failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to load authors'], 500);
        }
    }

    public function store(Request $request)
    {
        try {
            if ($request->has('social_media') && is_string($request->social_media)) {
                $request->merge(['social_media' => json_decode($request->social_media, true)]);
            }

            $validated = $request->validate([
                'title' => 'nullable|string|max:255',
                'name' => 'required|string|max:255',
                'email' => 'required|email|unique:users,email',
                'password' => 'required|string|min:8',
                'specialty' => 'nullable|string|max:255',
                'social_media' => 'nullable|array',
                'website' => 'nullable|url|max:255',
                'about' => 'required|string|min:100|max:200',
                'avatar' => 'nullable|image|mimes:jpeg,png,jpg,gif,svg,webp|max:2048'
            ]);

            DB::beginTransaction();

            $user = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => Hash::make($validated['password']),
                'account' => 4,
                'email_verified_at' => now(),
            ]);

            if ($request->hasFile('avatar')) {
                $path = $request->file('avatar')->store('avatars', 'public');
                $validated['avatar'] = Storage::url($path);
            }

            $author = Author::create(array_merge(
                collect($validated)->except(['email', 'password'])->toArray(),
                [
                    'user_id' => $user->id,
                    'is_approved' => true
                ]
            ));

            Wallet::create([
                'owner_type' => Author::class,
                'owner_id' => $author->id,
            ]);

            AuthorPaymentInfo::create([
                'author_id' => $author->id,
                'is_complete' => false,
            ]);

            DB::commit();

            return response()->json([
                'message' => 'Author created successfully',
                'data' => $author->load(['user', 'wallet', 'paymentInfo'])
            ], 201);
        } catch (ValidationException $e) {
            DB::rollBack();
            return response()->json(['error' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Admin/AuthorController@store failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to create author'], 500);
        }
    }

    public function show(Author $author)
    {
        try {
            return response()->json($author);
        } catch (\Exception $e) {
            Log::error('Admin/AuthorController@show failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch author'], 500);
        }
    }

    public function update(Request $request, Author $author)
    {
        try {
            if ($request->has('social_media') && is_string($request->social_media)) {
                $request->merge(['social_media' => json_decode($request->social_media, true)]);
            }

            $validated = $request->validate([
                'title' => 'nullable|string|max:255',
                'name' => 'required|string|max:255',
                'specialty' => 'nullable|string|max:255',
                'social_media' => 'nullable|array',
                'website' => 'nullable|url|max:255',
                'about' => 'required|string|min:100|max:200',
                'avatar' => 'nullable|image|mimes:jpeg,png,jpg,gif,svg,webp|max:2048'
            ]);

            if ($request->hasFile('avatar')) {
                $path = $request->file('avatar')->store('avatars', 'public');
                $validated['avatar'] = Storage::url($path);
            }

            $author->update($validated);

            return response()->json([
                'message' => 'Author updated successfully',
                'data' => $author
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['error' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (\Exception $e) {
            Log::error('Admin/AuthorController@update failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to update author'], 500);
        }
    }

    public function destroy(Author $author)
    {
        try {
            $author->delete();
            return response()->json([
                'message' => 'Author deleted successfully'
            ]);
        } catch (\Exception $e) {
            Log::error('Admin/AuthorController@destroy failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to delete author'], 500);
        }
    }

    public function pendingApprovals()
    {
        try {
            $authors = Author::with('user')
                ->whereNotNull('user_id')
                ->where('is_approved', false)
                ->latest()
                ->paginate(20);

            return response()->json($authors);
        } catch (\Exception $e) {
            Log::error('Admin/AuthorController@pendingApprovals failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to load pending approvals'], 500);
        }
    }

    public function approve(Author $author)
    {
        try {
            if ($author->is_approved) {
                return response()->json(['message' => 'Author is already approved'], 400);
            }

            $author->is_approved = true;
            $author->approved_at = now();
            $author->save();

            if ($author->user) {
                \Illuminate\Support\Facades\Mail::to($author->user->email)
                    ->send(new \App\Mail\AuthorApprovalMail($author));
            }

            return response()->json(['message' => 'Author approved successfully']);
        } catch (\Exception $e) {
            Log::error('Admin/AuthorController@approve failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to approve author'], 500);
        }
    }

    public function verifyEmail(Author $author)
    {
        try {
            $user = $author->user;
            if (!$user) {
                return response()->json(['error' => 'Author record has no associated user account to verify.'], 422);
            }
            if ($user->email_verified_at) {
                return response()->json(['error' => 'Email is already verified.'], 400);
            }

            $user->update(['email_verified_at' => now()]);

            return response()->json(['message' => 'Email verified successfully.']);
        } catch (\Exception $e) {
            Log::error('Admin/AuthorController@verifyEmail failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to verify email.'], 500);
        }
    }

    public function suspend(Author $author)
    {
        try {
            $user = $author->user;
            if (!$user) {
                return response()->json(['error' => 'Author record has no associated user account.'], 422);
            }

            $user->update(['suspended_at' => now()]);

            return response()->json(['message' => 'Author suspended successfully.', 'data' => $author->load('user')]);
        } catch (\Exception $e) {
            Log::error('Admin/AuthorController@suspend failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to suspend author.'], 500);
        }
    }

    public function unsuspend(Author $author)
    {
        try {
            $user = $author->user;
            if (!$user) {
                return response()->json(['error' => 'Author record has no associated user account.'], 422);
            }

            $user->update(['suspended_at' => null]);

            return response()->json(['message' => 'Author unsuspended successfully.', 'data' => $author->load('user')]);
        } catch (\Exception $e) {
            Log::error('Admin/AuthorController@unsuspend failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to unsuspend author.'], 500);
        }
    }
}
