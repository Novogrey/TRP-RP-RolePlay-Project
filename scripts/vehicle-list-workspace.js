(function () {
  'use strict';

  const imageBase = new URL('../images/vehicle-previews/', document.currentScript.src);
  const boardSelector = '.table-block tbody > tr:not([hidden]) .tbus-link';
  let selectedBoard = '';
  let search = '';
  let searchTerms = [];
  let filtersOpen = false;
  let searchFrame;
  let currentLayout;
  let previewedRow;

  function normalize(value) {
    return String(value || '').toLocaleLowerCase().replace(/ё/g, 'е').trim();
  }

  function matchesSearch(row) {
    if (!searchTerms.length) return true;
    const text = normalize([
      row.cells[1]?.textContent,
      row.cells[2]?.textContent,
      row.querySelector('.model')?.dataset.modelRaw,
      row.cells[3]?.textContent,
      row.cells[5]?.textContent
    ].join(' '));
    return searchTerms.every(term => text.includes(term));
  }

  function words() {
    const english = document.documentElement.lang === 'en';
    return english ? {
      search: 'Search vehicles',
      placeholder: 'Search vehicles',
      filters: 'Filters',
      noResults: 'No vehicles match your search.',
      details: 'Vehicle details',
      preview: 'Vehicle preview',
      number: 'Fleet number'
    } : {
      search: 'Поиск транспорта',
      placeholder: 'Поиск транспорта',
      filters: 'Фильтры',
      noResults: 'По этому запросу ничего не найдено.',
      details: 'Карточка машины',
      preview: 'Предпросмотр транспорта',
      number: 'Бортовой номер'
    };
  }

  function syncToolbar() {
    const copy = words();
    const input = document.getElementById('vehicle-search');
    const toggle = document.getElementById('vehicle-filters-toggle');
    const panel = document.getElementById('vehicle-filters-panel');
    const heading = document.getElementById('vehicle-preview-heading');
    const empty = document.getElementById('vehicle-search-empty');
    const details = document.getElementById('vehicle-preview-details');
    if (!input || !toggle || !panel) return;
    input.setAttribute('aria-label', copy.search);
    input.placeholder = copy.placeholder;
    if (input.value !== search) input.value = search;
    toggle.textContent = copy.filters;
    toggle.setAttribute('aria-expanded', String(filtersOpen));
    panel.hidden = !filtersOpen;
    if (heading) heading.textContent = copy.preview;
    if (empty) empty.textContent = copy.noResults;
    if (details) details.textContent = copy.details;
  }

  function selectBoard(board) {
    const preview = document.getElementById('vehicle-browser-preview');
    const image = document.getElementById('vehicle-preview-image');
    if (!preview || !image) return;
    const row = board?.closest('tr');
    preview.hidden = !row;
    preview.parentElement.classList.toggle('has-vehicle-preview', Boolean(row));
    const id = board?.dataset.id || '';
    if (previewedRow !== row) {
      previewedRow?.classList.remove('is-previewed');
      row?.classList.add('is-previewed');
      previewedRow = row;
    }
    if (!row) {
      selectedBoard = '';
      return;
    }

    selectedBoard = id;
    const copy = words();
    const model = row.querySelector('.model')?.textContent?.trim() || row.cells[2]?.textContent?.trim() || '—';
    const asset = window.TrpVehicleCatalog?.getPreviewAsset(model);
    const status = row.querySelector('.status, .statusdop');
    const badge = document.getElementById('vehicle-preview-status');
    const name = document.getElementById('vehicle-preview-model');
    const number = document.getElementById('vehicle-preview-number');
    name.textContent = model.replace(/^\(TrP Classic port\)\s*/i, '');
    number.textContent = `${copy.number} ${board.textContent.trim() || id}`;
    badge.hidden = !status?.textContent.trim();
    badge.textContent = status?.textContent.trim() || '';
    badge.dataset.status = status?.dataset.status || '';
    badge.style.backgroundColor = status?.style.backgroundColor || '';
    badge.style.color = status?.style.color || '';
    const url = asset ? new URL(asset, imageBase).href : '';
    image.parentElement.hidden = !url;
    if (url && image.src !== url) image.src = url;
    if (!url) image.removeAttribute('src');
    image.alt = model;
  }

  function refresh() {
    syncToolbar();
    const list = document.getElementById('vehicle-list-content');
    if (!list) return;
    currentLayout = list;
    const boards = [...list.querySelectorAll(boardSelector)];
    for (const link of boards) {
      if (link.localName !== 'button') {
        link.setAttribute('role', 'button');
        link.tabIndex = 0;
      }
    }
    const selected = boards.find(board => board.dataset.id === selectedBoard);
    const next = selected || boards.find(board => {
      const row = board.closest('tr');
      return window.TrpVehicleCatalog?.getPreviewAsset(row.querySelector('.model')?.textContent || row.cells[2]?.textContent);
    }) || boards[0];
    selectBoard(next);
    for (const group of list.querySelectorAll('.vehicle-category, .table-block')) {
      group.hidden = !group.querySelector('tbody > tr:not([hidden])');
    }
    const empty = document.getElementById('vehicle-search-empty');
    if (empty) empty.hidden = boards.length !== 0 || !list.querySelector('tbody > tr');
  }

  window.TrpVehicleWorkspace = { matchesSearch, refresh };

  document.addEventListener('input', ({ target }) => {
    if (target.id !== 'vehicle-search') return;
    search = target.value;
    searchTerms = normalize(search).split(/\s+/).filter(Boolean);
    if (searchFrame) return;
    searchFrame = requestAnimationFrame(() => {
      searchFrame = 0;
      window.applyVehicleListVisibility?.();
    });
  });

  document.addEventListener('click', event => {
    if (event.target.closest('#vehicle-filters-toggle')) {
      filtersOpen = !filtersOpen;
      syncToolbar();
      return;
    }
    if (event.target.closest('#vehicle-sort-reset') && search) {
      search = '';
      searchTerms = [];
      window.applyVehicleListVisibility?.();
      return;
    }
    if (event.target.closest('#vehicle-preview-details')) {
      [...document.querySelectorAll(boardSelector)].find(board => board.dataset.id === selectedBoard)?.click();
      return;
    }
    const row = event.target.closest('#vehicle-list-content .table-block tbody > tr:not([hidden])');
    const board = row?.querySelector('.tbus-link');
    if (!board) return;
    selectBoard(board);
  });

  document.addEventListener('keydown', event => {
    const board = event.target.closest('#vehicle-list-content .tbus-link[role="button"]');
    if (board && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      board.click();
    }
  });

  window.addEventListener('trp-vehicle-database-rendered', refresh);
  window.addEventListener('trp-site-settings-change', refresh);
  new MutationObserver(() => {
    if (document.getElementById('vehicle-list-content') !== currentLayout) {
      syncToolbar();
      window.applyVehicleListVisibility?.();
    }
  }).observe(document.body, { childList: true });

  refresh();
}());
