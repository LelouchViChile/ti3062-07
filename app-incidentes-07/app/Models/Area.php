<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Area extends Model
{
    use HasFactory;

    protected $table = 'areas';

    protected $fillable = [
        'nombre',
        'responsable',
    ];

    /**
     * Incidentes asociados a esta área.
     */
    public function incidentes(): HasMany
    {
        return $this->hasMany(Incidente::class, 'area_id');
    }
}
