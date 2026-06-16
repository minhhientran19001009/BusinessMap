<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AdministrativeUnit extends Model
{
    protected $fillable = ['name', 'type', 'latitude', 'longitude', 'link', 'boundary_data'];

    protected $casts = [
        'boundary_data' => 'array',
    ];

    public function companies()
    {
        return $this->hasMany(Company::class);
    }
}
