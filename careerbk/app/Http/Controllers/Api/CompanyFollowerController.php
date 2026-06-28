<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Company;
use Illuminate\Http\Request;

class CompanyFollowerController extends Controller
{
    /**
     * Toggle follow state for the authenticated user for a given company.
     */
    public function toggleFollow(Request $request, $slug)
    {
        try {
            $user = $request->user();
            if (!$user) {
                return response()->json(['error' => 'Unauthenticated'], 401);
            }

            $company = Company::where('slug', $slug)->firstOrFail();

            // Check if user is trying to follow their own company
            if ($company->user_id === $user->id) {
                return response()->json(['error' => 'You cannot follow your own company.'], 400);
            }

            $isFollowing = $user->followedCompanies()->where('company_id', $company->id)->exists();

            if ($isFollowing) {
                $user->followedCompanies()->detach($company->id);
                $following = false;
                $message = 'Unfollowed successfully';
            } else {
                $user->followedCompanies()->attach($company->id);
                $following = true;
                $message = 'Followed successfully';
            }

            $followersCount = $company->followers()->count();

            return response()->json([
                'success' => true,
                'message' => $message,
                'is_following' => $following,
                'followers_count' => $followersCount,
            ]);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['error' => 'Company not found'], 404);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to toggle follow state'], 500);
        }
    }

    /**
     * Unfollow via email direct link.
     */
    public function directUnfollow(Request $request, $slug)
    {
        try {
            $userId = $request->query('user_id');
            if (!$userId) {
                return response()->json(['error' => 'Invalid request parameters'], 400);
            }

            $company = Company::where('slug', $slug)->firstOrFail();
            $company->followers()->detach($userId);

            return response()->json(['success' => true, 'message' => 'You have successfully unfollowed ' . $company->name]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to unfollow company'], 500);
        }
    }

    /**
     * Get follow status for authenticated user.
     */
    public function status(Request $request, $slug)
    {
        try {
            $company = Company::where('slug', $slug)->firstOrFail();
            $user = $request->user() ?? $request->user('sanctum') ?? auth('sanctum')->user();

            $isFollowing = $user ? $user->followedCompanies()->where('company_id', $company->id)->exists() : false;
            $followersCount = $company->followers()->count();

            return response()->json([
                'is_following' => $isFollowing,
                'followers_count' => $followersCount,
            ]);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['error' => 'Company not found'], 404);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch follow status'], 500);
        }
    }
}
