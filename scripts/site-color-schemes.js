(function () {
  'use strict';

  const storageKey = 'trp-site-settings-state';
  const fields = ['background', 'surface', 'text', 'accent', 'navigation'];
  const presets = [
    ['obsidian', 'dark', 'Обсидиан', 'Obsidian', '#08090b', '#15171c', '#f0f1f3', '#a8bfff', '#0b0c10'],
    ['dark', 'dark', 'Классическая тёмная', 'Classic dark', '#0a0a0a', '#1f1f1f', '#d0d0d0', '#5a9fff', '#1a1a1a'],
    ['midnight', 'dark', 'Полночь', 'Midnight', '#101827', '#1d2b42', '#edf4ff', '#93b7ff', '#0d1421'],
    ['pine', 'dark', 'Хвоя', 'Pine', '#101b17', '#1c332a', '#e7f4ec', '#85d8b0', '#0d2019'],
    ['slate', 'medium', 'Сланец', 'Slate', '#4b5668', '#374252', '#f6f8fc', '#a8ceff', '#273142'],
    ['clay', 'medium', 'Глина', 'Clay', '#c4a89e', '#e5cdc3', '#302121', '#8e3846', '#493135'],
    ['sage', 'medium', 'Шалфей', 'Sage', '#a7b0a2', '#d2dbcc', '#25372f', '#275d48', '#34493e'],
    ['light', 'light', 'Классическая светлая', 'Classic light', '#f1f3f8', '#ffffff', '#182335', '#0967ce', '#f8f9fd'],
    ['paper', 'light', 'Бумага', 'Paper', '#f6efe3', '#fffbf3', '#372a22', '#9c4a28', '#372a22'],
    ['frost', 'light', 'Иней', 'Frost', '#eaf2f8', '#fafcff', '#1b3249', '#1d5da3', '#213b54']
  ].map(([id, group, ru, en, ...values]) => ({
    id, group, ru, en, colors: Object.fromEntries(fields.map((field, index) => [field, values[index]]))
  }));
  if (typeof module === 'object' && module.exports) {
    module.exports = { presets };
    return;
  }
  const byId = new Map(presets.map(preset => [preset.id, preset]));
  let appliedColors;
  let appliedId;
  let switchFrame;

  function previewRequested(feature) {
    const previewKey = 'trp-' + feature + '-preview';
    const mode = new URLSearchParams(window.location.search).get(feature);
    let preview = mode === 'preview';
    try {
      if (preview) window.sessionStorage.setItem(previewKey, '1');
      else if (mode === 'off') window.sessionStorage.removeItem(previewKey);
      else preview = window.sessionStorage.getItem(previewKey) === '1';
    } catch {
      // The explicit preview link also works when session storage is blocked.
    }
    return preview;
  }

  function applyLiquidGlass(scriptUrl) {
    const root = document.documentElement;
    const preview = previewRequested('liquid-glass');
    const { userAgent, platform, userAgentData } = window.navigator;
    const reportedPlatform = userAgentData?.platform || platform;
    const otherDevice = /Android|Windows|CrOS|Linux/i.test(`${reportedPlatform} ${userAgent}`);
    const appleDevice = !otherDevice && /\b(?:iPhone|iPad|iPod|Macintosh|MacIntel|MacPPC|macOS|visionOS)\b/i.test(`${reportedPlatform} ${userAgent}`);
    if (!appleDevice && !preview) {
      delete root.dataset.trpLiquidGlass;
      return;
    }

    if (!document.getElementById('trp-liquid-glass-style')) {
      const stylesheet = document.createElement('link');
      stylesheet.id = 'trp-liquid-glass-style';
      stylesheet.rel = 'stylesheet';
      stylesheet.href = new URL('../css/site-liquid-glass.css?v=3', scriptUrl).href;
      const animation = document.createElement('script');
      animation.src = new URL('./site-liquid-glass.js?v=2', scriptUrl).href;
      document.head.append(stylesheet, animation);
    }
    root.dataset.trpLiquidGlass = preview ? 'preview' : 'apple';
  }

  function normalizeCustom(value, fallbackId) {
    if (!value || typeof value !== 'object') return null;
    const fallback = (byId.get(fallbackId) || byId.get('light')).colors;
    return Object.fromEntries(fields.map(field => {
      const color = value[field];
      return [field, typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color) ? color.toLowerCase() : fallback[field]];
    }));
  }

  function normalizeId(id, customColors, fallback) {
    if (byId.has(id) || (id === 'custom' && customColors)) return id;
    return fallback === 'dark' ? 'dark' : 'light';
  }

  function resolve(id, customColors) {
    return id === 'custom' && customColors ? customColors : (byId.get(id) || byId.get('light')).colors;
  }

  function luminance(hex) {
    const channels = hex.slice(1).match(/../g).map(channel => {
      const value = Number.parseInt(channel, 16) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  }

  function contrast(first, second) {
    const a = luminance(first) + 0.05;
    const b = luminance(second) + 0.05;
    return Math.max(a, b) / Math.min(a, b);
  }

  function readableText(background) {
    return luminance(background) > 0.179 ? '#000000' : '#ffffff';
  }

  function mode(id, customColors) {
    return readableText(resolve(id, customColors).background) === '#ffffff' ? 'dark' : 'light';
  }

  function paint(element, colors) {
    for (const field of fields) element.style.setProperty(`--trp-scheme-${field}`, colors[field]);
    element.style.setProperty('--trp-scheme-on-accent', readableText(colors.accent));
    element.style.setProperty('--trp-scheme-on-nav', readableText(colors.navigation));
    element.style.setProperty('--trp-scheme-nav-highlight',
      contrast(colors.accent, colors.navigation) >= 4.5 ? colors.accent : readableText(colors.navigation));
    element.style.setProperty('--trp-scheme-accent-ink',
      contrast(colors.accent, colors.surface) >= 4.5 ? colors.accent : colors.text);
  }

  function apply(preferences) {
    const root = document.documentElement;
    const dark = preferences.theme === 'dark';
    const id = preferences.colorScheme;
    const usesPalette = root.hasAttribute('data-trp-classic-palette') || (id !== 'light' && id !== 'dark');
    const colors = resolve(id, preferences.customColors);
    const changed = appliedId !== id || fields.some(field => colors[field] !== appliedColors?.[field]);
    if (changed) {
      // Paint the palette before restoring transitions, including during rapid switches.
      root.classList.add('trp-palette-switch');
      window.cancelAnimationFrame(switchFrame);
      switchFrame = window.requestAnimationFrame(() => {
        switchFrame = window.requestAnimationFrame(() => root.classList.remove('trp-palette-switch'));
      });
    }

    root.classList.toggle('trp-theme-dark', dark);
    document.body?.classList.toggle('dark-mode', dark);
    const button = document.getElementById('theme-btn');
    const icon = dark ? '☀️' : '🌙';
    if (button && button.textContent !== icon) button.textContent = icon;
    if (!changed) return;
    if (usesPalette) {
      paint(root, colors);
      root.dataset.trpPalette = id;
      root.style.colorScheme = preferences.theme;
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colors.navigation);
    } else {
      delete root.dataset.trpPalette;
      root.style.removeProperty('color-scheme');
    }
    appliedColors = colors;
    appliedId = id;
  }

  function restoreStandalone() {
    let preferences;
    let fallback;
    try {
      preferences = JSON.parse(window.localStorage.getItem(storageKey) || '{}')?.preferences;
      fallback = preferences?.theme || window.localStorage.getItem('theme');
    } catch {
      return;
    }
    const customColors = normalizeCustom(preferences?.customColors, fallback);
    const colorScheme = normalizeId(preferences?.colorScheme, customColors, fallback);
    apply({ theme: mode(colorScheme, customColors), colorScheme, customColors });
  }

  // Only one seasonal preview can be active in a tab. Liquid Glass is independent.
  function seasonPreview() {
    const params = new URLSearchParams(window.location.search);
    const key = 'trp-season-preview';
    const selected = ['halloween', 'new-year'].find(name => params.get(name) === 'preview');
    try {
      if (selected) window.sessionStorage.setItem(key, selected);
      else {
        const saved = window.sessionStorage.getItem(key);
        if (saved !== 'halloween' && saved !== 'new-year') return;
        if (params.get(saved) !== 'off') return saved;
        window.sessionStorage.removeItem(key);
      }
    } catch {
      // Explicit links still work without session storage.
    }
    return selected;
  }

  // Follow local calendar days, including tabs left open overnight.
  function watchSeasons(scriptUrl) {
    let timer;
    let active;
    let sheets = [];

    function stylesheet(file) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.media = 'screen';
      link.href = new URL('../css/' + file, scriptUrl).href;
      document.head.append(link);
      return link;
    }

    function sync() {
      window.clearTimeout(timer);
      const now = new Date();
      const month = now.getMonth();
      const day = now.getDate();
      let season = seasonPreview();
      if (!season && ((month === 9 && day >= 28) || (month === 10 && day === 1))) season = 'halloween';
      if (!season && ((month === 11 && day >= 20) || (month === 0 && day <= 10))) season = 'new-year';

      if (active !== season) {
        sheets.forEach(link => link.remove());
        sheets = season ? [
          stylesheet('seasonal.css?v=1'),
          stylesheet(season === 'halloween' ? 'halloween.css?v=1' : 'new-year.css?v=2')
        ] : [];
        active = season;
      }

      const root = document.documentElement.dataset;
      if (season === 'new-year') root.trpNewYear = month === 0 ? 'january' : 'december';
      else delete root.trpNewYear;
      if (season === 'halloween') root.trpHalloween = 'on';
      else delete root.trpHalloween;

      const midnight = new Date(now.getFullYear(), month, day + 1);
      timer = window.setTimeout(sync, midnight - now);
    }

    sync();
    window.addEventListener('pageshow', event => { if (event.persisted) sync(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  }

  window.TrpColorSchemes = { storageKey, fields, presets, normalizeCustom, normalizeId, resolve, contrast, mode, paint, apply };
  const scriptUrl = document.currentScript?.src;
  if (scriptUrl) {
    // Hide the browsing caret after a pointer click, but keep keyboard navigation visible.
    const root = document.documentElement;
    document.addEventListener('pointerdown', () => root.toggleAttribute('data-trp-pointer', true), true);
    document.addEventListener('keydown', event => {
      if (event.key.startsWith('Arrow') || ['Tab', 'Home', 'End', 'PageUp', 'PageDown', 'F7'].includes(event.key)) {
        root.removeAttribute('data-trp-pointer');
      }
    }, true);
    watchSeasons(scriptUrl);
    applyLiquidGlass(scriptUrl);
    window.addEventListener('pageshow', event => {
      if (event.persisted) applyLiquidGlass(scriptUrl);
    });
  }
  if (document.currentScript?.hasAttribute('data-restore-palette')) {
    restoreStandalone();
    window.addEventListener('pageshow', event => {
      if (event.persisted) restoreStandalone();
    });
    window.addEventListener('storage', event => {
      if (event.key === storageKey || event.key === 'theme' || event.key === null) restoreStandalone();
    });
  }
})();
