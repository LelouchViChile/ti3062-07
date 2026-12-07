# AGENT.md — Reglas del Proyecto `ti3062-07` (Evaluación 4 T13062)

Este archivo define las instrucciones obligatorias que el agente de **Antigravity** debe seguir en todo momento al generar código, documentación, datos o commits dentro del repositorio **`ti3062-07`**. Todas las reglas derivan directamente de la *Pauta de Evaluación Práctica: Evaluación 4 – Proyecto Integrador de Seguridad en Infraestructura Cloud y Redes (30%)* — INACAP Sede La Serena (Docente: Daniel Ruz Moreno).

---

## 1. Identidad del Proyecto y Regla de Unicidad (`NN = 07`)

* **Identificador obligatorio:** `NN = 07`.
* **Nomenclatura estricta:** Todo recurso, archivo, hostname, direccionamiento, base de datos, URL y usuario debe usar `07`:
  * Repositorio GitHub (público): `ti3062-07`
  * Cloudflare Pages: `https://ti3062-07.pages.dev`
  * Archivo de datos del proyecto: `/data/proyecto-07.json`
  * VPC: `VPC-07` (`10.07.0.0/16`)
  * Subred pública: `10.07.1.0/24` | Subred privada: `10.07.2.0/24`
  * Internet Gateway: `IGW-07`
  * Instancias EC2 (Ubuntu Server): `web-07` y `bd-07`
  * Security Groups: `sg-web-07` y `sg-bd-07`
  * Base de datos: `ti3062_07`
  * Usuarios de SO: sufijo `07` (máximo 3 por instancia, uno por grupo funcional).
* **Causal de no aceptación:** Nunca generar ni sugerir nombres, hostnames o rangos IP que no correspondan a `07`.

---

## 2. Separación Obligatoria de las Dos Aplicaciones Web

El proyecto exige **dos aplicaciones web distintas**. El agente **nunca** debe mezclarlas:

1. **Sistema Web de Gestión, Planificación y Automatización del Informe (Frontend estático en Cloudflare Pages):**
   * Alojado en la raíz del repositorio (`index.html`, `src/`, `/data/proyecto-07.json`) y publicado en `ti3062-07.pages.dev`.
   * **No usar Laravel aquí.** Debe funcionar 100 % en el navegador con persistencia en `localStorage`, carga/importación/exportación de `/data/proyecto-07.json` y generación dinámica de PDF.
2. **Aplicación Web del Caso (Backend Laravel en AWS `web-07` -> `bd-07`):**
   * Ubicada en su propia carpeta (ej. `app-incidentes-07/`) para ser desplegada en `web-07`.
   * Debe ser coherente con la problemática registrada en el sistema de gestión.

---

## 3. Requisitos del Sistema Web de Gestión (Cloudflare Pages)

Al construir o modificar el sistema de gestión, el agente debe asegurar los siguientes módulos obligatorios:

1. **Panel de resumen:** Indicadores calculados automáticamente desde los datos en memoria/JSON (avance `%`, tareas por estado, controles implementados, pruebas aprobadas/fallidas, riesgos residuales).
2. **Gestión y planificación:** Mínimo **3 hitos** y **10 tareas**. Cada tarea debe incluir: responsable, fecha de inicio, fecha de término, dependencia, estado y **rol responsable** (`administracion`, `desarrollo` o `auditoria`).
3. **Problemática y requerimientos:** Contexto, actores, procesos afectados, necesidades críticas, **3 a 5 características clave** ligadas al diseño, mínimo **4 requerimientos funcionales (`RF-XX`)** y **4 no funcionales (`RNF-XX`)** (cubriendo seguridad, disponibilidad y rendimiento), además de dependencias y limitaciones con impacto en arquitectura.
4. **Análisis cloud y multicloud:** Mínimo **2 proveedores** (AWS y otro) comparando servicio equivalente, seguridad, disponibilidad, costo mensual estimado con fuente (calculadora oficial del proveedor), beneficios, limitaciones y riesgos, cerrando con una selección justificada contra `RF`/`RNF` y Gobierno TI.
5. **Controles NIST:** Mínimo **3 controles NIST SP 800-53 Rev. 5** identificados por código (ej. `AC-6`, `IA-2(1)`, `SC-7`), cada uno con riesgo mitigado, punto de aplicación, capa (`identidad`, `red`, `aplicación` o `proveedor`), requerimiento asociado e impacto.
6. **Bitácora de implementación:** Registro por fecha de cada configuración realizada, responsable y evidencia adjunta.
7. **Validación y cierre:** Pruebas técnicas, hallazgos, análisis CIA, riesgos residuales, coherencia con Gobierno TI y acciones de mejora.
8. **Persistencia y JSON:** Guardar estado en `localStorage` y ofrecer botones **Exportar JSON** e **Importar JSON** (al importar `/data/proyecto-07.json`, debe restaurar el proyecto completo).
9. **Generación dinámica de PDF (CRÍTICO):**
   * Debe construirse **exclusivamente a partir de los datos vigentes del sistema**.
   * **Prohibido:** textos fijos en el código, documentos incrustados o PDFs generados externamente. Si se edita cualquier dato en la interfaz y se regenera el PDF, el cambio debe aparecer inmediatamente.
   * **Estructura obligatoria del PDF (Secciones 0 a 7):**
     * **Sección 0:** Portada (estudiante, número de lista `07`, fecha de generación, URL del sistema y URL del repositorio).
     * **Sección 1:** Planificación y gestión (hitos, tareas por rol, cronograma y avance).
     * **Sección 2:** Problemática, características clave, requerimientos, dependencias y limitaciones.
     * **Sección 3:** Alternativas cloud, tabla comparativa y justificación de la selección.
     * **Sección 4:** Controles NIST (componentes, controles seleccionados, justificación e integración por capas).
     * **Sección 5:** Implementación (topología, Security Groups, endurecimiento, disponibilidad y evidencias).
     * **Sección 6:** Validación (pruebas, verificación de controles, hallazgos y contraste con NIST).
     * **Sección 7:** Evaluación final (análisis CIA, riesgos residuales, Gobierno TI y acciones de mejora).

---

## 4. Requisitos de la Aplicación Laravel e Infraestructura AWS

### 4.1 Aplicación del Caso (Laravel en `web-07`)
* Base de datos `ti3062_07` con **mínimo 2 tablas relacionadas** mediante clave foránea.
* Funciones mínimas reales: formulario que inserta registros en la BD y vista que los lista desde ella (prohibido páginas estáticas o datos hardcodeados).
* Conexión mediante **usuario exclusivo de BD** con privilegios acotados solo sobre `ti3062_07` (prohibido `root`, `ALL` o acceso desde `%`).
* Credenciales siempre en `.env` (ignorado en `.gitignore`), dejando solo `.env.example` en el repositorio.

### 4.2 Topología, Red y Disponibilidad (`VPC-07`)
* **VPC:** `VPC-07` (`10.07.0.0/16`) creada manualmente (prohibido usar la VPC por defecto).
* **Subred pública (`10.07.1.0/24`):** Ruta `0.0.0.0/0` hacia `IGW-07`; aloja `web-07`.
* **Subred privada (`10.07.2.0/24`):** Tabla de rutas solo local, sin salida a Internet y sin asignación automática de IP pública; aloja `bd-07`. *(Si se usa salida temporal para instalar paquetes, debe retirarse y evidenciar el estado final sin salida a Internet).*
* **Security Groups exactos + Firewall de host (`UFW` o `nftables` coherente):**
  * `sg-web-07`: Entrada `80/443` desde `0.0.0.0/0`; entrada `22` (SSH) solo desde IP de administración del estudiante.
  * `sg-bd-07`: Entrada puerto BD (`3306`/`5432`) **solo desde `sg-web-07`** (no rango CIDR ni `0.0.0.0/0`); entrada `22` (SSH) solo desde `web-07` (bastión).
* **Disponibilidad y respaldos:** Zona de disponibilidad justificada, respaldo automatizado de BD por `cron` (mínimo diario) guardado en `/respaldos` (volumen cifrado), restauración probada con evidencia y snapshots de los volúmenes de `web-07` y `bd-07`.

### 4.3 Endurecimiento de Sistemas Operativos (Ambas Instancias: `web-07` y `bd-07`)
* Hostnames `web-07` y `bd-07` visibles en todas las capturas de terminal.
* **Identidades y permisos:** 3 grupos (`administracion`, `desarrollo`, `auditoria`), máximo 3 usuarios por instancia con sufijo `07`, directorios por área restringidos y reglas en `/etc/sudoers.d/` con comandos específicos (sin `ALL` para no administradores).
* **SSH y MFA:** `PermitRootLogin no`, `PasswordAuthentication no`, `MaxAuthTries 3`, `ClientAliveInterval`, `ClientAliveCountMax`, `MaxSessions` limitado, `AllowGroups`, llaves `ED25519` por usuario y **TOTP obligatorio** para el grupo administrador en SSH.
* **Cifrado en reposo:** Volumen **LUKS** montado en `/respaldos` para almacenar los respaldos de BD.
* **Auditoría:** `auditd` con reglas sobre uso de `sudo`, cambios en `/etc/passwd`, `/etc/sudoers` y `sshd_config`, y registro de accesos SSH.

---

## 5. Validación, Pruebas Técnicas y Cierre (Nivel Experto)

* **Pruebas técnicas:** Mínimo 4 pruebas (`P1` a `P4` obligatorias; objetivo recomendado `P1` a `P8` completas):
  * `P1`: Acceso a la app desde Internet (`80/443`) -> operativa, inserta y lista datos.
  * `P2`: `nmap` a `bd-07` desde el exterior -> sin acceso / sin IP pública.
  * `P3`: Conexión `web-07` -> `bd-07` con usuario de aplicación -> exitosa solo desde `web-07`.
  * `P4`: Salida a Internet desde `bd-07` (`ping`/`curl`) -> falla.
  * `P5`: SSH con contraseña o como `root` -> rechazado.
  * `P6`: SSH administrativo sin código TOTP -> rechazado.
  * `P7`: Comando no autorizado en `sudoers` -> denegado y registrado en `auditd`.
  * `P8`: Lectura del volumen LUKS cerrado -> datos ilegibles.
* **Campos obligatorios por prueba:** ID, objetivo, comando ejecutado, resultado esperado, resultado obtenido, captura y control NIST asociado.
* **Hallazgos:** Clasificados como `falla`, `desviacion`, `comportamiento esperado` o `riesgo`, vinculados a un `RF`/`RNF` y a un control NIST con riesgo e impacto.
* **Evaluación final:** Análisis **CIA** (indicando qué control protege cada dimensión y su impacto operativo), mínimo **3 riesgos residuales** con impacto en continuidad, coherencia con **Gobierno TI** (identidad, acceso, monitoreo, continuidad y respaldo) y mínimo **3 acciones de mejora** con su control NIST y evidencia de impacto.

---

## 6. Reglas de Git, GitHub y Calidad de Commits

* **Requisitos de repositorio:** Público en GitHub (`ti3062-07`), con `README.md` completo (descripción, autor, URL de Cloudflare Pages e instrucciones de uso), `/data/proyecto-07.json` y **mínimo 15 commits distribuidos en al menos 3 días distintos**.
* **Formato obligatorio de mensajes de commit:**
  ```text
  <tipo>(<alcance>): <resumen claro en imperativo y minúscula>
  ```
* **Tipos válidos:** `feat`, `fix`, `docs`, `data`, `style`, `refactor`, `chore`.
* **Ejemplos correctos:**
  * `feat(pdf): generar secciones 0 a 7 dinamicamente desde el estado del JSON`
  * `data(nist): vincular controles AC-6, IA-2(1) y SC-7 con riesgos y capas`
  * `feat(laravel): crear migraciones y relaciones de areas e incidentes`
  * `fix(json): restaurar proyecto completo al importar proyecto-07.json`
* **Prohibido:** Mensajes genéricos (`cambios`, `update`, `fix`, `asdf`), commits gigantes con cambios no relacionados y `git push --force` en `main`.

---

## 7. Reglas Estrictas de Seguridad y Evidencias

* **Nunca subir ni mostrar información sensible:** Está estrictamente prohibido incluir llaves privadas (`.pem`, `id_ed25519`), contraseñas reales, archivos `.env` con credenciales, secretos MFA/TOTP, códigos QR o códigos de emergencia. Las IPs públicas pueden ocultarse parcialmente.
* **Trazabilidad de evidencias:** Toda evidencia registrada debe llevar **título**, **descripción** y **referencia a la tarea o control** correspondiente.
* **Prohibido contenido ficticio o ajeno:** Todas las evidencias y configuraciones deben corresponder a la infraestructura real de `NN = 07`.