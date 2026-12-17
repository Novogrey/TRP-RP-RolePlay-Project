(() => {
  'use strict';
  const { el, t, date, categories, category, key, card, article } = window.NewsUI;
  const state = window.TrpNews;
  const $ = id => document.getElementById('news-' + id);
  const api = window.TRP_APPLICATIONS_API_URL;
  const cacheKey = 'trp-news-feed-v1';
  const current = () => new URL(location.href).searchParams.get('id');
  const locale = () => document.documentElement.lang === 'en' ? 'en' : 'ru';
  let items = [], filter = 'all', more = false, loading = false, loaded = false;
  let active, task = 0, scrollY = 0, stale = false;
  let latest = new Set(state.index);
  let controller;

  function stored(name) {
    try { return localStorage.getItem(name); } catch { return null; }
  }
  function save(name, value) {
    try { localStorage.setItem(name, value); } catch { /* Local cache is optional. */ }
  }
  document.documentElement.lang = stored('language') === 'en' ? 'en' : 'ru';
  document.body.classList.add('loaded');
  const saved = stored('theme');
  if (saved) document.body.classList.toggle('dark-mode', saved === 'dark');
  try {
    const cache = JSON.parse(stored(cacheKey));
    if (Date.now() - cache?.time < 86400000 && Array.isArray(cache.items)) {
      items = cache.items;
      more = cache.more;
      loaded = true;
    }
  } catch { /* Invalid cache is replaced by the next response. */ }

  function labels() {
    $('title').textContent = t('Новости', 'News');
    $('mark').textContent = t('✓ Прочитать все', '✓ Mark all as read');
    $('back').textContent = t('← Все новости', '← All news');
    $('search').placeholder = t('Поиск по новостям', 'Search news');
    $('search').setAttribute('aria-label', $('search').placeholder);
    $('more').textContent = t('Показать ещё', 'Load more');
    document.getElementById('lang-btn').textContent = t('EN', 'RU');
    document.getElementById('theme-btn').textContent = document.body.classList.contains('dark-mode') ? '☀️' : '🌙';
    document.title = (active?.title || $('title').textContent) + ' — TRP RP';
  }

  function notice(message, retry = false) {
    const node = $('notice');
    node.replaceChildren();
    node.hidden = !message;
    if (message) node.append(el('span', '', message));
    if (retry) {
      const button = el('button', 'news-btn', t('Повторить', 'Retry'));
      button.onclick = () => route(true);
      node.append(button);
    }
  }

  function render() {
    labels();
    if (current()) {
      if (active) $('reader').replaceChildren(article(active));
      return;
    }
    const unread = state.index.filter(id => !state.read(id));
    $('mark').hidden = !unread.length && !items.some(i => !state.read(key(i)));
    const tabs = { all: t('Все', 'All'), unread: t('Непрочитанные', 'Unread') };
    for (const name of Object.keys(categories)) tabs[name] = category(name);
    $('tabs').replaceChildren(...Object.entries(tabs).map(([id, name]) => {
      const button = el('button', 'news-tab', name);
      button.setAttribute('aria-pressed', String(filter === id));
      button.onclick = () => { filter = id; render(); };
      return button;
    }));
    const query = $('search').value.toLowerCase().trim();
    const matches = items.filter(item => {
      if (filter === 'unread' ? state.read(key(item)) : filter !== 'all' && item.category !== filter) return false;
      return !query || [item.title, item.summary, item.author, category(item.category)].join(' ').toLowerCase().includes(query);
    });
    const grid = $('cards');
    grid.replaceChildren();
    if (!loaded && !items.length && loading) {
      for (let i = 0; i < 3; i++) grid.append(el('div', 'news-skeleton'));
    } else if (loaded && !matches.length) {
      grid.append(el('p', 'news-empty', !items.length ? t('Здесь появятся первые публикации проекта.', 'Project news will appear here.')
        : filter === 'unread' && !more && !query ? t('Вы прочитали все новости.', 'You are all caught up.')
        : t('Подходящих новостей нет.', 'No matching news.')));
    } else {
      matches.forEach((value, i) => {
        const node = card(value);
        if (!i && (value.pinned || matches.length === 1)) node.classList.add('news-featured');
        if (i < 3) node.querySelector('img').loading = 'eager';
        grid.append(node);
      });
    }
    $('more').hidden = !more;
    $('more').disabled = loading;
  }

  async function fetchNews(params, signal) {
    const url = new URL(api);
    url.searchParams.set('action', 'site-news');
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    const response = await fetch(url, { signal, cache: 'no-store' });
    const result = await response.json();
    if (!result?.ok || (!result.article && !Array.isArray(result.items))) {
      throw Object.assign(new Error('News unavailable'), { code: result?.code });
    }
    return result;
  }

  async function route(force = false, append = false) {
    const id = current();
    const seq = ++task;
    controller?.abort();
    controller = new AbortController();
    const request = controller;
    const timeout = setTimeout(() => request.abort(), 20000);
    $('feed').hidden = !!id;
    $('story').hidden = !id;
    active = id ? items.find(value => value.id === id && value.ops) : null;
    loading = true;
    if (!active && id) $('reader').replaceChildren(el('div', 'news-skeleton'));
    notice('');
    render();
    try {
      if (!id && !force && loaded && !stale) return;
      if (id) {
        if (!active || force || stale) {
          const result = await fetchNews({ id }, request.signal);
          if (seq !== task) return;
          active = result.article;
          if (!active || active.id !== id) throw new Error();
        }
        state.mark([key(active)]);
      } else {
        const result = await fetchNews({ offset: append ? items.length : 0 }, request.signal);
        if (seq !== task) return;
        items = append ? [...new Map([...items, ...result.items].map(i => [i.id, i])).values()] : result.items;
        more = result.more;
        loaded = true;
        stale = false;
        if (!append) save(cacheKey, JSON.stringify({ time: Date.now(), items, more }));
        state.changeIndex([...items.map(key), ...(more ? state.index.filter(k => !items.some(i => k.startsWith(i.id + '.'))) : [])]);
        latest = new Set(state.index);
      }
    } catch (error) {
      if (seq !== task) return;
      const missing = error.code === 'MISSING';
      if (missing) {
        active = null;
        items = items.filter(i => i.id !== id);
        save(cacheKey, '');
        state.changeIndex(state.index.filter(k => !k.startsWith(id + '.')));
      }
      if (id && !active) $('reader').replaceChildren();
      notice(missing ? t('Публикация недоступна.', 'This article is unavailable.')
        : t('Не удалось обновить новости.', 'Could not refresh the news.'), !missing);
    } finally {
      clearTimeout(timeout);
      if (seq === task) { loading = false; render(); }
    }
  }

  $('cards').addEventListener('click', event => {
    const link = event.target.closest('a[data-article]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
    event.preventDefault();
    scrollY = window.scrollY;
    history.pushState({ article: true }, '', link.href);
    window.scrollTo({ top: 0, behavior: 'instant' });
    route();
  });
  $('back').onclick = event => {
    if (history.state?.article) { event.preventDefault(); history.back(); }
  };
  window.addEventListener('popstate', () => {
    route();
    window.scrollTo({ top: current() ? 0 : scrollY, behavior: 'instant' });
  });
  $('more').onclick = () => route(true, true);
  $('search').oninput = render;
  $('mark').onclick = () => state.mark([...state.index, ...items.map(key)]);
  window.addEventListener('trp-news-read', () => { if (!current()) render(); });
  window.addEventListener('trp-news-index', () => {
    const keys = new Set(state.index);
    stale = items.some(item => !keys.has(key(item))) || keys.size !== items.length && !more ||
      more && [...keys].some(id => !latest.has(id)) ||
      Boolean(active && !keys.has(key(active)));
    latest = keys;
    if (!loading && stale) route(true);
    else if (!current()) render();
  });
  document.getElementById('lang-btn').onclick = () => {
    document.documentElement.lang = locale() === 'en' ? 'ru' : 'en';
    save('language', locale());
    render();
  };
  document.getElementById('theme-btn').onclick = () => {
    save('theme', document.body.classList.toggle('dark-mode') ? 'dark' : 'light');
    labels();
  };
  route(true);
})();
