(() => {
  'use strict';

  const server = typeof module === 'object' && module.exports;
  const asset = server ? null : new URL('.', document.currentScript.src);
  const root = server ? null : new URL('../', asset);
  const normalize = value => String(value).normalize('NFKC').toLowerCase().replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const copy = {
    ru: {
      title: 'Поиск по сайту', placeholder: 'Команда, документ или раздел', close: 'Закрыть поиск',
      clear: 'Очистить запрос', shortcuts: 'Быстрые ссылки', loading: 'Загрузка поиска…',
      empty: 'Ничего не найдено.', failed: 'Доступен поиск по разделам. Загрузить поиск по тексту ещё раз?',
      retry: 'Повторить', move: 'Перейти к результату', open: 'Открыть', exit: 'Закрыть',
      results: (shown, total) => shown === total ? `Найдено: ${total}` : `Показано ${shown} из ${total}`
    },
    en: {
      title: 'Search the site', placeholder: 'Command, document or section', close: 'Close search',
      clear: 'Clear search', shortcuts: 'Quick links', loading: 'Loading search…',
      empty: 'No results found.', failed: 'Section search is available. Retry loading full-text search?',
      retry: 'Retry', move: 'Move between results', open: 'Open', exit: 'Close',
      results: (shown, total) => shown === total ? `Results: ${total}` : `Showing ${shown} of ${total}`
    }
  };
  const categories = {
    docs: ['Документы', 'Documentation', '<path d="M5 4h6a3 3 0 0 1 3 3v13a3 3 0 0 0-3-3H5zM14 7a3 3 0 0 1 3-3h3v13h-3a3 3 0 0 0-3 3"/>'],
    forms: ['Формы', 'Forms', '<path d="M7 3h7l4 4v14H7zM14 3v5h4M10 12h5m-5 4h5"/>'],
    editor: ['Редакторы', 'Editors', '<path d="m5 17 10-10 3 3-10 10H5zM14 8l3 3m0-6 2-2 2 2-2 2"/>'],
    commands: ['Команды', 'Commands', '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m7 9 3 3-3 3m6 0h4"/>'],
    transport: ['Транспорт', 'Transport', '<rect x="5" y="4" width="14" height="14" rx="3"/><path d="M5 12h14M8 18v2m8-2v2"/>'],
    page: ['Страницы', 'Pages', '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 9h16"/>']
  };
  const quickLinks = [
    ['other/commands/', 'Команды сервера', 'Server commands'],
    ['documentation/charter/', 'Устав проекта', 'Project charter'],
    ['other/vehicle_list/', 'Список транспорта', 'Vehicle list'],
    ['other/editors_and_generators/vehicle_spawn_generator/', 'Генератор спавна', 'Spawn generator']
  ];
  const language = () => (window.TrpSiteSettings?.getPreferences().language ?? document.documentElement.lang) === 'en' ? 'en' : 'ru';
  const strings = () => copy[language()];
  const icon = path => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + path + '</svg>';
  const magnifier = icon('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>');
  const cross = icon('<path d="m6 6 12 12M18 6 6 18"/>');
  const arrow = icon('<path d="M5 12h14m-5-5 5 5-5 5"/>');
  const russianEnding = /(?:иями|ями|ами|ого|его|ому|ему|иях|ях|ах|ые|ие|ой|ый|ий|ая|яя|ов|ев|ам|ям|ом|ем|а|я|ы|и|у|ю|е|о)$/u;
  const formWord = /^(?:анкет(?:а|у|ы|е|ой)?|заявлени(?:е|я|ю|и|ем)|форм(?:а|у|ы|е|ой)|applications?|forms?)$/u;
  const formConnector = /^(?:на|в|для|по|for|to|of|the|an?)$/u;

  function searchTerm(word) {
    if (!/^[а-я]{5,}$/u.test(word)) return word;
    const stem = word.replace(russianEnding, '');
    return stem.length >= 5 ? stem : word;
  }

  function formSubjectWords(query) {
    const words = query.split(' ');
    if (!words.some(word => formWord.test(word))) return;
    return words.filter(word => !formWord.test(word) && !formConnector.test(word));
  }

  function isFormPage(page) {
    return page.path.startsWith('forms/') && !page.path.startsWith('forms/tests/');
  }

  function matchesFormTitle(page, formTerms) {
    return formTerms !== undefined && isFormPage(page) &&
      formTerms.every(term => page.searchTitle.includes(term));
  }

  function oneTypo(first, second) {
    if (first.length > second.length) return oneTypo(second, first);
    if (first.length < 5 || second.length - first.length > 1) return false;
    let position = 0;
    while (position < first.length && first[position] === second[position]) position++;
    if (first.length < second.length) return first.slice(position) === second.slice(position + 1);
    return first.slice(position + 1) === second.slice(position + 1) ||
      (first[position] === second[position + 1] && first[position + 1] === second[position] &&
        first.slice(position + 2) === second.slice(position + 2));
  }

  function typoTitleRank(page, terms) {
    const missing = terms.filter(term => !page.searchTitle.includes(term));
    if (!missing.length || !missing.every(term => page.titleWords.some(word => oneTypo(term, word)))) return 0;
    return terms.length - missing.length + 1;
  }

  let dialog;
  let input;
  let results;
  let status;
  let clear;
  let retry;
  let index;
  let stylesheetTask;
  let indexTask;
  let opening = false;

  function loadStyles() {
    if (stylesheetTask) return stylesheetTask;
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = new URL('../css/site-search.css?v=3', asset);
    stylesheetTask = new Promise((resolve, reject) => {
      stylesheet.onload = resolve;
      stylesheet.onerror = reject;
      document.head.append(stylesheet);
    }).catch(() => {
      stylesheet.remove();
      stylesheetTask = undefined;
    });
    return stylesheetTask;
  }

  function loadIndex() {
    if (indexTask) return indexTask;
    const script = document.createElement('script');
    script.src = new URL('site-search-index.js?v=3', asset);
    indexTask = new Promise((resolve, reject) => {
      script.onload = () => {
        const pages = window.TrpSiteSearchPages;
        delete window.TrpSiteSearchPages;
        if (Array.isArray(pages) && pages.length) resolve(pages);
        else reject(new Error('Invalid search index'));
      };
      script.onerror = () => reject(new Error('Search index unavailable'));
      document.head.append(script);
    }).then(preparePages).catch(error => {
      indexTask = undefined;
      throw error;
    }).finally(() => script.remove());
    return indexTask;
  }

  function preparePages(pages) {
    return pages.map(page => {
      const aliases = page.aliases || [];
      const searchTitle = normalize([page.title, page.english, ...aliases, decodeURIComponent(page.path)].join(' '));
      return {
        ...page,
        title: /[а-яё]/i.test(page.title) ? page.title : aliases.find(name => /[а-яё]/i.test(name)) || page.title,
        english: /[а-яё]/i.test(page.english) ? aliases.find(name => !/[а-яё]/i.test(name)) || page.english : page.english,
        searchTitle,
        titleWords: [...new Set(searchTitle.split(' ').map(searchTerm))],
        searchDescription: normalize(page.description),
        matches: page.matches.map(([text, translated, id]) => ({
          text, translated, id, key: normalize(text + ' ' + translated)
        }))
      };
    });
  }

  function navigationPages() {
    const pages = new Map(quickLinks.map(([path, title, english]) => [path, { path, title, english, matches: [], description: '' }]));
    for (const link of document.querySelectorAll('.navbar a[href]')) {
      const url = new URL(link.href);
      if (url.protocol !== root.protocol || url.host !== root.host || !url.pathname.startsWith(root.pathname)) continue;
      if (link.getAttribute('href').startsWith('#')) continue;
      const path = url.pathname.slice(root.pathname.length).replace(/index\.html$/, '') || './';
      const title = link.textContent.trim();
      if (pages.has(path) || !title) continue;
      const english = link.dataset.en || title;
      pages.set(path, { path, title, english, matches: [], description: '' });
    }
    return preparePages([...pages.values()]);
  }

  function category(path) {
    if (path.startsWith('documentation/')) return categories.docs;
    if (path.startsWith('forms/')) return categories.forms;
    if (path.startsWith('other/editors_and_generators/')) return categories.editor;
    if (path === 'other/commands/') return categories.commands;
    if (path === 'other/vehicle_list/') return categories.transport;
    return categories.page;
  }

  function pageUrl(path, id, base = root) {
    const url = new URL(path, base);
    if (url.protocol !== base.protocol || url.host !== base.host || !url.pathname.startsWith(base.pathname) || url.username || url.password) return;
    if (url.protocol === 'file:' && url.pathname.endsWith('/')) url.pathname += 'index.html';
    if (id) url.hash = id;
    return url;
  }

  function matchPages(query, pages, english, base) {
    const title = normalize(query);
    if (!title) return { entries: [] };
    const formWords = formSubjectWords(title);
    const formSubject = formWords?.join(' ');
    const formTerms = formWords?.map(searchTerm);
    const terms = title.split(' ').map(searchTerm);
    const matches = new Map();
    const approximate = new Map();

    for (const page of pages) {
      const formMatch = matchesFormTitle(page, formTerms);
      const titleMatch = terms.every(term => page.searchTitle.includes(term));
      const typoRank = formMatch || titleMatch ? 0 : Math.max(typoTitleRank(page, terms),
        formTerms && isFormPage(page) ? typoTitleRank(page, formTerms) : 0);
      if (!formMatch && !titleMatch && !typoRank) continue;
      const url = pageUrl(page.path, '', base);
      if (!url) continue;
      const key = decodeURIComponent(url.pathname);
      const exact = [page.title, page.english, ...(page.aliases || [])].some(name => {
        const label = normalize(name);
        return label === title || (formMatch && label === formSubject);
      });
      const rank = typoRank || (exact ? 2 : 1);
      const results = typoRank ? approximate : matches;
      if (rank > (results.get(key)?.rank || 0)) {
        results.set(key, { url: url.href, title: english ? page.english : page.title, rank });
      }
    }

    const entries = [...(matches.size ? matches : approximate).values()].sort((first, second) => second.rank - first.rank);
    const destination = entries[0]?.rank > (entries[1]?.rank || 0) ? entries[0] : undefined;
    return { entries: entries.slice(0, 4), destination };
  }

  async function findPages(query) {
    const pages = index || await loadIndex().catch(() => []);
    return matchPages(query, [...navigationPages(), ...pages], language() === 'en', root);
  }

  function addResult(list, { path, title, excerpt, id, terms = [] }) {
    const [ru, en, glyph] = category(path);
    const url = pageUrl(path, id);
    if (!url) return;
    const row = document.createElement('li');
    const link = document.createElement('a');
    link.href = url;
    link.innerHTML = '<span class="trp-search-result-icon">' + icon(glyph) + '</span>' +
      '<span class="trp-search-result-main"><strong></strong><small></small></span>' +
      '<span class="trp-search-result-arrow">' + arrow + '</span>';
    link.querySelector('strong').textContent = title;
    const detail = link.querySelector('small');
    if (excerpt) {
      const pattern = terms.map(term => term.replace(/е/g, '[её]')).join('|');
      if (pattern) {
        const parts = excerpt.split(new RegExp('(' + pattern + ')', 'giu'));
        for (const [position, part] of parts.entries()) {
          if (position % 2 === 0) detail.append(part);
          else {
            const highlight = document.createElement('mark');
            highlight.textContent = part;
            detail.append(highlight);
          }
        }
      } else detail.textContent = excerpt;
    } else detail.textContent = language() === 'en' ? en : ru;
    row.append(link);
    list.append(row);
  }

  function rankPages(value, pages) {
    const query = normalize(value);
    const formTerms = formSubjectWords(query)?.map(searchTerm);
    const terms = query.split(' ');
    const stems = terms.map(searchTerm);
    const exact = value => terms.every(term => value.includes(term));
    const includes = value => stems.every((stem, position) => value.includes(terms[position]) || value.includes(stem));
    const ranked = [];
    for (const page of pages) {
      const match = page.matches.find(entry => exact(entry.key)) || page.matches.find(entry => includes(entry.key));
      const titleMatch = includes(page.searchTitle) || matchesFormTitle(page, formTerms);
      if (!titleMatch && !match && !includes(page.searchDescription)) continue;
      const rank = Number(titleMatch) * 8 + Number(exact(page.searchTitle)) * 4 +
        Number(Boolean(match)) * 2 + Number(Boolean(match && exact(match.key)));
      ranked.push({ page, match, rank });
    }
    if (!ranked.length) {
      for (const page of pages) {
        const rank = Math.max(typoTitleRank(page, stems),
          formTerms && isFormPage(page) ? typoTitleRank(page, formTerms) : 0);
        if (rank) ranked.push({ page, rank });
      }
    }
    ranked.sort((left, right) => right.rank - left.rank);
    return { ranked, stems };
  }

  function render() {
    const words = strings();
    const query = normalize(input.value);
    results.replaceChildren();
    clear.hidden = !input.value;
    retry.hidden = true;
    dialog.querySelector('.trp-search-content').scrollTop = 0;
    dialog.querySelector('.trp-search-keyboard').hidden = false;
    if (!query) {
      status.textContent = words.shortcuts;
      for (const [path, ru, en] of quickLinks) addResult(results, { path, title: language() === 'en' ? en : ru });
      return;
    }
    const failed = status.dataset.failed === 'true';
    const pages = index || (failed ? navigationPages() : null);
    if (!pages) {
      status.textContent = words.loading;
      dialog.querySelector('.trp-search-keyboard').hidden = true;
      return;
    }
    const { ranked, stems } = rankPages(query, pages);
    const english = language() === 'en';
    const visible = ranked.slice(0, 20);
    for (const { page, match } of visible) {
      const text = (english && match?.translated) || match?.text || page.description;
      const position = normalize(text).indexOf(stems[0]);
      const start = Math.max(0, position - 48);
      const excerpt = (start ? '…' : '') + text.slice(start, start + 185) + (text.length > start + 185 ? '…' : '');
      addResult(results, { path: page.path, title: english ? page.english : page.title, excerpt, id: match?.id, terms: stems });
    }
    dialog.querySelector('.trp-search-keyboard').hidden = !visible.length;
    retry.hidden = !failed;
    status.textContent = failed ? words.failed : visible.length ? words.results(visible.length, ranked.length) : words.empty;
  }

  function localize() {
    paintNews();
    const words = strings();
    const button = document.getElementById('trp-site-search-toggle');
    if (button) {
      button.title = words.title;
      button.setAttribute('aria-label', words.title);
    }
    if (!dialog?.isConnected) return;
    for (const node of dialog.querySelectorAll('[data-copy]')) node.textContent = words[node.dataset.copy];
    input.placeholder = words.placeholder;
    input.setAttribute('aria-label', words.title);
    dialog.querySelector('.trp-search-close').setAttribute('aria-label', words.close);
    clear.setAttribute('aria-label', words.clear);
  }

  function createDialog() {
    dialog = document.createElement('dialog');
    dialog.className = 'trp-site-search';
    dialog.setAttribute('aria-labelledby', 'trp-site-search-title');
    dialog.innerHTML = `
      <div class="trp-search-head">
        <h2 id="trp-site-search-title" data-copy="title"></h2>
        <button type="button" class="trp-search-close">${cross}</button>
      </div>
      <div class="trp-search-field">
        ${magnifier}
        <input type="search" autocomplete="off" maxlength="160" autofocus>
        <button type="button" class="trp-search-clear" hidden>${cross}</button>
      </div>
      <div class="trp-search-content">
        <p role="status"></p>
        <button type="button" class="trp-search-retry" data-copy="retry" hidden></button>
        <ul></ul>
      </div>
      <div class="trp-search-keyboard" aria-hidden="true">
        <span><kbd>↑</kbd><kbd>↓</kbd><span data-copy="move"></span></span>
        <span><kbd>Enter</kbd><span data-copy="open"></span></span>
        <span><kbd>Esc</kbd><span data-copy="exit"></span></span>
      </div>`;
    input = dialog.querySelector('input');
    results = dialog.querySelector('ul');
    status = dialog.querySelector('[role="status"]');
    clear = dialog.querySelector('.trp-search-clear');
    retry = dialog.querySelector('.trp-search-retry');
    input.addEventListener('input', render);
    dialog.querySelector('.trp-search-close').addEventListener('click', () => dialog.close());
    clear.addEventListener('click', () => {
      input.value = '';
      render();
      input.focus();
    });
    retry.addEventListener('click', () => void refreshIndex());
    results.addEventListener('click', event => {
      if (event.target.closest('a') && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) dialog.close();
    });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    });
    dialog.addEventListener('keydown', event => {
      if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        dialog.close();
        return;
      }
      if (event.key === 'Enter' && document.activeElement === input && normalize(input.value)) results.querySelector('a')?.click();
      if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
      const links = [...results.querySelectorAll('a')];
      const active = links.indexOf(document.activeElement);
      if (active < 0 && document.activeElement !== input) return;
      const target = event.key === 'ArrowDown' ? links[active + 1] : links[active - 1] || input;
      if (target) {
        event.preventDefault();
        target.focus();
      }
    });
    document.body.append(dialog);
  }

  async function refreshIndex() {
    delete status.dataset.failed;
    render();
    try {
      index = await loadIndex();
    } catch {
      status.dataset.failed = 'true';
    }
    render();
  }

  async function open(query) {
    if (opening || document.querySelector('dialog[open]:not(.trp-site-search)')) return;
    if (dialog?.open) {
      if (typeof query === 'string') {
        input.value = query;
        render();
      }
      input.focus();
      return;
    }
    opening = true;
    try {
      await loadStyles();
      if (document.querySelector('dialog[open]')) return;
      if (!dialog?.isConnected) createDialog();
      localize();
      if (typeof query === 'string') input.value = query;
      dialog.showModal();
      input.focus();
      if (index) render();
      else void refreshIndex();
    } finally {
      opening = false;
    }
  }

  const indexKey = 'trp-news-index-v1';
  const readKey = 'trp-news-read-v1';
  function readList(key) {
    try {
      const list = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(list)) return list.filter(item => typeof item === 'string');
    } catch { /* Private browsing can disable storage. */ }
    return [];
  }
  function remember(key, list) {
    try { localStorage.setItem(key, JSON.stringify(list)); } catch { /* Use memory only. */ }
  }
  let newsIndex = [];
  let seen = new Set();
  function paintNews() {
    const link = document.getElementById('trp-news-toggle');
    if (!link) return;
    const count = newsIndex.reduce((n, item) => n + Number(!seen.has(item)), 0);
    const title = language() === 'en' ? 'News' : 'Новости';
    const label = count ? title + (language() === 'en' ? ', unread ' : ', непрочитанных ') + count : title;
    link.title = label;
    link.setAttribute('aria-label', label);
    const badge = link.lastElementChild;
    badge.hidden = !count;
    badge.textContent = count > 99 ? '99+' : String(count);
  }
  function changeIndex(list) {
    newsIndex = [...new Set(list.filter(item => /^[a-f0-9]{24}\.\d+$/.test(item)))];
    remember(indexKey, newsIndex);
    paintNews();
  }
  function mount() {
    const nav = document.querySelector('.navbar-container');
    if (!nav || nav.querySelector('#trp-site-search-toggle')) return;
    const launcher = document.createElement('button');
    launcher.type = 'button';
    launcher.id = 'trp-site-search-toggle';
    launcher.className = 'theme-btn';
    launcher.setAttribute('aria-haspopup', 'dialog');
    launcher.innerHTML = magnifier;
    launcher.style.cssText = 'display:grid;place-items:center;flex:none;width:40px;min-width:40px;padding-inline:0';
    launcher.querySelector('svg').setAttribute('width', '18');
    launcher.querySelector('svg').setAttribute('height', '18');
    let actions = nav.querySelector('.trp-nav-tools');
    if (!actions) {
      actions = document.createElement('div');
      actions.className = 'trp-nav-tools';
      actions.style.cssText = 'display:flex;align-items:center;gap:6px;flex-shrink:0;margin-inline-start:auto';
      const menu = nav.querySelector('.menu-toggle');
      if (menu) {
        nav.append(actions);
        actions.append(menu);
      } else nav.append(actions);
    }
    actions.prepend(launcher);
    const news = document.createElement('a');
    news.id = 'trp-news-toggle';
    news.className = 'theme-btn';
    news.href = new URL('news/', root).href;
    news.style.cssText = 'display:grid;place-items:center;position:relative;overflow:visible;flex:none;width:40px;min-width:40px;padding:0;text-decoration:none;line-height:1;font-size:17px';
    news.innerHTML = '<span aria-hidden="true">📰</span><span hidden aria-hidden="true" style="position:absolute;inset:-6px -5px auto auto;min-width:18px;padding:0 4px;background:#d82442;color:white;border-radius:20px;font:bold 11px/18px Arial;text-align:center"></span>';
    actions.prepend(news);
    localize();
  }

  if (server) {
    module.exports = { preparePages, matchPages, rankPages, pageUrl, quickLinks };
    return;
  }
  newsIndex = readList(indexKey);
  seen = new Set(readList(readKey));
  window.TrpNews = {
    read: key => seen.has(key),
    mark(keys) {
      const stored = readList(readKey);
      seen = new Set([...stored, ...seen, ...keys]);
      remember(readKey, [...seen]);
      paintNews();
      window.dispatchEvent(new Event('trp-news-read'));
    },
    get index() { return newsIndex.slice(); },
    changeIndex
  };
  window.addEventListener('trp-news-index', event => changeIndex(event.detail));
  window.addEventListener('storage', event => {
    if (event.key === readKey || event.key === indexKey || !event.key) {
      newsIndex = readList(indexKey);
      seen = new Set(readList(readKey));
      paintNews();
      window.dispatchEvent(new Event('trp-news-read'));
    }
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      newsIndex = readList(indexKey);
      seen = new Set(readList(readKey));
      paintNews();
    }
  });
  window.TrpSiteSearch = { findPages, open };
  mount();
  function openLinkedSearch() {
    if (!location.hash.startsWith('#trp-search=')) return;
    const query = new URLSearchParams(location.hash.slice(1)).get('trp-search');
    if (query && query.length <= 200) void open(query);
  }
  window.addEventListener('hashchange', openLinkedSearch);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', openLinkedSearch, { once: true });
  else openLinkedSearch();
  new MutationObserver(mount).observe(document.body, { childList: true });
  window.addEventListener('trp-site-settings-change', () => { mount(); localize(); if (dialog?.open) render(); });
  document.addEventListener('click', event => {
    if (event.target.closest('#trp-site-search-toggle')) void open();
  });
  document.addEventListener('keydown', event => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.key.toLowerCase() !== 'k' ||
        !document.getElementById('trp-site-search-toggle')) return;
    if (document.querySelector('dialog[open]:not(.trp-site-search)')) return;
    event.preventDefault();
    open();
  });
})();
