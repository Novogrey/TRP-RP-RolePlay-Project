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
  let photoIndex = 0;
  let photos = [];
  let modelPreview = '';
  let infoOpen = false;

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
      previous: 'Previous photo', next: 'Next photo', photoInfo: 'Photo details', author: 'Author',
      number: 'Fleet number'
    } : {
      search: 'Поиск транспорта',
      placeholder: 'Поиск транспорта',
      filters: 'Фильтры',
      noResults: 'По этому запросу ничего не найдено.',
      details: 'Карточка машины',
      previous: 'Предыдущая фотография', next: 'Следующая фотография', photoInfo: 'Сведения о фотографии', author: 'Автор',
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
    if (!input || !toggle || !panel) return;
    input.setAttribute('aria-label', copy.search);
    input.placeholder = copy.placeholder;
    if (input.value !== search) input.value = search;
    toggle.textContent = copy.filters;
    toggle.setAttribute('aria-expanded', String(filtersOpen));
    panel.hidden = !filtersOpen;
    if (heading) heading.textContent = copy.details;
    if (empty) empty.textContent = copy.noResults;
  }

  function showPhoto() {
    const image = document.getElementById('vehicle-preview-image');
    const media = image.parentElement;
    const info = document.getElementById('vehicle-photo-info');
    const toggle = document.getElementById('vehicle-photo-info-toggle');
    const previous = document.getElementById('vehicle-photo-prev');
    const next = document.getElementById('vehicle-photo-next');
    const counter = document.getElementById('vehicle-photo-count');
    const photo = photos[photoIndex];
    const url = photo?.url || modelPreview;
    const copy = words();
    const english = document.documentElement.lang === 'en';
    media.hidden = !url;
    if (url && image.src !== url) image.src = url;
    else if (!url) image.removeAttribute('src');
    previous.hidden = next.hidden = counter.hidden = photos.length < 2;
    previous.setAttribute('aria-label', copy.previous);
    next.setAttribute('aria-label', copy.next);
    counter.textContent = photos.length ? `${photoIndex + 1} / ${photos.length}` : '';
    toggle.setAttribute('aria-label', copy.photoInfo);
    toggle.setAttribute('aria-expanded', String(infoOpen));
    media.classList.toggle('is-photo', Boolean(photo));
    media.classList.toggle('shows-info', infoOpen);

    info.replaceChildren();
    if (photo) {
      const place = english ? photo.depot_en || photo.depot_ru : photo.depot_ru || photo.depot_en;
      const event = english ? photo.event_en || photo.event_ru || photo.event : photo.event_ru || photo.event || photo.event_en;
      const line = [place, photo.date].filter(Boolean).join(' · ');
      if (line) {
        const caption = document.createElement('span');
        caption.textContent = line;
        info.append(caption);
      }
      if (photo.author) {
        const byline = document.createElement('span');
        const authorUrl = window.TrpVehiclePhotos.url(photo.authorUrl);
        byline.append(`${copy.author}: `);
        if (authorUrl) {
          const author = document.createElement('a');
          author.textContent = photo.author;
          author.href = authorUrl;
          author.target = '_blank';
          author.rel = 'noopener noreferrer';
          byline.append(author);
        } else byline.append(photo.author);
        info.append(byline);
      }
      if (event) {
        const caption = document.createElement('span');
        caption.textContent = event;
        info.append(caption);
      }
    }
    toggle.hidden = info.hidden = !info.childElementCount;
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

    const priorUrl = selectedBoard === id ? photos[photoIndex]?.url : '';
    if (selectedBoard !== id) infoOpen = false;
    selectedBoard = id;
    const copy = words();
    const model = row.querySelector('.model')?.textContent?.trim() || row.cells[2]?.textContent?.trim() || '—';
    const asset = window.TrpVehicleCatalog?.getPreviewAsset(model);
    const status = row.querySelector('.status, .statusdop');
    const badge = document.getElementById('vehicle-preview-status');
    const name = document.getElementById('vehicle-preview-model');
    const number = document.getElementById('vehicle-preview-number');
    name.textContent = model.replace(/^\(TrP Classic port\)\s*/i, '');
    name.setAttribute('aria-label', `${copy.details} · ${name.textContent}`);
    number.textContent = `${copy.number} ${board.textContent.trim() || id}`;
    badge.hidden = !status?.textContent.trim();
    badge.textContent = status?.textContent.trim() || '';
    badge.dataset.status = status?.dataset.status || '';
    badge.style.backgroundColor = status?.style.backgroundColor || '';
    badge.style.color = status?.style.color || '';
    const gallery = window.TrpVehiclePhotos;
    photos = (gallery?.forBoard(id) ?? []).map(photo => ({ ...photo, url: gallery.url(photo.img) }));
    photoIndex = Math.max(0, photos.findIndex(photo => photo.url === priorUrl));
    modelPreview = asset ? new URL(asset, imageBase).href : '';
    image.alt = model;
    showPhoto();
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
    if (event.target.closest('#vehicle-preview-model')) {
      [...document.querySelectorAll(boardSelector)].find(board => board.dataset.id === selectedBoard)?.click();
      return;
    }
    const photoButton = event.target.closest('#vehicle-photo-prev, #vehicle-photo-next, #vehicle-photo-info-toggle');
    if (photoButton) {
      if (photoButton.id === 'vehicle-photo-info-toggle') infoOpen = !infoOpen;
      else if (photos.length) photoIndex = (photoIndex + photos.length + (photoButton.id === 'vehicle-photo-next' ? 1 : -1)) % photos.length;
      showPhoto();
      return;
    }
    const row = event.target.closest('#vehicle-list-content .table-block tbody > tr:not([hidden])');
    const board = row?.querySelector('.tbus-link');
    if (!board) return;
    selectBoard(board);
  });

  document.addEventListener('error', event => {
    if (event.target.id !== 'vehicle-preview-image') return;
    if (photos[photoIndex]) {
      photos.splice(photoIndex, 1);
      photoIndex = Math.min(photoIndex, Math.max(photos.length - 1, 0));
    } else modelPreview = '';
    showPhoto();
  }, true);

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
