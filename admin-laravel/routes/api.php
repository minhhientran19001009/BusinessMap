<?php

use App\Models\Company;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/companies', function () {
    return Company::with('country')
        ->where('status', 'active')
        ->get()
        ->map(function ($company) {
            return [
                'id' => $company->id,
                'name' => $company->name,
                'lat' => (float) $company->lat,
                'lng' => (float) $company->lng,
                'address' => $company->address,
                'tax_code' => $company->tax_code,
                'phone' => $company->phone,
                'email' => $company->email,
                'website' => $company->website,
                'representative' => $company->representative,
                'industry' => $company->industry,
                'image' => $company->image ? Storage::disk('public')->url($company->image) : null,
                'flag_code' => $company->country?->flag_code ?? 'vn',
                'country_name' => $company->country?->name,
                'administrative_unit_id' => $company->administrative_unit_id,
            ];
        });
});

Route::get('/administrative-units', function () {
    return \App\Models\AdministrativeUnit::all()
        ->map(function ($unit) {
            return [
                'id' => $unit->id,
                'name' => $unit->name,
                'type' => $unit->type,
                'lat' => (float) $unit->latitude,
                'lng' => (float) $unit->longitude,
                'link' => $unit->link,
                'boundary' => $unit->boundary_data,
            ];
        });
});
