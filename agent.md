# Reglas de Trabajo en Git y GitHub — Proyecto `ti3062-07`

Este documento define las reglas que el agente (y el desarrollador) debe seguir al trabajar en el repositorio **`ti3062-07`** para la Evaluación 4 de la asignatura **T13062** (INACAP Sede La Serena, `NN = 07`).

---

## 1. Objetivo y Requisitos de la Pauta
- El repositorio debe mantenerse público en GitHub bajo el nombre **`ti3062-07`**.
- Debe contener el archivo de datos en **`/data/proyecto-07.json`** y un **`README.md`** actualizado (descripción, autor, URL publicada en Cloudflare Pages `https://ti3062-07.pages.dev` e instrucciones de uso).
- Se exigen **mínimo 15 commits realizados en al menos 3 días distintos**, con historial limpio, descriptivo y coherente con el avance real del proyecto.

---

## 2. Reglas para Mensajes de Commit (Buenos Comentarios)
Cada commit debe tener un mensaje claro, específico y en español, explicando **qué** se hizo y **por qué** o en **qué módulo/archivo** impacta.

### Formato recomendado
```text
<tipo>(<alcance>): <resumen claro en imperativo y minúscula>
```

### Tipos válidos
- `feat`: nueva funcionalidad, módulo, vista o estructura de datos.
- `fix`: corrección de un error, bug o inconsistencia.
- `docs`: cambios en `README.md`, `AGENT.md` o documentación técnica.
- `data`: actualizaciones o incorporaciones de datos en `data/proyecto-07.json`.
- `style`: ajustes visuales, CSS o formato sin cambiar la lógica.
- `refactor`: reorganización de código o estructura sin cambiar el comportamiento externo.
- `chore`: tareas de configuración, estructura de carpetas o mantenimiento.

### Ejemplos de buenos commits vs. malos commits
- **Bueno:** `feat(pdf): generar secciones 0 a 7 desde el estado activo del JSON`
- **Bueno:** `data(planificacion): agregar hitos, roles y tareas iniciales en proyecto-07.json`
- **Bueno:** `fix(json): corregir importacion para restaurar el proyecto completo`
- **Bueno:** `docs(readme): actualizar URL de Cloudflare Pages e instrucciones de uso`
- **Malo:** `cambios` / `asdf` / `fix` / `actualizacion` / `subiendo cosas`

---

## 3. Buenas Prácticas de Commits y Ramas
1. **Commits atómicos y frecuentes:** agrupa cambios relacionados por tarea o componente (por ejemplo, un commit para el panel de resumen, otro para exportar/importar JSON, otro para el generador PDF). Evita mezclar cambios no relacionados en un solo commit gigante.
2. **Distribución en días:** reparte el trabajo y los commits en **al menos 3 días distintos** para cumplir holgadamente el mínimo de 15 commits de forma orgánica.
3. **Rama principal:** trabaja de forma ordenada en `main` (o integra cambios limpios a `main`) y verifica siempre `git status` y `git diff` antes de confirmar.
4. **No forzar historia:** evita `git push --force` sobre `main` una vez publicado en GitHub.

---

## 4. Seguridad y Prohibiciones en el Repositorio
- **Nunca subir secretos ni información sensible:** está estrictamente prohibido incluir llaves privadas (`.pem`, `id_ed25519`, etc.), contraseñas reales, secretos MFA/TOTP, códigos QR, códigos de emergencia ni archivos `.env` con credenciales de base de datos o cloud.
- **No subir evidencias ajenas o ficticias:** todas las capturas o referencias de evidencia deben corresponder a tu propia implementación con `NN = 07` y hostnames `web-07` / `bd-07`.
- **Respetar la nomenclatura `07`:** mantén `07` en identificadores, rutas (`/data/proyecto-07.json`), nombres de red/instancias documentadas y URLs (`ti3062-07.pages.dev`).