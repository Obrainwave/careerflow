<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdvertRequest;
use Illuminate\Http\Request;

class AdvertRequestController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $requests = AdvertRequest::orderBy('created_at', 'desc')->paginate(20);
        return response()->json($requests);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        $advertRequest = AdvertRequest::findOrFail($id);
        return response()->json($advertRequest);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $advertRequest = AdvertRequest::findOrFail($id);
        
        $validated = $request->validate([
            'status' => 'required|string|in:pending,contacted,closed,rejected',
        ]);

        $advertRequest->update($validated);

        return response()->json([
            'message' => 'Advert request updated successfully',
            'data' => $advertRequest
        ]);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        $advertRequest = AdvertRequest::findOrFail($id);
        $advertRequest->delete();

        return response()->json([
            'message' => 'Advert request deleted successfully'
        ]);
    }
}
