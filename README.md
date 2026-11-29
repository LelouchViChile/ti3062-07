# ti3062-07 — Sistema Web de Gestión y Automatización de Informe Técnico

## Descripción
Aplicación web de gestión, planificación, control de riesgos/NIST y generación automática de documento técnico en PDF para la Evaluación 4 de la asignatura T13062 (Inacap Sede La Serena), asociada al identificador `NN = 07`.

## Autor
- **Estudiante:** Alexis Fernando Casanova Muñoz
- **Número de lista (NN):** 07
- **Asignatura:** T13062 — Infraestructura Cloud y Redes

## URL Publicada
- **Cloudflare Pages:** https://ti3062-07.pages.dev
- **Repositorio GitHub:** https://github.com/LelouchViChile/ti3062-07

## Instrucciones de uso
1. Abre `https://ti3062-07.pages.dev` (o abre `index.html` mediante un servidor local).
2. El sistema carga los datos base desde `/data/proyecto-07.json` y los persiste en el navegador (`localStorage`).
3. Puedes editar hitos, tareas, requerimientos, análisis cloud, controles NIST, bitácora, pruebas y evaluación final.
4. Usa **Exportar JSON** / **Importar JSON** para respaldar o restaurar el proyecto completo desde `/data/proyecto-07.json`.
5. Presiona **Generar PDF** para descargar el documento técnico con las secciones 0 a 7 construido dinámicamente desde los datos registrados.
