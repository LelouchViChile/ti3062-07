/* ==========================================================================
   ti3062-07 — Interactive State, CRUD, JSON Persistence & Views
   100 % sincronizado con index.html, src/css/styles.css y src/js/pdf.js
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'ti3062_07_proyecto_state_v4';
  const THEME_KEY = 'ti3062_07_theme';
  const REPO_JSON_URL = './data/proyecto-07.json';

  const VIEW_META = {
    resumen: {
      title: 'Panel de Resumen',
      subtitle: 'Indicadores calculados automáticamente y topología segura VPC-07 (NN = 07)'
    },
    planificacion: {
      title: 'Gestión y Planificación',
      subtitle: 'Hitos, cronograma y tareas asignadas por rol (administración, desarrollo, auditoría)'
    },
    problematica: {
      title: 'Problemática y Requerimientos',
      subtitle: 'Contexto, actores, características clave, dependencias y matriz RF / RNF'
    },
    cloud: {
      title: 'Análisis Cloud y Multicloud',
      subtitle: 'Comparativa de proveedores con costos oficiales y selección justificada'
    },
    nist: {
      title: 'Controles NIST SP 800-53 Rev. 5',
      subtitle: 'Componentes con control de acceso, controles seleccionados e integración por capas'
    },
    bitacora: {
      title: 'Bitácora e Implementación',
      subtitle: 'Security Groups, endurecimiento Unidad 2, disponibilidad y registro con evidencias'
    },
    validacion: {
      title: 'Validación y Cierre',
      subtitle: 'Pruebas técnicas P1–P8, hallazgos, análisis CIA, riesgos residuales y Gobierno TI'
    },
    documento: {
      title: 'Documento Técnico PDF (Secciones 0 a 7)',
      subtitle: 'Generación 100 % dinámica a partir de los datos vigentes del sistema'
    }
  };

  let state = null;
  let activeView = 'resumen';
  let taskFilterRol = 'todos';
  let taskFilterEstado = 'todos';
  let modalSubmitHandler = null;

  /* ---------- Utilities ---------- */
  function esc(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toast(message, isError = false) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast' + (isError ? ' error' : '');
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 220);
    }, 3200);
  }

  function badgeForStatus(status) {
    const map = {
      completado: ['Completado', 'badge-success'],
      implementado: ['Implementado', 'badge-success'],
      aprobada: ['Aprobada', 'badge-success'],
      en_progreso: ['En progreso', 'badge-warning'],
      pendiente: ['Pendiente', 'badge-muted'],
      fallida: ['Fallida', 'badge-danger'],
      Alta: ['Alta', 'badge-danger'],
      Alto: ['Alto', 'badge-danger'],
      Media: ['Media', 'badge-warning'],
      Medio: ['Medio', 'badge-warning'],
      Baja: ['Baja', 'badge-info'],
      Bajo: ['Bajo', 'badge-info'],
      administracion: ['Administración', 'badge-purple'],
      desarrollo: ['Desarrollo', 'badge-info'],
      auditoria: ['Auditoría', 'badge-warning'],
      falla: ['Falla', 'badge-danger'],
      desviacion: ['Desviación', 'badge-warning'],
      comportamiento_esperado: ['Comportamiento esperado', 'badge-success'],
      riesgo: ['Riesgo', 'badge-purple']
    };
    const [label, cls] = map[status] || [status || '—', 'badge-muted'];
    return `<span class="badge ${cls}">${esc(label)}</span>`;
  }

  function computeMetrics(data) {
    const tareas = data.tareas || [];
    const totalTareas = tareas.length;
    const completadas = tareas.filter(t => t.estado === 'completado').length;
    const enProgreso = tareas.filter(t => t.estado === 'en_progreso').length;
    const pendientes = tareas.filter(t => t.estado === 'pendiente').length;
    const avancePct = totalTareas ? Math.round((completadas / totalTareas) * 100) : 0;

    const controles = (data.nist && data.nist.controles) || [];
    const nistImpl = controles.filter(c => c.estado === 'implementado').length;
    const nistProg = controles.filter(c => c.estado === 'en_progreso').length;

    const pruebas = (data.validacion && data.validacion.pruebas) || [];
    const pruebasOk = pruebas.filter(p => p.estado === 'aprobada').length;
    const pruebasFail = pruebas.filter(p => p.estado === 'fallida').length;
    const pruebasPend = pruebas.filter(p => p.estado === 'pendiente').length;

    const riesgos = (data.validacion && data.validacion.riesgos_residuales) || [];
    const rf = (data.problematica && data.problematica.requerimientos_funcionales) || [];
    const rnf = (data.problematica && data.problematica.requerimientos_no_funcionales) || [];

    return {
      totalTareas, completadas, enProgreso, pendientes, avancePct,
      totalNist: controles.length, nistImpl, nistProg,
      totalPruebas: pruebas.length, pruebasOk, pruebasFail, pruebasPend,
      totalRiesgos: riesgos.length,
      totalReq: rf.length + rnf.length,
      totalCloud: ((data.analisis_cloud && data.analisis_cloud.proveedores) || []).length,
      totalBitacora: (data.bitacora || []).length
    };
  }

  /* ---------- Persistence ---------- */
  function saveState(msg) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      window.PROJECT_STATE = state;
      const indicator = document.getElementById('save-indicator');
      if (indicator) {
        const now = new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
        indicator.textContent = `● Guardado ${now}`;
      }
      updateBadges();
      renderCurrentView();
      if (msg) toast(msg);
    } catch (err) {
      console.error(err);
      toast('Error al guardar en localStorage (reduce el tamaño de imágenes adjuntas).', true);
    }
  }

  async function loadRepoJson() {
    const res = await fetch(`${REPO_JSON_URL}?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  }

  async function initState() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.proyecto && Array.isArray(parsed.tareas)) {
          state = parsed;
          window.PROJECT_STATE = state;
          updateBadges();
          renderCurrentView();
          return;
        }
      } catch (e) {
        console.warn('localStorage corrupto, recargando desde repo:', e);
      }
    }
    try {
      state = await loadRepoJson();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      window.PROJECT_STATE = state;
      updateBadges();
      renderCurrentView();
    } catch (err) {
      console.error(err);
      toast('No se pudo cargar /data/proyecto-07.json. Abre el sitio mediante servidor local o Cloudflare Pages.', true);
    }
  }

  function updateBadges() {
    if (!state) return;
    const m = computeMetrics(state);
    const set = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.textContent = v;
    };
    set('badge-avance', `${m.avancePct}%`);
    set('badge-tareas', m.totalTareas);
    set('badge-req', m.totalReq);
    set('badge-cloud', m.totalCloud);
    set('badge-nist', m.totalNist);
    set('badge-bitacora', m.totalBitacora);
    set('badge-pruebas', `${m.pruebasOk}/${m.totalPruebas}`);
    set('sidebar-student', state.proyecto?.estudiante || 'Estudiante NN=07');
    const awsBtn = document.getElementById('btn-app-aws');
    if (awsBtn && state.proyecto?.url_app_aws) {
      awsBtn.href = state.proyecto.url_app_aws;
    }
  }

  /* ---------- Navigation ---------- */
  function switchView(target) {
    activeView = target;
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.target === target);
    });
    document.querySelectorAll('.view').forEach(sec => {
      sec.classList.toggle('active', sec.id === `view-${target}`);
    });
    const meta = VIEW_META[target] || { title: 'Proyecto', subtitle: '' };
    document.getElementById('topbar-title').textContent = meta.title;
    document.getElementById('topbar-subtitle').textContent = meta.subtitle;
    document.getElementById('sidebar').classList.remove('open');
    renderCurrentView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderCurrentView() {
    if (!state) return;
    switch (activeView) {
      case 'resumen': renderResumen(); break;
      case 'planificacion': renderPlanificacion(); break;
      case 'problematica': renderProblematica(); break;
      case 'cloud': renderCloud(); break;
      case 'nist': renderNist(); break;
      case 'bitacora': renderBitacora(); break;
      case 'validacion': renderValidacion(); break;
      case 'documento': renderDocumento(); break;
    }
  }

  /* ---------- Modal Helper ---------- */
  function openModal(title, fieldsHtml, onSubmit) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = fieldsHtml;
    modalSubmitHandler = onSubmit;
    const backdrop = document.getElementById('modal-backdrop');
    backdrop.classList.add('open');
    backdrop.setAttribute('aria-hidden', 'false');
  }

  function closeModal() {
    const backdrop = document.getElementById('modal-backdrop');
    backdrop.classList.remove('open');
    backdrop.setAttribute('aria-hidden', 'true');
    modalSubmitHandler = null;
  }

  function readImageFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxW = 960;
          const scale = img.width > maxW ? maxW / img.width : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.8));
        };
        img.onerror = () => resolve(reader.result);
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  /* ========================================================================
     VIEW 1: PANEL DE RESUMEN
     ======================================================================== */
  function renderResumen() {
    const m = computeMetrics(state);
    const p = state.proyecto;
    const inst = p.instancias || {};
    const roles = ['administracion', 'desarrollo', 'auditoria'];
    const roleBars = roles.map(r => {
      const list = (state.tareas || []).filter(t => t.rol === r);
      const done = list.filter(t => t.estado === 'completado').length;
      const pct = list.length ? Math.round((done / list.length) * 100) : 0;
      return `
        <div class="mb-1">
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.84rem;">
            <span>${badgeForStatus(r)}</span>
            <span class="text-muted"><strong>${done}/${list.length}</strong> completadas (${pct}%)</span>
          </div>
          <div class="progress-track"><div class="progress-fill success" style="width:${pct}%"></div></div>
        </div>`;
    }).join('');

    const bitWithImg = (state.bitacora || []).filter(b => b.evidencia_imagen).length;
    const pObligOk = (state.validacion?.pruebas || []).filter(pr => pr.obligatoria && pr.estado === 'aprobada').length;
    const pWithImg = (state.validacion?.pruebas || []).filter(pr => pr.evidencia_imagen).length;
    const checks = [
      { ok: (state.hitos || []).length >= 3 && m.totalTareas >= 10, label: `Planificación: ${(state.hitos || []).length} hitos (mín. 3) y ${m.totalTareas} tareas por rol (mín. 10)`, tab: 'planificacion' },
      { ok: (state.problematica?.caracteristicas_clave || []).length >= 3 && (state.problematica?.requerimientos_funcionales || []).length >= 4 && (state.problematica?.requerimientos_no_funcionales || []).length >= 4, label: `Problemática: ${(state.problematica?.requerimientos_funcionales || []).length} RF y ${(state.problematica?.requerimientos_no_funcionales || []).length} RNF ligados a controles`, tab: 'problematica' },
      { ok: m.totalCloud >= 2 && Boolean(state.analisis_cloud?.seleccion?.proveedor_elegido), label: `Análisis Cloud: ${m.totalCloud} proveedores con costos oficiales y selección justificada`, tab: 'cloud' },
      { ok: m.totalNist >= 3 && m.nistImpl >= 3, label: `Controles NIST SP 800-53 Rev. 5: ${m.nistImpl}/${m.totalNist} implementados por capas`, tab: 'nist' },
      { ok: m.totalBitacora >= 4 && bitWithImg >= 1, label: `Bitácora e Impl.: ${m.totalBitacora} entradas (${bitWithImg} con captura adjunta)`, tab: 'bitacora' },
      { ok: pObligOk >= 4 && m.pruebasOk >= 4 && pWithImg >= 4, label: `Validación P1–P8: ${m.pruebasOk}/${m.totalPruebas} aprobadas (${pObligOk}/4 obligatorias, ${pWithImg} con captura)`, tab: 'validacion' },
      { ok: m.totalRiesgos >= 3 && (state.validacion?.gobierno_ti || []).length >= 5 && (state.validacion?.acciones_mejora || []).length >= 3, label: `Cierre y Gobierno TI: CIA, ${m.totalRiesgos} riesgos residuales, 5 pilares y ${(state.validacion?.acciones_mejora || []).length} mejoras`, tab: 'validacion' },
      { ok: Boolean(p.url_publicada && p.repositorio), label: `Documento PDF dinámico (Secciones 0 a 7) + JSON sincronizado`, tab: 'documento' }
    ];
    const passedChecks = checks.filter(c => c.ok).length;

    const root = document.getElementById('view-resumen');
    root.innerHTML = `
      <div class="grid-kpi">
        <div class="card kpi-card">
          <div class="kpi-top"><span class="kpi-label">Avance del Proyecto</span><span>🚀</span></div>
          <div class="kpi-value">${m.avancePct}%</div>
          <div class="kpi-meta">${m.completadas} completadas · ${m.enProgreso} en progreso · ${m.pendientes} pendientes</div>
          <div class="progress-track"><div class="progress-fill" style="width:${m.avancePct}%"></div></div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-top"><span class="kpi-label">Controles NIST</span><span>🛡️</span></div>
          <div class="kpi-value">${m.nistImpl}<span style="font-size:1rem;color:var(--text-muted)">/${m.totalNist}</span></div>
          <div class="kpi-meta">${m.nistProg} en progreso · SP 800-53 Rev. 5</div>
          <div class="progress-track"><div class="progress-fill success" style="width:${m.totalNist ? Math.round((m.nistImpl / m.totalNist) * 100) : 0}%"></div></div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-top"><span class="kpi-label">Pruebas Técnicas</span><span>🧪</span></div>
          <div class="kpi-value">${m.pruebasOk}<span style="font-size:1rem;color:var(--text-muted)">/${m.totalPruebas}</span></div>
          <div class="kpi-meta">${m.pruebasFail} fallidas · ${m.pruebasPend} pendientes (P1–P4 oblig.)</div>
          <div class="progress-track"><div class="progress-fill warning" style="width:${m.totalPruebas ? Math.round((m.pruebasOk / m.totalPruebas) * 100) : 0}%"></div></div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-top"><span class="kpi-label">Riesgos Residuales</span><span>⚠️</span></div>
          <div class="kpi-value">${m.totalRiesgos}</div>
          <div class="kpi-meta">${(state.validacion?.acciones_mejora || []).length} acciones de mejora vinculadas a NIST</div>
          <div class="progress-track"><div class="progress-fill" style="width:100%"></div></div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🌐 Topología Segura en AWS Academy (${esc(inst.vpc || 'VPC-07')})</h2>
              <p class="card-desc">Aislamiento en 2 subredes · Zona de Disponibilidad: <code>${esc(inst.zona_disponibilidad)}</code></p>
            </div>
            <span class="badge badge-info">NN = ${esc(p.nn)}</span>
          </div>
          <div class="topo-box">
            <div class="topo-header">
              <span>${esc(inst.vpc)} · <code>${esc(inst.cidr_vpc)}</code></span>
              <span>Internet Gateway: <code>${esc(inst.igw)}</code></span>
            </div>
            <div class="topo-grid">
              <div class="subnet-card public">
                <div class="subnet-title">
                  <span>Subred Pública</span>
                  <code>${esc(inst.subred_publica)}</code>
                </div>
                <div style="font-size:0.84rem;">
                  <strong>EC2 <code>${esc(inst.web)}</code></strong> (Ubuntu Server · Privada <code>10.7.1.89</code>)<br/>
                  Elastic IP fija: <code>${esc(inst.elastic_ip_web || '44.199.135.203')}</code><br/>
                  App Laravel <code>app-incidentes-07</code> · SG: <code>${esc(inst.sg_web)}</code><br/>
                  <span class="badge badge-success mt-1">Ruta 0.0.0.0/0 → ${esc(inst.igw)}</span>
                </div>
              </div>
              <div class="topo-arrow">
                solo interno<br/>
                ────────▶<br/>
                3306 / SSH bastión
              </div>
              <div class="subnet-card private">
                <div class="subnet-title">
                  <span>Subred Privada</span>
                  <code>${esc(inst.subred_privada)}</code>
                </div>
                <div style="font-size:0.84rem;">
                  <strong>EC2 <code>${esc(inst.bd)}</code></strong> (Ubuntu Server · Privada <code>10.7.2.43</code>)<br/>
                  MariaDB <code>${esc(inst.base_datos)}</code> · LUKS <code>/respaldos</code><br/>
                  SG: <code>${esc(inst.sg_bd)}</code> (solo desde <code>${esc(inst.sg_web)}</code>)<br/>
                  <span class="badge badge-warning mt-1">Sin IP pública · Sin Internet</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">👥 Avance por Rol Funcional</h2>
              <p class="card-desc">Distribución de las ${m.totalTareas} tareas en ${(state.hitos || []).length} hitos</p>
            </div>
            <button class="btn btn-secondary btn-xs" id="btn-go-plan">Ver Planificación →</button>
          </div>
          ${roleBars}
          <div class="kv-item mt-1">
            <div class="kv-label">Justificación Zona de Disponibilidad (${esc(inst.zona_disponibilidad)})</div>
            <div class="kv-val" style="font-weight:400;font-size:0.82rem;color:var(--text-soft)">${esc(inst.justificacion_az)}</div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">✅ Cumplimiento Automático de la Pauta (${passedChecks}/${checks.length})</h2>
            <p class="card-desc">Verificación en tiempo real de todos los mínimos obligatorios de la Evaluación 4</p>
          </div>
          <span class="badge ${passedChecks === checks.length ? 'badge-success' : 'badge-warning'}">${passedChecks === checks.length ? '100 % Cumplido' : 'Pendientes por revisar'}</span>
        </div>
        <div class="grid-2">
          ${checks.map(c => `
            <div class="kv-item" style="display:flex;justify-content:space-between;align-items:center;gap:0.65rem;">
              <div style="font-size:0.83rem;">
                <span style="margin-right:0.35rem">${c.ok ? '✅' : '⚠️'}</span>
                <span>${esc(c.label)}</span>
              </div>
              <button class="btn btn-secondary btn-xs" data-jump-tab="${c.tab}">Ver →</button>
            </div>`).join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">🪪 Ficha del Proyecto (Portada Dinámica del PDF)</h2>
            <p class="card-desc">Cualquier modificación aquí se refleja al instante en la Sección 0 del PDF</p>
          </div>
          <button class="btn btn-secondary btn-sm" id="btn-edit-proyecto">✏️ Editar Ficha</button>
        </div>
        <div class="info-kv">
          <div class="kv-item"><div class="kv-label">Proyecto</div><div class="kv-val">${esc(p.nombre)}</div></div>
          <div class="kv-item"><div class="kv-label">Empresa del Caso</div><div class="kv-val">${esc(p.empresa || 'ElquiDrones SpA')}</div></div>
          <div class="kv-item"><div class="kv-label">Estudiante / NN</div><div class="kv-val">${esc(p.estudiante)} · <code>NN=${esc(p.nn)}</code></div></div>
          <div class="kv-item"><div class="kv-label">Asignatura / Sede</div><div class="kv-val">${esc(p.asignatura)} · ${esc(p.institucion)}</div></div>
          <div class="kv-item"><div class="kv-label">Docente</div><div class="kv-val">${esc(p.docente)}</div></div>
          <div class="kv-item"><div class="kv-label">Cloudflare Pages</div><div class="kv-val"><a href="${esc(p.url_publicada)}" target="_blank" rel="noopener" style="color:var(--info)">${esc(p.url_publicada)}</a></div></div>
          <div class="kv-item"><div class="kv-label">App del Caso (AWS web-07)</div><div class="kv-val"><a href="${esc(p.url_app_aws || '#')}" target="_blank" rel="noopener" style="color:var(--info)">${esc(p.url_app_aws || 'Pendiente IP')}</a></div></div>
          <div class="kv-item"><div class="kv-label">Repositorio GitHub</div><div class="kv-val"><a href="${esc(p.repositorio)}" target="_blank" rel="noopener" style="color:var(--info)">${esc(p.repositorio)}</a></div></div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-jump-tab]').forEach(b => b.addEventListener('click', () => switchView(b.dataset.jumpTab)));
    root.querySelector('#btn-go-plan').addEventListener('click', () => switchView('planificacion'));
    root.querySelector('#btn-edit-proyecto').addEventListener('click', () => {
      openModal('Editar Ficha del Proyecto', `
        <div class="form-grid">
          <div class="form-group full"><label>Nombre del proyecto</label><input type="text" name="nombre" value="${esc(p.nombre)}" required /></div>
          <div class="form-group full"><label>Empresa del caso</label><input type="text" name="empresa" value="${esc(p.empresa || 'ElquiDrones SpA')}" required /></div>
          <div class="form-group"><label>Estudiante</label><input type="text" name="estudiante" value="${esc(p.estudiante)}" required /></div>
          <div class="form-group"><label>Docente</label><input type="text" name="docente" value="${esc(p.docente)}" required /></div>
          <div class="form-group"><label>URL Cloudflare Pages</label><input type="url" name="url_publicada" value="${esc(p.url_publicada)}" required /></div>
          <div class="form-group"><label>URL App del Caso (AWS web-07)</label><input type="url" name="url_app_aws" value="${esc(p.url_app_aws || '')}" /></div>
          <div class="form-group"><label>URL Repositorio GitHub</label><input type="url" name="repositorio" value="${esc(p.repositorio)}" required /></div>
          <div class="form-group"><label>Zona de Disponibilidad AWS</label><input type="text" name="zona_disponibilidad" value="${esc(inst.zona_disponibilidad)}" required /></div>
          <div class="form-group full"><label>Justificación Zona de Disponibilidad</label><textarea name="justificacion_az" required>${esc(inst.justificacion_az)}</textarea></div>
        </div>`, (fd) => {
        p.nombre = fd.get('nombre').trim();
        p.empresa = fd.get('empresa').trim();
        p.estudiante = fd.get('estudiante').trim();
        p.docente = fd.get('docente').trim();
        p.url_publicada = fd.get('url_publicada').trim();
        p.url_app_aws = fd.get('url_app_aws').trim();
        p.repositorio = fd.get('repositorio').trim();
        inst.zona_disponibilidad = fd.get('zona_disponibilidad').trim();
        inst.justificacion_az = fd.get('justificacion_az').trim();
        saveState('Ficha del proyecto actualizada.');
      });
    });
  }

  /* ========================================================================
     VIEW 2: GESTIÓN Y PLANIFICACIÓN
     ======================================================================== */
  function renderPlanificacion() {
    const hitos = state.hitos || [];
    const tareas = state.tareas || [];
    const filtered = tareas.filter(t => {
      const okRol = taskFilterRol === 'todos' || t.rol === taskFilterRol;
      const okEst = taskFilterEstado === 'todos' || t.estado === taskFilterEstado;
      return okRol && okEst;
    });

    const hitosHtml = hitos.map((h, idx) => `
      <div class="card">
        <div class="card-header" style="margin-bottom:0.5rem;">
          <span class="badge badge-info">${esc(h.id)}</span>
          ${badgeForStatus(h.estado)}
        </div>
        <h3 style="margin:0 0 0.35rem;font-size:0.95rem;">${esc(h.nombre)}</h3>
        <p class="text-muted" style="font-size:0.8rem;margin:0 0 0.6rem;">${esc(h.fecha_inicio)} → ${esc(h.fecha_termino)}</p>
        <p style="font-size:0.83rem;color:var(--text-soft);margin:0 0 0.75rem;">${esc(h.descripcion)}</p>
        <div class="actions-cell">
          <button class="btn btn-secondary btn-xs" data-edit-hito="${idx}">✏️ Editar</button>
          <button class="btn btn-danger btn-xs" data-del-hito="${idx}">🗑</button>
        </div>
      </div>`).join('');

    const tareasRows = filtered.map(t => {
      const realIdx = tareas.indexOf(t);
      return `
        <tr>
          <td><code>${esc(t.id)}</code><br/><span class="text-muted" style="font-size:0.74rem">${esc(t.hito_id)}</span></td>
          <td><strong>${esc(t.titulo)}</strong><div class="text-muted" style="font-size:0.78rem;margin-top:0.2rem">${esc(t.detalle)}</div></td>
          <td>${esc(t.responsable)}<br/>${badgeForStatus(t.rol)}</td>
          <td style="white-space:nowrap;font-size:0.8rem">${esc(t.fecha_inicio)}<br/>→ ${esc(t.fecha_termino)}</td>
          <td><code>${esc(t.dependencia)}</code></td>
          <td>
            <select class="inline-task-status" data-idx="${realIdx}" style="min-width:130px;padding:0.3rem 0.5rem;font-size:0.78rem">
              <option value="pendiente" ${t.estado === 'pendiente' ? 'selected' : ''}>Pendiente</option>
              <option value="en_progreso" ${t.estado === 'en_progreso' ? 'selected' : ''}>En progreso</option>
              <option value="completado" ${t.estado === 'completado' ? 'selected' : ''}>Completado</option>
            </select>
          </td>
          <td class="actions-cell">
            <button class="btn btn-secondary btn-xs" data-edit-task="${realIdx}">✏️</button>
            <button class="btn btn-danger btn-xs" data-del-task="${realIdx}">🗑</button>
          </td>
        </tr>`;
    }).join('');

    const root = document.getElementById('view-planificacion');
    root.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">🏁 Hitos del Proyecto (${hitos.length} registrados · mín. 3)</h2>
            <p class="card-desc">Fases principales del proyecto integrador ti3062-07</p>
          </div>
          <button class="btn btn-primary btn-sm" id="btn-add-hito">+ Nuevo Hito</button>
        </div>
        <div class="grid-2">${hitosHtml}</div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">📋 Matriz de Tareas por Rol (${tareas.length} registradas · mín. 10)</h2>
            <p class="card-desc">Cambia el estado en línea para recalcular automáticamente los indicadores y el PDF</p>
          </div>
          <button class="btn btn-primary btn-sm" id="btn-add-task">+ Nueva Tarea</button>
        </div>
        <div class="filter-bar">
          <select id="filter-rol">
            <option value="todos">Todos los roles</option>
            <option value="administracion" ${taskFilterRol === 'administracion' ? 'selected' : ''}>Administración</option>
            <option value="desarrollo" ${taskFilterRol === 'desarrollo' ? 'selected' : ''}>Desarrollo</option>
            <option value="auditoria" ${taskFilterRol === 'auditoria' ? 'selected' : ''}>Auditoría</option>
          </select>
          <select id="filter-estado">
            <option value="todos">Todos los estados</option>
            <option value="completado" ${taskFilterEstado === 'completado' ? 'selected' : ''}>Completado</option>
            <option value="en_progreso" ${taskFilterEstado === 'en_progreso' ? 'selected' : ''}>En progreso</option>
            <option value="pendiente" ${taskFilterEstado === 'pendiente' ? 'selected' : ''}>Pendiente</option>
          </select>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID / Hito</th>
                <th>Tarea y Detalle</th>
                <th>Responsable / Rol</th>
                <th>Cronograma</th>
                <th>Dep.</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>${tareasRows || '<tr><td colspan="7" class="text-muted">Sin tareas con este filtro.</td></tr>'}</tbody>
          </table>
        </div>
      </div>
    `;

    root.querySelector('#filter-rol').addEventListener('change', e => { taskFilterRol = e.target.value; renderPlanificacion(); });
    root.querySelector('#filter-estado').addEventListener('change', e => { taskFilterEstado = e.target.value; renderPlanificacion(); });

    root.querySelectorAll('.inline-task-status').forEach(sel => {
      sel.addEventListener('change', e => {
        const idx = Number(e.target.dataset.idx);
        state.tareas[idx].estado = e.target.value;
        saveState(`Estado de ${state.tareas[idx].id} actualizado.`);
      });
    });

    const openHitoModal = (idx = null) => {
      const h = idx !== null ? state.hitos[idx] : { id: `H-0${state.hitos.length + 1}`, nombre: '', fecha_inicio: '2026-12-07', fecha_termino: '2026-12-12', estado: 'pendiente', descripcion: '' };
      openModal(idx !== null ? `Editar Hito ${h.id}` : 'Nuevo Hito', `
        <div class="form-grid">
          <div class="form-group"><label>ID</label><input type="text" name="id" value="${esc(h.id)}" required /></div>
          <div class="form-group"><label>Estado</label>
            <select name="estado">
              <option value="pendiente" ${h.estado === 'pendiente' ? 'selected' : ''}>Pendiente</option>
              <option value="en_progreso" ${h.estado === 'en_progreso' ? 'selected' : ''}>En progreso</option>
              <option value="completado" ${h.estado === 'completado' ? 'selected' : ''}>Completado</option>
            </select>
          </div>
          <div class="form-group full"><label>Nombre del hito</label><input type="text" name="nombre" value="${esc(h.nombre)}" required /></div>
          <div class="form-group"><label>Fecha inicio</label><input type="date" name="fecha_inicio" value="${esc(h.fecha_inicio)}" required /></div>
          <div class="form-group"><label>Fecha término</label><input type="date" name="fecha_termino" value="${esc(h.fecha_termino)}" required /></div>
          <div class="form-group full"><label>Descripción</label><textarea name="descripcion" required>${esc(h.descripcion)}</textarea></div>
        </div>`, fd => {
        const item = Object.fromEntries(fd.entries());
        if (idx !== null) state.hitos[idx] = item;
        else state.hitos.push(item);
        saveState('Hito guardado correctamente.');
      });
    };

    const openTaskModal = (idx = null) => {
      const t = idx !== null ? state.tareas[idx] : {
        id: `T-${String(state.tareas.length + 1).padStart(2, '0')}`,
        hito_id: state.hitos[0]?.id || 'H-01',
        titulo: '',
        responsable: state.proyecto.estudiante,
        rol: 'desarrollo',
        fecha_inicio: '2026-12-07',
        fecha_termino: '2026-12-09',
        dependencia: 'Ninguna',
        estado: 'pendiente',
        modulo: 'Infraestructura AWS',
        detalle: ''
      };
      openModal(idx !== null ? `Editar Tarea ${t.id}` : 'Nueva Tarea', `
        <div class="form-grid">
          <div class="form-group"><label>ID</label><input type="text" name="id" value="${esc(t.id)}" required /></div>
          <div class="form-group"><label>Hito</label><input type="text" name="hito_id" value="${esc(t.hito_id)}" required /></div>
          <div class="form-group full"><label>Título de la tarea</label><input type="text" name="titulo" value="${esc(t.titulo)}" required /></div>
          <div class="form-group"><label>Responsable</label><input type="text" name="responsable" value="${esc(t.responsable)}" required /></div>
          <div class="form-group"><label>Rol responsable</label>
            <select name="rol">
              <option value="administracion" ${t.rol === 'administracion' ? 'selected' : ''}>Administración</option>
              <option value="desarrollo" ${t.rol === 'desarrollo' ? 'selected' : ''}>Desarrollo</option>
              <option value="auditoria" ${t.rol === 'auditoria' ? 'selected' : ''}>Auditoría</option>
            </select>
          </div>
          <div class="form-group"><label>Fecha inicio</label><input type="date" name="fecha_inicio" value="${esc(t.fecha_inicio)}" required /></div>
          <div class="form-group"><label>Fecha término</label><input type="date" name="fecha_termino" value="${esc(t.fecha_termino)}" required /></div>
          <div class="form-group"><label>Dependencia</label><input type="text" name="dependencia" value="${esc(t.dependencia)}" required /></div>
          <div class="form-group"><label>Estado</label>
            <select name="estado">
              <option value="pendiente" ${t.estado === 'pendiente' ? 'selected' : ''}>Pendiente</option>
              <option value="en_progreso" ${t.estado === 'en_progreso' ? 'selected' : ''}>En progreso</option>
              <option value="completado" ${t.estado === 'completado' ? 'selected' : ''}>Completado</option>
            </select>
          </div>
          <div class="form-group full"><label>Módulo</label><input type="text" name="modulo" value="${esc(t.modulo)}" required /></div>
          <div class="form-group full"><label>Detalle técnico</label><textarea name="detalle" required>${esc(t.detalle)}</textarea></div>
        </div>`, fd => {
        const item = Object.fromEntries(fd.entries());
        if (idx !== null) state.tareas[idx] = item;
        else state.tareas.push(item);
        saveState('Tarea guardada correctamente.');
      });
    };

    root.querySelector('#btn-add-hito').addEventListener('click', () => openHitoModal());
    root.querySelector('#btn-add-task').addEventListener('click', () => openTaskModal());
    root.querySelectorAll('[data-edit-hito]').forEach(b => b.addEventListener('click', () => openHitoModal(Number(b.dataset.editHito))));
    root.querySelectorAll('[data-del-hito]').forEach(b => b.addEventListener('click', () => {
      if (confirm('¿Eliminar este hito?')) { state.hitos.splice(Number(b.dataset.delHito), 1); saveState('Hito eliminado.'); }
    }));
    root.querySelectorAll('[data-edit-task]').forEach(b => b.addEventListener('click', () => openTaskModal(Number(b.dataset.editTask))));
    root.querySelectorAll('[data-del-task]').forEach(b => b.addEventListener('click', () => {
      if (confirm('¿Eliminar esta tarea?')) { state.tareas.splice(Number(b.dataset.delTask), 1); saveState('Tarea eliminada.'); }
    }));
  }

  /* ========================================================================
     VIEW 3: PROBLEMÁTICA Y REQUERIMIENTOS
     ======================================================================== */
  function renderProblematica() {
    const prob = state.problematica;
    const root = document.getElementById('view-problematica');
    root.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">🧩 Contexto, Actores, Procesos y Necesidades Críticas</h2>
            <p class="card-desc">Fundamentación del problema coherente con app-incidentes-07 en AWS</p>
          </div>
          <button class="btn btn-secondary btn-sm" id="btn-edit-narrativa">✏️ Editar Narrativa</button>
        </div>
        <p style="font-size:0.9rem;color:var(--text-soft);margin-top:0">${esc(prob.contexto)}</p>
        <div class="grid-3 mt-1">
          <div class="kv-item">
            <div class="kv-label mb-1">Actores</div>
            <ul class="bullet-list">${(prob.actores || []).map(a => `<li>${esc(a)}</li>`).join('')}</ul>
          </div>
          <div class="kv-item">
            <div class="kv-label mb-1">Procesos Afectados</div>
            <ul class="bullet-list">${(prob.procesos_afectados || []).map(a => `<li>${esc(a)}</li>`).join('')}</ul>
          </div>
          <div class="kv-item">
            <div class="kv-label mb-1">Necesidades Críticas</div>
            <ul class="bullet-list">${(prob.necesidades_criticas || []).map(a => `<li>${esc(a)}</li>`).join('')}</ul>
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div><h2 class="card-title">✨ Características Clave (${(prob.caracteristicas_clave || []).length} · 3–5)</h2></div>
            <button class="btn btn-primary btn-xs" id="btn-add-car">+ Agregar</button>
          </div>
          ${(prob.caracteristicas_clave || []).map((c, i) => `
            <div class="kv-item mb-1">
              <div style="display:flex;justify-content:space-between;gap:0.5rem;">
                <strong>${esc(c.titulo)}</strong>
                <button class="btn btn-danger btn-xs" data-del-car="${i}">🗑</button>
              </div>
              <p style="font-size:0.83rem;margin:0.3rem 0;color:var(--text-soft)">${esc(c.descripcion)}</p>
              <div style="font-size:0.78rem;color:var(--info)"><strong>Vínculo al diseño:</strong> ${esc(c.vinculo_diseno)}</div>
            </div>`).join('')}
        </div>

        <div class="card">
          <div class="card-header">
            <div><h2 class="card-title">⛓️ Dependencias y Limitaciones</h2></div>
            <button class="btn btn-primary btn-xs" id="btn-add-dep">+ Agregar</button>
          </div>
          ${(prob.dependencias_limitaciones || []).map((d, i) => `
            <div class="kv-item mb-1">
              <div style="display:flex;justify-content:space-between;gap:0.5rem;">
                <span class="badge badge-warning">${esc(d.tipo)}</span>
                <button class="btn btn-danger btn-xs" data-del-dep="${i}">🗑</button>
              </div>
              <p style="font-size:0.83rem;margin:0.35rem 0;color:var(--text-soft)">${esc(d.descripcion)}</p>
              <div style="font-size:0.78rem;color:var(--warning)"><strong>Impacto arquitectura:</strong> ${esc(d.impacto_arquitectura)}</div>
            </div>`).join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div><h2 class="card-title">📌 Requerimientos Funcionales (${(prob.requerimientos_funcionales || []).length} · mín. 4)</h2></div>
          <button class="btn btn-primary btn-sm" id="btn-add-rf">+ Nuevo RF</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Título y Descripción</th><th>Prioridad</th><th>Control Asociado</th><th>Acciones</th></tr></thead>
            <tbody>
              ${(prob.requerimientos_funcionales || []).map((r, i) => `
                <tr>
                  <td><code>${esc(r.id)}</code></td>
                  <td><strong>${esc(r.titulo)}</strong><div class="text-muted" style="font-size:0.8rem">${esc(r.descripcion)}</div></td>
                  <td>${badgeForStatus(r.prioridad)}</td>
                  <td style="font-size:0.82rem">${esc(r.control_asociado)}</td>
                  <td class="actions-cell">
                    <button class="btn btn-secondary btn-xs" data-edit-rf="${i}">✏️</button>
                    <button class="btn btn-danger btn-xs" data-del-rf="${i}">🗑</button>
                  </td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div><h2 class="card-title">🔒 Requerimientos No Funcionales (${(prob.requerimientos_no_funcionales || []).length} · mín. 4)</h2></div>
          <button class="btn btn-primary btn-sm" id="btn-add-rnf">+ Nuevo RNF</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Categoría</th><th>Título y Descripción</th><th>Prioridad</th><th>Control Asociado</th><th>Acciones</th></tr></thead>
            <tbody>
              ${(prob.requerimientos_no_funcionales || []).map((r, i) => `
                <tr>
                  <td><code>${esc(r.id)}</code></td>
                  <td><span class="badge badge-info">${esc(r.categoria)}</span></td>
                  <td><strong>${esc(r.titulo)}</strong><div class="text-muted" style="font-size:0.8rem">${esc(r.descripcion)}</div></td>
                  <td>${badgeForStatus(r.prioridad)}</td>
                  <td style="font-size:0.82rem">${esc(r.control_asociado)}</td>
                  <td class="actions-cell">
                    <button class="btn btn-secondary btn-xs" data-edit-rnf="${i}">✏️</button>
                    <button class="btn btn-danger btn-xs" data-del-rnf="${i}">🗑</button>
                  </td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    root.querySelector('#btn-edit-narrativa').addEventListener('click', () => {
      openModal('Editar Contexto y Problemática', `
        <div class="form-group"><label>Contexto general</label><textarea name="contexto" required>${esc(prob.contexto)}</textarea></div>
        <div class="form-group"><label>Actores (uno por línea)</label><textarea name="actores" required>${esc((prob.actores || []).join('\n'))}</textarea></div>
        <div class="form-group"><label>Procesos afectados (uno por línea)</label><textarea name="procesos" required>${esc((prob.procesos_afectados || []).join('\n'))}</textarea></div>
        <div class="form-group"><label>Necesidades críticas (una por línea)</label><textarea name="necesidades" required>${esc((prob.necesidades_criticas || []).join('\n'))}</textarea></div>`, fd => {
        prob.contexto = fd.get('contexto').trim();
        prob.actores = fd.get('actores').split('\n').map(s => s.trim()).filter(Boolean);
        prob.procesos_afectados = fd.get('procesos').split('\n').map(s => s.trim()).filter(Boolean);
        prob.necesidades_criticas = fd.get('necesidades').split('\n').map(s => s.trim()).filter(Boolean);
        saveState('Narrativa de problemática actualizada.');
      });
    });

    root.querySelector('#btn-add-car').addEventListener('click', () => {
      openModal('Nueva Característica Clave', `
        <div class="form-group"><label>Título</label><input type="text" name="titulo" required /></div>
        <div class="form-group"><label>Descripción</label><textarea name="descripcion" required></textarea></div>
        <div class="form-group"><label>Vínculo al diseño</label><textarea name="vinculo_diseno" required></textarea></div>`, fd => {
        prob.caracteristicas_clave.push(Object.fromEntries(fd.entries()));
        saveState('Característica agregada.');
      });
    });
    root.querySelectorAll('[data-del-car]').forEach(b => b.addEventListener('click', () => {
      prob.caracteristicas_clave.splice(Number(b.dataset.delCar), 1); saveState('Característica eliminada.');
    }));

    root.querySelector('#btn-add-dep').addEventListener('click', () => {
      openModal('Nueva Dependencia / Limitación', `
        <div class="form-group"><label>Tipo</label><input type="text" name="tipo" placeholder="Ej. Limitación de plataforma" required /></div>
        <div class="form-group"><label>Descripción</label><textarea name="descripcion" required></textarea></div>
        <div class="form-group"><label>Impacto en arquitectura</label><textarea name="impacto_arquitectura" required></textarea></div>`, fd => {
        prob.dependencias_limitaciones.push(Object.fromEntries(fd.entries()));
        saveState('Dependencia/limitación agregada.');
      });
    });
    root.querySelectorAll('[data-del-dep]').forEach(b => b.addEventListener('click', () => {
      prob.dependencias_limitaciones.splice(Number(b.dataset.delDep), 1); saveState('Elemento eliminado.');
    }));

    const openRfModal = (idx = null) => {
      const r = idx !== null ? prob.requerimientos_funcionales[idx] : { id: `RF-0${prob.requerimientos_funcionales.length + 1}`, titulo: '', descripcion: '', prioridad: 'Alta', control_asociado: '' };
      openModal(idx !== null ? `Editar ${r.id}` : 'Nuevo Requerimiento Funcional', `
        <div class="form-grid">
          <div class="form-group"><label>ID</label><input type="text" name="id" value="${esc(r.id)}" required /></div>
          <div class="form-group"><label>Prioridad</label><select name="prioridad"><option ${r.prioridad==='Alta'?'selected':''}>Alta</option><option ${r.prioridad==='Media'?'selected':''}>Media</option><option ${r.prioridad==='Baja'?'selected':''}>Baja</option></select></div>
          <div class="form-group full"><label>Título</label><input type="text" name="titulo" value="${esc(r.titulo)}" required /></div>
          <div class="form-group full"><label>Descripción</label><textarea name="descripcion" required>${esc(r.descripcion)}</textarea></div>
          <div class="form-group full"><label>Control asociado</label><input type="text" name="control_asociado" value="${esc(r.control_asociado)}" required /></div>
        </div>`, fd => {
        const item = Object.fromEntries(fd.entries());
        if (idx !== null) prob.requerimientos_funcionales[idx] = item;
        else prob.requerimientos_funcionales.push(item);
        saveState('Requerimiento funcional guardado.');
      });
    };

    const openRnfModal = (idx = null) => {
      const r = idx !== null ? prob.requerimientos_no_funcionales[idx] : { id: `RNF-0${prob.requerimientos_no_funcionales.length + 1}`, categoria: 'Seguridad', titulo: '', descripcion: '', prioridad: 'Alta', control_asociado: '' };
      openModal(idx !== null ? `Editar ${r.id}` : 'Nuevo Requerimiento No Funcional', `
        <div class="form-grid">
          <div class="form-group"><label>ID</label><input type="text" name="id" value="${esc(r.id)}" required /></div>
          <div class="form-group"><label>Categoría</label><select name="categoria"><option ${r.categoria==='Seguridad'?'selected':''}>Seguridad</option><option ${r.categoria==='Disponibilidad'?'selected':''}>Disponibilidad</option><option ${r.categoria==='Rendimiento'?'selected':''}>Rendimiento</option></select></div>
          <div class="form-group"><label>Prioridad</label><select name="prioridad"><option ${r.prioridad==='Alta'?'selected':''}>Alta</option><option ${r.prioridad==='Media'?'selected':''}>Media</option><option ${r.prioridad==='Baja'?'selected':''}>Baja</option></select></div>
          <div class="form-group"><label>Control asociado</label><input type="text" name="control_asociado" value="${esc(r.control_asociado)}" required /></div>
          <div class="form-group full"><label>Título</label><input type="text" name="titulo" value="${esc(r.titulo)}" required /></div>
          <div class="form-group full"><label>Descripción</label><textarea name="descripcion" required>${esc(r.descripcion)}</textarea></div>
        </div>`, fd => {
        const item = Object.fromEntries(fd.entries());
        if (idx !== null) prob.requerimientos_no_funcionales[idx] = item;
        else prob.requerimientos_no_funcionales.push(item);
        saveState('Requerimiento no funcional guardado.');
      });
    };

    root.querySelector('#btn-add-rf').addEventListener('click', () => openRfModal());
    root.querySelector('#btn-add-rnf').addEventListener('click', () => openRnfModal());
    root.querySelectorAll('[data-edit-rf]').forEach(b => b.addEventListener('click', () => openRfModal(Number(b.dataset.editRf))));
    root.querySelectorAll('[data-del-rf]').forEach(b => b.addEventListener('click', () => { prob.requerimientos_funcionales.splice(Number(b.dataset.delRf), 1); saveState('RF eliminado.'); }));
    root.querySelectorAll('[data-edit-rnf]').forEach(b => b.addEventListener('click', () => openRnfModal(Number(b.dataset.editRnf))));
    root.querySelectorAll('[data-del-rnf]').forEach(b => b.addEventListener('click', () => { prob.requerimientos_no_funcionales.splice(Number(b.dataset.delRnf), 1); saveState('RNF eliminado.'); }));
  }

  /* ========================================================================
     VIEW 4: ANÁLISIS CLOUD Y MULTICLOUD
     ======================================================================== */
  function renderCloud() {
    const cloud = state.analisis_cloud;
    const provs = cloud.proveedores || [];
    const sel = cloud.seleccion || {};
    const root = document.getElementById('view-cloud');
    root.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">☁️ Tabla Comparativa de Proveedores Cloud (${provs.length} · mín. 2)</h2>
            <p class="card-desc">Servicios equivalentes, seguridad, disponibilidad, costos con calculadora oficial, beneficios, limitaciones y riesgos</p>
          </div>
          <button class="btn btn-primary btn-sm" id="btn-add-prov">+ Nuevo Proveedor</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Proveedor</th>
                <th>Servicios Equivalentes</th>
                <th>Seguridad & Disponibilidad</th>
                <th>Costo Mensual (USD) & Fuente</th>
                <th>Beneficios / Limitaciones / Riesgos</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              ${provs.map((pr, i) => `
                <tr>
                  <td><strong>${esc(pr.nombre)}</strong><div class="text-muted mt-1" style="font-size:0.76rem;line-height:1.35">${esc(pr.pertinencia || '')}</div></td>
                  <td style="font-size:0.82rem"><strong>Web:</strong> ${esc(pr.servicio_web)}<br/><strong>BD:</strong> ${esc(pr.servicio_bd)}</td>
                  <td style="font-size:0.82rem"><strong>Seg:</strong> ${esc(pr.seguridad)}<br/><strong>Disp:</strong> ${esc(pr.disponibilidad)}</td>
                  <td style="font-size:0.82rem"><strong style="font-size:1rem;color:var(--success)">USD ${esc(pr.costo_mensual_usd)}/mes</strong><div class="text-muted mt-1">${esc(pr.fuente_calculadora)}</div></td>
                  <td style="font-size:0.8rem">
                    <strong>+</strong> ${esc(pr.beneficios)}<br/>
                    <strong>−</strong> ${esc(pr.limitaciones)}<br/>
                    <strong>⚠</strong> ${esc(pr.riesgos)}
                  </td>
                  <td class="actions-cell">
                    <button class="btn btn-secondary btn-xs" data-edit-prov="${i}">✏️</button>
                    <button class="btn btn-danger btn-xs" data-del-prov="${i}">🗑</button>
                  </td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">🏆 Selección Justificada y Gobierno TI</h2>
            <p class="card-desc">Proveedor elegido: <strong>${esc(sel.proveedor_elegido)}</strong></p>
          </div>
          <button class="btn btn-secondary btn-sm" id="btn-edit-sel">✏️ Editar Selección</button>
        </div>
        <div class="grid-3">
          <div class="kv-item"><div class="kv-label mb-1">Alineación con RF / RNF</div><div style="font-size:0.84rem;color:var(--text-soft)">${esc(sel.justificacion_rf_rnf)}</div></div>
          <div class="kv-item"><div class="kv-label mb-1">Gobierno TI</div><div style="font-size:0.84rem;color:var(--text-soft)">${esc(sel.justificacion_gobierno_ti)}</div></div>
          <div class="kv-item"><div class="kv-label mb-1">Impacto en Arquitectura</div><div style="font-size:0.84rem;color:var(--text-soft)">${esc(sel.impacto_arquitectura)}</div></div>
        </div>
      </div>
    `;

    const openProvModal = (idx = null) => {
      const pr = idx !== null ? provs[idx] : { nombre: '', servicio_web: '', servicio_bd: '', seguridad: '', disponibilidad: '', costo_mensual_usd: '', fuente_calculadora: '', beneficios: '', limitaciones: '', riesgos: '', pertinencia: '' };
      openModal(idx !== null ? `Editar ${pr.nombre}` : 'Nuevo Proveedor Cloud', `
        <div class="form-grid">
          <div class="form-group"><label>Nombre proveedor</label><input type="text" name="nombre" value="${esc(pr.nombre)}" required /></div>
          <div class="form-group"><label>Costo mensual estimado (USD)</label><input type="text" name="costo_mensual_usd" value="${esc(pr.costo_mensual_usd)}" required /></div>
          <div class="form-group full"><label>Servicio Web equivalente</label><input type="text" name="servicio_web" value="${esc(pr.servicio_web)}" required /></div>
          <div class="form-group full"><label>Servicio BD equivalente</label><input type="text" name="servicio_bd" value="${esc(pr.servicio_bd)}" required /></div>
          <div class="form-group full"><label>Fuente (calculadora oficial)</label><input type="text" name="fuente_calculadora" value="${esc(pr.fuente_calculadora)}" required /></div>
          <div class="form-group"><label>Seguridad</label><textarea name="seguridad" required>${esc(pr.seguridad)}</textarea></div>
          <div class="form-group"><label>Disponibilidad</label><textarea name="disponibilidad" required>${esc(pr.disponibilidad)}</textarea></div>
          <div class="form-group"><label>Beneficios</label><textarea name="beneficios" required>${esc(pr.beneficios)}</textarea></div>
          <div class="form-group"><label>Limitaciones</label><textarea name="limitaciones" required>${esc(pr.limitaciones)}</textarea></div>
          <div class="form-group"><label>Riesgos</label><textarea name="riesgos" required>${esc(pr.riesgos)}</textarea></div>
          <div class="form-group"><label>Pertinencia</label><textarea name="pertinencia" required>${esc(pr.pertinencia)}</textarea></div>
        </div>`, fd => {
        const item = Object.fromEntries(fd.entries());
        if (idx !== null) provs[idx] = item;
        else provs.push(item);
        saveState('Proveedor cloud guardado.');
      });
    };

    root.querySelector('#btn-add-prov').addEventListener('click', () => openProvModal());
    root.querySelectorAll('[data-edit-prov]').forEach(b => b.addEventListener('click', () => openProvModal(Number(b.dataset.editProv))));
    root.querySelectorAll('[data-del-prov]').forEach(b => b.addEventListener('click', () => { provs.splice(Number(b.dataset.delProv), 1); saveState('Proveedor eliminado.'); }));
    root.querySelector('#btn-edit-sel').addEventListener('click', () => {
      openModal('Editar Selección Cloud', `
        <div class="form-group"><label>Proveedor seleccionado</label><input type="text" name="proveedor_elegido" value="${esc(sel.proveedor_elegido)}" required /></div>
        <div class="form-group"><label>Justificación contra RF / RNF</label><textarea name="justificacion_rf_rnf" required>${esc(sel.justificacion_rf_rnf)}</textarea></div>
        <div class="form-group"><label>Alineación con Gobierno TI</label><textarea name="justificacion_gobierno_ti" required>${esc(sel.justificacion_gobierno_ti)}</textarea></div>
        <div class="form-group"><label>Impacto en arquitectura</label><textarea name="impacto_arquitectura" required>${esc(sel.impacto_arquitectura)}</textarea></div>`, fd => {
        cloud.seleccion = Object.fromEntries(fd.entries());
        saveState('Selección cloud actualizada.');
      });
    });
  }

  /* ========================================================================
     VIEW 5: CONTROLES NIST
     ======================================================================== */
  function renderNist() {
    const nist = state.nist;
    const root = document.getElementById('view-nist');
    root.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">🛡️ Controles NIST SP 800-53 Rev. 5 (${(nist.controles || []).length} · mín. 3)</h2>
            <p class="card-desc">Actualiza el estado de cada control a medida que completes el endurecimiento en AWS</p>
          </div>
          <button class="btn btn-primary btn-sm" id="btn-add-nist">+ Nuevo Control</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Código</th><th>Control y Riesgo Mitigado</th><th>Punto de Aplicación</th><th>Capa</th><th>RF/RNF</th><th>Estado</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              ${(nist.controles || []).map((c, i) => `
                <tr>
                  <td><code>${esc(c.codigo)}</code></td>
                  <td><strong>${esc(c.nombre)}</strong><div class="text-muted" style="font-size:0.79rem">${esc(c.riesgo_mitigado)}</div><div style="font-size:0.77rem;color:var(--info);margin-top:0.2rem"><strong>Impacto:</strong> ${esc(c.impacto)}</div></td>
                  <td style="font-size:0.82rem">${esc(c.punto_aplicacion)}</td>
                  <td><span class="badge badge-purple">${esc(c.capa)}</span></td>
                  <td><code>${esc(c.requerimiento_asociado)}</code></td>
                  <td>
                    <select class="inline-nist-status" data-idx="${i}" style="min-width:130px;padding:0.3rem 0.5rem;font-size:0.78rem">
                      <option value="pendiente" ${c.estado === 'pendiente' ? 'selected' : ''}>Pendiente</option>
                      <option value="en_progreso" ${c.estado === 'en_progreso' ? 'selected' : ''}>En progreso</option>
                      <option value="implementado" ${c.estado === 'implementado' ? 'selected' : ''}>Implementado</option>
                    </select>
                  </td>
                  <td class="actions-cell">
                    <button class="btn btn-secondary btn-xs" data-edit-nist="${i}">✏️</button>
                    <button class="btn btn-danger btn-xs" data-del-nist="${i}">🗑</button>
                  </td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header"><div><h2 class="card-title">🔑 Componentes con Control de Acceso</h2></div></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Componente</th><th>Mecanismo</th><th>Rol Protector</th></tr></thead>
              <tbody>
                ${(nist.componentes_acceso || []).map(x => `
                  <tr>
                    <td><strong>${esc(x.componente)}</strong><br/><span class="badge badge-muted">${esc(x.capa)}</span></td>
                    <td style="font-size:0.8rem">${esc(x.mecanismo)}</td>
                    <td style="font-size:0.8rem">${esc(x.rol_protector)}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div><h2 class="card-title">🧱 Integración por Capas (Defensa en Profundidad)</h2></div></div>
          ${(nist.integracion_capas || []).map(l => `
            <div class="kv-item mb-1">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong>${esc(l.capa)}</strong>
                <code>${esc(l.controles)}</code>
              </div>
              <p style="font-size:0.83rem;color:var(--text-soft);margin:0.35rem 0 0">${esc(l.rol_tecnico)}</p>
            </div>`).join('')}
        </div>
      </div>
    `;

    root.querySelectorAll('.inline-nist-status').forEach(sel => {
      sel.addEventListener('change', e => {
        const idx = Number(e.target.dataset.idx);
        nist.controles[idx].estado = e.target.value;
        saveState(`Control ${nist.controles[idx].codigo} actualizado.`);
      });
    });

    const openNistModal = (idx = null) => {
      const c = idx !== null ? nist.controles[idx] : { codigo: '', nombre: '', riesgo_mitigado: '', punto_aplicacion: '', capa: 'Identidad', requerimiento_asociado: '', impacto: '', estado: 'pendiente' };
      openModal(idx !== null ? `Editar Control ${c.codigo}` : 'Nuevo Control NIST', `
        <div class="form-grid">
          <div class="form-group"><label>Código NIST</label><input type="text" name="codigo" value="${esc(c.codigo)}" placeholder="Ej. AC-6" required /></div>
          <div class="form-group"><label>Capa</label><select name="capa"><option ${c.capa==='Identidad'?'selected':''}>Identidad</option><option ${c.capa==='Red'?'selected':''}>Red</option><option ${c.capa==='Aplicación'?'selected':''}>Aplicación</option><option ${c.capa==='Proveedor'?'selected':''}>Proveedor</option><option ${c.capa==='Cloud / SO'?'selected':''}>Cloud / SO</option></select></div>
          <div class="form-group full"><label>Nombre del control</label><input type="text" name="nombre" value="${esc(c.nombre)}" required /></div>
          <div class="form-group"><label>RF/RNF asociado</label><input type="text" name="requerimiento_asociado" value="${esc(c.requerimiento_asociado)}" required /></div>
          <div class="form-group"><label>Estado</label><select name="estado"><option value="pendiente" ${c.estado==='pendiente'?'selected':''}>Pendiente</option><option value="en_progreso" ${c.estado==='en_progreso'?'selected':''}>En progreso</option><option value="implementado" ${c.estado==='implementado'?'selected':''}>Implementado</option></select></div>
          <div class="form-group full"><label>Riesgo mitigado</label><textarea name="riesgo_mitigado" required>${esc(c.riesgo_mitigado)}</textarea></div>
          <div class="form-group full"><label>Punto de aplicación</label><textarea name="punto_aplicacion" required>${esc(c.punto_aplicacion)}</textarea></div>
          <div class="form-group full"><label>Impacto protector</label><textarea name="impacto" required>${esc(c.impacto)}</textarea></div>
        </div>`, fd => {
        const item = Object.fromEntries(fd.entries());
        if (idx !== null) nist.controles[idx] = item;
        else nist.controles.push(item);
        saveState('Control NIST guardado.');
      });
    };

    root.querySelector('#btn-add-nist').addEventListener('click', () => openNistModal());
    root.querySelectorAll('[data-edit-nist]').forEach(b => b.addEventListener('click', () => openNistModal(Number(b.dataset.editNist))));
    root.querySelectorAll('[data-del-nist]').forEach(b => b.addEventListener('click', () => { nist.controles.splice(Number(b.dataset.delNist), 1); saveState('Control eliminado.'); }));
  }

  /* ========================================================================
     VIEW 6: BITÁCORA E IMPLEMENTACIÓN
     ======================================================================== */
  function renderBitacora() {
    const impl = state.implementacion;
    const bit = state.bitacora || [];
    const root = document.getElementById('view-bitacora');
    root.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header"><div><h2 class="card-title">🧱 Reglas Mínimas de Security Groups</h2></div></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Security Group</th><th>Entrada</th><th>Origen</th><th>Propósito</th></tr></thead>
              <tbody>
                ${(impl.security_groups || []).map(sg => `
                  <tr>
                    <td><code>${esc(sg.grupo)}</code></td>
                    <td><code>${esc(sg.puerto)}</code></td>
                    <td style="font-size:0.8rem">${esc(sg.origen)}</td>
                    <td style="font-size:0.8rem">${esc(sg.proposito)}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div><h2 class="card-title">🔐 Endurecimiento SO (Unidad 2) y Disponibilidad</h2></div></div>
          <div class="kv-item mb-1"><div class="kv-label">Identidades y Sudoers</div><div style="font-size:0.82rem;color:var(--text-soft)">${esc(impl.endurecimiento.identidades)}</div></div>
          <div class="kv-item mb-1"><div class="kv-label">SSH ED25519 + MFA TOTP</div><div style="font-size:0.82rem;color:var(--text-soft)">${esc(impl.endurecimiento.ssh_mfa)}</div></div>
          <div class="kv-item mb-1"><div class="kv-label">Cifrado LUKS + Auditoría auditd + UFW</div><div style="font-size:0.82rem;color:var(--text-soft)">${esc(impl.endurecimiento.cifrado_luks)} ${esc(impl.endurecimiento.auditoria)}</div></div>
          <div class="kv-item"><div class="kv-label">Respaldo cron, Restauración y Snapshots EBS</div><div style="font-size:0.82rem;color:var(--text-soft)">${esc(impl.disponibilidad.respaldo_cron)} ${esc(impl.disponibilidad.snapshots)}</div></div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">📓 Bitácora de Implementación y Evidencias (${bit.length} registros)</h2>
            <p class="card-desc">Registra cada configuración con fecha, comando/archivo, justificación y captura (sin secretos ni QR)</p>
          </div>
          <button class="btn btn-primary btn-sm" id="btn-add-bit">+ Nueva Entrada</button>
        </div>
        <div class="timeline">
          ${bit.map((b, i) => `
            <div class="timeline-item">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.75rem;flex-wrap:wrap;">
                <div>
                  <span class="badge badge-info">${esc(b.id)}</span>
                  <span class="badge badge-muted">📅 ${esc(b.fecha)}</span>
                  ${badgeForStatus(b.rol)}
                  <strong style="margin-left:0.35rem">${esc(b.titulo)}</strong>
                </div>
                <div class="actions-cell">
                  <button class="btn btn-secondary btn-xs" data-edit-bit="${i}">✏️</button>
                  <button class="btn btn-danger btn-xs" data-del-bit="${i}">🗑</button>
                </div>
              </div>
              <div style="font-size:0.8rem;margin:0.45rem 0;"><strong>Comando / Archivo:</strong> <code>${esc(b.comando_o_archivo)}</code></div>
              <p style="font-size:0.84rem;color:var(--text-soft);margin:0.3rem 0">${esc(b.descripcion)}</p>
              <p style="font-size:0.81rem;color:var(--text-muted);margin:0.25rem 0"><strong>Justificación:</strong> ${esc(b.justificacion)}</p>
              <div class="kv-item mt-1" style="background:var(--bg-card)">
                <div class="kv-label">Evidencia: ${esc(b.evidencia_titulo)} · Ref: ${esc(b.evidencia_ref)}</div>
                <div style="font-size:0.81rem;color:var(--text-soft)">${esc(b.evidencia_descripcion)}</div>
                ${b.evidencia_imagen ? `<img src="${b.evidencia_imagen}" alt="${esc(b.evidencia_titulo)}" class="evidence-thumb" />` : ''}
              </div>
            </div>`).join('')}
        </div>
      </div>
    `;

    const openBitModal = (idx = null) => {
      const b = idx !== null ? bit[idx] : {
        id: `BIT-${String(bit.length + 1).padStart(2, '0')}`,
        fecha: new Date().toISOString().slice(0, 10),
        responsable: state.proyecto.estudiante,
        rol: 'administracion',
        titulo: '',
        comando_o_archivo: '',
        descripcion: '',
        justificacion: '',
        evidencia_titulo: '',
        evidencia_descripcion: '',
        evidencia_ref: '',
        evidencia_imagen: ''
      };
      openModal(idx !== null ? `Editar ${b.id}` : 'Nueva Entrada de Bitácora', `
        <div class="form-grid">
          <div class="form-group"><label>ID</label><input type="text" name="id" value="${esc(b.id)}" required /></div>
          <div class="form-group"><label>Fecha</label><input type="date" name="fecha" value="${esc(b.fecha)}" required /></div>
          <div class="form-group"><label>Responsable</label><input type="text" name="responsable" value="${esc(b.responsable)}" required /></div>
          <div class="form-group"><label>Rol</label><select name="rol"><option value="administracion" ${b.rol==='administracion'?'selected':''}>Administración</option><option value="desarrollo" ${b.rol==='desarrollo'?'selected':''}>Desarrollo</option><option value="auditoria" ${b.rol==='auditoria'?'selected':''}>Auditoría</option></select></div>
          <div class="form-group full"><label>Título de la configuración</label><input type="text" name="titulo" value="${esc(b.titulo)}" required /></div>
          <div class="form-group full"><label>Comando o archivo aplicado</label><input type="text" name="comando_o_archivo" value="${esc(b.comando_o_archivo)}" required /></div>
          <div class="form-group full"><label>Descripción</label><textarea name="descripcion" required>${esc(b.descripcion)}</textarea></div>
          <div class="form-group full"><label>Justificación breve</label><textarea name="justificacion" required>${esc(b.justificacion)}</textarea></div>
          <div class="form-group"><label>Título de evidencia</label><input type="text" name="evidencia_titulo" value="${esc(b.evidencia_titulo)}" required /></div>
          <div class="form-group"><label>Referencia (Tarea / Control NIST)</label><input type="text" name="evidencia_ref" value="${esc(b.evidencia_ref)}" required /></div>
          <div class="form-group full"><label>Descripción de evidencia</label><textarea name="evidencia_descripcion" required>${esc(b.evidencia_descripcion)}</textarea></div>
          <div class="form-group full"><label>Captura de pantalla (opcional — sin llaves privadas, secretos MFA ni QR)</label><input type="file" name="evidencia_file" accept="image/*" /></div>
        </div>`, async (fd, formEl) => {
        const fileInput = formEl.querySelector('input[name="evidencia_file"]');
        let img = b.evidencia_imagen || '';
        if (fileInput && fileInput.files && fileInput.files[0]) {
          img = await readImageFileAsDataURL(fileInput.files[0]);
        }
        const item = {
          id: fd.get('id'), fecha: fd.get('fecha'), responsable: fd.get('responsable'), rol: fd.get('rol'),
          titulo: fd.get('titulo'), comando_o_archivo: fd.get('comando_o_archivo'),
          descripcion: fd.get('descripcion'), justificacion: fd.get('justificacion'),
          evidencia_titulo: fd.get('evidencia_titulo'), evidencia_descripcion: fd.get('evidencia_descripcion'),
          evidencia_ref: fd.get('evidencia_ref'), evidencia_imagen: img
        };
        if (idx !== null) bit[idx] = item;
        else bit.push(item);
        saveState('Entrada de bitácora guardada.');
      });
    };

    root.querySelector('#btn-add-bit').addEventListener('click', () => openBitModal());
    root.querySelectorAll('[data-edit-bit]').forEach(b => b.addEventListener('click', () => openBitModal(Number(b.dataset.editBit))));
    root.querySelectorAll('[data-del-bit]').forEach(b => b.addEventListener('click', () => { bit.splice(Number(b.dataset.delBit), 1); saveState('Entrada eliminada.'); }));
  }

  /* ========================================================================
     VIEW 7: VALIDACIÓN Y CIERRE
     ======================================================================== */
  function renderValidacion() {
    const val = state.validacion;
    const cia = val.analisis_cia || {};
    const root = document.getElementById('view-validacion');
    root.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">🧪 Pruebas Técnicas de Validación (P1–P4 Obligatorias · P5–P8 Endurecimiento)</h2>
            <p class="card-desc">Actualiza resultado obtenido, estado e imagen de evidencia al ejecutar las pruebas en AWS</p>
          </div>
          <button class="btn btn-primary btn-sm" id="btn-add-prueba">+ Nueva Prueba</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Prueba y Comando</th><th>Esperado vs. Obtenido</th><th>NIST</th><th>Estado</th><th>Acciones</th></tr></thead>
            <tbody>
              ${(val.pruebas || []).map((pr, i) => `
                <tr>
                  <td><code>${esc(pr.id)}</code>${pr.obligatoria ? '<br/><span class="badge badge-danger" style="font-size:0.65rem">Oblig.</span>' : ''}</td>
                  <td style="font-size:0.82rem">
                    <strong>${esc(pr.nombre)}</strong><br/>
                    <span class="text-muted">${esc(pr.objetivo)}</span><br/>
                    <code style="display:inline-block;margin-top:0.25rem;word-break:break-all">${esc(pr.comando)}</code>
                  </td>
                  <td style="font-size:0.8rem">
                    <strong>Esp:</strong> ${esc(pr.resultado_esperado)}<br/>
                    <strong>Obt:</strong> ${esc(pr.resultado_obtenido)}
                    ${pr.evidencia_imagen ? `<img src="${pr.evidencia_imagen}" alt="Evidencia ${esc(pr.id)}" class="evidence-thumb" />` : ''}
                  </td>
                  <td><code>${esc(pr.control_nist)}</code></td>
                  <td>
                    <select class="inline-test-status" data-idx="${i}" style="min-width:118px;padding:0.3rem 0.45rem;font-size:0.78rem">
                      <option value="pendiente" ${pr.estado==='pendiente'?'selected':''}>Pendiente</option>
                      <option value="aprobada" ${pr.estado==='aprobada'?'selected':''}>Aprobada</option>
                      <option value="fallida" ${pr.estado==='fallida'?'selected':''}>Fallida</option>
                    </select>
                  </td>
                  <td class="actions-cell">
                    <button class="btn btn-secondary btn-xs" data-edit-prueba="${i}">✏️</button>
                    <button class="btn btn-danger btn-xs" data-del-prueba="${i}">🗑</button>
                  </td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div><h2 class="card-title">🔎 Hallazgos Técnicos y Contraste con RF/RNF y NIST</h2></div>
          <button class="btn btn-primary btn-sm" id="btn-add-hal">+ Nuevo Hallazgo</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>ID / Tipo</th><th>Hallazgo y Descripción</th><th>RF/RNF & NIST</th><th>Riesgo e Impacto / Corrección</th><th>Acciones</th></tr></thead>
            <tbody>
              ${(val.hallazgos || []).map((h, i) => `
                <tr>
                  <td><code>${esc(h.id)}</code><br/>${badgeForStatus(h.tipo)}</td>
                  <td style="font-size:0.82rem"><strong>${esc(h.titulo)}</strong><div class="text-muted">${esc(h.descripcion)}</div></td>
                  <td style="font-size:0.8rem"><code>${esc(h.rf_rnf)}</code><br/><code>${esc(h.control_nist)}</code></td>
                  <td style="font-size:0.8rem"><strong>Impacto:</strong> ${esc(h.riesgo_impacto)}<br/><strong>Acción:</strong> ${esc(h.accion_correctiva)}</td>
                  <td class="actions-cell">
                    <button class="btn btn-secondary btn-xs" data-edit-hal="${i}">✏️</button>
                    <button class="btn btn-danger btn-xs" data-del-hal="${i}">🗑</button>
                  </td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div><h2 class="card-title">🔺 Análisis CIA (Confidencialidad, Integridad y Disponibilidad)</h2></div>
          <button class="btn btn-secondary btn-sm" id="btn-edit-cia">✏️ Editar CIA</button>
        </div>
        <div class="grid-3">
          ${['confidencialidad', 'integridad', 'disponibilidad'].map(k => {
            const c = cia[k] || {};
            return `
              <div class="kv-item">
                <div class="kv-label mb-1" style="color:var(--info)">${k.toUpperCase()}</div>
                <p style="font-size:0.81rem;margin:0 0 0.4rem"><strong>Controles:</strong> ${esc(c.controles)}</p>
                <p style="font-size:0.8rem;margin:0 0 0.4rem;color:var(--text-muted)"><strong>Verificación:</strong> ${esc(c.verificacion)}</p>
                <p style="font-size:0.81rem;margin:0;color:var(--text-soft)"><strong>Impacto operativo:</strong> ${esc(c.impacto_operativo)}</p>
              </div>`;
          }).join('')}
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div><h2 class="card-title">⚠️ Riesgos Residuales (${(val.riesgos_residuales || []).length} · mín. 3)</h2></div>
            <button class="btn btn-primary btn-xs" id="btn-add-rr">+ Agregar</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>ID</th><th>Riesgo e Impacto en Continuidad</th><th>Nivel</th><th></th></tr></thead>
              <tbody>
                ${(val.riesgos_residuales || []).map((r, i) => `
                  <tr>
                    <td><code>${esc(r.id)}</code></td>
                    <td style="font-size:0.81rem"><strong>${esc(r.riesgo)}</strong><div class="text-muted">${esc(r.impacto_continuidad)}</div><div style="color:var(--success);font-size:0.77rem"><strong>Mitigación:</strong> ${esc(r.mitigacion)}</div></td>
                    <td>${badgeForStatus(r.nivel)}</td>
                    <td class="actions-cell"><button class="btn btn-danger btn-xs" data-del-rr="${i}">🗑</button></td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div><h2 class="card-title">🚀 Acciones de Mejora (${(val.acciones_mejora || []).length} · mín. 3)</h2></div>
            <button class="btn btn-primary btn-xs" id="btn-add-am">+ Agregar</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>ID</th><th>Acción, Control NIST e Impacto</th><th>Prior.</th><th></th></tr></thead>
              <tbody>
                ${(val.acciones_mejora || []).map((a, i) => `
                  <tr>
                    <td><code>${esc(a.id)}</code></td>
                    <td style="font-size:0.81rem"><strong>${esc(a.accion)}</strong><br/><code>${esc(a.control_nist)}</code> · <span class="text-muted">${esc(a.gobierno_ti)}</span><div style="color:var(--info);font-size:0.77rem">${esc(a.evidencia_impacto)}</div></td>
                    <td>${badgeForStatus(a.prioridad)}</td>
                    <td class="actions-cell"><button class="btn btn-danger btn-xs" data-del-am="${i}">🗑</button></td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><div><h2 class="card-title">🏛️ Coherencia con Gobierno TI (5 Pilares)</h2></div></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Pilar</th><th>Alineación en el Proyecto</th><th>Evidencia / Control</th></tr></thead>
            <tbody>
              ${(val.gobierno_ti || []).map(g => `
                <tr>
                  <td><strong>${esc(g.pilar)}</strong></td>
                  <td style="font-size:0.83rem">${esc(g.alineacion)}</td>
                  <td><code>${esc(g.evidencia_control)}</code></td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    root.querySelectorAll('.inline-test-status').forEach(sel => {
      sel.addEventListener('change', e => {
        const idx = Number(e.target.dataset.idx);
        val.pruebas[idx].estado = e.target.value;
        saveState(`Prueba ${val.pruebas[idx].id} marcada como ${e.target.value}.`);
      });
    });

    const openPruebaModal = (idx = null) => {
      const pr = idx !== null ? val.pruebas[idx] : {
        id: `P${val.pruebas.length + 1}`, obligatoria: false, nombre: '', objetivo: '', comando: '',
        resultado_esperado: '', resultado_obtenido: '', estado: 'pendiente', interpretacion: '',
        control_nist: '', evidencia_ref: '', evidencia_imagen: ''
      };
      openModal(idx !== null ? `Editar Prueba ${pr.id}` : 'Nueva Prueba Técnica', `
        <div class="form-grid">
          <div class="form-group"><label>ID</label><input type="text" name="id" value="${esc(pr.id)}" required /></div>
          <div class="form-group"><label>Estado</label><select name="estado"><option value="pendiente" ${pr.estado==='pendiente'?'selected':''}>Pendiente</option><option value="aprobada" ${pr.estado==='aprobada'?'selected':''}>Aprobada</option><option value="fallida" ${pr.estado==='fallida'?'selected':''}>Fallida</option></select></div>
          <div class="form-group full"><label>Nombre</label><input type="text" name="nombre" value="${esc(pr.nombre)}" required /></div>
          <div class="form-group full"><label>Objetivo</label><textarea name="objetivo" required>${esc(pr.objetivo)}</textarea></div>
          <div class="form-group full"><label>Comando ejecutado</label><input type="text" name="comando" value="${esc(pr.comando)}" required /></div>
          <div class="form-group"><label>Resultado esperado</label><textarea name="resultado_esperado" required>${esc(pr.resultado_esperado)}</textarea></div>
          <div class="form-group"><label>Resultado obtenido</label><textarea name="resultado_obtenido" required>${esc(pr.resultado_obtenido)}</textarea></div>
          <div class="form-group"><label>Control NIST asociado</label><input type="text" name="control_nist" value="${esc(pr.control_nist)}" required /></div>
          <div class="form-group"><label>Referencia evidencia</label><input type="text" name="evidencia_ref" value="${esc(pr.evidencia_ref)}" required /></div>
          <div class="form-group full"><label>Interpretación técnica</label><textarea name="interpretacion" required>${esc(pr.interpretacion)}</textarea></div>
          <div class="form-group full"><label>Captura de pantalla (opcional — sin secretos ni QR)</label><input type="file" name="evidencia_file" accept="image/*" /></div>
        </div>`, async (fd, formEl) => {
        const fileInput = formEl.querySelector('input[name="evidencia_file"]');
        let img = pr.evidencia_imagen || '';
        if (fileInput && fileInput.files && fileInput.files[0]) {
          img = await readImageFileAsDataURL(fileInput.files[0]);
        }
        const item = {
          id: fd.get('id'), obligatoria: pr.obligatoria, nombre: fd.get('nombre'), objetivo: fd.get('objetivo'),
          comando: fd.get('comando'), resultado_esperado: fd.get('resultado_esperado'),
          resultado_obtenido: fd.get('resultado_obtenido'), estado: fd.get('estado'),
          interpretacion: fd.get('interpretacion'), control_nist: fd.get('control_nist'),
          evidencia_ref: fd.get('evidencia_ref'), evidencia_imagen: img
        };
        if (idx !== null) val.pruebas[idx] = item;
        else val.pruebas.push(item);
        saveState(`Prueba ${item.id} guardada.`);
      });
    };

    const openHalModal = (idx = null) => {
      const h = idx !== null ? val.hallazgos[idx] : { id: `HAL-0${val.hallazgos.length + 1}`, tipo: 'comportamiento_esperado', titulo: '', descripcion: '', rf_rnf: '', control_nist: '', riesgo_impacto: '', accion_correctiva: '' };
      openModal(idx !== null ? `Editar ${h.id}` : 'Nuevo Hallazgo', `
        <div class="form-grid">
          <div class="form-group"><label>ID</label><input type="text" name="id" value="${esc(h.id)}" required /></div>
          <div class="form-group"><label>Clasificación</label><select name="tipo"><option value="falla" ${h.tipo==='falla'?'selected':''}>Falla</option><option value="desviacion" ${h.tipo==='desviacion'?'selected':''}>Desviación</option><option value="comportamiento_esperado" ${h.tipo==='comportamiento_esperado'?'selected':''}>Comportamiento esperado</option><option value="riesgo" ${h.tipo==='riesgo'?'selected':''}>Riesgo</option></select></div>
          <div class="form-group full"><label>Título</label><input type="text" name="titulo" value="${esc(h.titulo)}" required /></div>
          <div class="form-group full"><label>Descripción</label><textarea name="descripcion" required>${esc(h.descripcion)}</textarea></div>
          <div class="form-group"><label>RF / RNF</label><input type="text" name="rf_rnf" value="${esc(h.rf_rnf)}" required /></div>
          <div class="form-group"><label>Control NIST</label><input type="text" name="control_nist" value="${esc(h.control_nist)}" required /></div>
          <div class="form-group full"><label>Riesgo e impacto</label><textarea name="riesgo_impacto" required>${esc(h.riesgo_impacto)}</textarea></div>
          <div class="form-group full"><label>Acción correctiva / mejora</label><textarea name="accion_correctiva" required>${esc(h.accion_correctiva)}</textarea></div>
        </div>`, fd => {
        const item = Object.fromEntries(fd.entries());
        if (idx !== null) val.hallazgos[idx] = item;
        else val.hallazgos.push(item);
        saveState('Hallazgo guardado.');
      });
    };

    root.querySelector('#btn-add-prueba').addEventListener('click', () => openPruebaModal());
    root.querySelectorAll('[data-edit-prueba]').forEach(b => b.addEventListener('click', () => openPruebaModal(Number(b.dataset.editPrueba))));
    root.querySelectorAll('[data-del-prueba]').forEach(b => b.addEventListener('click', () => { val.pruebas.splice(Number(b.dataset.delPrueba), 1); saveState('Prueba eliminada.'); }));

    root.querySelector('#btn-add-hal').addEventListener('click', () => openHalModal());
    root.querySelectorAll('[data-edit-hal]').forEach(b => b.addEventListener('click', () => openHalModal(Number(b.dataset.editHal))));
    root.querySelectorAll('[data-del-hal]').forEach(b => b.addEventListener('click', () => { val.hallazgos.splice(Number(b.dataset.delHal), 1); saveState('Hallazgo eliminado.'); }));

    root.querySelector('#btn-edit-cia').addEventListener('click', () => {
      openModal('Editar Análisis CIA', `
        <div class="form-group"><label>Confidencialidad — Controles</label><textarea name="c_ctrl" required>${esc(cia.confidencialidad?.controles)}</textarea></div>
        <div class="form-group"><label>Confidencialidad — Impacto operativo</label><textarea name="c_imp" required>${esc(cia.confidencialidad?.impacto_operativo)}</textarea></div>
        <div class="form-group"><label>Integridad — Controles</label><textarea name="i_ctrl" required>${esc(cia.integridad?.controles)}</textarea></div>
        <div class="form-group"><label>Integridad — Impacto operativo</label><textarea name="i_imp" required>${esc(cia.integridad?.impacto_operativo)}</textarea></div>
        <div class="form-group"><label>Disponibilidad — Controles</label><textarea name="d_ctrl" required>${esc(cia.disponibilidad?.controles)}</textarea></div>
        <div class="form-group"><label>Disponibilidad — Impacto operativo</label><textarea name="d_imp" required>${esc(cia.disponibilidad?.impacto_operativo)}</textarea></div>`, fd => {
        cia.confidencialidad.controles = fd.get('c_ctrl'); cia.confidencialidad.impacto_operativo = fd.get('c_imp');
        cia.integridad.controles = fd.get('i_ctrl'); cia.integridad.impacto_operativo = fd.get('i_imp');
        cia.disponibilidad.controles = fd.get('d_ctrl'); cia.disponibilidad.impacto_operativo = fd.get('d_imp');
        saveState('Análisis CIA actualizado.');
      });
    });

    root.querySelector('#btn-add-rr').addEventListener('click', () => {
      openModal('Nuevo Riesgo Residual', `
        <div class="form-grid">
          <div class="form-group"><label>ID</label><input type="text" name="id" value="RR-0${val.riesgos_residuales.length + 1}" required /></div>
          <div class="form-group"><label>Nivel</label><select name="nivel"><option>Alto</option><option selected>Medio</option><option>Bajo</option></select></div>
          <div class="form-group full"><label>Riesgo</label><input type="text" name="riesgo" required /></div>
          <div class="form-group full"><label>Impacto en continuidad</label><textarea name="impacto_continuidad" required></textarea></div>
          <div class="form-group full"><label>Mitigación</label><textarea name="mitigacion" required></textarea></div>
        </div>`, fd => { val.riesgos_residuales.push(Object.fromEntries(fd.entries())); saveState('Riesgo residual agregado.'); });
    });
    root.querySelectorAll('[data-del-rr]').forEach(b => b.addEventListener('click', () => { val.riesgos_residuales.splice(Number(b.dataset.delRr), 1); saveState('Riesgo eliminado.'); }));

    root.querySelector('#btn-add-am').addEventListener('click', () => {
      openModal('Nueva Acción de Mejora', `
        <div class="form-grid">
          <div class="form-group"><label>ID</label><input type="text" name="id" value="AM-0${val.acciones_mejora.length + 1}" required /></div>
          <div class="form-group"><label>Prioridad</label><select name="prioridad"><option>Alta</option><option selected>Media</option><option>Baja</option></select></div>
          <div class="form-group full"><label>Acción de mejora</label><textarea name="accion" required></textarea></div>
          <div class="form-group"><label>Control NIST</label><input type="text" name="control_nist" required /></div>
          <div class="form-group"><label>Gobierno TI</label><input type="text" name="gobierno_ti" required /></div>
          <div class="form-group full"><label>Evidencia de impacto</label><textarea name="evidencia_impacto" required></textarea></div>
        </div>`, fd => { val.acciones_mejora.push(Object.fromEntries(fd.entries())); saveState('Acción de mejora agregada.'); });
    });
    root.querySelectorAll('[data-del-am]').forEach(b => b.addEventListener('click', () => { val.acciones_mejora.splice(Number(b.dataset.delAm), 1); saveState('Acción de mejora eliminada.'); }));
  }

  /* ========================================================================
     VIEW 8: DOCUMENTO PDF (VISTA PREVIA DINÁMICA SECCIONES 0 A 7)
     ======================================================================== */
  function renderDocumento() {
    const p = state.proyecto;
    const m = computeMetrics(state);
    const nowStr = new Date().toLocaleString('es-CL');
    const root = document.getElementById('view-documento');

    root.innerHTML = `
      <div class="card no-print">
        <div class="card-header" style="margin-bottom:0">
          <div>
            <h2 class="card-title">📄 Generador Dinámico de Informe Técnico (Secciones 0 a 7)</h2>
            <p class="card-desc">Construido 100 % desde el estado activo del JSON/navegador. Modifica cualquier dato y regenera el PDF al instante.</p>
          </div>
          <div class="topbar-actions">
            <button class="btn btn-secondary btn-sm" id="btn-print-doc">🖨️ Imprimir / Guardar PDF</button>
            <button class="btn btn-primary" id="btn-download-pdf">⬇ Descargar PDF (Secciones 0–7)</button>
          </div>
        </div>
      </div>

      <div class="pdf-preview-sheet">
        <div style="border-bottom:3px solid #1e3a8a;padding-bottom:1rem;margin-bottom:1.25rem;">
          <div style="font-size:0.8rem;font-weight:700;color:#1d4ed8;text-transform:uppercase;letter-spacing:0.06em;">Sección 0 · Portada — ${esc(p.institucion)}</div>
          <h1 style="margin:0.35rem 0;font-size:1.55rem;color:#0f172a;">${esc(p.nombre)}</h1>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:0.5rem;font-size:0.85rem;margin-top:0.75rem;">
            <div><strong>Estudiante:</strong> ${esc(p.estudiante)}</div>
            <div><strong>Número de Lista (NN):</strong> ${esc(p.nn)}</div>
            <div><strong>Asignatura:</strong> ${esc(p.asignatura)}</div>
            <div><strong>Docente:</strong> ${esc(p.docente)}</div>
            <div><strong>Fecha de generación:</strong> ${esc(nowStr)}</div>
            <div><strong>Avance global:</strong> ${m.avancePct}% (${m.completadas}/${m.totalTareas} tareas)</div>
            <div><strong>URL Sistema:</strong> ${esc(p.url_publicada)}</div>
            <div><strong>URL Repositorio:</strong> ${esc(p.repositorio)}</div>
          </div>
        </div>

        <h2>1. Planificación y Gestión</h2>
        <p style="font-size:0.85rem;">Hitos registrados: <strong>${(state.hitos || []).length}</strong> · Tareas registradas: <strong>${m.totalTareas}</strong> (${m.completadas} completadas, ${m.enProgreso} en progreso, ${m.pendientes} pendientes).</p>
        <div class="table-wrap mb-1">
          <table>
            <thead><tr><th>ID</th><th>Hito</th><th>Tarea</th><th>Rol</th><th>Fechas</th><th>Estado</th></tr></thead>
            <tbody>${(state.tareas || []).map(t => `<tr><td>${esc(t.id)}</td><td>${esc(t.hito_id)}</td><td>${esc(t.titulo)}</td><td>${esc(t.rol)}</td><td>${esc(t.fecha_inicio)} / ${esc(t.fecha_termino)}</td><td>${esc(t.estado)}</td></tr>`).join('')}</tbody>
          </table>
        </div>

        <h2>2. Problemática, Características Clave, Requerimientos y Limitaciones</h2>
        <p style="font-size:0.85rem;">${esc(state.problematica.contexto)}</p>
        <p style="font-size:0.84rem;"><strong>Requerimientos Funcionales (${state.problematica.requerimientos_funcionales.length}):</strong> ${state.problematica.requerimientos_funcionales.map(r => `${esc(r.id)} (${esc(r.titulo)})`).join(' · ')}</p>
        <p style="font-size:0.84rem;"><strong>Requerimientos No Funcionales (${state.problematica.requerimientos_no_funcionales.length}):</strong> ${state.problematica.requerimientos_no_funcionales.map(r => `${esc(r.id)} [${esc(r.categoria)}]`).join(' · ')}</p>

        <h2>3. Alternativas Cloud, Tabla Comparativa y Selección</h2>
        <p style="font-size:0.85rem;"><strong>Selección:</strong> ${esc(state.analisis_cloud.seleccion.proveedor_elegido)} — ${esc(state.analisis_cloud.seleccion.justificacion_rf_rnf)}</p>

        <h2>4. Controles NIST SP 800-53 Rev. 5 e Integración por Capas</h2>
        <p style="font-size:0.84rem;">Controles seleccionados: ${(state.nist.controles || []).map(c => `<strong>${esc(c.codigo)}</strong> (${esc(c.capa)} · ${esc(c.estado)})`).join(' · ')}</p>

        <h2>5. Implementación: Topología VPC-07, Security Groups, Endurecimiento y Evidencias</h2>
        <p style="font-size:0.84rem;">VPC: <strong>${esc(p.instancias.vpc)} (${esc(p.instancias.cidr_vpc)})</strong> · Pública: ${esc(p.instancias.subred_publica)} (${esc(p.instancias.web)}) · Privada: ${esc(p.instancias.subred_privada)} (${esc(p.instancias.bd)}). Entradas de bitácora registradas: <strong>${(state.bitacora || []).length}</strong>.</p>

        <h2>6. Validación: Pruebas Técnicas (P1–P8) y Hallazgos</h2>
        <p style="font-size:0.84rem;">Pruebas: ${m.pruebasOk} aprobadas, ${m.pruebasFail} fallidas, ${m.pruebasPend} pendientes. Hallazgos documentados: <strong>${(state.validacion.hallazgos || []).length}</strong>.</p>

        <h2>7. Evaluación Final: Análisis CIA, Riesgos Residuales, Gobierno TI y Mejoras</h2>
        <p style="font-size:0.84rem;">Riesgos residuales: <strong>${m.totalRiesgos}</strong> · Pilares Gobierno TI: <strong>${(state.validacion.gobierno_ti || []).length}</strong> · Acciones de mejora: <strong>${(state.validacion.acciones_mejora || []).length}</strong>.</p>
      </div>
    `;

    root.querySelector('#btn-download-pdf').addEventListener('click', () => triggerPdfDownload());
    root.querySelector('#btn-print-doc').addEventListener('click', () => window.print());
  }

  async function triggerPdfDownload() {
    if (!state) return;
    if (typeof window.generateProjectPDF === 'function') {
      try {
        toast('Generando PDF dinámico con evidencias...');
        await window.generateProjectPDF(state);
        toast('PDF dinámico (Secciones 0–7) generado y descargado.');
      } catch (err) {
        console.error(err);
        toast('Error generando PDF con jsPDF; abriendo vista de impresión.', true);
        switchView('documento');
        setTimeout(() => window.print(), 300);
      }
    } else {
      switchView('documento');
      setTimeout(() => window.print(), 300);
    }
  }

  /* ---------- Global Bindings ---------- */
  function bindGlobalEvents() {
    const savedTheme = localStorage.getItem(THEME_KEY) || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    document.getElementById('btn-theme').addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem(THEME_KEY, next);
    });

    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => switchView(btn.dataset.target));
    });
    document.getElementById('btn-open-sidebar').addEventListener('click', () => document.getElementById('sidebar').classList.add('open'));
    document.getElementById('btn-close-sidebar').addEventListener('click', () => document.getElementById('sidebar').classList.remove('open'));

    document.getElementById('btn-export-json').addEventListener('click', () => {
      if (!state) return;
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `proyecto-${state.proyecto?.nn || '07'}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast('Archivo proyecto-07.json exportado.');
    });

    const fileInput = document.getElementById('input-import-json');
    document.getElementById('btn-import-json').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (!parsed.proyecto || !Array.isArray(parsed.tareas)) {
          throw new Error('Estructura JSON inválida para proyecto-07.json');
        }
        state = parsed;
        saveState('Proyecto restaurado completamente desde el JSON importado.');
      } catch (err) {
        toast(`Error al importar JSON: ${err.message}`, true);
      } finally {
        fileInput.value = '';
      }
    });

    document.getElementById('btn-reset-repo').addEventListener('click', async () => {
      if (!confirm('¿Restaurar los datos originales desde /data/proyecto-07.json? Se reemplazarán los cambios locales no exportados.')) return;
      try {
        state = await loadRepoJson();
        saveState('Datos restaurados desde /data/proyecto-07.json.');
      } catch (err) {
        toast('No se pudo recargar /data/proyecto-07.json.', true);
      }
    });

    document.getElementById('btn-generate-pdf-top').addEventListener('click', triggerPdfDownload);

    document.getElementById('modal-close').addEventListener('click', closeModal);
    document.getElementById('modal-cancel').addEventListener('click', closeModal);
    document.getElementById('modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop') closeModal();
    });
    document.getElementById('modal-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (modalSubmitHandler) {
        const fd = new FormData(e.target);
        await modalSubmitHandler(fd, e.target);
      }
      closeModal();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindGlobalEvents();
    initState();
  });
})();
