/* =====================================================
   MedStock - Inventario Médico
   Prototipo 100% HTML + CSS + JavaScript Vanilla
   Persistencia: localStorage
===================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'inventario_medico';
  const THEME_KEY = 'inventario_medico_theme';
  const PAGE_SIZE = 6;

  const CATEGORIES = [
    'Camas',
    'Sillas de ruedas',
    'Mesas de exploración',
    'Lámparas',
    'Monitores',
    'Carros de paro',
    'Mobiliario de oficina clínica',
    'Otros'
  ];

  const LOCATIONS = [
    'Consultorio 1',
    'Consultorio 2',
    'Quirófano',
    'Almacén',
    'Sala de espera',
    'Laboratorio',
    'Emergencias',
    'Hospitalización'
  ];

  const STATUSES = ['Disponible', 'En uso', 'En mantenimiento', 'De baja'];

  const sampleItems = [
    { code:'MED-001', name:'Cama hospitalaria eléctrica', category:'Camas', brand:'Hill-Rom', model:'HR-900', serial:'CH-001-A', location:'Quirófano', status:'Disponible', quantity:5, minStock:2, purchaseDate:'2025-01-15', maintenanceDate:'2026-06-10', description:'Cama eléctrica con ajuste de altura y respaldo.', notes:'Revisión preventiva semestral.' },
    { code:'MED-002', name:'Silla de ruedas estándar', category:'Sillas de ruedas', brand:'Drive Medical', model:'STD-18', serial:'SR-210', location:'Almacén', status:'Disponible', quantity:10, minStock:4, purchaseDate:'2025-03-10', maintenanceDate:'2026-05-04', description:'Silla plegable para traslado general.', notes:'' },
    { code:'MED-003', name:'Mesa de exploración ginecológica', category:'Mesas de exploración', brand:'Medline', model:'GYN-2', serial:'MEG-045', location:'Consultorio 1', status:'En uso', quantity:1, minStock:1, purchaseDate:'2024-11-20', maintenanceDate:'2026-03-11', description:'Mesa con estribos y cajones laterales.', notes:'Stock en nivel mínimo.' },
    { code:'MED-004', name:'Lámpara de examen LED', category:'Lámparas', brand:'Welch Allyn', model:'GS-300', serial:'LED-452', location:'Consultorio 2', status:'Disponible', quantity:3, minStock:1, purchaseDate:'2025-06-01', maintenanceDate:'2026-02-15', description:'Lámpara LED de brazo flexible.', notes:'' },
    { code:'MED-005', name:'Monitor de signos vitales', category:'Monitores', brand:'Mindray', model:'VS-600', serial:'MON-888', location:'Quirófano', status:'En mantenimiento', quantity:2, minStock:2, purchaseDate:'2025-02-13', maintenanceDate:'2026-08-01', description:'Monitor multiparámetro de presión, SpO2 y frecuencia cardíaca.', notes:'Pendiente cambio de batería.' },
    { code:'MED-006', name:'Carro de paro equipado', category:'Carros de paro', brand:'Harloff', model:'Crash-500', serial:'CP-100', location:'Quirófano', status:'Disponible', quantity:1, minStock:1, purchaseDate:'2024-09-15', maintenanceDate:'2026-07-12', description:'Carro de emergencia con cinco cajones y soporte para desfibrilador.', notes:'Verificar sellos cada turno.' },
    { code:'MED-007', name:'Escritorio clínico', category:'Mobiliario de oficina clínica', brand:'MobiCare', model:'EC-120', serial:'ESC-018', location:'Consultorio 1', status:'Disponible', quantity:2, minStock:1, purchaseDate:'2025-08-12', maintenanceDate:'', description:'Escritorio de superficie lavable para área clínica.', notes:'' },
    { code:'MED-008', name:'Silla giratoria para personal', category:'Mobiliario de oficina clínica', brand:'ErgoMed', model:'SG-5', serial:'SG-552', location:'Consultorio 2', status:'En uso', quantity:4, minStock:2, purchaseDate:'2025-04-18', maintenanceDate:'2026-01-22', description:'Silla ergonómica con altura regulable.', notes:'' },
    { code:'MED-009', name:'Camilla de transporte', category:'Camas', brand:'Stryker', model:'Prime-30', serial:'CAM-077', location:'Almacén', status:'De baja', quantity:1, minStock:1, purchaseDate:'2022-10-05', maintenanceDate:'2026-04-08', description:'Camilla para transporte intrahospitalario.', notes:'De baja por desgaste estructural.' },
    { code:'MED-010', name:'Lámpara quirúrgica de techo', category:'Lámparas', brand:'Dräger', model:'Polaris-100', serial:'LQT-020', location:'Quirófano', status:'Disponible', quantity:2, minStock:1, purchaseDate:'2024-12-14', maintenanceDate:'2026-07-25', description:'Lámpara quirúrgica LED de techo.', notes:'' },
    { code:'MED-011', name:'Mesa de mayo', category:'Mesas de exploración', brand:'Meditek', model:'MM-90', serial:'MAY-119', location:'Quirófano', status:'Disponible', quantity:3, minStock:2, purchaseDate:'2025-07-07', maintenanceDate:'2026-05-30', description:'Mesa auxiliar de acero inoxidable.', notes:'' },
    { code:'MED-012', name:'Silla de ruedas pediátrica', category:'Sillas de ruedas', brand:'Invacare', model:'Pedia-14', serial:'SRP-033', location:'Sala de espera', status:'Disponible', quantity:2, minStock:1, purchaseDate:'2025-10-21', maintenanceDate:'2026-06-18', description:'Silla pediátrica plegable con apoyapiés.', notes:'' }
  ].map((item, i) => ({
    id: `sample-${i + 1}`,
    createdAt: new Date(Date.now() - (12 - i) * 86400000).toISOString(),
    updatedAt: new Date(Date.now() - (12 - i) * 86400000).toISOString(),
    ...item
  }));

  let items = loadItems();
  let state = {
    currentView: 'dashboard',
    search: '',
    category: '',
    status: '',
    location: '',
    sortKey: 'updatedAt',
    sortDir: 'desc',
    page: 1,
    detailId: null
  };

  const el = id => document.getElementById(id);

  const dom = {
    sidebar: el('sidebar'),
    sidebarBackdrop: el('sidebarBackdrop'),
    menuToggle: el('menuToggle'),
    themeToggle: el('themeToggle'),
    pageTitle: el('pageTitle'),
    statsGrid: el('statsGrid'),
    lowStockBanner: el('lowStockBanner'),
    recentList: el('recentList'),
    statusChart: el('statusChart'),
    chartLegend: el('chartLegend'),
    inventoryBody: el('inventoryBody'),
    pagination: el('pagination'),
    searchInput: el('searchInput'),
    categoryFilter: el('categoryFilter'),
    statusFilter: el('statusFilter'),
    locationFilter: el('locationFilter'),
    resultCount: el('resultCount'),
    itemModal: el('itemModal'),
    itemForm: el('itemForm'),
    itemModalTitle: el('itemModalTitle'),
    formError: el('formError'),
    detailModal: el('detailModal'),
    detailContent: el('detailContent'),
    detailEditBtn: el('detailEditBtn'),
    toastContainer: el('toastContainer'),
    categoriesGrid: el('categoriesGrid'),
    locationsGrid: el('locationsGrid'),
    reportMetrics: el('reportMetrics'),
    categoryReportBody: el('categoryReportBody'),
    locationReportBody: el('locationReportBody')
  };

  init();

  function init() {
    populateSelects();
    applySavedTheme();
    bindEvents();
    renderAll();
  }

  function loadItems() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sampleItems));
        return [...sampleItems];
      }
      const parsed = JSON.parse(stored);
      return Array.isArray(parsed) ? parsed : [...sampleItems];
    } catch (error) {
      console.warn('No se pudo leer localStorage:', error);
      return [...sampleItems];
    }
  }

  function saveItems() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }

  function populateSelects() {
    fillSelect(el('category'), CATEGORIES, 'Selecciona una categoría');
    fillSelect(el('location'), LOCATIONS, 'Selecciona una ubicación');
    fillSelect(el('status'), STATUSES, null);

    fillSelect(dom.categoryFilter, CATEGORIES, 'Todas las categorías');
    fillSelect(dom.statusFilter, STATUSES, 'Todos los estados');
    fillSelect(dom.locationFilter, LOCATIONS, 'Todas las ubicaciones');
  }

  function fillSelect(select, values, placeholder) {
    select.innerHTML = '';
    if (placeholder !== null) {
      const option = document.createElement('option');
      option.value = '';
      option.textContent = placeholder;
      select.appendChild(option);
    }
    values.forEach(value => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      select.appendChild(option);
    });
  }

  function bindEvents() {
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    document.querySelectorAll('[data-go]').forEach(btn => {
      btn.addEventListener('click', () => switchView(btn.dataset.go));
    });

    dom.menuToggle.addEventListener('click', openSidebar);
    dom.sidebarBackdrop.addEventListener('click', closeSidebar);
    dom.themeToggle.addEventListener('click', toggleTheme);

    el('addItemBtn').addEventListener('click', () => openItemModal());
    el('quickAddBtn').addEventListener('click', () => openItemModal());
    el('generateCodeBtn').addEventListener('click', () => { el('code').value = generateCode(); });

    dom.searchInput.addEventListener('input', e => { state.search = e.target.value.trim().toLowerCase(); state.page = 1; renderInventory(); });
    dom.categoryFilter.addEventListener('change', e => { state.category = e.target.value; state.page = 1; renderInventory(); });
    dom.statusFilter.addEventListener('change', e => { state.status = e.target.value; state.page = 1; renderInventory(); });
    dom.locationFilter.addEventListener('change', e => { state.location = e.target.value; state.page = 1; renderInventory(); });
    el('clearFiltersBtn').addEventListener('click', clearFilters);

    document.querySelectorAll('th[data-sort]').forEach(th => {
      th.addEventListener('click', () => {
        const key = th.dataset.sort;
        if (state.sortKey === key) state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
        else { state.sortKey = key; state.sortDir = 'asc'; }
        state.page = 1;
        renderInventory();
      });
    });

    dom.itemForm.addEventListener('submit', handleFormSubmit);

    document.querySelectorAll('[data-close-modal]').forEach(node => node.addEventListener('click', closeItemModal));
    document.querySelectorAll('[data-close-detail]').forEach(node => node.addEventListener('click', closeDetailModal));

    dom.detailEditBtn.addEventListener('click', () => {
      const item = items.find(x => x.id === state.detailId);
      if (item) {
        closeDetailModal();
        openItemModal(item);
      }
    });

    el('exportCsvBtn').addEventListener('click', exportCsv);
    el('printReportBtn').addEventListener('click', () => window.print());

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (!dom.itemModal.hidden) closeItemModal();
        if (!dom.detailModal.hidden) closeDetailModal();
        closeSidebar();
      }

      if (e.key === 'Enter' && !dom.itemModal.hidden) {
        const tag = document.activeElement?.tagName;
        const type = document.activeElement?.type;
        if (tag !== 'TEXTAREA' && type !== 'submit' && type !== 'button') {
          e.preventDefault();
          dom.itemForm.requestSubmit();
        }
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 820) closeSidebar();
      renderStatusChart();
    });
  }

  function switchView(view) {
    state.currentView = view;
    const titles = { dashboard:'Dashboard', inventory:'Inventario', categories:'Categorías', locations:'Ubicaciones', reports:'Reportes' };
    dom.pageTitle.textContent = titles[view] || 'MedStock';

    document.querySelectorAll('[data-view-panel]').forEach(panel => panel.classList.toggle('active', panel.dataset.viewPanel === view));
    document.querySelectorAll('.nav-item').forEach(btn => btn.classList.toggle('active', btn.dataset.view === view));
    closeSidebar();

    if (view === 'dashboard') renderDashboard();
    if (view === 'inventory') renderInventory();
    if (view === 'categories') renderCategories();
    if (view === 'locations') renderLocations();
    if (view === 'reports') renderReports();
  }

  function openSidebar() {
    dom.sidebar.classList.add('open');
    dom.sidebarBackdrop.classList.add('show');
  }
  function closeSidebar() {
    dom.sidebar.classList.remove('open');
    dom.sidebarBackdrop.classList.remove('show');
  }

  function applySavedTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark') document.body.classList.add('dark');
    updateThemeIcon();
  }
  function toggleTheme() {
    document.body.classList.toggle('dark');
    localStorage.setItem(THEME_KEY, document.body.classList.contains('dark') ? 'dark' : 'light');
    updateThemeIcon();
    renderStatusChart();
  }
  function updateThemeIcon() {
    dom.themeToggle.innerHTML = document.body.classList.contains('dark')
      ? '<i class="fa-solid fa-sun"></i>'
      : '<i class="fa-solid fa-moon"></i>';
  }

  function renderAll() {
    renderDashboard();
    renderInventory();
    renderCategories();
    renderLocations();
    renderReports();
  }

  function renderDashboard() {
    const totalRecords = items.length;
    const available = items.filter(i => i.status === 'Disponible').length;
    const maintenance = items.filter(i => i.status === 'En mantenimiento').length;
    const lowStock = items.filter(isLowStock).length;

    dom.statsGrid.innerHTML = [
      statCard('fa-boxes-stacked', 'Total de artículos', totalRecords, ''),
      statCard('fa-circle-check', 'Artículos disponibles', available, 'teal'),
      statCard('fa-screwdriver-wrench', 'En mantenimiento', maintenance, 'warn'),
      statCard('fa-triangle-exclamation', 'Stock bajo', lowStock, 'danger')
    ].join('');

    if (lowStock > 0) {
      dom.lowStockBanner.classList.remove('hidden');
      dom.lowStockBanner.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i><strong>${lowStock} artículo${lowStock === 1 ? '' : 's'} con stock bajo o en el mínimo.</strong><button class="text-btn" id="viewLowStockBtn">Revisar inventario</button>`;
      el('viewLowStockBtn').addEventListener('click', () => switchView('inventory'));
    } else {
      dom.lowStockBanner.classList.add('hidden');
    }

    const recent = [...items].sort((a,b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0,5);
    dom.recentList.innerHTML = recent.length ? recent.map(i => `
      <div class="recent-item">
        <div class="recent-icon"><i class="fa-solid fa-kit-medical"></i></div>
        <div><strong>${escapeHtml(i.name)}</strong><small>${escapeHtml(i.code)} · ${escapeHtml(i.location || 'Sin ubicación')}</small></div>
        <span class="badge ${statusClass(i.status)}">${escapeHtml(i.status)}</span>
      </div>`).join('') : '<div class="empty-state">No hay registros recientes.</div>';

    renderStatusChart();
  }

  function statCard(icon, label, value, cls) {
    return `<article class="stat-card ${cls}"><div class="stat-icon"><i class="fa-solid ${icon}"></i></div><div><span>${label}</span><strong>${value}</strong></div></article>`;
  }

  function renderStatusChart() {
    const canvas = dom.statusChart;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const cssSize = Math.min(280, Math.max(220, canvas.parentElement?.clientWidth ? canvas.parentElement.clientWidth * .5 : 280));
    canvas.width = cssSize * dpr;
    canvas.height = cssSize * dpr;
    canvas.style.width = `${cssSize}px`;
    canvas.style.height = `${cssSize}px`;

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,cssSize,cssSize);

    const counts = STATUSES.map(status => items.filter(i => i.status === status).length);
    const total = counts.reduce((a,b) => a+b,0) || 1;
    const colors = ['#21865d','#1267a6','#d88a11','#d64545'];
    const center = cssSize / 2;
    const radius = cssSize * .34;
    const thickness = cssSize * .12;
    let start = -Math.PI / 2;

    counts.forEach((count, idx) => {
      const angle = (count / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.strokeStyle = colors[idx];
      ctx.lineWidth = thickness;
      ctx.lineCap = 'round';
      ctx.arc(center, center, radius, start, start + Math.max(0, angle - 0.02));
      ctx.stroke();
      start += angle;
    });

    const computed = getComputedStyle(document.body);
    ctx.fillStyle = computed.getPropertyValue('--text').trim();
    ctx.textAlign = 'center';
    ctx.font = `800 ${Math.round(cssSize*.09)}px Inter, sans-serif`;
    ctx.fillText(String(items.length), center, center - 3);
    ctx.fillStyle = computed.getPropertyValue('--muted').trim();
    ctx.font = `600 ${Math.round(cssSize*.038)}px Inter, sans-serif`;
    ctx.fillText('registros', center, center + cssSize*.07);

    dom.chartLegend.innerHTML = STATUSES.map((status, idx) => `
      <div class="legend-row"><span class="legend-dot" style="background:${colors[idx]}"></span><span>${status}</span><strong>${counts[idx]}</strong></div>
    `).join('');
  }

  function renderInventory() {
    const filtered = getFilteredItems();
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (state.page > totalPages) state.page = totalPages;
    const start = (state.page - 1) * PAGE_SIZE;
    const pageItems = filtered.slice(start, start + PAGE_SIZE);

    dom.resultCount.textContent = `${filtered.length} resultado${filtered.length === 1 ? '' : 's'}`;

    if (!pageItems.length) {
      dom.inventoryBody.innerHTML = `<tr><td class="empty-state" colspan="8"><i class="fa-solid fa-inbox"></i><br>No se encontraron artículos con los criterios actuales.</td></tr>`;
    } else {
      dom.inventoryBody.innerHTML = pageItems.map(item => `
        <tr class="${isLowStock(item) ? 'low-stock-row' : ''}">
          <td><span class="code-chip">${escapeHtml(item.code || '—')}</span></td>
          <td><strong>${escapeHtml(item.name)}</strong></td>
          <td>${escapeHtml(item.category)}</td>
          <td>${escapeHtml(item.location || '—')}</td>
          <td><span class="badge ${statusClass(item.status)}">${escapeHtml(item.status)}</span></td>
          <td class="${isLowStock(item) ? 'low-stock-value' : ''}">${Number(item.quantity)}</td>
          <td>${Number(item.minStock)}</td>
          <td>
            <div class="action-group">
              <button class="table-action" data-action="view" data-id="${item.id}" aria-label="Ver detalle" title="Ver detalle"><i class="fa-solid fa-eye"></i></button>
              <button class="table-action" data-action="edit" data-id="${item.id}" aria-label="Editar" title="Editar"><i class="fa-solid fa-pen"></i></button>
              <button class="table-action delete" data-action="delete" data-id="${item.id}" aria-label="Eliminar" title="Eliminar"><i class="fa-solid fa-trash"></i></button>
            </div>
          </td>
        </tr>`).join('');
    }

    dom.inventoryBody.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = items.find(x => x.id === btn.dataset.id);
        if (!item) return;
        if (btn.dataset.action === 'view') openDetailModal(item);
        if (btn.dataset.action === 'edit') openItemModal(item);
        if (btn.dataset.action === 'delete') deleteItem(item);
      });
    });

    renderPagination(totalPages);
  }

  function getFilteredItems() {
    const filtered = items.filter(item => {
      const haystack = `${item.name} ${item.code} ${item.description || ''}`.toLowerCase();
      return (!state.search || haystack.includes(state.search)) &&
             (!state.category || item.category === state.category) &&
             (!state.status || item.status === state.status) &&
             (!state.location || item.location === state.location);
    });

    return filtered.sort((a,b) => {
      let av = a[state.sortKey];
      let bv = b[state.sortKey];
      if (['quantity','minStock'].includes(state.sortKey)) { av = Number(av); bv = Number(bv); }
      else { av = String(av ?? '').toLowerCase(); bv = String(bv ?? '').toLowerCase(); }
      if (av < bv) return state.sortDir === 'asc' ? -1 : 1;
      if (av > bv) return state.sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }

  function renderPagination(totalPages) {
    if (totalPages <= 1) { dom.pagination.innerHTML = ''; return; }
    let html = `<button class="page-btn" data-page="${state.page - 1}" ${state.page === 1 ? 'disabled' : ''} aria-label="Página anterior"><i class="fa-solid fa-chevron-left"></i></button>`;
    for (let p = 1; p <= totalPages; p++) {
      html += `<button class="page-btn ${p === state.page ? 'active' : ''}" data-page="${p}">${p}</button>`;
    }
    html += `<button class="page-btn" data-page="${state.page + 1}" ${state.page === totalPages ? 'disabled' : ''} aria-label="Página siguiente"><i class="fa-solid fa-chevron-right"></i></button>`;
    dom.pagination.innerHTML = html;
    dom.pagination.querySelectorAll('[data-page]').forEach(btn => btn.addEventListener('click', () => {
      const page = Number(btn.dataset.page);
      if (page >= 1 && page <= totalPages) { state.page = page; renderInventory(); }
    }));
  }

  function clearFilters() {
    state.search = state.category = state.status = state.location = '';
    state.page = 1;
    dom.searchInput.value = '';
    dom.categoryFilter.value = '';
    dom.statusFilter.value = '';
    dom.locationFilter.value = '';
    renderInventory();
  }

  function openItemModal(item = null) {
    dom.itemForm.reset();
    dom.formError.textContent = '';
    el('itemId').value = item?.id || '';
    dom.itemModalTitle.textContent = item ? 'Editar artículo' : 'Agregar artículo';

    if (item) {
      Object.entries(item).forEach(([key, value]) => {
        const field = el(key);
        if (field) field.value = value ?? '';
      });
    } else {
      el('code').value = generateCode();
      el('status').value = 'Disponible';
      el('quantity').value = 1;
      el('minStock').value = 0;
    }

    dom.itemModal.hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(() => el('name').focus(), 50);
  }

  function closeItemModal() {
    dom.itemModal.hidden = true;
    document.body.style.overflow = '';
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(dom.itemForm).entries());
    const id = el('itemId').value;

    data.quantity = Number(data.quantity);
    data.minStock = Number(data.minStock || 0);
    data.code = (data.code || '').trim() || generateCode();
    data.name = (data.name || '').trim();

    if (!data.name || !data.category || !Number.isInteger(data.quantity) || data.quantity < 0) {
      dom.formError.textContent = 'Completa los campos obligatorios: nombre, categoría y una cantidad entera válida.';
      return;
    }
    if (!Number.isInteger(data.minStock) || data.minStock < 0) {
      dom.formError.textContent = 'El stock mínimo debe ser un número entero igual o mayor a 0.';
      return;
    }
    const duplicated = items.some(item => item.code.toLowerCase() === data.code.toLowerCase() && item.id !== id);
    if (duplicated) {
      dom.formError.textContent = 'El código ya existe. Utiliza uno diferente.';
      return;
    }

    if (id) {
      const index = items.findIndex(item => item.id === id);
      if (index === -1) return;
      items[index] = { ...items[index], ...data, updatedAt: new Date().toISOString() };
      showToast('Artículo actualizado', `${data.name} fue modificado correctamente.`);
    } else {
      items.unshift({ id: makeId(), createdAt:new Date().toISOString(), updatedAt:new Date().toISOString(), ...data });
      showToast('Artículo agregado', `${data.name} fue incorporado al inventario.`);
    }

    saveItems();
    closeItemModal();
    renderAll();
  }

  function deleteItem(item) {
    const ok = confirm(`¿Eliminar "${item.name}" (${item.code})? Esta acción no se puede deshacer.`);
    if (!ok) return;
    items = items.filter(x => x.id !== item.id);
    saveItems();
    renderAll();
    showToast('Artículo eliminado', `${item.name} fue eliminado del inventario.`, 'error');
  }

  function openDetailModal(item) {
    state.detailId = item.id;
    const details = [
      ['Código', item.code], ['Nombre', item.name], ['Categoría', item.category], ['Ubicación', item.location || '—'],
      ['Estado', item.status], ['Cantidad', item.quantity], ['Stock mínimo', item.minStock], ['Marca', item.brand || '—'],
      ['Modelo', item.model || '—'], ['Número de serie', item.serial || '—'], ['Fecha de compra', formatDate(item.purchaseDate)], ['Último mantenimiento', formatDate(item.maintenanceDate)]
    ];

    dom.detailContent.innerHTML = `
      <div class="stock-status ${isLowStock(item) ? 'low' : 'ok'}">
        <i class="fa-solid ${isLowStock(item) ? 'fa-triangle-exclamation' : 'fa-circle-check'}"></i>
        <strong>${isLowStock(item) ? 'Stock bajo o en el mínimo' : 'Nivel de stock adecuado'}</strong>
      </div>
      <div class="detail-grid">
        ${details.map(([label,value]) => `<div class="detail-row"><span>${label}</span><strong>${escapeHtml(String(value ?? '—'))}</strong></div>`).join('')}
        <div class="detail-row full"><span>Descripción</span><p>${escapeHtml(item.description || 'Sin descripción.')}</p></div>
        <div class="detail-row full"><span>Notas</span><p>${escapeHtml(item.notes || 'Sin notas.')}</p></div>
      </div>`;

    dom.detailModal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeDetailModal() {
    dom.detailModal.hidden = true;
    document.body.style.overflow = '';
    state.detailId = null;
  }

  function renderCategories() {
    const maxUnits = Math.max(...CATEGORIES.map(c => sum(items.filter(i => i.category === c), 'quantity')), 1);
    dom.categoriesGrid.innerHTML = CATEGORIES.map(category => {
      const group = items.filter(i => i.category === category);
      const units = sum(group, 'quantity');
      const low = group.filter(isLowStock).length;
      return `<article class="summary-card">
        <div class="summary-card-top"><div class="summary-card-icon"><i class="fa-solid fa-layer-group"></i></div><div class="summary-number">${units}</div></div>
        <h3>${escapeHtml(category)}</h3><p>${group.length} registro${group.length === 1 ? '' : 's'} · ${low} con stock bajo</p>
        <div class="mini-bar"><span style="width:${Math.round((units/maxUnits)*100)}%"></span></div>
      </article>`;
    }).join('');
  }

  function renderLocations() {
    const activeLocations = [...new Set([...LOCATIONS, ...items.map(i => i.location).filter(Boolean)])];
    const maxUnits = Math.max(...activeLocations.map(l => sum(items.filter(i => i.location === l), 'quantity')), 1);
    dom.locationsGrid.innerHTML = activeLocations.map(location => {
      const group = items.filter(i => i.location === location);
      const units = sum(group, 'quantity');
      const maintenance = group.filter(i => i.status === 'En mantenimiento').length;
      return `<article class="summary-card">
        <div class="summary-card-top"><div class="summary-card-icon"><i class="fa-solid fa-location-dot"></i></div><div class="summary-number">${units}</div></div>
        <h3>${escapeHtml(location)}</h3><p>${group.length} registro${group.length === 1 ? '' : 's'} · ${maintenance} en mantenimiento</p>
        <div class="mini-bar"><span style="width:${Math.round((units/maxUnits)*100)}%"></span></div>
      </article>`;
    }).join('');
  }

  function renderReports() {
    const totalUnits = sum(items, 'quantity');
    const low = items.filter(isLowStock).length;
    const inUse = items.filter(i => i.status === 'En uso').length;
    const maintenance = items.filter(i => i.status === 'En mantenimiento').length;

    dom.reportMetrics.innerHTML = [
      ['Registros', items.length], ['Unidades totales', totalUnits], ['Stock bajo', low], ['En mantenimiento', maintenance]
    ].map(([label,value]) => `<div class="report-metric"><span>${label}</span><strong>${value}</strong></div>`).join('');

    dom.categoryReportBody.innerHTML = CATEGORIES.map(category => {
      const group = items.filter(i => i.category === category);
      return `<tr><td>${escapeHtml(category)}</td><td>${group.length}</td><td>${sum(group,'quantity')}</td><td>${group.filter(isLowStock).length}</td></tr>`;
    }).join('');

    const activeLocations = [...new Set([...LOCATIONS, ...items.map(i => i.location).filter(Boolean)])];
    dom.locationReportBody.innerHTML = activeLocations.map(location => {
      const group = items.filter(i => i.location === location);
      return `<tr><td>${escapeHtml(location)}</td><td>${group.length}</td><td>${sum(group,'quantity')}</td><td>${group.filter(i => i.status === 'En mantenimiento').length}</td></tr>`;
    }).join('');
  }

  function exportCsv() {
    const headers = ['Código','Nombre','Categoría','Marca','Modelo','Número de serie','Ubicación','Estado','Cantidad','Stock mínimo','Fecha de compra','Último mantenimiento','Descripción','Notas'];
    const keys = ['code','name','category','brand','model','serial','location','status','quantity','minStock','purchaseDate','maintenanceDate','description','notes'];
    const rows = [headers, ...items.map(item => keys.map(key => item[key] ?? ''))];
    const csv = '\uFEFF' + rows.map(row => row.map(csvEscape).join(',')).join('\r\n');
    const blob = new Blob([csv], { type:'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inventario_medico_${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('CSV generado', 'El inventario completo se exportó correctamente.');
  }

  function csvEscape(value) {
    const str = String(value ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  }

  function showToast(title, message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'error' : ''}`;
    toast.innerHTML = `<i class="fa-solid ${type === 'error' ? 'fa-circle-xmark' : 'fa-circle-check'}"></i><div><strong>${escapeHtml(title)}</strong><span>${escapeHtml(message)}</span></div>`;
    dom.toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 3600);
  }

  function isLowStock(item) {
    return Number(item.quantity) <= Number(item.minStock);
  }

  function statusClass(status) {
    return `badge-${String(status || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,'-')}`;
  }

  function generateCode() {
    const nums = items.map(i => Number(String(i.code || '').match(/(\d+)/)?.[1] || 0));
    const next = Math.max(0, ...nums) + 1;
    return `MED-${String(next).padStart(3,'0')}`;
  }

  function makeId() {
    return (crypto?.randomUUID?.() || `item-${Date.now()}-${Math.random().toString(16).slice(2)}`);
  }

  function formatDate(value) {
    if (!value) return '—';
    const [y,m,d] = value.split('-').map(Number);
    if (!y || !m || !d) return value;
    return new Date(y, m - 1, d).toLocaleDateString('es-BO', { year:'numeric', month:'short', day:'2-digit' });
  }

  function sum(arr, key) {
    return arr.reduce((acc,item) => acc + Number(item[key] || 0), 0);
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#039;','"':'&quot;'}[c]));
  }
})();
