/* ==========================================================================
   MedStock — Sistema de control de inventario médico y clínico
   Vanilla JS. Persistencia en localStorage. Sin dependencias de servidor.
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   *  Constantes de dominio
   * ------------------------------------------------------------------ */
  const STORAGE_KEY = 'inventario_medico';
  const THEME_KEY = 'inventario_medico_theme';

  const CATEGORIAS = [
    'Camas', 'Sillas de ruedas', 'Mesas de exploración', 'Lámparas',
    'Monitores', 'Carros de paro', 'Mobiliario de oficina clínica', 'Otros'
  ];

  const UBICACIONES = [
    'Consultorio 1', 'Consultorio 2', 'Quirófano', 'Almacén',
    'Sala de espera', 'Laboratorio'
  ];

  const ESTADOS = ['Disponible', 'En uso', 'En mantenimiento', 'De baja'];

  const CATEGORY_COLORS = {
    'Camas': '#1B6FA8',
    'Sillas de ruedas': '#0FA593',
    'Mesas de exploración': '#7C3AED',
    'Lámparas': '#D97706',
    'Monitores': '#DC2626',
    'Carros de paro': '#DB2777',
    'Mobiliario de oficina clínica': '#0891B2',
    'Otros': '#64748B'
  };

  const STATUS_COLORS = {
    'Disponible': '#16A34A',
    'En uso': '#1B6FA8',
    'En mantenimiento': '#D97706',
    'De baja': '#DC2626'
  };

  const PAGE_SIZE = 8;

  /* ------------------------------------------------------------------ *
   *  Datos de ejemplo
   * ------------------------------------------------------------------ */
  function sampleData() {
    const rows = [
      ['Cama hospitalaria eléctrica', 'Camas', 'Quirófano', 'Disponible', 5, 2],
      ['Silla de ruedas estándar', 'Sillas de ruedas', 'Almacén', 'Disponible', 10, 4],
      ['Mesa de exploración ginecológica', 'Mesas de exploración', 'Consultorio 1', 'En uso', 1, 1],
      ['Lámpara de examen LED', 'Lámparas', 'Consultorio 2', 'Disponible', 3, 1],
      ['Monitor de signos vitales', 'Monitores', 'Quirófano', 'En mantenimiento', 2, 2],
      ['Carro de paro equipado', 'Carros de paro', 'Quirófano', 'Disponible', 1, 1],
      ['Escritorio clínico', 'Mobiliario de oficina clínica', 'Consultorio 1', 'Disponible', 2, 1],
      ['Silla giratoria para personal', 'Mobiliario de oficina clínica', 'Consultorio 2', 'En uso', 4, 2],
      ['Camilla de transporte', 'Camas', 'Almacén', 'De baja', 1, 1],
      ['Lámpara quirúrgica de techo', 'Lámparas', 'Quirófano', 'Disponible', 2, 1],
      ['Mesa de mayo', 'Mesas de exploración', 'Quirófano', 'Disponible', 3, 2],
      ['Silla de ruedas pediátrica', 'Sillas de ruedas', 'Sala de espera', 'Disponible', 2, 1]
    ];
    const now = Date.now();
    return rows.map((r, i) => ({
      id: 'itm_' + (i + 1),
      codigo: genCodigo(r[1], i + 1),
      nombre: r[0],
      categoria: r[1],
      ubicacion: r[2],
      estado: r[3],
      cantidad: r[4],
      stockMinimo: r[5],
      marca: '',
      modelo: '',
      numeroSerie: '',
      fechaCompra: '',
      ultimoMantenimiento: '',
      notas: '',
      actualizado: now - (rows.length - i) * 3600 * 1000
    }));
  }

  function genCodigo(categoria, n) {
    const prefix = (categoria || 'GEN').replace(/[^A-Za-zÁÉÍÓÚÑ]/g, '').substring(0, 3).toUpperCase() || 'GEN';
    return prefix + '-' + String(n).padStart(4, '0');
  }

  /* ------------------------------------------------------------------ *
   *  Estado / persistencia
   * ------------------------------------------------------------------ */
  let items = [];

  function loadItems() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        items = JSON.parse(raw);
      } else {
        items = sampleData();
        saveItems();
      }
    } catch (e) {
      items = sampleData();
      saveItems();
    }
  }

  function saveItems() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }

  function nextCodigoFor(categoria) {
    const count = items.length + 1;
    let code, tries = 0;
    do {
      code = genCodigo(categoria, count + tries);
      tries++;
    } while (items.some(i => i.codigo === code) && tries < 999);
    return code;
  }

  /* ------------------------------------------------------------------ *
   *  Utilidades
   * ------------------------------------------------------------------ */
  function uid() {
    return 'itm_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function slug(str) {
    return String(str).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-');
  }

  function fmtDate(ts) {
    if (!ts) return '—';
    const d = new Date(ts);
    return d.toLocaleDateString('es-MX', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function fmtDateInput(dateStr) {
    if (!dateStr) return '—';
    const [y, m, d] = dateStr.split('-');
    if (!y) return dateStr;
    return `${d}/${m}/${y}`;
  }

  function isLow(item) {
    return Number(item.cantidad) <= Number(item.stockMinimo);
  }

  function badgeClass(estado) {
    return 'badge-' + slug(estado);
  }

  /* ------------------------------------------------------------------ *
   *  Toasts
   * ------------------------------------------------------------------ */
  function toast(message, type) {
    type = type || 'info';
    const container = document.getElementById('toastContainer');
    const icons = { success: 'fa-circle-check', error: 'fa-circle-exclamation', info: 'fa-circle-info' };
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.innerHTML = `<i class="fa-solid ${icons[type] || icons.info}"></i><span>${esc(message)}</span>`;
    container.appendChild(el);
    setTimeout(() => {
      el.classList.add('leaving');
      setTimeout(() => el.remove(), 220);
    }, 3200);
  }

  /* ------------------------------------------------------------------ *
   *  Navegación / vistas
   * ------------------------------------------------------------------ */
  const VIEW_TITLES = {
    dashboard: ['Dashboard', 'Inicio / Dashboard'],
    inventario: ['Inventario', 'Inicio / Inventario'],
    categorias: ['Categorías', 'Inicio / Categorías'],
    ubicaciones: ['Ubicaciones', 'Inicio / Ubicaciones'],
    reportes: ['Reportes', 'Inicio / Reportes']
  };

  let currentView = 'dashboard';

  function goToView(view) {
    currentView = view;
    document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
    document.getElementById('view-' + view).classList.remove('hidden');
    document.querySelectorAll('.nav-item').forEach(btn => {
      const active = btn.dataset.view === view;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    document.getElementById('viewTitle').textContent = VIEW_TITLES[view][0];
    document.getElementById('viewBreadcrumb').textContent = VIEW_TITLES[view][1];
    closeSidebarMobile();
    renderView(view);
    document.getElementById('content').scrollTop = 0;
    window.scrollTo(0, 0);
  }

  function renderView(view) {
    if (view === 'dashboard') renderDashboard();
    else if (view === 'inventario') renderInventoryTable();
    else if (view === 'categorias') renderCategorias();
    else if (view === 'ubicaciones') renderUbicaciones();
    else if (view === 'reportes') renderReportes();
  }

  /* ------------------------------------------------------------------ *
   *  Sidebar móvil
   * ------------------------------------------------------------------ */
  function openSidebarMobile() {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebarOverlay').classList.add('show');
  }
  function closeSidebarMobile() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('show');
  }

  /* ------------------------------------------------------------------ *
   *  Dashboard
   * ------------------------------------------------------------------ */
  function renderDashboard() {
    const total = items.length;
    const disponible = items.filter(i => i.estado === 'Disponible').length;
    const mantenimiento = items.filter(i => i.estado === 'En mantenimiento').length;
    const bajo = items.filter(isLow);

    document.getElementById('statTotal').textContent = total;
    document.getElementById('statDisponible').textContent = disponible;
    document.getElementById('statMantenimiento').textContent = mantenimiento;
    document.getElementById('statBajo').textContent = bajo.length;

    const banner = document.getElementById('lowStockBanner');
    if (bajo.length > 0) {
      banner.classList.remove('hidden');
      document.getElementById('lowStockBannerText').textContent =
        `${bajo.length} artículo(s) con stock igual o por debajo del mínimo requerido.`;
    } else {
      banner.classList.add('hidden');
    }

    renderBarChart('categoryChart', groupCount(items, 'categoria'), CATEGORY_COLORS);
    renderBarChart('statusChart', groupCount(items, 'estado'), STATUS_COLORS);

    const recent = [...items].sort((a, b) => b.actualizado - a.actualizado).slice(0, 6);
    const tbody = document.querySelector('#recentTable tbody');
    tbody.innerHTML = recent.map(i => `
      <tr>
        <td class="mono">${esc(i.codigo)}</td>
        <td>${esc(i.nombre)}</td>
        <td>${esc(i.categoria)}</td>
        <td><span class="badge ${badgeClass(i.estado)}">${esc(i.estado)}</span></td>
        <td>${fmtDate(i.actualizado)}</td>
      </tr>`).join('') || `<tr><td colspan="5" style="text-align:center;color:var(--text-faint);padding:24px;">Sin artículos registrados.</td></tr>`;
  }

  function groupCount(arr, field) {
    const map = {};
    arr.forEach(i => { map[i[field]] = (map[i[field]] || 0) + 1; });
    return map;
  }

  function renderBarChart(containerId, counts, colorMap) {
    const el = document.getElementById(containerId);
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const max = Math.max(1, ...entries.map(e => e[1]));
    if (entries.length === 0) {
      el.innerHTML = `<p style="color:var(--text-faint);font-size:13px;">Sin datos disponibles.</p>`;
      return;
    }
    el.innerHTML = entries.map(([label, count]) => {
      const pct = Math.round((count / max) * 100);
      const color = colorMap[label] || 'var(--primary)';
      return `
        <div class="chart-row">
          <span class="chart-label" title="${esc(label)}">${esc(label)}</span>
          <span class="chart-track"><span class="chart-fill" style="width:${pct}%;background:${color};"></span></span>
          <span class="chart-count">${count}</span>
        </div>`;
    }).join('');
  }

  /* ------------------------------------------------------------------ *
   *  Inventario: filtros, orden, paginación
   * ------------------------------------------------------------------ */
  let invState = {
    search: '',
    categoria: '',
    estado: '',
    ubicacion: '',
    sortField: 'nombre',
    sortDir: 'asc',
    page: 1
  };

  function populateSelectOptions() {
    const catSelects = [document.getElementById('filterCategoria'), document.getElementById('fCategoria')];
    const ubiSelects = [document.getElementById('filterUbicacion'), document.getElementById('fUbicacion')];
    const estSelect = document.getElementById('filterEstado');

    CATEGORIAS.forEach(c => {
      catSelects.forEach((sel, idx) => {
        const opt = document.createElement('option');
        opt.value = c; opt.textContent = c;
        sel.appendChild(opt);
      });
    });
    UBICACIONES.forEach(u => {
      ubiSelects.forEach(sel => {
        const opt = document.createElement('option');
        opt.value = u; opt.textContent = u;
        sel.appendChild(opt);
      });
    });
    ESTADOS.forEach(e => {
      const opt = document.createElement('option');
      opt.value = e; opt.textContent = e;
      estSelect.appendChild(opt);
    });
  }

  function getFilteredSorted() {
    let result = items.filter(i => {
      const q = invState.search.trim().toLowerCase();
      const matchesSearch = !q ||
        i.nombre.toLowerCase().includes(q) ||
        i.codigo.toLowerCase().includes(q) ||
        (i.notas || '').toLowerCase().includes(q);
      return matchesSearch &&
        (!invState.categoria || i.categoria === invState.categoria) &&
        (!invState.estado || i.estado === invState.estado) &&
        (!invState.ubicacion || i.ubicacion === invState.ubicacion);
    });

    result.sort((a, b) => {
      let va = a[invState.sortField], vb = b[invState.sortField];
      if (typeof va === 'string') va = va.toLowerCase();
      if (typeof vb === 'string') vb = vb.toLowerCase();
      if (va < vb) return invState.sortDir === 'asc' ? -1 : 1;
      if (va > vb) return invState.sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }

  function renderInventoryTable() {
    const filtered = getFilteredSorted();
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    invState.page = Math.min(invState.page, totalPages);
    const start = (invState.page - 1) * PAGE_SIZE;
    const pageItems = filtered.slice(start, start + PAGE_SIZE);

    const tbody = document.querySelector('#invTable tbody');
    const emptyState = document.getElementById('invEmpty');

    if (pageItems.length === 0) {
      tbody.innerHTML = '';
      emptyState.classList.remove('hidden');
    } else {
      emptyState.classList.add('hidden');
      tbody.innerHTML = pageItems.map(i => `
        <tr class="${isLow(i) ? 'row-low' : ''}">
          <td class="mono">${esc(i.codigo)}</td>
          <td>${esc(i.nombre)}</td>
          <td>${esc(i.categoria)}</td>
          <td>${esc(i.ubicacion)}</td>
          <td><span class="badge ${badgeClass(i.estado)}">${esc(i.estado)}</span></td>
          <td class="mono">${i.cantidad}</td>
          <td class="mono">${i.stockMinimo}</td>
          <td>
            <div class="row-actions">
              <button class="icon-btn" title="Ver detalle" data-action="view" data-id="${i.id}" aria-label="Ver detalle de ${esc(i.nombre)}"><i class="fa-solid fa-eye"></i></button>
              <button class="icon-btn" title="Editar" data-action="edit" data-id="${i.id}" aria-label="Editar ${esc(i.nombre)}"><i class="fa-solid fa-pen"></i></button>
              <button class="icon-btn danger" title="Eliminar" data-action="delete" data-id="${i.id}" aria-label="Eliminar ${esc(i.nombre)}"><i class="fa-solid fa-trash"></i></button>
            </div>
          </td>
        </tr>`).join('');
    }

    // sort indicators
    document.querySelectorAll('#invTable th[data-sort]').forEach(th => {
      th.classList.toggle('sorted', th.dataset.sort === invState.sortField);
      const icon = th.querySelector('i');
      if (th.dataset.sort === invState.sortField) {
        icon.className = 'fa-solid ' + (invState.sortDir === 'asc' ? 'fa-sort-up' : 'fa-sort-down');
      } else {
        icon.className = 'fa-solid fa-sort';
      }
    });

    renderPagination(filtered.length, totalPages);
  }

  function renderPagination(totalItems, totalPages) {
    const el = document.getElementById('invPagination');
    if (totalItems === 0) { el.innerHTML = ''; return; }
    let html = '';
    html += `<button class="page-btn" data-page="${invState.page - 1}" ${invState.page === 1 ? 'disabled' : ''}><i class="fa-solid fa-chevron-left"></i></button>`;
    for (let p = 1; p <= totalPages; p++) {
      if (totalPages > 7 && p !== 1 && p !== totalPages && Math.abs(p - invState.page) > 1) {
        if (p === 2 || p === totalPages - 1) html += `<span style="padding:0 4px;color:var(--text-faint);">…</span>`;
        continue;
      }
      html += `<button class="page-btn ${p === invState.page ? 'active' : ''}" data-page="${p}">${p}</button>`;
    }
    html += `<button class="page-btn" data-page="${invState.page + 1}" ${invState.page === totalPages ? 'disabled' : ''}><i class="fa-solid fa-chevron-right"></i></button>`;
    el.innerHTML = html;
    el.querySelectorAll('.page-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = Number(btn.dataset.page);
        if (p >= 1 && p <= totalPages) { invState.page = p; renderInventoryTable(); }
      });
    });
  }

  /* ------------------------------------------------------------------ *
   *  Categorías / Ubicaciones (vistas resumen)
   * ------------------------------------------------------------------ */
  function renderCategorias() {
    const grid = document.getElementById('categoriasGrid');
    grid.innerHTML = CATEGORIAS.map(cat => {
      const list = items.filter(i => i.categoria === cat);
      const units = list.reduce((s, i) => s + Number(i.cantidad), 0);
      const low = list.filter(isLow).length;
      const color = CATEGORY_COLORS[cat];
      return `
        <div class="stat-card">
          <div class="stat-icon" style="background:${color}22;color:${color};"><i class="fa-solid fa-layer-group"></i></div>
          <div class="stat-info">
            <span class="stat-value">${list.length}</span>
            <span class="stat-label">${esc(cat)} · ${units} unid. ${low ? `· <span style="color:var(--danger);">${low} bajo</span>` : ''}</span>
          </div>
        </div>`;
    }).join('');
  }

  function renderUbicaciones() {
    const grid = document.getElementById('ubicacionesGrid');
    grid.innerHTML = UBICACIONES.map(ubi => {
      const list = items.filter(i => i.ubicacion === ubi);
      const units = list.reduce((s, i) => s + Number(i.cantidad), 0);
      const low = list.filter(isLow).length;
      return `
        <div class="stat-card">
          <div class="stat-icon icon-blue"><i class="fa-solid fa-location-dot"></i></div>
          <div class="stat-info">
            <span class="stat-value">${list.length}</span>
            <span class="stat-label">${esc(ubi)} · ${units} unid. ${low ? `· <span style="color:var(--danger);">${low} bajo</span>` : ''}</span>
          </div>
        </div>`;
    }).join('');
  }

  /* ------------------------------------------------------------------ *
   *  Reportes
   * ------------------------------------------------------------------ */
  function renderReportes() {
    document.getElementById('reportDate').textContent = 'Generado el ' + new Date().toLocaleString('es-MX');

    const catRows = CATEGORIAS.map(cat => {
      const list = items.filter(i => i.categoria === cat);
      if (list.length === 0) return null;
      const units = list.reduce((s, i) => s + Number(i.cantidad), 0);
      const low = list.filter(isLow).length;
      return `<tr><td>${esc(cat)}</td><td class="mono">${list.length}</td><td class="mono">${units}</td><td class="mono">${low}</td></tr>`;
    }).filter(Boolean).join('');
    document.querySelector('#reportCategoriaTable tbody').innerHTML = catRows || `<tr><td colspan="4" style="text-align:center;color:var(--text-faint);">Sin datos</td></tr>`;

    const ubiRows = UBICACIONES.map(ubi => {
      const list = items.filter(i => i.ubicacion === ubi);
      if (list.length === 0) return null;
      const units = list.reduce((s, i) => s + Number(i.cantidad), 0);
      const low = list.filter(isLow).length;
      return `<tr><td>${esc(ubi)}</td><td class="mono">${list.length}</td><td class="mono">${units}</td><td class="mono">${low}</td></tr>`;
    }).filter(Boolean).join('');
    document.querySelector('#reportUbicacionTable tbody').innerHTML = ubiRows || `<tr><td colspan="4" style="text-align:center;color:var(--text-faint);">Sin datos</td></tr>`;

    const fullRows = [...items].sort((a, b) => a.nombre.localeCompare(b.nombre)).map(i => `
      <tr class="${isLow(i) ? 'row-low' : ''}">
        <td class="mono">${esc(i.codigo)}</td><td>${esc(i.nombre)}</td><td>${esc(i.categoria)}</td>
        <td>${esc(i.ubicacion)}</td><td>${esc(i.estado)}</td><td class="mono">${i.cantidad}</td><td class="mono">${i.stockMinimo}</td>
      </tr>`).join('');
    document.querySelector('#reportFullTable tbody').innerHTML = fullRows;
  }

  function exportCSV() {
    const headers = ['Código', 'Nombre', 'Categoría', 'Marca', 'Modelo', 'Número de serie', 'Ubicación', 'Estado', 'Cantidad', 'Stock mínimo', 'Fecha de compra', 'Último mantenimiento', 'Notas'];
    const rows = items.map(i => [
      i.codigo, i.nombre, i.categoria, i.marca, i.modelo, i.numeroSerie,
      i.ubicacion, i.estado, i.cantidad, i.stockMinimo, i.fechaCompra, i.ultimoMantenimiento, i.notas
    ]);
    const csvLines = [headers, ...rows].map(row =>
      row.map(cell => {
        const val = String(cell == null ? '' : cell).replace(/"/g, '""');
        return /[",\n]/.test(val) ? `"${val}"` : val;
      }).join(',')
    );
    const csv = '\uFEFF' + csvLines.join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inventario_medico_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast('Inventario exportado a CSV correctamente.', 'success');
  }

  /* ------------------------------------------------------------------ *
   *  Modal: formulario (agregar / editar)
   * ------------------------------------------------------------------ */
  const formFields = ['fCodigo', 'fNombre', 'fCategoria', 'fUbicacion', 'fMarca', 'fModelo',
    'fSerie', 'fEstado', 'fCantidad', 'fStockMinimo', 'fFechaCompra', 'fUltimoMantenimiento', 'fNotas'];

  function openFormModal(itemId) {
    const overlay = document.getElementById('formModalOverlay');
    const title = document.getElementById('formModalTitle');
    clearFormErrors();
    document.getElementById('itemForm').reset();
    document.getElementById('fStockMinimo').value = 1;

    if (itemId) {
      const item = items.find(i => i.id === itemId);
      title.textContent = 'Editar artículo';
      document.getElementById('fId').value = item.id;
      document.getElementById('fCodigo').value = item.codigo;
      document.getElementById('fNombre').value = item.nombre;
      document.getElementById('fCategoria').value = item.categoria;
      document.getElementById('fUbicacion').value = item.ubicacion;
      document.getElementById('fMarca').value = item.marca || '';
      document.getElementById('fModelo').value = item.modelo || '';
      document.getElementById('fSerie').value = item.numeroSerie || '';
      document.getElementById('fEstado').value = item.estado;
      document.getElementById('fCantidad').value = item.cantidad;
      document.getElementById('fStockMinimo').value = item.stockMinimo;
      document.getElementById('fFechaCompra').value = item.fechaCompra || '';
      document.getElementById('fUltimoMantenimiento').value = item.ultimoMantenimiento || '';
      document.getElementById('fNotas').value = item.notas || '';
    } else {
      title.textContent = 'Agregar artículo';
      document.getElementById('fId').value = '';
      document.getElementById('fCodigo').placeholder = 'Autogenerado si se deja vacío';
    }

    overlay.classList.remove('hidden');
    setTimeout(() => document.getElementById('fNombre').focus(), 60);
  }

  function closeFormModal() {
    document.getElementById('formModalOverlay').classList.add('hidden');
  }

  function clearFormErrors() {
    ['fNombre', 'fCategoria', 'fCantidad'].forEach(id => {
      document.getElementById(id).closest('.form-group').classList.remove('invalid');
    });
  }

  function validateForm() {
    let valid = true;
    clearFormErrors();
    const nombre = document.getElementById('fNombre').value.trim();
    const categoria = document.getElementById('fCategoria').value;
    const cantidad = document.getElementById('fCantidad').value;

    if (!nombre) {
      document.getElementById('fNombre').closest('.form-group').classList.add('invalid');
      valid = false;
    }
    if (!categoria) {
      document.getElementById('fCategoria').closest('.form-group').classList.add('invalid');
      valid = false;
    }
    if (cantidad === '' || Number(cantidad) < 0 || isNaN(Number(cantidad))) {
      document.getElementById('fCantidad').closest('.form-group').classList.add('invalid');
      valid = false;
    }
    return valid;
  }

  function saveForm() {
    if (!validateForm()) {
      toast('Revisa los campos obligatorios del formulario.', 'error');
      return;
    }
    const id = document.getElementById('fId').value;
    const categoria = document.getElementById('fCategoria').value;
    let codigo = document.getElementById('fCodigo').value.trim();

    if (id) {
      const item = items.find(i => i.id === id);
      if (!codigo) codigo = item.codigo;
      Object.assign(item, {
        codigo,
        nombre: document.getElementById('fNombre').value.trim(),
        categoria,
        ubicacion: document.getElementById('fUbicacion').value,
        marca: document.getElementById('fMarca').value.trim(),
        modelo: document.getElementById('fModelo').value.trim(),
        numeroSerie: document.getElementById('fSerie').value.trim(),
        estado: document.getElementById('fEstado').value,
        cantidad: Number(document.getElementById('fCantidad').value),
        stockMinimo: Number(document.getElementById('fStockMinimo').value || 0),
        fechaCompra: document.getElementById('fFechaCompra').value,
        ultimoMantenimiento: document.getElementById('fUltimoMantenimiento').value,
        notas: document.getElementById('fNotas').value.trim(),
        actualizado: Date.now()
      });
      toast('Artículo actualizado correctamente.', 'success');
    } else {
      if (!codigo) codigo = nextCodigoFor(categoria);
      const newItem = {
        id: uid(),
        codigo,
        nombre: document.getElementById('fNombre').value.trim(),
        categoria,
        ubicacion: document.getElementById('fUbicacion').value,
        marca: document.getElementById('fMarca').value.trim(),
        modelo: document.getElementById('fModelo').value.trim(),
        numeroSerie: document.getElementById('fSerie').value.trim(),
        estado: document.getElementById('fEstado').value,
        cantidad: Number(document.getElementById('fCantidad').value),
        stockMinimo: Number(document.getElementById('fStockMinimo').value || 0),
        fechaCompra: document.getElementById('fFechaCompra').value,
        ultimoMantenimiento: document.getElementById('fUltimoMantenimiento').value,
        notas: document.getElementById('fNotas').value.trim(),
        actualizado: Date.now()
      };
      items.push(newItem);
      toast('Artículo agregado correctamente.', 'success');
    }

    saveItems();
    closeFormModal();
    renderView(currentView);
  }

  /* ------------------------------------------------------------------ *
   *  Modal: detalle
   * ------------------------------------------------------------------ */
  function openDetailModal(itemId) {
    const item = items.find(i => i.id === itemId);
    if (!item) return;
    document.getElementById('detailModalTitle').textContent = item.nombre;

    const pct = item.stockMinimo > 0 ? Math.min(100, Math.round((item.cantidad / (item.stockMinimo * 2)) * 100)) : 100;
    const meterColor = isLow(item) ? 'var(--danger)' : 'var(--success)';

    document.getElementById('detailModalBody').innerHTML = `
      <div class="detail-grid">
        <div class="detail-item"><span class="d-label">Código</span><span class="d-value mono">${esc(item.codigo)}</span></div>
        <div class="detail-item"><span class="d-label">Estado</span><span class="d-value"><span class="badge ${badgeClass(item.estado)}">${esc(item.estado)}</span></span></div>
        <div class="detail-item"><span class="d-label">Categoría</span><span class="d-value">${esc(item.categoria)}</span></div>
        <div class="detail-item"><span class="d-label">Ubicación</span><span class="d-value">${esc(item.ubicacion || '—')}</span></div>
        <div class="detail-item"><span class="d-label">Marca</span><span class="d-value">${esc(item.marca || '—')}</span></div>
        <div class="detail-item"><span class="d-label">Modelo</span><span class="d-value">${esc(item.modelo || '—')}</span></div>
        <div class="detail-item"><span class="d-label">Número de serie</span><span class="d-value mono">${esc(item.numeroSerie || '—')}</span></div>
        <div class="detail-item"><span class="d-label">Última actualización</span><span class="d-value">${fmtDate(item.actualizado)}</span></div>
        <div class="detail-item"><span class="d-label">Fecha de compra</span><span class="d-value">${fmtDateInput(item.fechaCompra)}</span></div>
        <div class="detail-item"><span class="d-label">Último mantenimiento</span><span class="d-value">${fmtDateInput(item.ultimoMantenimiento)}</span></div>
        ${item.notas ? `<div class="detail-item detail-full"><span class="d-label">Notas</span><span class="d-value">${esc(item.notas)}</span></div>` : ''}
      </div>
      <div class="stock-meter">
        <div class="stock-meter-top">
          <span>Cantidad: <strong style="color:var(--text);">${item.cantidad}</strong></span>
          <span>Stock mínimo: <strong style="color:var(--text);">${item.stockMinimo}</strong></span>
        </div>
        <div class="stock-meter-track"><div class="stock-meter-fill" style="width:${pct}%;background:${meterColor};"></div></div>
        ${isLow(item) ? `<p style="margin-top:8px;color:var(--danger);font-size:12.5px;"><i class="fa-solid fa-triangle-exclamation"></i> Este artículo está en o por debajo de su stock mínimo.</p>` : ''}
      </div>
    `;
    document.getElementById('detailModalOverlay').classList.remove('hidden');
  }

  function closeDetailModal() {
    document.getElementById('detailModalOverlay').classList.add('hidden');
  }

  /* ------------------------------------------------------------------ *
   *  Modal: confirmar eliminación
   * ------------------------------------------------------------------ */
  let pendingDeleteId = null;

  function openConfirmModal(itemId) {
    const item = items.find(i => i.id === itemId);
    if (!item) return;
    pendingDeleteId = itemId;
    document.getElementById('confirmModalText').textContent =
      `¿Seguro que deseas eliminar "${item.nombre}" (${item.codigo})? Esta acción no se puede deshacer.`;
    document.getElementById('confirmModalOverlay').classList.remove('hidden');
  }

  function closeConfirmModal() {
    pendingDeleteId = null;
    document.getElementById('confirmModalOverlay').classList.add('hidden');
  }

  function confirmDelete() {
    if (!pendingDeleteId) return;
    const item = items.find(i => i.id === pendingDeleteId);
    items = items.filter(i => i.id !== pendingDeleteId);
    saveItems();
    closeConfirmModal();
    renderView(currentView);
    toast(`"${item ? item.nombre : 'Artículo'}" eliminado correctamente.`, 'success');
  }

  /* ------------------------------------------------------------------ *
   *  Manejo global de modales (Escape, click fuera)
   * ------------------------------------------------------------------ */
  function anyModalOpen() {
    return !document.getElementById('formModalOverlay').classList.contains('hidden') ||
      !document.getElementById('detailModalOverlay').classList.contains('hidden') ||
      !document.getElementById('confirmModalOverlay').classList.contains('hidden');
  }

  function closeAnyOpenModal() {
    closeFormModal();
    closeDetailModal();
    closeConfirmModal();
  }

  /* ------------------------------------------------------------------ *
   *  Tema oscuro
   * ------------------------------------------------------------------ */
  function applyTheme(theme) {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    const btn = document.getElementById('themeToggle');
    btn.innerHTML = theme === 'dark'
      ? '<i class="fa-solid fa-sun"></i><span>Modo claro</span>'
      : '<i class="fa-solid fa-moon"></i><span>Modo oscuro</span>';
  }

  function toggleTheme() {
    const isDark = document.documentElement.classList.contains('dark');
    const next = isDark ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
  }

  /* ------------------------------------------------------------------ *
   *  Listeners
   * ------------------------------------------------------------------ */
  function setupListeners() {
    // Navegación sidebar
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => goToView(btn.dataset.view));
    });
    document.querySelectorAll('[data-view-link]').forEach(btn => {
      btn.addEventListener('click', () => goToView(btn.dataset.viewLink));
    });

    // Hamburguesa / sidebar móvil
    document.getElementById('hamburger').addEventListener('click', openSidebarMobile);
    document.getElementById('sidebarOverlay').addEventListener('click', closeSidebarMobile);

    // Tema
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);

    // Búsqueda rápida (topbar) -> redirige a inventario y aplica filtro
    document.getElementById('quickSearch').addEventListener('input', (e) => {
      invState.search = e.target.value;
      invState.page = 1;
      document.getElementById('invSearch').value = e.target.value;
      if (currentView !== 'inventario') goToView('inventario');
      else renderInventoryTable();
    });

    // Filtros inventario
    document.getElementById('invSearch').addEventListener('input', (e) => {
      invState.search = e.target.value;
      invState.page = 1;
      renderInventoryTable();
    });
    document.getElementById('filterCategoria').addEventListener('change', (e) => {
      invState.categoria = e.target.value; invState.page = 1; renderInventoryTable();
    });
    document.getElementById('filterEstado').addEventListener('change', (e) => {
      invState.estado = e.target.value; invState.page = 1; renderInventoryTable();
    });
    document.getElementById('filterUbicacion').addEventListener('change', (e) => {
      invState.ubicacion = e.target.value; invState.page = 1; renderInventoryTable();
    });

    // Ordenamiento por encabezado
    document.querySelectorAll('#invTable th[data-sort]').forEach(th => {
      th.addEventListener('click', () => {
        const field = th.dataset.sort;
        if (invState.sortField === field) {
          invState.sortDir = invState.sortDir === 'asc' ? 'desc' : 'asc';
        } else {
          invState.sortField = field;
          invState.sortDir = 'asc';
        }
        renderInventoryTable();
      });
    });

    // Delegación de acciones en la tabla de inventario
    document.querySelector('#invTable tbody').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      if (action === 'view') openDetailModal(id);
      else if (action === 'edit') openFormModal(id);
      else if (action === 'delete') openConfirmModal(id);
    });

    // Botón agregar artículo
    document.getElementById('btnAddItem').addEventListener('click', () => openFormModal(null));

    // Modal formulario
    document.getElementById('formModalClose').addEventListener('click', closeFormModal);
    document.getElementById('formCancel').addEventListener('click', closeFormModal);
    document.getElementById('formSave').addEventListener('click', saveForm);
    document.getElementById('itemForm').addEventListener('submit', (e) => e.preventDefault());
    document.getElementById('formModalOverlay').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closeFormModal();
    });

    // Modal detalle
    document.getElementById('detailModalClose').addEventListener('click', closeDetailModal);
    document.getElementById('detailClose2').addEventListener('click', closeDetailModal);
    document.getElementById('detailModalOverlay').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closeDetailModal();
    });

    // Modal confirmar eliminación
    document.getElementById('confirmModalClose').addEventListener('click', closeConfirmModal);
    document.getElementById('confirmCancel').addEventListener('click', closeConfirmModal);
    document.getElementById('confirmDelete').addEventListener('click', confirmDelete);
    document.getElementById('confirmModalOverlay').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closeConfirmModal();
    });

    // Reportes
    document.getElementById('btnExportCSV').addEventListener('click', exportCSV);
    document.getElementById('btnPrint').addEventListener('click', () => window.print());

    // Teclado: Escape cierra modales, Enter guarda en formulario
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && anyModalOpen()) {
        closeAnyOpenModal();
      }
      if (e.key === 'Enter') {
        const formOpen = !document.getElementById('formModalOverlay').classList.contains('hidden');
        if (formOpen && document.activeElement.tagName !== 'TEXTAREA') {
          e.preventDefault();
          saveForm();
        }
      }
    });
  }

  /* ------------------------------------------------------------------ *
   *  Inicialización
   * ------------------------------------------------------------------ */
  function init() {
    document.getElementById('year').textContent = new Date().getFullYear();
    const savedTheme = localStorage.getItem(THEME_KEY) || 'light';
    applyTheme(savedTheme);

    loadItems();
    populateSelectOptions();
    setupListeners();
    goToView('dashboard');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
