(() => {
  "use strict";

  const paint = window.TrpLiveryPaint;
  const {
    LayerPreview, PaintDocument, MAX_DIMENSION, adjust, bitmap, bucket, composite, copyBitmap, decodeImportedImage,
    drawArea, extractSelection, imageBounds, invertSelection, matchedPixels, pixelSelection, recolorInk, scopePaint,
    shapeSelection, unionBounds, validSize
  } = paint.engine;
  const { effects, interfaceMarkup, loadTemplates, models, templates, tools, translate } = paint.ui;
  const { defaultFont, picker: fontPicker, prepare: prepareFont } = paint.fonts;
  const slots = paint.slots;

  const launch = document.getElementById('livery-paint-open');
  const dialog = document.getElementById('livery-paint');
  const options = {
    color: '#236eae', second: '#f5f6f7', size: 12, strength: 100, tolerance: 20,
    contiguous: true, sampleMerged: true, solid: false, transparent: false, radial: false,
    text: '', bold: false, italic: false
  };
  let selectedFont = defaultFont;
  const selectionTools = new Set(['rect-select', 'ellipse-select', 'lasso']);
  const strokeTools = new Set(['brush', 'pencil', 'eraser', 'clone', 'recolor']);
  const formActions = new Set(['resize', 'canvasSize', 'help', ...Object.keys(effects)]);
  const drawingTools = new Set(['line', 'rectangle', 'ellipse', 'gradient']);
  const zoomLevels = [.05, .1, .125, .167, .25, .333, .5, .667, 1, 1.5, 2, 3, 4, 6, 8, 12, 16];
  const positions = { zoom: 1, x: 0, y: 0, fit: true };
  const thumbnails = new WeakMap();
  let language;
  let project;
  let currentTemplate;
  let currentSlot;
  let selectedModel = 'ziu';
  let activeTool = 'brush';
  let activePanel = 'layers';
  let selection;
  let internalClipboard;
  let gesture;
  let cloneSource;
  let choosingSource = false;
  let spaceHeld = false;
  let loadSequence = 0;
  let importSequence = 0;
  let placement;
  let popup;
  let lastFocus;
  let animation;
  let pendingCoords = '';
  let outline;
  let viewportWidth = 0;
  let viewportHeight = 0;
  let rulerKey = '';
  let initialized = false;
  let refs = {};
  const t = key => translate(language, key);

  function readLanguage() {
    return window.TrpSiteSettings?.getPreferences().language || document.documentElement.lang;
  }

  function syncLanguage(next = readLanguage()) {
    if (next === language) return;
    language = next;
    launch.textContent = t('open');
    if (!initialized) return;
    const inLibrary = !refs.library.hidden;
    const inPanels = refs.panels.classList.contains('paint-panels-open');
    closePopup();
    cancelGesture();
    buildInterface();
    renderOptions();
    updateCursor();
    renderDocument();
    if (inLibrary) showLibrary();
    if (inPanels) refs.panels.classList.add('paint-panels-open');
  }

  function buildInterface() {
    resizeObserver.disconnect();
    dialog.innerHTML = interfaceMarkup(t);
    refs = Object.fromEntries([...dialog.querySelectorAll('[data-ref]')].map(element => [element.dataset.ref, element]));
    viewportWidth = viewportHeight = 0;
    outline = null;
    rulerKey = '';
    refs.viewport.addEventListener('pointerdown', beginPointer);
    refs.viewport.addEventListener('pointermove', movePointer);
    refs.viewport.addEventListener('pointerup', endPointer);
    refs.viewport.addEventListener('pointercancel', cancelGesture);
    refs.viewport.addEventListener('lostpointercapture', event => {
      if (gesture?.id === event.pointerId) cancelGesture();
    });
    refs.viewport.addEventListener('wheel', event => {
      if (!project || gesture) return;
      event.preventDefault();
      zoomStep(event.deltaY < 0 ? 1 : -1, event);
    }, { passive: false });
    refs.viewport.addEventListener('contextmenu', event => event.preventDefault());
    refs.work.hidden = !project;
    refs.library.hidden = Boolean(project);
    setPanel(activePanel);
    renderShell();
    resizeObserver.observe(refs.viewport);
    syncFullscreen();
  }

  function button(name) {
    return dialog.querySelector(`[data-action="${name}"]`);
  }

  function status(key = '') {
    refs.status.textContent = key ? t(key) : '';
  }

  function element(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content) node.textContent = content;
    return node;
  }

  function showLibrary(focus = true) {
    importSequence++;
    refs.work.hidden = true;
    refs.library.hidden = false;
    button('backToWork').hidden = !project;
    renderShell();
    refs.subtitle.textContent = '';
    renderGallery();
    if (focus) refs.models.querySelector('[aria-pressed="true"]')?.focus();
  }

  function showWorkspace() {
    if (!project) return;
    refs.library.hidden = true;
    refs.work.hidden = false;
    renderDocument();
    refs.viewport.focus();
  }

  function renderGallery() {
    const model = selectedModel;
    const modelButtons = models.map(([key, label]) => {
      const node = element('button', '', label);
      node.type = 'button';
      node.dataset.model = key;
      node.setAttribute('aria-pressed', String(selectedModel === key));
      return node;
    });
    refs.models.replaceChildren(...modelButtons);
    refs.gallery.replaceChildren();
    refs.libraryStatus.textContent = t('loading');
    const sections = new Map();
    const tiles = [];
    for (const template of templates) {
      if (template.model !== model) continue;
      if (!sections.has(template.group)) {
        const tiles = element('div', 'paint-gallery-tiles');
        const section = element('div', 'paint-gallery-group');
        section.append(element('h4', '', template.group), tiles);
        refs.gallery.append(section);
        sections.set(template.group, tiles);
      }
      const tile = element('button', 'paint-template');
      tile.type = 'button';
      tile.dataset.template = template.key;
      tile.disabled = true;
      const preview = element('img');
      preview.alt = '';
      preview.loading = 'lazy';
      preview.decoding = 'async';
      tile.append(preview, element('span', '', t(template.label)));
      tiles.push({ tile, preview, key: template.key });
      sections.get(template.group).append(tile);
    }
    const visible = () => selectedModel === model && tiles[0]?.tile.isConnected && !refs.library.hidden;
    loadTemplates(model).then(assets => {
      if (!visible()) return;
      for (const { tile, preview, key } of tiles) {
        preview.src = assets[key];
        tile.disabled = false;
      }
      refs.libraryStatus.textContent = '';
    }).catch(() => {
      if (visible()) refs.libraryStatus.textContent = t('packError');
    });
  }

  async function openTemplate(key) {
    const template = templates.find(item => item.key === key && item.model === selectedModel);
    if (!template || (project?.dirty && !await window.trpConfirm('replace', t('replace')))) return;
    const sequence = ++loadSequence;
    refs.libraryStatus.textContent = t('loading');
    try {
      const assets = await loadTemplates(template.model);
      const image = new Image();
      image.src = assets[template.key];
      await image.decode();
      if (sequence !== loadSequence || !dialog.open || refs.library.hidden || template.model !== selectedModel) return;
      if (!validSize(image.naturalWidth, image.naturalHeight, 2)) throw new Error('Invalid template dimensions');
      activateProject(PaintDocument.fromTemplate(image, t('base'), t('paint'), 'start'), template);
    } catch {
      if (sequence === loadSequence) refs.libraryStatus.textContent = t('imageError');
    }
  }

  function activateProject(nextProject, template, slot) {
    project = nextProject;
    currentTemplate = template;
    currentSlot = slot;
    selectedModel = template.model;
    selection = null;
    cloneSource = null;
    choosingSource = false;
    setTool('brush');
    positions.fit = true;
    showWorkspace();
    status();
  }

  function renderOptions() {
    if (placement) {
      refs.options.hidden = false;
      const { width, height } = project.state;
      const dimension = (key, label, min, max) => `<label>${label} <input type="number" data-placement="${key}" min="${min}" max="${max}"></label>`;
      refs.options.innerHTML = [
        dimension('x', 'X', 0, width - placement.width), dimension('y', 'Y', 0, height - placement.height),
        dimension('width', t('width'), 1, width), dimension('height', t('height'), 1, height),
        `<label><input type="checkbox" data-placement="ratio"${placement.keepRatio ? ' checked' : ''}> ${t('ratio')}</label>`,
        `<button type="button" class="paint-primary" data-action="importApply">${t('importApply')}</button>`,
        `<button type="button" data-action="importCancel">${t('importCancel')}</button>`
      ].join('');
      syncPlacementControls();
      return;
    }
    const normalColor = [...strokeTools, ...drawingTools, 'fill', 'picker', 'text'].includes(activeTool);
    const number = (name, min, max) => `<label>${t(name)} <input type="number" min="${min}" max="${max}" data-option="${name}"></label>`;
    const check = name => `<label><input type="checkbox" data-option="${name}"> ${t(name)}</label>`;
    const color = (name, label = name) => `<label class="paint-color">${t(label)} <input type="color" data-option="${name}"></label>`;
    const toolsWithSize = ['brush', 'eraser', 'clone', 'recolor', 'line', 'rectangle', 'ellipse', 'text'];
    const controls = [`<strong class="paint-tool-title">${t(activeTool)}</strong>`];
    if (normalColor && !['eraser', 'clone'].includes(activeTool)) controls.push(color('color'));
    if (activeTool === 'gradient') controls.push(color('second'),
      `<button type="button" class="paint-icon" data-action="swap" title="${t('swap')}" aria-label="${t('swap')}">⇄</button>`, check('radial'), check('transparent'));
    if (toolsWithSize.includes(activeTool)) controls.push(number('size', 1, 500));
    if (normalColor && activeTool !== 'picker') controls.push(number('strength', 1, 100));
    if (activeTool === 'fill' || activeTool === 'wand') controls.push(number('tolerance', 0, 100), check('contiguous'), check('sampleMerged'));
    if (activeTool === 'recolor') controls.push(color('second', 'oldColor'), number('tolerance', 0, 100), check('sampleMerged'));
    if (activeTool === 'clone') controls.push(check('sampleMerged'), `<button type="button" data-action="cloneSource" aria-pressed="${choosingSource}">${t('cloneSource')}</button>`);
    if (activeTool === 'rectangle' || activeTool === 'ellipse') controls.push(check('solid'));
    if (activeTool === 'text') controls.push(
      `<input type="text" data-option="text" maxlength="160" placeholder="${t('textPlaceholder')}" aria-label="${t('text')}">`,
      `<button type="button" class="paint-font-trigger" data-action="fontPicker" aria-label="${t('chooseFont')}" aria-haspopup="dialog"><span></span><i aria-hidden="true">▾</i></button>`,
      check('bold'), check('italic'));
    refs.options.innerHTML = controls.join('');
    refs.options.hidden = controls.length === 0;
    if (activeTool === 'text') {
      const label = button('fontPicker').firstElementChild;
      label.textContent = selectedFont.name;
      label.style.fontFamily = selectedFont.css;
    }
    for (const input of refs.options.querySelectorAll('[data-option]')) {
      if (input.type === 'checkbox') input.checked = options[input.dataset.option];
      else input.value = options[input.dataset.option];
    }
  }

  function setTool(tool) {
    activeTool = tool;
    choosingSource = false;
    for (const node of refs.tools.querySelectorAll('button')) node.setAttribute('aria-pressed', String(node.dataset.tool === tool));
    renderOptions();
    updateCursor();
    status(tool === 'clone' && !cloneSource ? 'cloneHint' : '');
  }

  function updateCursor() {
    refs.viewport.dataset.cursor = spaceHeld || (!placement && activeTool === 'pan') ? 'pan' : placement ? 'move' : activeTool;
    refs.viewport.classList.toggle('paint-grabbing', gesture?.kind === 'pan' || gesture?.kind === 'placement');
  }

  function renderShell() {
    const editing = Boolean(project) && !refs.work.hidden;
    refs.heading.classList.toggle('paint-sr-only', editing);
    refs.commandButtons.hidden = !editing;
    button('slots').disabled = Boolean(placement);
    button('png').hidden = !editing;
    button('png').disabled = !editing || Boolean(placement);
    button('templates').disabled = !editing || Boolean(placement);
    for (const ref of [refs.commandButtons, refs.documentActions, refs.tools, refs.panels]) ref.inert = Boolean(placement);
  }

  function renderDocument(area) {
    renderShell();
    if (!project) {
      setTool(activeTool);
      return;
    }
    const { width, height, layers } = project.state;
    refs.modelName.textContent = currentTemplate.group;
    const label = currentSlot ? `${t(currentTemplate.label)} · ${currentSlot.name}` : t(currentTemplate.label);
    refs.subtitle.textContent = `${label}${project.dirty ? ' •' : ''}`;
    refs.size.textContent = `${width} × ${height} px`;
    refs.coords.textContent = '';
    if (refs.art.width !== width || refs.art.height !== height) {
      for (const canvas of [refs.art, refs.overlay]) {
        canvas.width = width;
        canvas.height = height;
      }
      outline = null;
      area = undefined;
    }
    button('undo').disabled = project.index === 0;
    button('redo').disabled = project.index + 1 === project.history.length;
    button('up').disabled = layers.at(-1) === project.active;
    button('down').disabled = layers[0] === project.active;
    button('remove').disabled = layers.length === 1;
    button('flatten').disabled = layers.length === 1;
    button('paste').disabled = !internalClipboard;
    renderPanel();
    for (const name of ['crop', 'deselect', 'invertSelection']) button(name).disabled = !selection;
    for (const node of refs.tools.querySelectorAll('button')) node.setAttribute('aria-pressed', String(node.dataset.tool === activeTool));
    if (positions.fit) fitCanvas();
    else positionCanvas();
    renderArtwork(undefined, selection, area);
  }

  function renderLayers() {
    const rows = [...project.state.layers].reverse().map(item => {
      const row = element('div', 'paint-layer');
      const toggle = element('button', 'paint-layer-eye', item.visible ? '◉' : '○');
      toggle.type = 'button';
      toggle.dataset.visibility = item.id;
      toggle.title = `${t(item.visible ? 'hide' : 'show')} · ${item.name}`;
      toggle.setAttribute('aria-label', toggle.title);
      toggle.setAttribute('aria-pressed', String(item.visible));
      const select = element('button', 'paint-layer-name');
      select.type = 'button';
      select.dataset.layer = item.id;
      select.setAttribute('aria-pressed', String(item === project.active));
      select.title = item.name;
      const preview = bitmap(40, 26);
      let cached = thumbnails.get(item.image);
      if (!cached) {
        cached = bitmap(40, 26);
        const scale = Math.min(40 / item.image.width, 26 / item.image.height);
        const width = item.image.width * scale;
        const height = item.image.height * scale;
        cached.getContext('2d').drawImage(item.image, (40 - width) / 2, (26 - height) / 2, width, height);
        thumbnails.set(item.image, cached);
      }
      preview.getContext('2d').drawImage(cached, 0, 0);
      select.append(preview, element('span', '', item.name));
      row.append(select, toggle);
      return row;
    });
    refs.layers.replaceChildren(...rows);
    for (const input of refs.layerSettings.querySelectorAll('[data-property]')) {
      const key = input.dataset.property;
      input.value = key === 'opacity' ? Math.round(project.active.opacity * 100) : project.active[key];
    }
    refs.opacity.textContent = `${Math.round(project.active.opacity * 100)}%`;
  }

  function renderHistory() {
    const rows = project.history.map((state, index) => {
      const row = element('li');
      const item = element('button', '', t(state.label));
      item.type = 'button';
      item.dataset.history = index;
      item.setAttribute('aria-current', index === project.index ? 'step' : 'false');
      row.append(item);
      return row;
    });
    refs.history.replaceChildren(...rows);
    if (activePanel === 'history') scrollToActiveHistory();
  }

  function scrollToActiveHistory() {
    const current = refs.history.querySelector('[aria-current="step"]');
    if (!current) return;
    const { scrollTop, clientHeight } = refs.history;
    const bottom = current.offsetTop + current.offsetHeight;
    if (current.offsetTop < scrollTop) refs.history.scrollTop = current.offsetTop;
    else if (bottom > scrollTop + clientHeight) refs.history.scrollTop = bottom - clientHeight;
  }

  function setPanel(panel) {
    activePanel = panel;
    const layers = panel === 'layers';
    refs.layerPane.hidden = !layers;
    refs.historyPane.hidden = layers;
    button('showLayers').setAttribute('aria-pressed', String(layers));
    button('showHistory').setAttribute('aria-pressed', String(!layers));
  }

  function renderPanel() {
    if (activePanel === 'layers') renderLayers();
    else renderHistory();
  }

  function renderArtwork(draft, liveSelection = selection, area) {
    if (!project || refs.work.hidden) return;
    const { layers } = project.state;
    if (placement) {
      const patch = updatePlacementPreview();
      draft = placement.preview.image;
      if (area !== undefined) area = patch;
      liveSelection = placement.outline;
    }
    if (area !== null) {
      composite(refs.art, draft ? layers.map(item => item.id === project.activeId ? { ...item, image: draft } : item) : layers, area);
    }
    renderOutline(liveSelection);
  }

  function renderOutline(liveSelection) {
    if ((!outline && !liveSelection) || (outline?.selection === liveSelection && outline?.zoom === positions.zoom)) return;
    const context = refs.overlay.getContext('2d');
    if (outline) {
      const { x, y, right, bottom } = outline.bounds;
      context.clearRect(x, y, right - x, bottom - y);
    }
    outline = null;
    if (liveSelection) {
      const unit = 1 / positions.zoom;
      const padding = Math.ceil(unit + 2);
      const { x, y, right, bottom } = liveSelection.bounds;
      outline = { selection: liveSelection, zoom: positions.zoom,
        bounds: { x: x - padding, y: y - padding, right: right + padding, bottom: bottom + padding } };
      context.save();
      context.lineWidth = Math.max(1, unit);
      context.strokeStyle = '#fff';
      context.stroke(liveSelection.path);
      context.setLineDash([4 * unit, 4 * unit]);
      context.strokeStyle = '#141922';
      context.stroke(liveSelection.path);
      context.restore();
    }
  }

  function refreshSelection() {
    for (const name of ['crop', 'deselect', 'invertSelection']) button(name).disabled = !selection;
    renderOutline(selection);
  }

  function positionCanvas() {
    if (!project || refs.work.hidden) return;
    const { width, height } = project.state;
    if (!viewportWidth || !viewportHeight) measureViewport();
    const zoom = positions.zoom;
    refs.sheet.style.width = `${width * zoom}px`;
    refs.sheet.style.height = `${height * zoom}px`;
    const x = viewportWidth / 2 - width * zoom / 2 + positions.x;
    const y = viewportHeight / 2 - height * zoom / 2 + positions.y;
    refs.sheet.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    positionRuler(x, width, zoom);
    refs.sheet.classList.toggle('paint-pixelated', zoom >= 2);
    const label = button('actual').firstElementChild;
    const percent = `${Math.round(zoom * 100)}%`;
    if (label.textContent !== percent) label.textContent = percent;
  }

  function positionRuler(x, width, zoom) {
    const minimumStep = 82 / zoom;
    const power = 10 ** Math.floor(Math.log10(minimumStep));
    const step = Math.max(1, [1, 2, 5, 10].find(factor => factor * power >= minimumStep) * power);
    const pixels = step * zoom;
    const start = Math.max(0, Math.floor(-x / pixels));
    const end = Math.min(Math.floor(width / step), Math.ceil((viewportWidth - x) / pixels));
    const key = `${start}:${end}:${step}:${zoom}:${width}`;
    refs.rulerTrack.style.transform = `translate3d(${x}px, 0, 0)`;
    if (key === rulerKey) return;
    rulerKey = key;
    refs.rulerTrack.style.width = `${width * zoom}px`;
    refs.rulerTrack.style.setProperty('--paint-ruler-tick', `${pixels / 5}px`);
    const labels = [];
    for (let index = start; index <= end; index++) {
      const label = element('span', '', String(step * index));
      label.style.left = `${index * pixels}px`;
      if (viewportWidth - x - index * pixels < 34) label.classList.add('paint-ruler-end');
      labels.push(label);
    }
    refs.rulerTrack.replaceChildren(...labels);
  }

  function measureViewport() {
    viewportWidth = refs.viewport.clientWidth;
    viewportHeight = refs.viewport.clientHeight;
  }

  function fitCanvas() {
    if (!project || refs.work.hidden) return;
    const { width, height } = project.state;
    measureViewport();
    if (!viewportWidth || !viewportHeight) return;
    Object.assign(positions, {
      zoom: Math.min(1, Math.max(.02, Math.min((viewportWidth - 32) / width, (viewportHeight - 32) / height))),
      x: 0, y: 0, fit: true
    });
    positionCanvas();
  }

  function zoomTo(zoom, event) {
    const region = refs.viewport.getBoundingClientRect();
    const x = event ? event.clientX - region.left - region.width / 2 : 0;
    const y = event ? event.clientY - region.top - region.height / 2 : 0;
    const ratio = zoom / positions.zoom;
    Object.assign(positions, { zoom, x: x + (positions.x - x) * ratio, y: y + (positions.y - y) * ratio, fit: false });
    positionCanvas();
    renderOutline(placement ? outline?.selection : selection);
  }

  function zoomStep(direction, event) {
    const epsilon = .001;
    const next = direction > 0
      ? zoomLevels.find(value => value > positions.zoom + epsilon)
      : zoomLevels.findLast(value => value < positions.zoom - epsilon);
    if (next) zoomTo(next, event);
  }

  const resizeObserver = new ResizeObserver(() => {
    measureViewport();
    if (positions.fit) fitCanvas();
    else positionCanvas();
    if (!gesture && !popup) renderOutline(placement ? outline?.selection : selection);
  });

  function pointAt(event, bounds = refs.sheet.getBoundingClientRect()) {
    return { x: (event.clientX - bounds.left) / positions.zoom, y: (event.clientY - bounds.top) / positions.zoom };
  }

  function onImage(point) {
    return point.x >= 0 && point.y >= 0 && point.x < project.state.width && point.y < project.state.height;
  }

  function canImport() {
    return dialog.open && project && refs.library.hidden && !gesture && !popup;
  }

  async function importImage(file) {
    if (!file || !canImport()) return;
    if (!project.active.visible) {
      status('hiddenLayer');
      return;
    }
    const targetProject = project;
    const targetState = project.state;
    const layerId = project.activeId;
    const sequence = ++importSequence;
    const current = () => sequence === importSequence && targetProject === project && targetState === project.state
      && layerId === project.activeId && canImport();
    status('importLoading');
    let decoded;
    try {
      decoded = await decodeImportedImage(file);
      if (!current()) return;
      const { width, height } = project.state;
      const sourceWidth = decoded.naturalWidth || decoded.width;
      const sourceHeight = decoded.naturalHeight || decoded.height;
      const scale = Math.min(1, width / sourceWidth, height / sourceHeight);
      const w = Math.max(1, Math.round(sourceWidth * scale));
      const h = Math.max(1, Math.round(sourceHeight * scale));
      const image = bitmap(w, h);
      const context = image.getContext('2d');
      context.imageSmoothingQuality = 'high';
      context.drawImage(decoded, 0, 0, w, h);
      placement = {
        image, x: Math.floor((width - w) / 2), y: Math.floor((height - h) / 2),
        width: w, height: h, keepRatio: true, ratio: sourceWidth / sourceHeight
      };
      renderOptions();
      renderDocument();
      updateCursor();
      status('importHint');
      refs.viewport.focus({ preventScroll: true });
    } catch (error) {
      if (current()) status(error.message === 'importLarge' ? 'importLarge' : 'importUnsupported');
    } finally {
      decoded?.close?.();
      if (sequence === importSequence && !current() && refs.status.textContent === t('importLoading')) status();
    }
  }

  function updatePlacementPreview() {
    const { image, x, y, width, height } = placement;
    const placed = { x, y, right: x + width, bottom: y + height };
    const previous = placement.bounds;
    if (previous && Object.keys(placed).every(key => previous[key] === placed[key])) return null;
    placement.preview ??= new LayerPreview(project.active.image);
    placement.bounds = placed;
    placement.outline = shapeSelection(project.state.width, project.state.height, 'rect-select',
      { x, y }, { x: placed.right, y: placed.bottom });
    return placement.preview.draw(unionBounds(previous, placed), context => {
      context.imageSmoothingQuality = 'high';
      context.drawImage(image, x, y, width, height);
    });
  }

  function syncPlacementControls() {
    const { width, height } = project.state;
    placement.x = Math.min(width - placement.width, Math.max(0, Math.round(placement.x)));
    placement.y = Math.min(height - placement.height, Math.max(0, Math.round(placement.y)));
    for (const field of refs.options.querySelectorAll('input[type="number"][data-placement]')) {
      if (field.dataset.placement === 'x') field.max = width - placement.width;
      if (field.dataset.placement === 'y') field.max = height - placement.height;
      field.value = placement[field.dataset.placement];
    }
  }

  function updatePlacement(field) {
    if (!placement) return;
    const key = field.dataset.placement;
    if (key === 'ratio') {
      placement.keepRatio = field.checked;
      if (field.checked) placement.ratio = placement.width / placement.height;
      return;
    }
    const value = Number.isFinite(field.valueAsNumber) ? field.valueAsNumber : placement[key];
    placement[key] = Math.round(Math.max(Number(field.min), Math.min(Number(field.max), value)));
    if (placement.keepRatio && (key === 'width' || key === 'height')) {
      const { width, height } = project.state;
      const resizedWidth = key === 'width' ? placement.width : placement.height * placement.ratio;
      placement.width = Math.max(1, Math.round(Math.min(resizedWidth, width, height * placement.ratio)));
      placement.height = Math.max(1, Math.min(height, Math.round(placement.width / placement.ratio)));
    }
    syncPlacementControls();
    renderArtwork(undefined, selection, null);
  }

  function finishPlacement(apply) {
    if (!placement) return;
    importSequence++;
    const area = apply ? updatePlacementPreview() : placement.bounds;
    const image = apply ? placement.preview.image : null;
    placement = null;
    renderOptions();
    updateCursor();
    if (image) {
      selection = null;
      commitImage('importImage', image, area);
      status('importApplied');
    } else {
      renderDocument(area);
      status();
    }
    if (dialog.open) refs.viewport.focus({ preventScroll: true });
  }

  function beginPointer(event) {
    if (!project || gesture || popup || ![0, 1, 2].includes(event.button)) return;
    const start = pointAt(event);
    const isPan = spaceHeld || (!placement && activeTool === 'pan') || event.button === 1;
    if (!isPan && !onImage(start)) return;
    event.preventDefault();
    refs.viewport.focus({ preventScroll: true });
    if (isPan) {
      gesture = { kind: 'pan', id: event.pointerId, x: event.clientX - positions.x, y: event.clientY - positions.y };
      positions.fit = false;
    } else if (placement) {
      const { x, y, width, height } = placement;
      if (event.button !== 0 || start.x < x || start.x >= x + width || start.y < y || start.y >= y + height) return;
      gesture = { kind: 'placement', id: event.pointerId, x: start.x - x, y: start.y - y };
    } else {
      if (activeTool === 'picker' || activeTool === 'fill' || activeTool === 'wand' || activeTool === 'text') {
        applyAt(start, event.button === 2);
        return;
      }
      if (activeTool === 'clone' && (event.altKey || choosingSource || event.button === 2)) {
        cloneSource = start;
        choosingSource = false;
        renderOptions();
        status('cloneReady');
        return;
      }
      if (activeTool === 'clone' && !cloneSource) {
        status('cloneHint');
        return;
      }
      if (!selectionTools.has(activeTool) && !project.active.visible) {
        status('hiddenLayer');
        return;
      }
      const { width, height } = project.state;
      const color = event.button === 2 ? options.second : options.color;
      gesture = { kind: activeTool, id: event.pointerId, start, end: start, last: start, color, points: [start] };
      if (strokeTools.has(activeTool)) {
        gesture.ink = bitmap(width, height);
        if (activeTool === 'clone') gesture.source = options.sampleMerged ? copyBitmap(refs.art) : project.active.image;
        if (activeTool === 'recolor') {
          gesture.ink.getContext('2d', { willReadFrequently: true });
          gesture.sample = options.sampleMerged ? copyBitmap(refs.art) : project.active.image;
          gesture.target = colorChannels(event.button === 2 ? options.color : options.second);
        }
        drawStroke(gesture, start);
      }
      if (activeTool === 'move') {
        if (!selection) selectAll();
        gesture.clip = extractSelection(project.active.image, selection);
      }
    }
    refs.viewport.setPointerCapture(event.pointerId);
    updateCursor();
    drawGestureSoon();
  }

  function colorChannels(color) {
    return color.slice(1).match(/.{2}/g).map(pair => Number.parseInt(pair, 16));
  }

  function applyAt(point, alternate) {
    const { width, height } = project.state;
    const color = alternate ? options.second : options.color;
    const x = Math.floor(point.x);
    const y = Math.floor(point.y);
    if (activeTool === 'picker') {
      const [r, g, b] = refs.art.getContext('2d').getImageData(x, y, 1, 1).data;
      const picked = '#' + [r, g, b].map(value => value.toString(16).padStart(2, '0')).join('');
      options[alternate ? 'second' : 'color'] = picked;
      renderOptions();
      return;
    }
    if (activeTool === 'wand') {
      const sample = options.sampleMerged ? refs.art : project.active.image;
      const pixels = sample.getContext('2d').getImageData(0, 0, width, height);
      selection = pixelSelection(width, height, matchedPixels(pixels, x, y, options.tolerance, options.contiguous));
      refreshSelection();
      return;
    }
    if (!project.active.visible) {
      status('hiddenLayer');
      return;
    }
    if (activeTool === 'text') {
      if (!options.text.trim()) refs.options.querySelector('[data-option="text"]').focus();
      else void placeText(point, color);
      return;
    }
    const image = copyBitmap(project.active.image);
    const channels = colorChannels(color);
    channels.push(Math.round(options.strength * 2.55));
    if (!bucket(image, point, channels, options.tolerance, options.contiguous, options.sampleMerged ? refs.art : null)) return;
    commitImage('fill', scopePaint(image, project.active.image, selection));
  }

  async function placeText(point, color) {
    const { text, strength, italic, bold, size } = options;
    const font = selectedFont;
    const target = project;
    const layer = project.active;
    const targetSelection = selection;
    try {
      if (font.bundled) await prepareFont(font, text);
      if (!dialog.open || refs.work.hidden || project !== target || project.active !== layer || placement) return;
      const image = copyBitmap(layer.image);
      const context = image.getContext('2d');
      context.globalAlpha = strength / 100;
      context.fillStyle = color;
      context.font = `${italic ? 'italic ' : ''}${bold ? 'bold ' : ''}${size}px ${font.css}`;
      context.textBaseline = 'top';
      context.fillText(text, point.x, point.y);
      commitImage('text', scopePaint(image, layer.image, targetSelection));
    } catch {
      if (dialog.open && project === target) status('fontError');
    }
  }

  function drawStroke(draft, point) {
    const context = draft.ink.getContext('2d');
    const from = draft.last;
    const dx = point.x - from.x;
    const dy = point.y - from.y;
    if (!dx && !dy && draft.painted) return;
    const radius = options.size / 2;
    const pad = draft.kind === 'pencil' ? 1 : radius + 2;
    const { width, height } = draft.ink;
    const dirty = imageBounds(width, height, Math.min(from.x, point.x) - pad, Math.min(from.y, point.y) - pad,
      Math.max(from.x, point.x) + pad, Math.max(from.y, point.y) + pad);
    draft.dirty = unionBounds(draft.dirty, dirty);
    draft.painted = true;
    if (draft.kind === 'pencil') {
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
      context.fillStyle = draft.color;
      for (let step = 0; step <= steps; step++) {
        context.fillRect(Math.floor(from.x + dx * step / steps), Math.floor(from.y + dy * step / steps), 1, 1);
      }
    } else if (draft.kind === 'clone') {
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / Math.max(1, radius * .55)));
      const offsetX = draft.start.x - cloneSource.x;
      const offsetY = draft.start.y - cloneSource.y;
      for (let step = 1; step <= steps; step++) {
        const x = from.x + dx * step / steps;
        const y = from.y + dy * step / steps;
        const source = imageBounds(width, height, x - offsetX - pad, y - offsetY - pad,
          x - offsetX + pad, y - offsetY + pad);
        if (!source) continue;
        context.save();
        context.beginPath();
        context.arc(x, y, radius, 0, 2 * Math.PI);
        context.clip();
        drawArea(context, draft.source, source, source.x + offsetX, source.y + offsetY);
        context.restore();
      }
    } else {
      context.fillStyle = context.strokeStyle = draft.color;
      context.lineWidth = options.size;
      context.lineCap = 'round';
      context.beginPath();
      if (!dx && !dy) {
        context.arc(point.x, point.y, radius, 0, 2 * Math.PI);
        context.fill();
      } else {
        context.moveTo(from.x, from.y);
        context.lineTo(point.x, point.y);
        context.stroke();
      }
    }
    draft.last = point;
  }

  function shiftPoint(gesture, point) {
    const { x, y } = gesture.start;
    const dx = point.x - x;
    const dy = point.y - y;
    if (gesture.kind === 'line' || gesture.kind === 'gradient') {
      const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI / 4;
      const length = Math.hypot(dx, dy);
      return { x: x + length * Math.cos(angle), y: y + length * Math.sin(angle) };
    }
    if (['rectangle', 'ellipse', 'rect-select', 'ellipse-select'].includes(gesture.kind)) {
      const size = Math.max(Math.abs(dx), Math.abs(dy));
      return { x: x + (Math.sign(dx) || 1) * size, y: y + (Math.sign(dy) || 1) * size };
    }
    return point;
  }

  function movePointer(event) {
    if (!project || !refs.library.hidden) return;
    if (gesture?.id === event.pointerId && gesture.kind === 'pan') {
      positions.x = event.clientX - gesture.x;
      positions.y = event.clientY - gesture.y;
      drawGestureSoon();
      return;
    }
    const bounds = refs.sheet.getBoundingClientRect();
    const point = pointAt(event, bounds);
    pendingCoords = onImage(point) ? `${Math.floor(point.x)}, ${Math.floor(point.y)}` : '';
    if (gesture?.id !== event.pointerId) {
      drawGestureSoon();
      return;
    }
    if (gesture.kind === 'placement') {
      placement.x = point.x - gesture.x;
      placement.y = point.y - gesture.y;
      drawGestureSoon();
      return;
    }
    const { width, height } = project.state;
    const bounded = { x: Math.max(-width, Math.min(2 * width, point.x)), y: Math.max(-height, Math.min(2 * height, point.y)) };
    gesture.end = event.shiftKey ? shiftPoint(gesture, bounded) : bounded;
    if (gesture.kind === 'lasso') gesture.points.push(gesture.end);
    if (strokeTools.has(gesture.kind)) {
      const coalesced = event.getCoalescedEvents?.();
      if (coalesced?.length) {
        for (const sample of coalesced) {
          const next = pointAt(sample, bounds);
          drawStroke(gesture, {
            x: Math.max(-width, Math.min(2 * width, next.x)), y: Math.max(-height, Math.min(2 * height, next.y))
          });
        }
      }
      else drawStroke(gesture, gesture.end);
    }
    drawGestureSoon();
  }

  function gestureSelection(draft) {
    const { width, height } = project.state;
    return shapeSelection(width, height, draft.kind, draft.start, draft.end, draft.points);
  }

  function eraseSelection(image, target) {
    const blank = bitmap(image.width, image.height);
    return scopePaint(blank, image, target);
  }

  function movePreview(draft) {
    const { clip } = draft;
    if (!clip) return null;
    const { width, height } = project.state;
    const deltaX = Math.round(draft.end.x - draft.start.x);
    const deltaY = Math.round(draft.end.y - draft.start.y);
    if (!draft.preview && !deltaX && !deltaY) return null;
    const x = clip.x + deltaX;
    const y = clip.y + deltaY;
    const moved = imageBounds(width, height, x, y, x + clip.image.width, y + clip.image.height);
    const area = unionBounds(draft.previous ?? selection.bounds, moved);
    draft.preview ??= new LayerPreview(eraseSelection(project.active.image, selection));
    draft.previous = moved;
    return draft.preview.draw(area, context => context.drawImage(clip.image, x, y));
  }

  function strokePreview(draft) {
    const dirty = draft.dirty;
    draft.dirty = null;
    if (!dirty) return null;
    draft.preview ??= new LayerPreview(project.active.image, selection);
    return draft.preview.draw(dirty, (context, region) => {
      context.globalAlpha = options.strength / 100;
      if (draft.kind === 'eraser') context.globalCompositeOperation = 'destination-out';
      if (draft.kind === 'recolor') {
        const ink = recolorInk(draft.ink, draft.sample, draft.target, options.tolerance, region);
        context.drawImage(ink, region.x, region.y);
      } else drawArea(context, draft.ink, region);
    });
  }

  function shapePreview(draft) {
    const { width, height } = project.state;
    const { start, end, kind } = draft;
    const valid = kind === 'rectangle' || kind === 'ellipse'
      ? start.x !== end.x && start.y !== end.y
      : start.x !== end.x || start.y !== end.y;
    const pad = options.size / 2 + 2;
    const next = !valid ? null : kind === 'gradient'
      ? { x: 0, y: 0, right: width, bottom: height }
      : imageBounds(width, height, Math.min(start.x, end.x) - pad, Math.min(start.y, end.y) - pad,
        Math.max(start.x, end.x) + pad, Math.max(start.y, end.y) + pad);
    const area = unionBounds(draft.previous, next);
    draft.previous = next;
    if (!area) return null;
    draft.preview ??= new LayerPreview(project.active.image, selection);
    return draft.preview.draw(area, context => { if (next) drawShape(context, draft); });
  }

  function drawShape(context, draft) {
    const { start, end, color } = draft;
    context.globalAlpha = options.strength / 100;
    const width = Math.abs(end.x - start.x);
    const height = Math.abs(end.y - start.y);
    context.fillStyle = context.strokeStyle = color;
    context.lineWidth = options.size;
    context.lineJoin = context.lineCap = 'round';
    context.beginPath();
    if (draft.kind === 'line') {
      context.moveTo(start.x, start.y);
      context.lineTo(end.x, end.y);
      context.stroke();
    }
    if (draft.kind === 'rectangle' || draft.kind === 'ellipse') {
      if (draft.kind === 'rectangle') context.rect(Math.min(start.x, end.x), Math.min(start.y, end.y), width, height);
      else context.ellipse((start.x + end.x) / 2, (start.y + end.y) / 2, width / 2, height / 2, 0, 0, 2 * Math.PI);
      if (options.solid) context.fill();
      else context.stroke();
    }
    if (draft.kind === 'gradient') {
      const gradient = options.radial
        ? context.createRadialGradient(start.x, start.y, 0, start.x, start.y, Math.hypot(width, height))
        : context.createLinearGradient(start.x, start.y, end.x, end.y);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, options.transparent ? color + '00' : color === options.color ? options.second : options.color);
      context.fillStyle = gradient;
      context.fillRect(0, 0, context.canvas.width, context.canvas.height);
    }
  }

  function gesturePreview(draft) {
    if (draft.ink) return strokePreview(draft);
    if (draft.kind === 'move') return movePreview(draft);
    return shapePreview(draft);
  }

  function drawGestureSoon() {
    if (animation) return;
    animation = requestAnimationFrame(() => {
      animation = 0;
      if (refs.coords.textContent !== pendingCoords) refs.coords.textContent = pendingCoords;
      if (!gesture) return;
      if (gesture.kind === 'pan') positionCanvas();
      else if (gesture.kind === 'placement') {
        syncPlacementControls();
        renderArtwork(undefined, selection, null);
      } else if (selectionTools.has(gesture.kind)) renderOutline(gestureSelection(gesture));
      else {
        const area = gesturePreview(gesture);
        renderArtwork(gesture.preview?.image, gesture.kind === 'move' ? null : selection, area);
      }
    });
  }

  function endPointer(event) {
    if (gesture?.id !== event.pointerId) return;
    if (gesture.kind !== 'pan') movePointer(event);
    const draft = gesture;
    gesture = null;
    updateCursor();
    if (draft.kind === 'pan') {
      positionCanvas();
      return;
    }
    if (draft.kind === 'placement') {
      syncPlacementControls();
      renderArtwork(undefined, selection, null);
      return;
    }
    if (selectionTools.has(draft.kind)) {
      selection = gestureSelection(draft);
      refreshSelection();
      return;
    }
    const moved = draft.kind === 'move';
    const area = gesturePreview(draft);
    const image = draft.preview?.image;
    if (moved) selection = null;
    const edited = draft.ink || draft.kind === 'move' || draft.previous;
    if (image && edited && (!moved || Math.round(draft.end.x - draft.start.x) || Math.round(draft.end.y - draft.start.y))) {
      commitImage(draft.kind, image, area);
    }
    else renderArtwork();
  }

  function cancelGesture() {
    if (!gesture) return;
    const { id } = gesture;
    gesture = null;
    if (refs.viewport.hasPointerCapture(id)) refs.viewport.releasePointerCapture(id);
    updateCursor();
    renderArtwork();
  }

  function commitImage(label, image, area) {
    project.update(label, { image });
    renderDocument(area);
  }

  function selectAll() {
    const { width, height } = project.state;
    selection = shapeSelection(width, height, 'rect-select', { x: 0, y: 0 }, { x: width, y: height });
    refreshSelection();
  }

  function goHistory(index) {
    const { width, height } = project.state;
    if (!project.go(index)) return;
    if (project.state.width !== width || project.state.height !== height) {
      selection = null;
      cloneSource = null;
      positions.fit = true;
    }
    renderDocument();
  }

  function transformImage(action, width, height, parameter) {
    const operations = {
      crop: (context, image) => context.drawImage(image, -parameter.x, -parameter.y),
      resize: (context, image) => {
        context.imageSmoothingQuality = 'high';
        context.drawImage(image, 0, 0, width, height);
      },
      canvasSize: (context, image) => context.drawImage(image, Math.floor((width - image.width) / 2), Math.floor((height - image.height) / 2)),
      rotateRight: (context, image) => {
        context.translate(width, 0);
        context.rotate(Math.PI / 2);
        context.drawImage(image, 0, 0);
      },
      rotateLeft: (context, image) => {
        context.translate(0, height);
        context.rotate(-Math.PI / 2);
        context.drawImage(image, 0, 0);
      },
      flipH: (context, image) => {
        context.translate(width, 0);
        context.scale(-1, 1);
        context.drawImage(image, 0, 0);
      },
      flipV: (context, image) => {
        context.translate(0, height);
        context.scale(1, -1);
        context.drawImage(image, 0, 0);
      }
    };
    if (!project.transform(action, width, height, operations[action])) return false;
    selection = null;
    cloneSource = null;
    positions.fit = true;
    renderDocument();
    return true;
  }

  function openPopup(action) {
    const { width, height } = project.state;
    const sizeForm = action === 'resize' || action === 'canvasSize';
    const effect = effects[action];
    const isHelp = action === 'help';
    const shortcuts = [
      ['undo', 'Ctrl/⌘ Z'], ['redo', 'Ctrl/⌘ Y, Ctrl/⌘ ⇧ Z'], ['png', 'Ctrl/⌘ S'], ['selectAll', 'Ctrl/⌘ A'],
      ['deselect', 'Ctrl/⌘ D'], ['invertSelection', 'Ctrl/⌘ ⇧ A'], ['cut', 'Ctrl/⌘ X'], ['copy', 'Ctrl/⌘ C'],
      ['paste', 'Ctrl/⌘ V'], ['clear', 'Delete'], ['pan', t('space')], ['zoomIn', t('wheel')], ['fit', '0'],
      ...tools.filter(([, , key]) => key).map(([name, , key]) => [name, key])
    ];
    lastFocus = document.activeElement;
    popup = { action, image: null, previewFrame: 0 };
    refs.work.inert = true;
    refs.popup.hidden = false;
    refs.card.innerHTML = `
      <h3 id="paint-popup-title">${t(action)}</h3>
      ${isHelp ? `<dl class="paint-shortcuts">${shortcuts.map(([name, key]) => `<dt>${t(name)}</dt><dd>${key}</dd>`).join('')}</dl><p>${t('bufferHint')}</p>` : ''}
      ${sizeForm ? `
        <div class="paint-dimensions">
          <label>${t('width')} <input type="number" data-form="width" min="1" max="${MAX_DIMENSION}" value="${width}" required></label>
          <label>${t('height')} <input type="number" data-form="height" min="1" max="${MAX_DIMENSION}" value="${height}" required></label>
        </div>
        ${action === 'resize' ? `<label class="paint-check"><input type="checkbox" data-form="ratio" checked> ${t('ratio')}</label>` : ''}
      ` : ''}
      ${effect ? `<label class="paint-effect-value">${t('effectValue')}
        <input type="range" min="${effect[0]}" max="${effect[1]}" value="${effect[2]}" data-form="effect">
        <output data-ref="effectValue">${effect[2]}</output></label>` : ''}
      ${!isHelp && !sizeForm ? `<label class="paint-check"><input type="checkbox" data-form="preview" checked> ${t('preview')}</label>` : ''}
      <p data-ref="popupError" role="status"></p>
      <div class="paint-card-actions">
        <button type="button" data-action="popupClose">${t(isHelp ? 'close' : 'cancel')}</button>
        ${isHelp ? '' : `<button type="button" class="paint-primary" data-action="popupApply">${t('apply')}</button>`}
      </div>`;
    refs.card.querySelector('input:not([type="checkbox"]), button')?.focus();
    if (!sizeForm && !isHelp) previewEffect();
  }

  function closePopup() {
    if (!popup) return;
    if (popup.previewFrame) cancelAnimationFrame(popup.previewFrame);
    popup.dispose?.();
    popup = null;
    refs.popup.hidden = true;
    refs.work.inert = false;
    refs.library.inert = false;
    refs.card.replaceChildren();
    refs.card.classList.remove('paint-card-fonts', 'paint-card-slots');
    if (lastFocus?.isConnected && !lastFocus.closest('details:not([open])')) lastFocus.focus();
    else refs.viewport.focus();
    renderArtwork();
  }

  function openSlots() {
    lastFocus = document.activeElement;
    const panel = popup = { action: 'slots', canSave: Boolean(project && refs.library.hidden) };
    refs.work.inert = true;
    refs.library.inert = true;
    refs.popup.hidden = false;
    refs.card.classList.add('paint-card-slots');
    refs.card.innerHTML = `
      <h3 id="paint-popup-title">${t('slotsTitle')}</h3>
      <p class="paint-slots-note">${t('slotsLocal')}</p>
      <fieldset class="paint-slot-controls">
        ${panel.canSave ? `<form class="paint-slot-create">
          <label for="paint-slot-name">${t('slotName')}</label>
          <div class="paint-slot-actions">
            <input id="paint-slot-name" type="text" maxlength="100" required>
            <button type="submit" class="paint-primary">${t('slotSaveNew')}</button>
          </div>
        </form>` : ''}
        <ul class="paint-slot-list"></ul>
        <div class="paint-slot-actions">
          <button type="button" data-slot-action="export">${t('slotsExport')}</button>
          <button type="button" data-slot-action="import">${t('slotsImport')}</button>
          <input type="file" accept=".json,application/json" hidden>
        </div>
      </fieldset>
      <p class="paint-slot-status" role="status"></p>
      <div class="paint-card-actions"><button type="button" data-action="popupClose">${t('close')}</button></div>`;
    panel.controls = refs.card.querySelector('fieldset');
    panel.list = refs.card.querySelector('.paint-slot-list');
    panel.status = refs.card.querySelector('.paint-slot-status');

    const form = panel.controls.querySelector('form');
    if (form) form.addEventListener('submit', event => {
      event.preventDefault();
      const input = form.querySelector('input');
      const name = input.value.trim();
      if (!name) {
        input.value = '';
        input.reportValidity();
        return;
      }
      void runSlotTask(panel, 'slotSaved', async () => {
        await saveSlot(name);
        input.value = '';
        await renderSlotList(panel);
      });
    });

    const exportButton = panel.controls.querySelector('[data-slot-action="export"]');
    exportButton.addEventListener('click', () => void runSlotTask(panel, 'slotsExported', exportSlots));
    const file = panel.controls.querySelector('input[type="file"]');
    panel.controls.querySelector('[data-slot-action="import"]').addEventListener('click', () => file.click());
    file.addEventListener('change', () => {
      const backup = file.files[0];
      file.value = '';
      if (!backup) return;
      void runSlotTask(panel, 'slotsImported', async () => {
        await slots.importFile(backup);
        await renderSlotList(panel);
      });
    });

    refs.card.querySelector('[data-action="popupClose"]').focus();
    void runSlotTask(panel, '', () => renderSlotList(panel));
  }

  async function runSlotTask(panel, done, task) {
    if (panel.controls.disabled) return;
    panel.controls.disabled = true;
    panel.status.classList.remove('paint-slot-error');
    panel.status.textContent = t('slotBusy');
    try {
      await task();
      panel.status.textContent = done ? t(done) : '';
    } catch {
      panel.status.classList.add('paint-slot-error');
      panel.status.textContent = t('slotsError');
    } finally {
      panel.controls.disabled = false;
    }
  }

  async function renderSlotList(panel) {
    const records = await slots.list();
    const rows = records.map(record => {
      const template = templates.find(item => item.key === record.templateKey);
      const current = record.id === currentSlot?.id;
      const row = element('li', current ? 'paint-slot-current' : '');
      const caption = element('div', 'paint-slot-caption');
      caption.append(element('strong', '', record.name));
      if (template) caption.append(element('span', '', `${template.group} · ${t(template.label)}`));
      const actions = element('div', 'paint-slot-actions');
      const action = (name, label, handler) => {
        const button = element('button', '', t(label));
        button.type = 'button';
        button.dataset.slotAction = name;
        button.addEventListener('click', handler);
        actions.append(button);
      };
      action('open', 'slotOpen', async () => {
        if (project?.dirty && !await window.trpConfirm('open', t('slotOpenConfirm'))) return;
        void runSlotTask(panel, '', async () => {
          const slot = await slots.load(record.id);
          if (popup !== panel) return;
          closePopup();
          activateProject(PaintDocument.fromSlot(slot), template, record);
          status('slotLoaded');
        });
      });
      if (panel.canSave) action('update', current ? 'slotSaveChanges' : 'slotUpdate', async () => {
        if (!current && !await window.trpConfirm('replace', t('slotReplaceConfirm'))) return;
        void runSlotTask(panel, 'slotSaved', async () => {
          await saveSlot(record.name, record.id);
          await renderSlotList(panel);
        });
      });
      action('delete', 'slotDelete', async () => {
        if (!await window.trpConfirm('delete', t('slotDeleteConfirm'))) return;
        void runSlotTask(panel, 'slotRemoved', async () => {
          await slots.remove(record.id);
          if (currentSlot?.id === record.id) {
            currentSlot = undefined;
            project.saved = null;
            renderDocument(null);
          }
          await renderSlotList(panel);
        });
      });
      row.append(caption, actions);
      return row;
    });
    panel.list.replaceChildren(...(rows.length ? rows : [element('li', 'paint-slots-note', t('slotsEmpty'))]));
  }

  async function saveSlot(name, id) {
    const editing = project;
    const { state, activeId } = editing;
    const savedId = await slots.save({ id, name, templateKey: currentTemplate.key, state, activeId });
    editing.saved = state;
    if (project === editing) {
      currentSlot = { id: savedId, name };
      renderDocument(null);
    }
  }

  async function exportSlots() {
    const url = URL.createObjectURL(await slots.exportFile());
    const link = element('a');
    link.href = url;
    link.download = 'trp-livery-slots.json';
    dialog.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  function openFontPicker() {
    refs.card.classList.add('paint-card-fonts');
    lastFocus = document.activeElement;
    refs.work.inert = true;
    refs.popup.hidden = false;
    popup = { action: 'fontPicker' };
    popup.dispose = fontPicker(refs.card, t, selectedFont, options.text, font => {
      selectedFont = font;
      closePopup();
      renderOptions();
      button('fontPicker')?.focus();
    });
  }

  function previewEffect() {
    if (popup.previewFrame) cancelAnimationFrame(popup.previewFrame);
    popup.image = null;
    popup.previewFrame = requestAnimationFrame(() => {
      popup.previewFrame = 0;
      if (!refs.card.querySelector('[data-form="preview"]').checked) {
        renderArtwork();
        return;
      }
      popup.image = effectImage();
      renderArtwork(popup.image);
    });
  }

  function effectImage() {
    const original = project.active.image;
    const value = Number(refs.card.querySelector('[data-form="effect"]')?.value || 0);
    return scopePaint(adjust(original, popup.action, value), original, selection);
  }

  function applyPopup() {
    if (!popup || popup.action === 'help') return;
    const { action } = popup;
    if (action === 'resize' || action === 'canvasSize') {
      const width = Number(refs.card.querySelector('[data-form="width"]').value);
      const height = Number(refs.card.querySelector('[data-form="height"]').value);
      if (!transformImage(action, width, height)) {
        refs.card.querySelector('[data-ref="popupError"]').textContent = t('tooLarge');
        return;
      }
      closePopup();
      return;
    }
    const image = popup.image || effectImage();
    closePopup();
    commitImage(action, image);
  }

  function updatePopup(input) {
    if (input.dataset.form === 'effect' || input.dataset.form === 'preview') {
      const value = refs.card.querySelector('[data-ref="effectValue"]');
      if (value && input.dataset.form === 'effect') value.textContent = input.value;
      previewEffect();
      return;
    }
    if (!['height', 'width'].includes(input.dataset.form) || !refs.card.querySelector('[data-form="ratio"]')?.checked) return;
    const { width, height } = project.state;
    const other = input.dataset.form === 'width' ? 'height' : 'width';
    const ratio = other === 'height' ? height / width : width / height;
    if (input.valueAsNumber > 0) refs.card.querySelector(`[data-form="${other}"]`).value = Math.max(1, Math.round(input.valueAsNumber * ratio));
  }

  async function downloadPng() {
    if (!project) return;
    const documentAtExport = project;
    const { width, height, layers } = documentAtExport.state;
    const name = currentTemplate.key.replace(/_guide$/, '') + '-livery.png';
    const image = bitmap(width, height);
    composite(image, layers);
    try {
      const file = await new Promise(resolve => image.toBlob(resolve, 'image/png'));
      if (!file) throw new Error('Empty image');
      const url = URL.createObjectURL(file);
      const link = element('a');
      link.href = url;
      link.download = name;
      dialog.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      if (project === documentAtExport && refs.library.hidden) {
        status('exported');
      }
    } catch {
      status('pngError');
    }
  }

  function changeImage(action) {
    const { width, height, layers } = project.state;
    if (action === 'undo' || action === 'redo') {
      goHistory(project.index + (action === 'undo' ? -1 : 1));
      return;
    }
    if (action === 'crop' && selection) {
      const { x, y, right, bottom } = selection.bounds;
      if (!transformImage(action, right - x, bottom - y, { x, y })) status('tooLarge');
      return;
    }
    if (action === 'rotateRight' || action === 'rotateLeft') {
      if (!transformImage(action, height, width)) status('tooLarge');
      return;
    }
    if (action === 'flipH' || action === 'flipV') {
      if (!transformImage(action, width, height)) status('tooLarge');
      return;
    }
    if (action === 'add' || action === 'duplicate') {
      const name = action === 'add' ? `${t('layer')} ${layers.length + 1}` : `${project.active.name} · ${t('copySuffix')}`;
      if (project.insert(action, name, action === 'duplicate')) renderDocument();
      else status('tooLarge');
      return;
    }
    if (action === 'remove' && project.remove(action)) renderDocument();
    if (action === 'up' || action === 'down') {
      if (project.reorder(action, action === 'up' ? 1 : -1)) renderDocument();
    }
    if (action === 'flatten' && layers.length > 1) {
      project.flatten(action, t('merged'));
      renderDocument();
    }
  }

  function changeSelection(action) {
    const { width, height } = project.state;
    if (action === 'selectAll') selectAll();
    if (action === 'deselect') {
      selection = null;
      refreshSelection();
    }
    if (action === 'invertSelection' && selection) {
      selection = invertSelection(width, height, selection);
      refreshSelection();
    }
    if (action === 'copy' || action === 'cut') {
      internalClipboard = extractSelection(project.active.image, selection);
      button('paste').disabled = !internalClipboard;
    }
    if (action === 'clear' || (action === 'cut' && internalClipboard)) commitImage(action, eraseSelection(project.active.image, selection));
    if (action === 'paste' && internalClipboard) {
      const image = copyBitmap(project.active.image);
      const { x, y, image: content } = internalClipboard;
      image.getContext('2d').drawImage(content, Math.max(0, Math.min(x, width - content.width)), Math.max(0, Math.min(y, height - content.height)));
      selection = null;
      commitImage(action, image);
    }
  }

  function syncFullscreen() {
    const full = document.fullscreenElement === dialog || dialog.classList.contains('paint-expanded');
    const toggle = button('fullscreen');
    toggle.firstElementChild.textContent = full ? '⊟' : '⛶';
    toggle.title = t(full ? 'exitFullscreen' : 'fullscreen');
    toggle.setAttribute('aria-label', toggle.title);
    toggle.setAttribute('aria-pressed', String(full));
  }

  async function toggleFullscreen() {
    if (document.fullscreenElement === dialog) await document.exitFullscreen();
    else if (dialog.classList.contains('paint-expanded')) dialog.classList.remove('paint-expanded');
    else {
      try {
        await dialog.requestFullscreen();
      } catch {
        dialog.classList.add('paint-expanded');
      }
    }
    syncFullscreen();
  }

  function runAction(action) {
    if (action === 'close') {
      dialog.close();
      return;
    }
    if (action === 'fullscreen') {
      void toggleFullscreen();
      return;
    }
    if (action === 'slots') {
      if (!gesture && !placement && !popup) openSlots();
      return;
    }
    if (action === 'popupClose') {
      closePopup();
      return;
    }
    if (!project) return;
    if (action === 'backToWork') {
      showWorkspace();
      return;
    }
    if (refs.work.hidden) return;
    if (action === 'popupApply') {
      applyPopup();
      return;
    }
    if (gesture || popup) return;
    if (action === 'importApply' || action === 'importCancel') finishPlacement(action === 'importApply');
    else if (placement && !['fit', 'actual', 'zoomIn', 'zoomOut'].includes(action)) return;
    else if (action === 'importImage') refs.importFile.click();
    else if (action === 'fontPicker' && activeTool === 'text') openFontPicker();
    else if (action === 'templates') showLibrary();
    else if (action === 'png') void downloadPng();
    else if (action === 'showLayers' || action === 'showHistory') {
      setPanel(action === 'showLayers' ? 'layers' : 'history');
      renderPanel();
    }
    else if (action === 'panels') {
      const open = refs.panels.classList.toggle('paint-panels-open');
      button('panels').setAttribute('aria-expanded', String(open));
      if (open) refs.panels.querySelector('[data-action="panels"]').focus();
      else button('panels').focus();
    } else if (action === 'zoomOut' || action === 'zoomIn') zoomStep(action === 'zoomIn' ? 1 : -1);
    else if (action === 'actual') zoomTo(1);
    else if (action === 'fit') {
      fitCanvas();
      renderOutline(placement ? outline?.selection : selection);
    } else if (action === 'swap') {
      [options.color, options.second] = [options.second, options.color];
      renderOptions();
    } else if (action === 'cloneSource') {
      choosingSource = !choosingSource;
      renderOptions();
      status(choosingSource ? 'chooseSource' : '');
    } else if (formActions.has(action)) {
      if (Object.hasOwn(effects, action) && !project.active.visible) status('hiddenLayer');
      else openPopup(action);
    } else if (['selectAll', 'deselect', 'invertSelection', 'cut', 'copy', 'paste', 'clear'].includes(action)) changeSelection(action);
    else changeImage(action);
  }

  function handleChange(input) {
    if (input === refs.importFile) {
      const file = input.files[0];
      input.value = '';
      void importImage(file);
      return;
    }
    if (input.dataset.placement) {
      updatePlacement(input);
      return;
    }
    if (input.dataset.option) {
      const key = input.dataset.option;
      if (input.type === 'checkbox') options[key] = input.checked;
      else if (input.type === 'number') {
        if (Number.isFinite(input.valueAsNumber)) options[key] = Math.max(Number(input.min), Math.min(Number(input.max), input.valueAsNumber));
        input.value = options[key];
      } else options[key] = input.value;
      return;
    }
    if (!input.dataset.property || !project || popup || gesture || placement) return;
    const key = input.dataset.property;
    const value = key === 'opacity' ? Number(input.value) / 100 : input.value.trim() || project.active.name;
    if (project.active[key] !== value) {
      project.update(key === 'name' ? 'title' : key, { [key]: value });
      renderDocument(key === 'name' ? null : undefined);
    } else if (key === 'name') input.value = value;
  }

  function handleClick(event) {
    const clicked = event.target.closest('button');
    for (const menu of dialog.querySelectorAll('details[open]')) {
      if (clicked || !menu.contains(event.target)) menu.open = false;
    }
    if (event.target === refs.popup) closePopup();
    if (!clicked) return;
    if (placement && !clicked.dataset.action) return;
    if (clicked.dataset.action) runAction(clicked.dataset.action);
    else if (clicked.dataset.model) {
      selectedModel = clicked.dataset.model;
      loadSequence++;
      renderGallery();
      refs.models.querySelector('[aria-pressed="true"]').focus();
    } else if (clicked.dataset.template) void openTemplate(clicked.dataset.template);
    else if (clicked.dataset.tool && !gesture) setTool(clicked.dataset.tool);
    else if (clicked.dataset.history != null && !gesture) goHistory(Number(clicked.dataset.history));
    else if (clicked.dataset.layer && !gesture) {
      project.activeId = Number(clicked.dataset.layer);
      renderDocument(null);
      refs.layers.querySelector('[aria-pressed="true"].paint-layer-name')?.focus();
    } else if (clicked.dataset.visibility && !gesture) {
      const id = Number(clicked.dataset.visibility);
      const layers = project.state.layers.map(item => item.id === id ? { ...item, visible: !item.visible } : item);
      project.commit(layers.find(item => item.id === id).visible ? 'show' : 'hide', { layers });
      renderDocument();
      refs.layers.querySelector(`[data-visibility="${id}"]`)?.focus();
    }
  }

  function handleKeys(event) {
    if (!dialog.open) return;
    if (popup) {
      if (event.key === 'Enter' && event.target instanceof HTMLInputElement && event.target.type === 'number') {
        event.preventDefault();
        applyPopup();
      }
      if (event.key === 'Tab') {
        const inputs = [...refs.card.querySelectorAll('button:enabled, input:enabled:not([hidden]), select:enabled')];
        if ((event.shiftKey && event.target === inputs[0]) || (!event.shiftKey && event.target === inputs.at(-1))) {
          event.preventDefault();
          (event.shiftKey ? inputs.at(-1) : inputs[0]).focus();
        }
      }
      return;
    }
    if (refs.work.hidden) return;
    if (placement && event.key === 'Enter' && !event.target.closest('button')) {
      event.preventDefault();
      if (event.target.dataset.placement) updatePlacement(event.target);
      if (!gesture) finishPlacement(true);
      return;
    }
    if (event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    const key = event.key.toLowerCase();
    const cmd = event.ctrlKey || event.metaKey;
    let action;
    if (cmd) {
      const commands = { z: event.shiftKey ? 'redo' : 'undo', y: 'redo', s: 'png', a: 'selectAll', d: 'deselect', x: 'cut', c: 'copy' };
      action = key === 'a' && event.shiftKey ? 'invertSelection' : commands[key];
    } else if (!event.altKey) {
      const commands = { delete: 'clear', '+': 'zoomIn', '=': 'zoomIn', '-': 'zoomOut', '0': 'fit' };
      action = commands[key];
      if (key === ' ' && event.target === refs.viewport) {
        event.preventDefault();
        spaceHeld = true;
        updateCursor();
        return;
      }
      const tool = tools.find(([, , shortcut]) => shortcut.toLowerCase() === key);
      if (tool && !gesture && !placement) {
        event.preventDefault();
        setTool(tool[0]);
      }
    }
    if (action) {
      event.preventDefault();
      if (!(event.repeat && action === 'png')) runAction(action);
    }
  }

  paint.open = () => {
    syncLanguage();
    if (!initialized) {
      buildInterface();
      initialized = true;
    }
    selectedModel = document.querySelector('#livery-models input:checked')?.value || 'ziu';
    if (!dialog.open) dialog.showModal();
    document.body.classList.add('livery-paint-active');
    if (project && currentTemplate.model === selectedModel) showWorkspace();
    else showLibrary();
  };

  dialog.addEventListener('click', handleClick);
  dialog.addEventListener('input', ({ target }) => {
    if (target.dataset.option === 'text' || target.type === 'color') handleChange(target);
    if (target.dataset.property === 'opacity') refs.opacity.textContent = `${target.value}%`;
    if (target.dataset.form) updatePopup(target);
  });
  dialog.addEventListener('change', ({ target }) => handleChange(target));
  dialog.addEventListener('keydown', handleKeys);
  dialog.addEventListener('paste', event => {
    if (!canImport() || event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    const files = [...(event.clipboardData?.files ?? [])];
    const file = files.find(item => item.type.startsWith('image/')) || files[0];
    if (file) {
      event.preventDefault();
      void importImage(file);
    } else if (!placement && internalClipboard) {
      event.preventDefault();
      changeSelection('paste');
    }
  });
  dialog.addEventListener('dragover', event => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = canImport() && event.target.closest('.paint-viewport') ? 'copy' : 'none';
  });
  dialog.addEventListener('drop', event => {
    if (!event.dataTransfer.files.length) return;
    event.preventDefault();
    if (event.target.closest('.paint-viewport')) void importImage(event.dataTransfer.files[0]);
  });
  dialog.addEventListener('cancel', event => {
    if (popup) {
      event.preventDefault();
      closePopup();
    } else if (placement) {
      event.preventDefault();
      cancelGesture();
      finishPlacement(false);
    } else if (gesture || document.fullscreenElement === dialog || dialog.classList.contains('paint-expanded')) {
      event.preventDefault();
      if (gesture) cancelGesture();
      else void toggleFullscreen();
    } else if (!refs.library.hidden && project) {
      event.preventDefault();
      showWorkspace();
    }
  });
  dialog.addEventListener('close', () => {
    loadSequence++;
    importSequence++;
    spaceHeld = false;
    cancelGesture();
    finishPlacement(false);
    closePopup();
    if (document.fullscreenElement === dialog) void document.exitFullscreen();
    dialog.classList.remove('paint-expanded');
    document.body.classList.remove('livery-paint-active');
    syncFullscreen();
    launch.focus();
  });
  document.addEventListener('fullscreenchange', () => { if (initialized) syncFullscreen(); });
  window.addEventListener('keyup', event => {
    if (event.code === 'Space' && spaceHeld) {
      spaceHeld = false;
      updateCursor();
    }
  });
  window.addEventListener('blur', () => {
    if (!spaceHeld) return;
    spaceHeld = false;
    updateCursor();
  });
  window.addEventListener('trp-site-settings-change', event => syncLanguage(event.detail.preferences.language));
  window.addEventListener('beforeunload', event => {
    if (!project?.dirty) return;
    event.preventDefault();
    event.returnValue = '';
  });
  syncLanguage();
})();
