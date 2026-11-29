<?php

namespace App\Http\Controllers;

use App\Models\Area;
use App\Models\Incidente;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;

class IncidenteController extends Controller
{
    /**
     * Muestra el listado de incidentes y el formulario de registro desde la BD.
     */
    public function index(): View
    {
        $areas = Area::orderBy('nombre')->get();
        $incidentes = Incidente::with('area')
            ->orderByDesc('created_at')
            ->get();

        return view('incidentes.index', compact('areas', 'incidentes'));
    }

    /**
     * Valida y almacena un nuevo incidente en la base de datos.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'area_id' => ['required', 'integer', 'exists:areas,id'],
            'titulo' => ['required', 'string', 'max:150'],
            'descripcion' => ['required', 'string', 'max:2000'],
            'severidad' => ['required', 'in:baja,media,alta,critica'],
            'reportado_por' => ['required', 'string', 'max:120'],
        ]);

        Incidente::create([
            'area_id' => $validated['area_id'],
            'titulo' => $validated['titulo'],
            'descripcion' => $validated['descripcion'],
            'severidad' => $validated['severidad'],
            'estado' => 'abierto',
            'reportado_por' => $validated['reportado_por'],
        ]);

        return redirect()
            ->route('incidentes.index')
            ->with('status', 'Incidente registrado correctamente en la base de datos.');
    }
}
