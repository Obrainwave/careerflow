<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class ApiKeyController extends Controller
{
    /**
     * Get the employer's API keys.
     */
    public function index(Request $request)
    {
        try {
            $user = $request->user();
            return response()->json([
                'keys' => $user->tokens()
                    ->where('abilities', 'like', '%"external-api"%')
                    ->get(['id', 'name', 'last_used_at', 'created_at'])
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch API keys'], 500);
        }
    }

    /**
     * Create a new API key.
     */
    public function store(Request $request)
    {
        try {
            $request->validate([
                'name' => 'required|string|max:255',
            ]);

            $user = $request->user();

            $token = $user->createToken($request->name, ['external-api']);
            $exp = explode('|', $token->plainTextToken);
            $access_token = $exp[1];

            return response()->json([
                'message' => 'API Key created successfully.',
                'token' => $access_token,
                'key' => [
                    'id' => $token->accessToken->id,
                    'name' => $token->accessToken->name,
                    'created_at' => $token->accessToken->created_at,
                ]
            ], 201);
        } catch (ValidationException $e) {
            return response()->json([
                'error' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to create API key', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Revoke an API key.
     */
    public function destroy(Request $request, $id)
    {
        try {
            $user = $request->user();
            $user->tokens()->where('id', $id)->delete();

            return response()->json([
                'message' => 'API Key revoked successfully.'
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to revoke API key'], 500);
        }
    }
}
