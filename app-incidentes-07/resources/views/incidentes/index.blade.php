<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>ElquiDrones SpA — Soporte e Incidentes TI (ti3062-07)</title>
    <style>
        :root {
            --bg: #0b1120;
            --card: #111827;
            --card-soft: #1e293b;
            --text: #f1f5f9;
            --muted: #94a3b8;
            --primary: #0ea5e9;
            --primary-hover: #0284c7;
            --border: rgba(148, 163, 184, 0.2);
            --success-bg: rgba(16, 185, 129, 0.16);
            --success-text: #34d399;
            --error-bg: rgba(244, 63, 94, 0.16);
            --error-text: #fb7185;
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
            max-width: 1120px;
            margin: 2rem auto;
            padding: 0 1.25rem;
        }
        header {
            background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%);
            border: 1px solid var(--border);
            border-radius: 14px;
            padding: 1.5rem 1.75rem;
            margin-bottom: 1.5rem;
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 1rem;
        }
        header h1 {
            margin: 0 0 0.25rem;
            font-size: 1.65rem;
        }
        header p {
            margin: 0;
            color: #cbd5e1;
            font-size: 0.92rem;
        }
        .env-pill {
            background: rgba(14, 165, 233, 0.18);
            border: 1px solid rgba(56, 189, 248, 0.35);
            color: #7dd3fc;
            padding: 0.4rem 0.85rem;
            border-radius: 999px;
            font-size: 0.8rem;
            font-weight: 600;
        }
        .card {
            background: var(--card);
            border: 1px solid var(--border);
            border-radius: 12px;
            padding: 1.35rem;
            margin-bottom: 1.5rem;
        }
        .card h2 {
            margin-top: 0;
            font-size: 1.15rem;
            margin-bottom: 1rem;
            color: #e2e8f0;
        }
        .alert {
            padding: 0.8rem 1rem;
            border-radius: 8px;
            margin-bottom: 1rem;
            font-size: 0.92rem;
        }
        .alert-success {
            background: var(--success-bg);
            color: var(--success-text);
            border: 1px solid rgba(16, 185, 129, 0.3);
        }
        .alert-error {
            background: var(--error-bg);
            color: var(--error-text);
            border: 1px solid rgba(244, 63, 94, 0.3);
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
            font-size: 0.86rem;
            color: #cbd5e1;
            margin-bottom: 0.35rem;
        }
        input, select, textarea {
            width: 100%;
            padding: 0.58rem 0.75rem;
            border: 1px solid var(--border);
            border-radius: 8px;
            font: inherit;
            background: var(--card-soft);
            color: var(--text);
        }
        textarea {
            resize: vertical;
            min-height: 85px;
        }
        button {
            background: var(--primary);
            color: #fff;
            border: none;
            border-radius: 8px;
            padding: 0.65rem 1.3rem;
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
            font-size: 0.9rem;
        }
        th, td {
            text-align: left;
            padding: 0.7rem 0.75rem;
            border-bottom: 1px solid var(--border);
            vertical-align: top;
        }
        th {
            background: var(--card-soft);
            color: #cbd5e1;
            font-weight: 600;
        }
        .badge {
            display: inline-block;
            padding: 0.18rem 0.55rem;
            border-radius: 999px;
            font-size: 0.76rem;
            font-weight: 600;
            background: rgba(148, 163, 184, 0.2);
            color: #e2e8f0;
            text-transform: capitalize;
        }
        .empty {
            color: var(--muted);
            font-style: italic;
        }
        footer {
            text-align: center;
            color: var(--muted);
            font-size: 0.82rem;
            margin-top: 1rem;
        }
    </style>
</head>
<body>
    <div class="container">
        <header>
            <div>
                <h1>ElquiDrones SpA — Portal de Soporte e Incidentes</h1>
                <p>Venta, calibración y soporte técnico de drones · La Serena · Sistema Laravel en <code>web-07</code> conectado a <code>ti3062_07</code> (<code>bd-07</code>)</p>
            </div>
            <span class="env-pill">VPC-07 · NN=07 · MariaDB Privada</span>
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
            <h2>Registrar nuevo incidente técnico o de soporte de drones</h2>
            <form method="POST" action="{{ route('incidentes.store') }}">
                @csrf
                <div class="grid">
                    <div class="form-group">
                        <label for="area_id">Área operativa</label>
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
                        <label for="reportado_por">Reportado por (Técnico / Vendedor / Cliente)</label>
                        <input
                            type="text"
                            id="reportado_por"
                            name="reportado_por"
                            value="{{ old('reportado_por') }}"
                            maxlength="120"
                            placeholder="Ej. Técnico de vuelo / dev07"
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
                        placeholder="Ej. Falla de calibración IMU en dron agrícola X8"
                        required
                    >
                </div>

                <div class="form-group">
                    <label for="descripcion">Descripción técnica</label>
                    <textarea
                        id="descripcion"
                        name="descripcion"
                        placeholder="Detalle del modelo de dron, falla reportada y pasos de diagnóstico"
                        required
                    >{{ old('descripcion') }}</textarea>
                </div>

                <button type="submit">Guardar incidente en BD</button>
            </form>
        </section>

        <section class="card">
            <h2>Incidentes registrados en tiempo real ({{ $incidentes->count() }})</h2>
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
                                    <td>#{{ $incidente->id }}</td>
                                    <td>{{ $incidente->area?->nombre ?? 'Sin área' }}</td>
                                    <td><strong>{{ $incidente->titulo }}</strong></td>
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

        <footer>
            ElquiDrones SpA · Evaluacion 4 TI3062 (INACAP La Serena) · Gestor documental:
            <a href="https://ti3062-07.pages.dev" target="_blank" rel="noopener" style="color:#38bdf8;">ti3062-07.pages.dev</a>
        </footer>
    </div>
</body>
</html>
