<?php

namespace App\Http\Controllers\Api\Shared;

use App\Http\Controllers\Controller;
use App\Models\JobApplication;
use App\Models\ApplicationNote;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class NoteController extends Controller
{
    /**
     * Store a newly created note in storage.
     */
    public function store(Request $request, $appId)
    {
        try {
            $request->validate([
                'body' => 'required|string',
            ]);

            $application = JobApplication::findOrFail($appId);

            $note = ApplicationNote::create([
                'application_id' => $application->id,
                'author_id' => $request->user()->id,
                'body' => $request->body,
            ]);

            return response()->json($note->load('author'));
        } catch (\Exception $e) {
            Log::error('Failed to create note: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to create note'], 500);
        }
    }

    /**
     * Update the specified note.
     */
    public function update(Request $request, $appId, $id)
    {
        try {
            $request->validate([
                'body' => 'required|string',
            ]);

            $note = ApplicationNote::where('application_id', $appId)
                ->where('author_id', $request->user()->id)
                ->findOrFail($id);

            $note->update([
                'body' => $request->body,
            ]);

            return response()->json($note->load('author'));
        } catch (\Exception $e) {
            Log::error('Failed to update note: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to update note'], 500);
        }
    }

    /**
     * Remove the specified note.
     */
    public function destroy(Request $request, $appId, $id)
    {
        try {
            $note = ApplicationNote::where('application_id', $appId)
                ->where('author_id', $request->user()->id)
                ->findOrFail($id);

            $note->delete();

            return response()->json(['message' => 'Note deleted successfully']);
        } catch (\Exception $e) {
            Log::error('Failed to delete note: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to delete note'], 500);
        }
    }
}
