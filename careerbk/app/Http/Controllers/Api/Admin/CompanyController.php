<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Company;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\Storage;

class CompanyController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = Company::withCount('jobPostings');

        if ($request->filled('q')) {
            $q = $request->q;
            $query->where('name', 'like', "%{$q}%")
                  ->orWhere('website', 'like', "%{$q}%");
        }

        return response()->json(
            $query->orderByDesc('created_at')
                ->paginate($request->input('per_page', 20))
        );
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'name'    => 'required|string|max:255|unique:companies,name',
                'website' => 'nullable|url|max:255',
                'logo'    => 'nullable|image|mimes:jpeg,png,jpg,gif,svg,webp|max:2048',
                'contact_person' => 'nullable|string|max:255',
                'contact_phone'  => 'nullable|string|max:255',
                'contact_email'  => 'nullable|email|max:255',
                'address'        => 'nullable|string|max:500',
                'description'    => 'nullable|string',
            ]);

            if ($request->hasFile('logo')) {
                $path = $request->file('logo')->store('logos', 'public');
                if (!$path) {
                    throw new \Exception("Failed to upload logo image. Storage directory is not writable.");
                }
                $validated['logo'] = Storage::url($path);
            }
            \Log::info($path);
            $validated['slug'] = Str::slug($validated['name']);

            $company = Company::create($validated);

            return response()->json($company, 201);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to create company', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Company $company)
    {
        try {
            $validated = $request->validate([
                'name'    => 'sometimes|required|string|max:255|unique:companies,name,' . $company->id,
                'website' => 'nullable|url|max:255',
                'logo'    => 'nullable|image|mimes:jpeg,png,jpg,gif,svg,webp|max:2048',
                'contact_person' => 'nullable|string|max:255',
                'contact_phone'  => 'nullable|string|max:255',
                'contact_email'  => 'nullable|email|max:255',
                'address'        => 'nullable|string|max:500',
                'description'    => 'nullable|string',
            ]);

            if ($request->hasFile('logo')) {
                $path = $request->file('logo')->store('logos', 'public');
                if (!$path) {
                    throw new \Exception("Failed to upload logo image. Storage directory is not writable.");
                }
                $validated['logo'] = Storage::url($path);
            }

            \Log::info($path);

            if (isset($validated['name'])) {
                $validated['slug'] = Str::slug($validated['name']);
            }

            $company->update($validated);
            \Log::info($company);
            return response()->json($company);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to update company', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Company $company)
    {
        try {
            $company->delete();
            return response()->json(null, 204);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to delete company'], 500);
        }
    }
}
