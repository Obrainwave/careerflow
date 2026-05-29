<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Country;
use App\Models\State;
use App\Models\City;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class CountryController extends Controller
{
    /**
     * GET /api/countries
     * Returns all countries ordered by name.
     */
    public function index()
    {
        try {
            $countries = Country::orderBy('name')->get(['id', 'sortname', 'name', 'phonecode']);
            return response()->json($countries);
        } catch (\Exception $e) {
            Log::error('CountryController@index failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch countries'], 500);
        }
    }

    /**
     * GET /api/countries/{id}/states
     * Returns states for a given country, ordered by name.
     */
    public function states(int $id)
    {
        try {
            $states = State::where('country_id', $id)
                ->orderBy('name')
                ->get(['id', 'name', 'country_id']);
            return response()->json($states);
        } catch (\Exception $e) {
            Log::error('CountryController@states failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch states'], 500);
        }
    }

    /**
     * GET /api/states/{id}/cities
     * Returns cities for a given state, ordered by name.
     */
    public function cities(int $id)
    {
        try {
            $cities = City::where('state_id', $id)
                ->orderBy('name')
                ->get(['id', 'name', 'state_id', 'country_id']);
            return response()->json($cities);
        } catch (\Exception $e) {
            Log::error('CountryController@cities failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch cities'], 500);
        }
    }
}
