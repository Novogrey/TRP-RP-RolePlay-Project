(function () {
  'use strict';

  const settings = window.TrpSiteSettings;
  const schemes = window.TrpColorSchemes;
  const section = document.getElementById('site-color-schemes');
  if (!settings || !schemes || !section) return;

  const copy = {
    ru: {
      title: 'Цветовая схема', dark: 'Тёмные', medium: 'Средние', light: 'Светлые',
      custom: 'Свои цвета', active: 'Применена', preview: 'Предпросмотр',
      sampleText: 'Как выглядит текст на панели', sampleAction: 'Действие',
      lowContrast: 'Текст сливается с фоном или панелью. Попробуйте поменять его цвет.',
      useCurrent: 'Взять цвета текущей схемы', apply: 'Применить свои цвета',
      background: 'Фон', surface: 'Панели', text: 'Текст', accent: 'Акцент', navigation: 'Навигация'
    },
    en: {
      title: 'Color scheme', dark: 'Dark', medium: 'Medium', light: 'Light',
      custom: 'Custom colors', active: 'Applied', preview: 'Preview',
      sampleText: 'Text on a panel', sampleAction: 'Action',
      lowContrast: 'The text blends into the background or panel. Try changing its color.',
      useCurrent: 'Use current scheme colors', apply: 'Apply custom colors',
      background: 'Background', surface: 'Panels', text: 'Text', accent: 'Accent', navigation: 'Navigation'
    }
  };
  const groups = document.getElementById('settings-scheme-groups');
  const inputsRoot = document.getElementById('settings-color-inputs');
  const custom = document.getElementById('settings-custom-scheme');
  const preview = document.getElementById('settings-color-preview');
  const warning = document.getElementById('settings-color-warning');
  const controls = new Map();
  let language;
  let dirty = false;
  let lastSavedColors;

  function makePreset(preset, lang) {
    const label = document.createElement('label');
    label.className = 'settings-scheme';
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'site-color-scheme';
    radio.value = preset.id;
    const card = document.createElement('span');
    card.className = 'settings-scheme__card';
    const sample = document.createElement('span');
    sample.className = 'settings-scheme__sample';
    sample.setAttribute('aria-hidden', 'true');
    schemes.paint(sample, preset.colors);
    for (const part of ['nav', 'panel', 'accent']) {
      const shape = document.createElement('span');
      shape.className = `settings-scheme__${part}`;
      sample.append(shape);
    }
    const name = document.createElement('span');
    name.className = 'settings-scheme__name';
    name.textContent = preset[lang];
    card.append(sample, name);
    label.append(radio, card);
    return label;
  }

  function renderLanguage(lang) {
    const text = copy[lang];
    section.querySelectorAll('[data-color-copy]').forEach(node => {
      node.textContent = text[node.dataset.colorCopy];
    });
    const fieldsets = ['dark', 'medium', 'light'].map(group => {
      const fieldset = document.createElement('fieldset');
      const legend = document.createElement('legend');
      legend.textContent = text[group];
      const cards = document.createElement('div');
      cards.className = 'settings-scheme-options';
      cards.append(...schemes.presets.filter(preset => preset.group === group).map(preset => makePreset(preset, lang)));
      fieldset.append(legend, cards);
      return fieldset;
    });
    groups.replaceChildren(...fieldsets);
    for (const [field, { label }] of controls) label.textContent = text[field];
  }

  function createColorControls() {
    for (const field of schemes.fields) {
      const row = document.createElement('label');
      row.className = 'settings-color-input';
      const label = document.createElement('span');
      const input = document.createElement('input');
      input.type = 'color';
      const value = document.createElement('span');
      value.className = 'settings-color-hex';
      value.setAttribute('aria-hidden', 'true');
      row.append(label, input, value);
      inputsRoot.append(row);
      controls.set(field, { label, input, value });
    }
  }

  function currentColors() {
    return Object.fromEntries([...controls].map(([field, { input }]) => [field, input.value]));
  }

  function paintPreview() {
    const colors = currentColors();
    schemes.paint(preview, colors);
    for (const [field, { value }] of controls) value.textContent = colors[field].toUpperCase();
    warning.hidden = Math.min(schemes.contrast(colors.text, colors.background), schemes.contrast(colors.text, colors.surface)) >= 4.5;
  }

  function fillInputs(colors) {
    for (const [field, { input }] of controls) input.value = colors[field];
    paintPreview();
  }

  function sync() {
    const preferences = settings.getPreferences();
    if (preferences.language !== language) {
      language = preferences.language;
      renderLanguage(language);
    }
    for (const radio of groups.querySelectorAll('input[type="radio"]')) {
      radio.checked = radio.value === preferences.colorScheme;
    }
    document.getElementById('settings-custom-active').hidden = preferences.colorScheme !== 'custom';
    const savedColors = JSON.stringify(preferences.customColors);
    if (!dirty || savedColors !== lastSavedColors) {
      fillInputs(preferences.customColors || schemes.resolve(preferences.colorScheme));
      dirty = false;
    }
    lastSavedColors = savedColors;
  }

  createColorControls();
  sync();
  custom.open = settings.getPreferences().colorScheme === 'custom';
  groups.addEventListener('change', event => {
    if (event.target.name === 'site-color-scheme' && event.target.checked) {
      settings.setPreferences({ colorScheme: event.target.value });
    }
  });
  inputsRoot.addEventListener('input', () => {
    dirty = true;
    paintPreview();
  });
  document.getElementById('settings-color-copy').addEventListener('click', () => {
    const { colorScheme, customColors } = settings.getPreferences();
    dirty = true;
    fillInputs(schemes.resolve(colorScheme, customColors));
  });
  document.getElementById('settings-color-apply').addEventListener('click', () => {
    dirty = false;
    settings.setPreferences({ colorScheme: 'custom', customColors: currentColors() });
  });
  window.addEventListener('trp-site-settings-change', sync);
})();
