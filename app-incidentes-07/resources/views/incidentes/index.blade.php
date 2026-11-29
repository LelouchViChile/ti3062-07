<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Gestión de Incidentes — ti3062-07</title>
    <style>
        :root {
            --bg: #f4f6f9;
            --card: #ffffff;
            --text: #1f2937;
            --muted: #6b7280;
            --primary: #1d4ed8;
            --primary-hover: #1e40af;
            --border: #e5e7eb;
            --success-bg: #dcfce7;
            --success-text: #166534;
            --error-bg: #fee2e2;
            --error-text: #991b1b;
        }
        * { box-sizing: border-box; }
        body {
            margin: 0;
            font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
            background: var(--bg);
            color: var(--text);
            line-height: 1.5;
        }
        .container {
            max-width: 1080px;
            margin: 2rem auto;
            padding: 0 1rem;
        }
        header {
            margin-bottom: 1.5rem;
        }
        header h1 {
            margin: 0 0 0.25rem;
            font-size: 1.75rem;
        }
        header p {
            margin: 0;
            color: var(--muted);
            font-size: 0.95rem;
        }
        .card {
            background: var(--card);
            border: 1px solid var(--border);
            border-radius: 8px;
            padding: 1.25rem;
            margin-bottom: 1.5rem;
            box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
        }
        .card h2 {
            margin-top: 0;
            font-size: 1.2rem;
            margin-bottom: 1rem;
        }
        .alert {
            padding: 0.75rem 1rem;
            border-radius: 6px;
            margin-bottom: 1rem;
            font-size: 0.95rem;
        }
        .alert-success {
            background: var(--success-bg);
            color: var(--success-text);
        }
        .alert-error {
            background: var(--error-bg);
            color: var(--error-text);
        }
        .grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
            gap: 1rem;
        }
        .form-group {
            margin-bottom: 1rem;
        }
        label {
            display: block;
            font-weight: 600;
            font-size: 0.9rem;
            margin-bottom: 0.35rem;
        }
        input, select, textarea {
            width: 100%;
            padding: 0.55rem 0.7rem;
            border: 1px solid var(--border);
            border-radius: 6px;
            font: inherit;
            background: #fff;
        }
        textarea {
            resize: vertical;
            min-height: 85px;
        }
        button {
            background: var(--primary);
            color: #fff;
            border: none;
            border-radius: 6px;
            padding: 0.6rem 1.2rem;
            font: inherit;
            font-weight: 600;
            cursor: pointer;
        }
        button:hover {
            background: var(--primary-hover);
        }
        table {
            width: 100%;
            border-collapse: collapse;
            font-size: 0.92rem;
        }
        th, td {
            text-align: left;
            padding: 0.65rem 0.75rem;
            border-bottom: 1px solid var(--border);
            vertical-align: top;
        }
        th {
            background: #f9fafb;
            font-weight: 600;
        }
        .badge {
            display: inline-block;
            padding: 0.15rem 0.5rem;
            border-radius: 999px;
            font-size: 0.78rem;
            font-weight: 600;
            background: #e5e7eb;
            text-transform: capitalize;
        }
        .empty {
            color: var(--muted);
            font-style: italic;
        }
    </style>
</head>
<body>
    <div class="container">
        <header>
            <h1>Registro de Incidentes — Proyecto ti3062-07</h1>
            <p>Instancia web-07 conectada a base de datos <code>ti3062_07</code> (bd-07)</p>
        </header>

        @if (session('status'))
            <div class="alert alert-success">{{ session('status') }}</div>
        @endif

        @if ($errors->any())
            <div class="alert alert-error">
                <strong>Corrige los siguientes errores:</strong>
                <ul style="margin: 0.4rem 0 0; padding-left: 1.2rem;">
                    @foreach ($errors->all() as $error)
                        <li>{{ $error }}</li>
                    @endforeach
                </ul>
            </div>
        @endif

        <section class="card">
            <h2>Registrar nuevo incidente</h2>
            <form method="POST" action="{{ route('incidentes.store') }}">
                @csrf
                <div class="grid">
                    <div class="form-group">
                        <label for="area_id">Área</label>
                        <select id="area_id" name="area_id" required>
                            <option value="">Seleccione un área...</option>
                            @foreach ($areas as $area)
                                <option value="{{ $area->id }}" @selected(old('area_id') == $area->id)>
                                    {{ $area->nombre }}
                                </option>
                            @endforeach
                        </select>
                    </div>

                    <div class="form-group">
                        <label for="severidad">Severidad</label>
                        <select id="severidad" name="severidad" required>
                            @foreach (['baja' => 'Baja', 'media' => 'Media', 'alta' => 'Alta', 'critica' => 'Crítica'] as $valor => $etiqueta)
                                <option value="{{ $valor }}" @selected(old('severidad', 'media') === $valor)>
                                    {{ $etiqueta }}
                                </option>
                            @endforeach
                        </select>
                    </div>

                    <div class="form-group">
                        <label for="reportado_por">Reportado por</label>
                        <input
                            type="text"
                            id="reportado_por"
                            name="reportado_por"
                            value="{{ old('reportado_por') }}"
                            maxlength="120"
                            placeholder="Nombre del responsable"
                            required
                        >
                    </div>
                </div>

                <div class="form-group">
                    <label for="titulo">Título del incidente</label>
                    <input
                        type="text"
                        id="titulo"
                        name="titulo"
                        value="{{ old('titulo') }}"
                        maxlength="150"
                        placeholder="Resumen breve del incidente"
                        required
                    >
                </div>

                <div class="form-group">
                    <label for="descripcion">Descripción</label>
                    <textarea
                        id="descripcion"
                        name="descripcion"
                        placeholder="Detalle técnico del incidente ocurrido"
                        required
                    >{{ old('descripcion') }}</textarea>
                </div>

                <button type="submit">Guardar incidente</button>
            </form>
        </section>

        <section class="card">
            <h2>Incidentes registrados</h2>
            @if ($incidentes->isEmpty())
                <p class="empty">No hay incidentes registrados en la base de datos.</p>
            @else
                <div style="overflow-x: auto;">
                    <table>
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Área</th>
                                <th>Título</th>
                                <th>Descripción</th>
                                <th>Severidad</th>
                                <th>Estado</th>
                                <th>Reportado por</th>
                                <th>Fecha</th>
                            </tr>
                        </thead>
                        <tbody>
                            @foreach ($incidentes as $incidente)
                                <tr>
                                    <td>{{ $incidente->id }}</td>
                                    <td>{{ $incidente->area?->nombre ?? 'Sin área' }}</td>
                                    <td>{{ $incidente->titulo }}</td>
                                    <td>{{ $incidente->descripcion }}</td>
                                    <td><span class="badge">{{ $incidente->severidad }}</span></td>
                                    <td><span class="badge">{{ str_replace('_', ' ', $incidente->estado) }}</span></td>
                                    <td>{{ $incidente->reportado_por }}</td>
                                    <td>{{ $incidente->created_at?->format('Y-m-d H:i') }}</td>
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                </div>
            @endif
        </section>
    </div>
</body>
</html>
