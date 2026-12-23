(() => {
  'use strict';
  const base = new URL('../', document.currentScript.src);
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };
  const t = (ru, en) => document.documentElement.lang === 'en' ? en : ru;
  // The original Apps Script deployment already forwards announcement requests
  // unchanged. The bot separates news from notices before checking editor roles.
  async function newsRequest(action, data, signal) {
    const api = window.TRP_APPLICATIONS_API_URL;
    const storageKey = 'trp-news-proxy:' + api;
    let proxy;
    try { proxy = sessionStorage.getItem(storageKey); } catch { /* Optional. */ }
    if (action === 'public' && proxy !== 'shared') {
      const url = new URL(api);
      url.searchParams.set('action', 'site-news');
      for (const [k,v] of Object.entries(data)) url.searchParams.set(k,v);
      const response = await fetch(url, { signal, cache: 'no-store' });
      const result = await response.json();
      if (result.code !== 'UNKNOWN_ACTION') {
        if (result.ok) {
          try { sessionStorage.setItem(storageKey, 'native'); } catch { /* Optional. */ }
        }
        return result;
      }
      proxy = 'shared';
      try { sessionStorage.setItem(storageKey, proxy); } catch { /* Optional. */ }
    }
    const kind = action === 'delete' ? 'delete' : ['save','retry'].includes(action) ? 'save' : 'list';
    const system = proxy === 'native' ? 'admin-news' : 'admin-announcements-' + kind;
    const response = await fetch(api, {
      method: 'POST', credentials: 'include', redirect: 'error', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...data, action, resource: 'site-news', system }), signal
    });
    const result = await response.json();
    if (Array.isArray(result?.announcements)) {
      return { ok:false, code:'NEWS_UNAVAILABLE', error:t('Обновите модуль новостей на хостинге бота.', 'Update the news module on the bot host.') };
    }
    return result;
  }
  const fonts = {
    arial: 'Arial', georgia: 'Georgia', times: 'Times New Roman', verdana: 'Verdana',
    trebuchet: 'Trebuchet MS', tahoma: 'Tahoma', impact: 'Impact', courier: 'Courier New',
    monospace: 'monospace', serif: 'serif', inter: 'Inter', rubik: 'Rubik', oswald: 'Oswald',
    playfair: 'Playfair Display', caveat: 'Caveat', comfortaa: 'Comfortaa', russo: 'Russo One', unbounded: 'Unbounded'
  };
  const online = new Set(['inter', 'rubik', 'oswald', 'playfair', 'caveat', 'comfortaa', 'russo', 'unbounded']);
  const loaded = new Set();
  function loadFont(font) {
    if (!online.has(font) || loaded.has(font)) return;
    loaded.add(font);
    const link = el('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(fonts[font]) + '&display=swap';
    document.head.append(link);
  }
  const categories = {
    project: ['Проект', 'Project', 'background-teams'],
    events: ['События', 'Events', 'background-events'],
    transport: ['Транспорт', 'Transport', 'background-light'],
    updates: ['Обновления', 'Updates', 'background-updates'],
    community: ['Сообщество', 'Community', 'background-launches'],
    'sneak-peeks': ['Сникпики', 'Sneak peeks', 'background']
  };
  const category = name => t(...(categories[name] || categories.project));
  const date = value => new Date(value).toLocaleString(t('ru-RU', 'en-GB'), {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });
  const key = item => item.id + '.' + item.revision;
  const url = id => new URL('news/?id=' + encodeURIComponent(id), base).href;
  function safeLink(raw, image = false) {
    try {
      const u = new URL(raw);
      if (image && /^(?:www\.|i\.|m\.)?imgur\.com$/.test(u.hostname)) {
        const match = u.pathname.match(/^\/([A-Za-z0-9]+)(\.(?:jpe?g|png|gif|webp|avif))?\/?$/i);
        if (!match) return '';
        u.hostname = 'i.imgur.com';
        u.pathname = '/' + match[1] + (match[2] || '.jpg');
      }
      if (image && /(^|\.)discord(?:app)?\.com$/.test(u.hostname) && u.pathname.startsWith('/channels/')) return '';
      if (u.href.length > 2048) return '';
      const protocols = image ? ['https:'] : ['https:', 'http:', 'mailto:', 'tel:'];
      if (protocols.includes(u.protocol) && !u.username && !u.password) return u.href;
    } catch { /* Invalid links are rendered as ordinary text. */ }
    return '';
  }
  function picture(src, alt, cls, fallback) {
    const img = el('img', cls);
    img.alt = alt;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    const initial = safeLink(src, true);
    if (initial || fallback) img.src = initial || fallback;
    img.onerror = () => {
      if (fallback && img.src !== fallback) img.src = fallback;
      else img.hidden = true;
    };
    return img;
  }
  function cover(item) {
    const fallback = new URL('images/' + (categories[item.category] || categories.project)[2] + '.webp', base);
    return picture(item.cover, '', 'news-cover', fallback.href);
  }

  // Render Quill's data without interpreting user-supplied HTML or CSS.
  function body(ops) {
    const root = el('div', 'news-prose');
    let fragments = document.createDocumentFragment();
    let list;
    function finish(a) {
      const kind = a.list === 'ordered' ? 'ol' : a.list ? 'ul' : null;
      const tag = kind ? 'li' : a.blockquote ? 'blockquote' : a['code-block'] ? 'pre'
        : [1, 2, 3, 4].includes(a.header) ? 'h' + (a.header + 1) : 'p';
      const line = el(tag);
      if (['center', 'right', 'justify'].includes(a.align)) line.style.textAlign = a.align;
      if (Number.isInteger(a.indent)) line.style.marginInlineStart = Math.min(a.indent * 1.6, 9) + 'em';
      if (['checked', 'unchecked'].includes(a.list)) line.dataset.check = a.list;
      line.append(fragments.childNodes.length ? fragments : el('br'));
      if (kind) {
        if (list?.localName !== kind) { list = el(kind); root.append(list); }
        list.append(line);
      } else {
        list = null;
        root.append(line);
      }
      fragments = document.createDocumentFragment();
    }
    function inline(text, a) {
      const href = safeLink(a.link);
      const node = el(href ? 'a' : 'span');
      if (href) { node.href = href; node.target = '_blank'; node.rel = 'noopener noreferrer'; }
      if (a.bold) node.style.fontWeight = 'bold';
      if (a.italic) node.style.fontStyle = 'italic';
      if (a.underline || a.strike) node.style.textDecorationLine = [a.underline && 'underline', a.strike && 'line-through'].filter(Boolean).join(' ');
      if (/^#[0-9a-f]{6}$/i.test(a.color)) node.style.color = a.color;
      if (/^#[0-9a-f]{6}$/i.test(a.background)) node.style.backgroundColor = a.background;
      if (/^\d{2}px$/.test(a.size)) node.style.fontSize = a.size;
      if (Object.hasOwn(fonts, a.font)) { node.style.fontFamily = fonts[a.font]; loadFont(a.font); }
      if (a.code) node.append(el('code', '', text));
      else if (['super', 'sub'].includes(a.script)) node.append(el(a.script === 'super' ? 'sup' : 'sub', '', text));
      else node.textContent = text;
      fragments.append(node);
    }
    for (const { insert, attributes = {} } of ops || []) {
      if (typeof insert === 'string') {
        insert.split('\n').forEach((text, i) => {
          if (i) finish(attributes);
          if (text) inline(text, attributes);
        });
      } else if (safeLink(insert?.image, true)) {
        const floating = ['float-left','float-right'].includes(attributes.placement);
        if (fragments.childNodes.length && !floating) finish({});
        const figure = el('figure', 'news-picture');
        const image = picture(insert.image, attributes.caption || t('Иллюстрация', 'Illustration'), 'news-inline-image');
        figure.style.width = Math.min(100, Math.max(10, Number(attributes.scale) || 100)) + '%';
        figure.dataset.placement = attributes.placement || 'center';
        image.dataset.crop = attributes.crop || '';
        figure.append(image);
        if (attributes.caption) figure.append(el('figcaption', '', attributes.caption));
        root.append(figure);
        list = null;
      }
    }
    if (fragments.childNodes.length) finish({});
    return root;
  }

  function share(item) {
    const btn = el('button', 'news-share');
    const label = t('Копировать ссылку', 'Copy link');
    btn.type = 'button';
    btn.title = label;
    btn.setAttribute('aria-label', label);
    btn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8" aria-hidden="true"><path d="M10 13.8a4.8 4.8 0 0 0 7.3.4l3-3a4.9 4.9 0 0 0-7-7L11.6 6M14 10.2a4.8 4.8 0 0 0-7.3-.4l-3 3a4.9 4.9 0 0 0 7 7l1.7-1.8"/></svg>';
    btn.addEventListener('click', async () => {
      const link = safeLink(item.shareUrl) || url(item.id);
      try {
        await navigator.clipboard.writeText(link);
        const note = el('span', 'news-copied', t('Скопировано', 'Copied'));
        note.role = 'status';
        btn.append(note);
        setTimeout(() => note.remove(), 1700);
      } catch { window.prompt(label, link); }
    });
    return btn;
  }
  function meta(item) {
    const line = el('div', 'news-meta');
    line.append(el('span', 'news-category', category(item.category)), el('time', '', date(item.publishedAt || item.updatedAt || Date.now())));
    if (item.pinned) line.append(el('span', 'news-pin', t('Закреплено', 'Pinned')));
    return line;
  }
  function card(item, preview = false) {
    const box = el('article', 'news-card');
    const copy = el('div', 'news-card-copy');
    const title = el('h2');
    const a = el(preview ? 'span' : 'a', 'news-title-link', item.title);
    if (!preview) {
      a.href = url(item.id);
      a.dataset.article = item.id;
      box.dataset.newsKey = key(item);
      box.classList.toggle('is-unread', !window.TrpNews.read(key(item)));
    }
    title.append(a);
    copy.append(meta(item), title, el('p', 'news-summary', item.summary));
    const author = el('div', 'news-author');
    author.append(el('span', '', item.author));
    if (!preview) author.append(share(item));
    copy.append(author);
    box.append(cover(item), copy);
    return box;
  }
  function article(item, preview = false) {
    const root = el('article', 'news-article');
    const headline = el('header', 'news-headline');
    headline.append(meta(item), el('h1', '', item.title));
    const author = el('div', 'news-author');
    author.append(el('span', '', item.author));
    if (!preview) author.append(share(item));
    headline.append(author);
    root.append(headline);
    const inline = item.ops?.some(op => op.insert?.image === item.cover);
    if (item.cover && !inline) root.append(cover(item));
    root.append(body(item.ops));
    return root;
  }
  window.NewsUI = { el, t, key, categories, category, date, url, fonts, loadFont, safeLink, card, article, share, newsRequest };
})();
