<?php

use App\Http\Controllers\IncidenteController;
use Illuminate\Support\Facades\Route;

Route::get('/', [IncidenteController::class, 'index'])->name('incidentes.index');
Route::post('/incidentes', [IncidenteController::class, 'store'])->name('incidentes.store');
