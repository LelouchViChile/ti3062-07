/* ==========================================================================
   ti3062-07 — Dynamic Technical Report PDF Generator (Sections 0 to 7)
   Construido 100 % a partir del estado activo en memoria/JSON.
   ========================================================================== */

(function () {
  'use strict';

  async function loadImageAsDataUrl(src) {
    if (!src) return null;
    if (src.startsWith('data:image/')) {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve({ dataUrl: src, w: img.naturalWidth || 960, h: img.naturalHeight || 540 });
        img.onerror = () => resolve({ dataUrl: src, w: 960, h: 540 });
        img.src = src;
      });
    }
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const c = document.createElement('canvas');
          c.width = img.naturalWidth || 960;
          c.height = img.naturalHeight || 540;
          c.getContext('2d').drawImage(img, 0, 0);
          resolve({ dataUrl: c.toDataURL('image/jpeg', 0.86), w: c.width, h: c.height });
        } catch (e) {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  window.generateProjectPDF = async function generateProjectPDF(state) {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      throw new Error('jsPDF no disponible');
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 14;
    const contentW = pageW - margin * 2;
    const p = state.proyecto || {};
    const inst = p.instancias || {};
    const nowStr = new Date().toLocaleString('es-CL');

    const COLORS = {
      navy: [15, 23, 42],
      blue: [30, 64, 175],
      accent: [14, 116, 144],
      muted: [100, 116, 139],
      text: [30, 41, 59],
      lightBg: [241, 245, 249]
    };

    let y = 20;

    function ensureSpace(needed = 24) {
      if (y + needed > pageH - 18) {
        doc.addPage();
        y = 20;
      }
    }

    function pdfSafe(val) {
      if (val === null || val === undefined) return '';
      return String(val)
        .replace(/≤/g, '<=')
        .replace(/≥/g, '>=')
        .replace(/→/g, '->')
        .replace(/—/g, ' - ')
        .replace(/–/g, '-')
        .replace(/•/g, '-')
        .replace(/·/g, '|');
    }

    function addSectionTitle(num, title) {
      ensureSpace(20);
      doc.setFillColor(...COLORS.blue);
      doc.rect(margin, y - 5, 3, 8, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(...COLORS.blue);
      doc.text(pdfSafe(`${num}. ${title}`), margin + 6, y + 1);
      y += 6;
      doc.setDrawColor(203, 213, 225);
      doc.line(margin, y, pageW - margin, y);
      y += 5;
      doc.setTextColor(...COLORS.text);
    }

    function addSubTitle(text) {
      ensureSpace(12);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(...COLORS.navy);
      doc.text(pdfSafe(text), margin, y);
      y += 5;
      doc.setTextColor(...COLORS.text);
    }

    function addParagraph(text, boldPrefix = '') {
      if (!text && !boldPrefix) return;
      doc.setFontSize(9.2);
      const full = pdfSafe(boldPrefix ? `${boldPrefix}: ${text}` : String(text));
      const lines = doc.splitTextToSize(full, contentW);
      ensureSpace(lines.length * 4.5 + 3);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...COLORS.text);
      doc.text(lines, margin, y);
      y += lines.length * 4.4 + 2.5;
    }

    function addTable(head, body, colStyles = {}) {
      ensureSpace(22);
      doc.autoTable({
        startY: y,
        margin: { left: margin, right: margin },
        head: [head.map(pdfSafe)],
        body: body.map(row => row.map(pdfSafe)),
        theme: 'grid',
        styles: {
          font: 'helvetica',
          fontSize: 8,
          cellPadding: 2.3,
          textColor: COLORS.text,
          overflow: 'linebreak'
        },
        headStyles: {
          fillColor: COLORS.navy,
          textColor: [255, 255, 255],
          fontStyle: 'bold'
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252]
        },
        columnStyles: colStyles
      });
      y = doc.lastAutoTable.finalY + 6;
    }

    /* ======================================================================
       SECCIÓN 0: PORTADA
       ====================================================================== */
    doc.setFillColor(...COLORS.navy);
    doc.rect(0, 0, pageW, 74, 'F');

    doc.setFillColor(...COLORS.blue);
    doc.rect(0, 74, pageW, 3, 'F');

    doc.setTextColor(148, 163, 184);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(pdfSafe(`${p.institucion || 'INACAP Sede La Serena'} | ${p.asignatura || 'TI3062'}`), margin, 20);

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    const titleLines = doc.splitTextToSize(pdfSafe(p.nombre || 'Informe Técnico Evaluación 4'), contentW);
    doc.text(titleLines, margin, 32);

    doc.setFontSize(10.5);
    doc.setTextColor(125, 211, 252);
    doc.text(pdfSafe(`Evaluación 4 - Proyecto Integrador de Seguridad en Infraestructura Cloud y Redes (NN = ${p.nn || '07'})`), margin, 60);

    y = 90;
    const tareas = state.tareas || [];
    const comp = tareas.filter(t => t.estado === 'completado').length;
    const pct = tareas.length ? Math.round((comp / tareas.length) * 100) : 0;
    const pruebas = (state.validacion && state.validacion.pruebas) || [];
    const pOk = pruebas.filter(pr => pr.estado === 'aprobada').length;

    addTable(
      ['Campo de Identificación (Sección 0 — Portada)', 'Valor Registrado'],
      [
        ['Estudiante', p.estudiante || '—'],
        ['Número de Lista (NN)', p.nn || '07'],
        ['Asignatura / Docente', `${p.asignatura || '—'} · ${p.docente || '—'}`],
        ['Sede / Institución', p.institucion || '—'],
        ['Fecha y hora de generación', nowStr],
        ['Empresa del Caso', p.empresa || 'ElquiDrones SpA'],
        ['URL del Sistema (Cloudflare Pages)', p.url_publicada || '—'],
        ['URL App del Caso (AWS web-07)', p.url_app_aws || '—'],
        ['Elastic IP Fija (web-07)', inst.elastic_ip_web || '44.199.135.203 (eip-web-07)'],
        ['URL del Repositorio (GitHub)', p.repositorio || '—'],
        ['Infraestructura AWS', `${inst.vpc || 'VPC-07'} (${inst.cidr_vpc || '10.07.0.0/16'}) · ${inst.web || 'web-07'} · ${inst.bd || 'bd-07'} · BD ${inst.base_datos || 'ti3062_07'}`],
        ['Resumen de Avance Actual', `${pct}% tareas completadas (${comp}/${tareas.length}) · ${pOk}/${pruebas.length} pruebas aprobadas · ${(state.nist?.controles || []).length} controles NIST`]
      ],
      { 0: { cellWidth: 68, fontStyle: 'bold' } }
    );

    doc.addPage();
    y = 20;

    /* ======================================================================
       SECCIÓN 1: PLANIFICACIÓN Y GESTIÓN
       ====================================================================== */
    addSectionTitle('1', 'Planificación y Gestión');
    addParagraph(`El proyecto registra ${(state.hitos || []).length} hitos y ${tareas.length} tareas distribuidas entre los roles de administración, desarrollo y auditoría, con un avance global del ${pct}%.`);

    addSubTitle('1.1 Hitos del Proyecto');
    addTable(
      ['ID', 'Hito', 'Inicio', 'Término', 'Estado', 'Descripción'],
      (state.hitos || []).map(h => [h.id, h.nombre, h.fecha_inicio, h.fecha_termino, h.estado, h.descripcion]),
      { 0: { cellWidth: 13 }, 2: { cellWidth: 20 }, 3: { cellWidth: 20 }, 4: { cellWidth: 20 } }
    );

    addSubTitle('1.2 Cronograma y Tareas por Rol');
    addTable(
      ['ID', 'Hito', 'Tarea', 'Responsable / Rol', 'Fechas', 'Dep.', 'Estado'],
      tareas.map(t => [t.id, t.hito_id, t.titulo, `${t.responsable} (${t.rol})`, `${t.fecha_inicio} a ${t.fecha_termino}`, t.dependencia, t.estado]),
      { 0: { cellWidth: 12 }, 1: { cellWidth: 12 }, 4: { cellWidth: 26 }, 5: { cellWidth: 15 }, 6: { cellWidth: 20 } }
    );

    /* ======================================================================
       SECCIÓN 2: PROBLEMÁTICA Y REQUERIMIENTOS
       ====================================================================== */
    const prob = state.problematica || {};
    addSectionTitle('2', 'Problemática, Características Clave, Requerimientos y Limitaciones');
    addParagraph(prob.contexto, 'Contexto del problema');
    addParagraph((prob.actores || []).join(' | '), 'Actores involucrados');
    addParagraph((prob.procesos_afectados || []).join(' | '), 'Procesos afectados');
    addParagraph((prob.necesidades_criticas || []).join(' | '), 'Necesidades críticas');

    addSubTitle('2.1 Características Clave Ligadas al Diseño');
    addTable(
      ['Característica', 'Descripción', 'Vínculo con el Diseño'],
      (prob.caracteristicas_clave || []).map(c => [c.titulo, c.descripcion, c.vinculo_diseno])
    );

    addSubTitle('2.2 Requerimientos Funcionales (RF) y No Funcionales (RNF)');
    addTable(
      ['ID', 'Tipo / Cat.', 'Requerimiento', 'Prior.', 'Control Asociado'],
      [
        ...(prob.requerimientos_funcionales || []).map(r => [r.id, 'Funcional', `${r.titulo}: ${r.descripcion}`, r.prioridad, r.control_asociado]),
        ...(prob.requerimientos_no_funcionales || []).map(r => [r.id, `NF (${r.categoria})`, `${r.titulo}: ${r.descripcion}`, r.prioridad, r.control_asociado])
      ],
      { 0: { cellWidth: 15 }, 1: { cellWidth: 24 }, 3: { cellWidth: 14 } }
    );

    addSubTitle('2.3 Dependencias y Limitaciones con Impacto en Arquitectura');
    addTable(
      ['Tipo', 'Descripción', 'Impacto en la Arquitectura'],
      (prob.dependencias_limitaciones || []).map(d => [d.tipo, d.descripcion, d.impacto_arquitectura]),
      { 0: { cellWidth: 34 } }
    );

    /* ======================================================================
       SECCIÓN 3: ALTERNATIVAS CLOUD Y SELECCIÓN
       ====================================================================== */
    const cloud = state.analisis_cloud || {};
    addSectionTitle('3', 'Alternativas Cloud, Tabla Comparativa y Justificación');
    addTable(
      ['Proveedor', 'Servicios (Web / BD)', 'Seguridad y Disponibilidad', 'Costo USD/mes y Fuente', 'Pros / Contras / Riesgos'],
      (cloud.proveedores || []).map(pr => [
        pr.nombre,
        `Web: ${pr.servicio_web}\nBD: ${pr.servicio_bd}`,
        `Seg: ${pr.seguridad}\nDisp: ${pr.disponibilidad}`,
        `USD ${pr.costo_mensual_usd}/mes\n${pr.fuente_calculadora}`,
        `+ ${pr.beneficios}\n- ${pr.limitaciones}\n! ${pr.riesgos}`
      ]),
      { 0: { cellWidth: 26 }, 3: { cellWidth: 32 } }
    );

    const sel = cloud.seleccion || {};
    addSubTitle('3.1 Justificación de la Selección');
    addParagraph(sel.proveedor_elegido, 'Proveedor seleccionado');
    addParagraph(sel.justificacion_rf_rnf, 'Alineación con RF/RNF');
    addParagraph(sel.justificacion_gobierno_ti, 'Coherencia con Gobierno TI');
    addParagraph(sel.impacto_arquitectura, 'Impacto arquitectónico');

    /* ======================================================================
       SECCIÓN 4: CONTROLES NIST SP 800-53 REV. 5
       ====================================================================== */
    const nist = state.nist || {};
    addSectionTitle('4', 'Controles NIST SP 800-53 Rev. 5 e Integración por Capas');
    addSubTitle('4.1 Componentes con Control de Acceso');
    addTable(
      ['Componente', 'Capa', 'Mecanismo Implementado', 'Rol Protector'],
      (nist.componentes_acceso || []).map(c => [c.componente, c.capa, c.mecanismo, c.rol_protector]),
      { 0: { cellWidth: 34 }, 1: { cellWidth: 20 } }
    );

    addSubTitle('4.2 Controles NIST Seleccionados y Justificación');
    addTable(
      ['Código', 'Control y Riesgo Mitigado', 'Punto de Aplicación', 'Capa', 'RF/RNF', 'Estado'],
      (nist.controles || []).map(c => [c.codigo, `${c.nombre}\nRiesgo: ${c.riesgo_mitigado}\nImpacto: ${c.impacto}`, c.punto_aplicacion, c.capa, c.requerimiento_asociado, c.estado]),
      { 0: { cellWidth: 16 }, 3: { cellWidth: 18 }, 4: { cellWidth: 18 }, 5: { cellWidth: 20 } }
    );

    addSubTitle('4.3 Integración por Capas');
    addTable(
      ['Capa', 'Controles', 'Rol Técnico de Protección'],
      (nist.integracion_capas || []).map(l => [l.capa, l.controles, l.rol_tecnico]),
      { 0: { cellWidth: 28 }, 1: { cellWidth: 26 } }
    );

    /* ======================================================================
       SECCIÓN 5: IMPLEMENTACIÓN Y BITÁCORA CON EVIDENCIAS
       ====================================================================== */
    const impl = state.implementacion || {};
    addSectionTitle('5', 'Implementación: Topología, Security Groups, Endurecimiento y Evidencias');
    addParagraph(`VPC: ${inst.vpc} (${inst.cidr_vpc}) · Subred pública: ${inst.subred_publica} (${inst.web}, Elastic IP fija: ${inst.elastic_ip_web || '44.199.135.203'}, privada: 10.7.1.89) · Subred privada: ${inst.subred_privada} (${inst.bd}, privada: 10.7.2.43, sin IP pública ni Internet) · IGW: ${inst.igw} · AZ: ${inst.zona_disponibilidad}.`, 'Topología AWS');
    addParagraph(inst.justificacion_az, 'Justificación de Zona de Disponibilidad');

    addSubTitle('5.1 Reglas Mínimas de Security Groups');
    addTable(
      ['Security Group', 'Entrada Permitida', 'Origen', 'Propósito'],
      (impl.security_groups || []).map(sg => [sg.grupo, sg.puerto, sg.origen, sg.proposito]),
      { 0: { cellWidth: 26 }, 1: { cellWidth: 32 } }
    );

    addSubTitle('5.2 Endurecimiento de Sistemas Operativos (web-07 y bd-07) y Disponibilidad');
    const end = impl.endurecimiento || {};
    const disp = impl.disponibilidad || {};
    addTable(
      ['Dominio', 'Configuración Aplicada'],
      [
        ['Identidades y Sudoers', end.identidades || '—'],
        ['SSH ED25519 + MFA TOTP', end.ssh_mfa || '—'],
        ['Firewall de Host (UFW)', end.firewall_host || '—'],
        ['Cifrado en Reposo (LUKS)', end.cifrado_luks || '—'],
        ['Auditoría (auditd)', end.auditoria || '—'],
        ['Respaldo Automatizado (cron)', disp.respaldo_cron || '—'],
        ['Restauración y Snapshots EBS', `${disp.restauracion || ''} ${disp.snapshots || ''}`]
      ],
      { 0: { cellWidth: 44, fontStyle: 'bold' } }
    );

    addSubTitle('5.3 Bitácora de Implementación y Evidencias');
    addTable(
      ['ID / Fecha', 'Responsable', 'Configuración y Comando/Archivo', 'Evidencia (Título, Descripción y Ref.)'],
      (state.bitacora || []).map(b => [
        `${b.id}\n${b.fecha}`,
        `${b.responsable}\n(${b.rol})`,
        `${b.titulo}\nCmd/Arch: ${b.comando_o_archivo}\n${b.descripcion}`,
        `${b.evidencia_titulo} [${b.evidencia_ref}]\n${b.evidencia_descripcion}`
      ]),
      { 0: { cellWidth: 22 }, 1: { cellWidth: 26 } }
    );

    // Incrustar imágenes de evidencias de bitácora si existen
    for (const b of (state.bitacora || [])) {
      if (b.evidencia_imagen) {
        const loaded = await loadImageAsDataUrl(b.evidencia_imagen);
        if (loaded) {
          const maxW = 148;
          const imgH = Math.min(72, Math.max(32, (loaded.h / loaded.w) * maxW));
          ensureSpace(imgH + 14);
          addSubTitle(`Evidencia ${b.id}: ${b.evidencia_titulo} (${b.evidencia_ref})`);
          try {
            const fmt = loaded.dataUrl.includes('image/png') ? 'PNG' : 'JPEG';
            doc.addImage(loaded.dataUrl, fmt, margin, y, maxW, imgH, undefined, 'FAST');
            y += imgH + 5;
          } catch (e) {
            addParagraph('[Imagen adjunta en formato no compatible con jsPDF]');
          }
        }
      }
    }

    /* ======================================================================
       SECCIÓN 6: VALIDACIÓN, PRUEBAS Y HALLAZGOS
       ====================================================================== */
    const val = state.validacion || {};
    addSectionTitle('6', 'Validación: Pruebas Técnicas, Hallazgos y Contraste con NIST');
    addSubTitle('6.1 Matriz de Pruebas Técnicas (P1–P8)');
    addTable(
      ['ID', 'Prueba y Comando', 'Esperado', 'Obtenido', 'Estado', 'NIST'],
      (val.pruebas || []).map(pr => [
        pr.id,
        `${pr.nombre}\nCmd: ${pr.comando}`,
        pr.resultado_esperado,
        `${pr.resultado_obtenido}\nInterp: ${pr.interpretacion}`,
        pr.estado,
        pr.control_nist
      ]),
      { 0: { cellWidth: 11 }, 4: { cellWidth: 18 }, 5: { cellWidth: 18 } }
    );

    for (const pr of (val.pruebas || [])) {
      if (pr.evidencia_imagen) {
        const loaded = await loadImageAsDataUrl(pr.evidencia_imagen);
        if (loaded) {
          const maxW = 148;
          const imgH = Math.min(72, Math.max(32, (loaded.h / loaded.w) * maxW));
          ensureSpace(imgH + 14);
          addSubTitle(`Captura Prueba ${pr.id}: ${pr.nombre} (${pr.control_nist})`);
          try {
            const fmt = loaded.dataUrl.includes('image/png') ? 'PNG' : 'JPEG';
            doc.addImage(loaded.dataUrl, fmt, margin, y, maxW, imgH, undefined, 'FAST');
            y += imgH + 5;
          } catch (e) {
            addParagraph('[Imagen adjunta en formato no compatible con jsPDF]');
          }
        }
      }
    }

    addSubTitle('6.2 Hallazgos Técnicos y Contraste RF/RNF — NIST');
    addTable(
      ['ID / Tipo', 'Hallazgo', 'RF/RNF & NIST', 'Riesgo / Impacto y Acción Correctiva'],
      (val.hallazgos || []).map(h => [
        `${h.id}\n(${h.tipo})`,
        `${h.titulo}\n${h.descripcion}`,
        `${h.rf_rnf}\n${h.control_nist}`,
        `Impacto: ${h.riesgo_impacto}\nAcción: ${h.accion_correctiva}`
      ]),
      { 0: { cellWidth: 24 }, 2: { cellWidth: 24 } }
    );

    /* ======================================================================
       SECCIÓN 7: EVALUACIÓN FINAL (CIA, RIESGOS, GOBIERNO TI Y MEJORAS)
       ====================================================================== */
    addSectionTitle('7', 'Evaluación Final: Análisis CIA, Riesgos Residuales, Gobierno TI y Mejoras');

    const cia = val.analisis_cia || {};
    addSubTitle('7.1 Análisis CIA (Confidencialidad, Integridad y Disponibilidad)');
    addTable(
      ['Dimensión', 'Controles Protectores', 'Verificación', 'Impacto Operativo'],
      [
        ['Confidencialidad', cia.confidencialidad?.controles || '—', cia.confidencialidad?.verificacion || '—', cia.confidencialidad?.impacto_operativo || '—'],
        ['Integridad', cia.integridad?.controles || '—', cia.integridad?.verificacion || '—', cia.integridad?.impacto_operativo || '—'],
        ['Disponibilidad', cia.disponibilidad?.controles || '—', cia.disponibilidad?.verificacion || '—', cia.disponibilidad?.impacto_operativo || '—']
      ],
      { 0: { cellWidth: 28, fontStyle: 'bold' }, 2: { cellWidth: 32 } }
    );

    addSubTitle('7.2 Riesgos Residuales e Impacto en Continuidad');
    addTable(
      ['ID', 'Nivel', 'Riesgo Residual', 'Impacto en Continuidad', 'Mitigación'],
      (val.riesgos_residuales || []).map(r => [r.id, r.nivel, r.riesgo, r.impacto_continuidad, r.mitigacion]),
      { 0: { cellWidth: 14 }, 1: { cellWidth: 16 } }
    );

    addSubTitle('7.3 Coherencia con Gobierno TI');
    addTable(
      ['Pilar', 'Alineación en el Proyecto', 'Evidencia / Control'],
      (val.gobierno_ti || []).map(g => [g.pilar, g.alineacion, g.evidencia_control]),
      { 0: { cellWidth: 28, fontStyle: 'bold' }, 2: { cellWidth: 42 } }
    );

    addSubTitle('7.4 Acciones de Mejora');
    addTable(
      ['ID', 'Prior.', 'Acción de Mejora', 'Control NIST', 'Gobierno TI e Impacto'],
      (val.acciones_mejora || []).map(a => [a.id, a.prioridad, a.accion, a.control_nist, `${a.gobierno_ti} — ${a.evidencia_impacto}`]),
      { 0: { cellWidth: 14 }, 1: { cellWidth: 14 }, 3: { cellWidth: 28 } }
    );

    /* ======================================================================
       HEADERS & FOOTERS EN TODAS LAS PÁGINAS (EXCEPTO PORTADA)
       ====================================================================== */
    const totalPages = doc.internal.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      if (i > 1) {
        doc.setFontSize(7.5);
        doc.setTextColor(...COLORS.muted);
        doc.text(pdfSafe(`${p.codigo || 'ti3062-07'} | Informe Técnico Evaluación 4 (${p.institucion || 'INACAP La Serena'})`), margin, 10);
        doc.text(`NN = ${p.nn || '07'}`, pageW - margin, 10, { align: 'right' });
        doc.setDrawColor(226, 232, 240);
        doc.line(margin, 12, pageW - margin, 12);
      }
      doc.setFontSize(7.5);
      doc.setTextColor(...COLORS.muted);
      doc.text(pdfSafe(`Generado dinámicamente desde ${p.url_publicada || 'ti3062-07.pages.dev'} | ${nowStr}`), margin, pageH - 8);
      doc.text(`Página ${i} de ${totalPages}`, pageW - margin, pageH - 8, { align: 'right' });
    }

    const fileName = `informe-tecnico-${p.codigo || 'ti3062-07'}.pdf`;
    doc.save(fileName);
  };
})();
