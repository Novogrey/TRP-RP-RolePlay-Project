(() => {
  'use strict';
  const { t, el, key, categories, category, date, article, card, fonts, loadFont, safeLink, share } = window.NewsUI;
  const panel = document.getElementById('news');
  const tab = document.querySelector('[data-tab="news"]');
  const base = new URL('.', document.currentScript.src);
  let roles = { everyone: 'everyone' };
  const pingNames = { ping_news:'Новости', ping_announcements:'Объявления', ping_status:'Статус сервера',
    ping_orders:'Приказы', ping_polls:'Опросы', ping_leaks:'Сливы' };
  let identity, author, rows = [], more = false, quill, loading, draft, dirty, saving, selected;
  const dialog = el('dialog', 'news-editor news-scope');
  dialog.id = 'news-editor';
  document.body.append(dialog);
  const $ = name => dialog.querySelector('[data-n="' + name + '"]');
  const visible = row => row.publishedAt && new Date(row.publishedAt) <= new Date();
  function reset() {
    identity = null;
    tab.hidden = true;
    panel.replaceChildren();
    rows = [];
    dialog.close();
    draft = null;
    dirty = false;
  }
  async function request(action, data = {}) {
    const employee = identity;
    if (!employee) throw new Error(t('Войдите снова.', 'Please sign in again.'));
    const result = await window.NewsUI.newsRequest(action, {
      ...data, workerIdentifier: employee, language: document.documentElement.lang
    }, AbortSignal.timeout(35000));
    if (employee !== identity) throw new Error(t('Вход изменился.', 'Sign-in changed.'));
    if (!result.ok || (action === 'list' && !data.id && !Array.isArray(result.items))) {
      throw Object.assign(new Error(result.error || t('Не удалось получить новости.', 'Could not load news.')), { code: result.code });
    }
    return result;
  }

  function button(label, fn, cls = '') {
    const node = el('button', 'news-btn ' + cls, label);
    node.type = 'button';
    node.onclick = async () => {
      node.disabled = true;
      try { await fn(); } catch (e) { status(e.message); }
      finally { node.disabled = false; }
    };
    return node;
  }
  function status(text) {
    const box = dialog.open ? $('message') : panel.querySelector('[role=status]');
    if (box) box.textContent = text;
  }
  function telegramStatus(row) {
    if (row.delivery[1] === 'waiting') {
      const when = row.telegramRetryAt ? ' · ' + date(row.telegramRetryAt) : '';
      return t('Запланирована повторная отправка', 'Retry scheduled') + when;
    }
    const reasons = {
      CHAT_NOT_FOUND: t('Канал не найден. Проверьте TELEGRAM_CHANNEL_ID.', 'Channel not found. Check TELEGRAM_CHANNEL_ID.'),
      ACCESS_BLOCKED: t('Доступ к API Telegram отклонён. Проверьте подключение с хостинга бота.', 'Access to Telegram API denied. Check connectivity from the bot host.'),
      FORBIDDEN: t('Доступ запрещён. Проверьте права бота на публикацию в канале.', 'Access denied. Check the bot’s posting permissions.'),
      AUTH: t('Не удалось авторизовать бота. Проверьте токен на хостинге.', 'Bot authorization failed. Check the token on the host.'),
      CONNECTION: t('Бот не смог подключиться к Telegram.', 'The bot could not connect to Telegram.'),
      UPSTREAM: t('Сервис временно недоступен.', 'Service unavailable.'),
      RATE_LIMIT: t('Сработал лимит отправки. Повторите позже.', 'Rate limit reached. Try later.'),
      REJECTED: t('Telegram отклонил публикацию.', 'Telegram rejected the post.')
    };
    return reasons[row.telegramReason] || t('Нет подтверждения отправки. Перед повтором проверьте канал.', 'Delivery unconfirmed. Check the channel before retrying.');
  }
  function draw() {
    if (!identity || tab.hidden) return;
    tab.textContent = t('Новости', 'News');
    const bar = el('div', 'news-heading');
    const tools = el('div', 'ne-actions');
    const publicLink = el('a', 'news-btn', t('Открыть ленту ↗', 'View feed ↗'));
    publicLink.href = '../news/';
    publicLink.target = '_blank';
    publicLink.rel = 'noopener';
    tools.append(publicLink, button(t('Обновить', 'Refresh'), () => load()), button(t('+ Новая публикация', '+ New article'), () => edit(), 'primary'));
    bar.append(el('h2', '', t('Новости', 'News')), tools);
    const msg = el('div', 'ne-msg');
    msg.role = 'status';
    const list = el('div', 'ne-posts');
    if (!rows.length) list.append(el('p', 'news-empty', t('Пока нет публикаций. Создайте первую новость.', 'No articles yet. Write your first post.')));
    for (const row of rows) {
      const item = el('div', 'ne-row');
      const info = el('div', 'ne-row-info');
      info.append(el('span', visible(row) ? 'news-category' : '', !row.publishedAt ? t('Черновик', 'Draft') :
        visible(row) ? t('Опубликовано', 'Published') : t('Запланировано', 'Scheduled')),
        el('span', '', date(row.publishedAt || row.updatedAt)), el('span', '', row.author));
      const text = el('div');
      text.append(info, el('strong', '', row.title));
      const actions = el('div', 'ne-actions');
      if (visible(row)) {
        actions.append(share(row));
        ['discord', 'telegram'].forEach((channel, i) => {
          const state = row.delivery?.[i];
          if (state === 'skipped' || (channel === 'telegram' && row.category === 'sneak-peeks')) return;
          const name = i ? 'Telegram' : 'Discord';
          if (channel === 'telegram' && ['failed', 'waiting'].includes(state)) {
            text.append(el('div', 'ne-row-info', 'Telegram · ' + telegramStatus(row)));
          }
          if (state === 'failed') actions.append(button(t('Повторить в ', 'Retry in ') + name, async () => {
            if (!confirm(t('Перед повтором убедитесь, что поста нет в канале. Повторить отправку?', 'Check for an existing message first. Retry?'))) return;
            await request('retry', { id: row.id, channel });
            await load();
          }));
          else if (channel !== 'telegram' || state !== 'waiting') info.append(el('span', '', name + (state === 'sent' ? ' ✓' : ' …')));
        });
      }
      actions.append(button(t('Изменить', 'Edit'), () => edit(row)),
        button(t('Удалить', 'Delete'), async () => {
          if (!confirm(t('Удалить с сайта «', 'Remove from site “') + row.title + t('»?', '”?'))) return;
          await request('delete', { id: row.id, revision: row.revision });
          rows = rows.filter(r => r.id !== row.id);
          updateIndex(row.id);
          draw();
        }, 'danger'));
      item.append(text, actions);
      list.append(item);
    }
    panel.replaceChildren(bar, msg, list);
    if (more) panel.append(button(t('Загрузить ещё', 'Load more'), () => load(true)));
  }
  function updateIndex(id, row) {
    const news = window.TrpNews;
    const ids = news.index.filter(k => !k.startsWith(id + '.'));
    if (row && visible(row)) ids.unshift(key(row));
    news.changeIndex(ids);
    try { localStorage.removeItem('trp-news-feed-v1'); } catch { /* Optional cache. */ }
  }
  async function load(append = false) {
    const result = await request('list', { offset: append ? rows.length : 0 });
    roles = { everyone:'everyone' };
    for (const [key,label] of Object.entries(pingNames)) {
      const id = result.pingRoles?.[key];
      if (typeof id === 'string' && /^\d{15,20}$/.test(id)) roles[id] = label;
    }
    author = result.author;
    rows = append ? rows.concat(result.items) : result.items;
    more = result.more;
    tab.hidden = false;
    draw();
  }
  window.TrpNewsEditor = { reset, authorize(identifier) { identity = identifier; return load(); } };
  window.addEventListener('trp-admin-language-change', draw);
  async function assets() {
    if (loading) return loading;
    loading = Promise.all(['quill.snow.css', 'quill.js'].map(file => new Promise((resolve, reject) => {
      const path = new URL('vendor/' + file, base).href;
      const node = el(file.endsWith('css') ? 'link' : 'script');
      if (node.localName === 'link') { node.rel = 'stylesheet'; node.href = path; }
      else node.src = path;
      node.onload = resolve;
      node.onerror = () => reject(new Error(t('Не удалось открыть редактор.', 'Could not load editor.')));
      document.head.append(node);
    }))).catch(error => { loading = null; throw error; });
    return loading;
  }
  const sizes = [10, 12, 14, 16, 18, 20, 22, 24, 28, 32, 36, 40, 48, 56, 64, 72].map(size => size + 'px');
  function makeEditor() {
    const Quill = window.Quill;
    const font = Quill.import('formats/font');
    font.whitelist = Object.keys(fonts);
    const size = Quill.import('attributors/style/size');
    size.whitelist = sizes;
    Quill.register(font, true);
    Quill.register(size, true);
    const Image = Quill.import('formats/image');
    const props = ['placement', 'scale', 'crop', 'caption'];
    class Picture extends Image {
      static create(value) {
        const node = super.create(safeLink(value, true) || undefined);
        node.referrerPolicy = 'no-referrer';
        return node;
      }
      static formats(node) {
        const data = {};
        for (const prop of props) {
          if (node.dataset[prop]) data[prop] = prop === 'scale' ? Number(node.dataset[prop]) : node.dataset[prop];
        }
        return data;
      }
      format(name, value) {
        if (!props.includes(name)) return super.format(name, value);
        if (!value) delete this.domNode.dataset[name];
        else this.domNode.dataset[name] = value;
        if (name === 'scale') this.domNode.style.width = value ? value + '%' : '';
        if (name === 'caption') this.domNode.alt = value || '';
      }
    }
    Quill.register(Picture, true);
    const style = el('style');
    style.textContent = Object.entries(fonts).map(([id, name]) =>
      '#news-editor .ql-font-' + id + ',#news-editor option[value="' + id + '"]{font-family:' + (name.includes(' ') ? '"' + name + '"' : name) + '}').join('\n');
    dialog.replaceChildren(style);
    const labels = {
      bold: t('Жирный','Bold'), italic: t('Курсив','Italic'), underline: t('Подчёркнутый','Underline'),
      strike: t('Зачёркнутый','Strike'), blockquote: t('Цитата','Quote'), code: t('Код','Inline code'),
      'code-block': t('Блок кода','Code block'), clean: t('Сбросить форматирование','Clear formatting')
    };
    const tool = (id, value, label) => '<button type="button" class="ql-' + id + '" title="' + label + '" aria-label="' + label + '" value="' + value + '"></button>';
    const tpl = document.createElement('template');
    tpl.innerHTML = `
      <header class="ne-top">
        <div class="ne-actions"><button class="news-btn" data-n="close" aria-label="${t('Закрыть','Close')}">✕</button><strong data-n="label"></strong></div>
        <div class="ne-actions">
          <button class="news-btn" data-n="preview">${t('Предпросмотр','Preview')}</button>
          <button class="news-btn" data-n="save"></button><button class="news-btn primary" data-n="publish"></button>
        </div>
      </header>
      <div class="ne-msg" data-n="message" role="status"></div>
      <div class="ne-scroll" data-n="scroll">
        <div class="ne-layout" data-n="edit">
          <section class="ne-paper">
            <textarea rows="2" data-n="title" maxlength="150" aria-label="${t('Заголовок','Title')}" placeholder="${t('Заголовок новости','Article title')}"></textarea>
            <div class="ne-bar">
              <div class="ne-formats">
                <button data-n="undo" title="${t('Отменить','Undo')}">↶</button>
                <button data-n="redo" title="${t('Повторить','Redo')}">↷</button>
                <select data-n="header" aria-label="${t('Стиль','Style')}"><option value="">${t('Текст','Text')}</option>
                  ${[1,2,3,4].map(n=>'<option value="'+n+'">'+t('Заголовок ','Heading ')+n+'</option>').join('')}</select>
                <select data-n="font" aria-label="${t('Шрифт','Font')}"><option value="">${t('Системный','System')}</option>
                  ${Object.entries(fonts).map(([id,name])=>'<option value="'+id+'">'+name+'</option>').join('')}</select>
                <select data-n="size" aria-label="${t('Размер','Size')}"><option value="">${t('Авто','Auto')}</option>
                  ${sizes.map(v=>'<option>'+v+'</option>').join('')}</select>
                <label title="${t('Цвет текста','Text color')}">A<input type="color" data-n="color" value="#2585ff"></label>
                <label title="${t('Цвет фона','Highlight')}">▧<input type="color" data-n="background" value="#ffd66c"></label>
              </div>
              <div data-n="toolbar">
                <span class="ql-formats">${['bold','italic','underline','strike'].map(k=>tool(k,'',labels[k])).join('')}</span>
                <span class="ql-formats">${tool('script','sub','x₂')+tool('script','super','x²')}</span>
                <span class="ql-formats">${['','center','right','justify'].map((v,i)=>tool('align',v,t(['Слева','По центру','Справа','По ширине'][i],v||'Left'))).join('')}</span>
                <span class="ql-formats">${tool('list','ordered',t('Нумерация','Numbered list'))+tool('list','bullet',t('Список','List'))+tool('list','check',t('Задачи','Checklist'))+tool('indent','-1',t('Уменьшить отступ','Outdent'))+tool('indent','+1',t('Увеличить отступ','Indent'))}</span>
                <span class="ql-formats">${['blockquote','code','code-block'].map(k=>tool(k,'',labels[k])).join('')}</span>
                <span class="ql-formats">${tool('link','',t('Ссылка','Link'))+tool('image','',t('Изображение','Image'))+tool('clean','',labels.clean)}</span>
              </div>
            </div>
            <div data-n="body"></div>
          </section>
          <aside class="ne-options">
            <h3>${t('Публикация','Publication')}</h3>
            <label>${t('Раздел','Category')}<select data-n="category">${Object.keys(categories).map(id=>'<option value="'+id+'">'+category(id)+'</option>').join('')}</select></label>
            <label>${t('Обложка карточки','Card cover')}<input type="url" data-n="cover" placeholder="https://…" maxlength="2048" aria-describedby="news-cover-hint"></label>
            <small data-n="cover-status" id="news-cover-hint" role="status"></small>
            <div class="ne-thumb"><img class="ne-cover" data-n="thumb" hidden alt="" referrerpolicy="no-referrer"></div>
            <label>${t('Описание для карточки и соцсетей','Card and social description')}<textarea rows="4" data-n="summary" maxlength="340" placeholder="${t('По умолчанию — начало статьи','Defaults to the start of the article')}"></textarea></label>
            <label>${t('Время публикации','Publication time')}<select data-n="timing"><option value="now">${t('Сразу','Immediately')}</option><option value="schedule">${t('По расписанию','Schedule')}</option></select></label>
            <label data-n="datebox" hidden>${t('Дата и время','Date and time')} · ${Intl.DateTimeFormat().resolvedOptions().timeZone}<input type="datetime-local" data-n="date"></label>
            <label class="ne-pin"><input type="checkbox" data-n="pin">${t('Закрепить в ленте','Pin to feed')}</label>
            <fieldset data-n="mentions">
              <legend>${t('Кого упомянуть в Discord','Discord mentions')}</legend>
              ${Object.entries(roles).map(([id,name])=>'<label class="ne-pin"><input type="checkbox" value="'+id+'">@'+name+'</label>').join('')}
            </fieldset>
            <small data-n="hint"></small>
            <small data-n="stats"></small>
          </aside>
        </div>
        <div class="ne-preview" data-n="view" hidden>
          <div class="news-tabs">${[t('Статья','Article'),t('На телефоне','Mobile'),t('Карточка','Card'),'Discord','Telegram'].map((label,i)=>'<button class="news-tab" data-view="'+i+'">'+label+'</button>').join('')}</div>
          <div data-n="sample"></div>
        </div>
      </div>
      <dialog class="ne-link" data-n="url-dialog">
        <form data-n="url-form">
          <h3 data-n="url-heading"></h3>
          <input type="text" placeholder="https://…" data-n="url" maxlength="2048" required>
          <input type="text" data-n="link-text" placeholder="${t('Текст ссылки','Link text')}" maxlength="260">
          <div data-n="image-options">
            <small data-n="url-status" role="status"></small>
            <label>${t('Расположение','Placement')}<select data-n="placement">
              ${['center','left','right','float-left','float-right'].map((v,i)=>'<option value="'+v+'">'+t(['По центру','Слева','Справа','Слева с обтеканием','Справа с обтеканием'][i],v)+'</option>').join('')}</select></label>
            <label>${t('Форма','Crop')}<select data-n="crop"><option value="">${t('Оригинал','Original')}</option><option value="wide">16∶9</option><option value="square">1∶1</option><option value="portrait">4∶5</option></select></label>
            <label>${t('Ширина','Width')} <output data-n="scale-output"></output><input type="range" min="10" max="100" step="1" data-n="scale"></label>
            <input data-n="caption" maxlength="240" placeholder="${t('Подпись к изображению','Image caption')}">
            <img data-n="image-preview" hidden class="ne-cover" alt="" referrerpolicy="no-referrer">
          </div>
          <div class="ne-actions">
            <button type="button" class="news-btn" data-n="url-close">${t('Отмена','Cancel')}</button>
            <button type="button" class="news-btn danger" data-n="unlink">${t('Убрать ссылку','Remove link')}</button>
            <button type="submit" class="news-btn primary">${t('Применить','Apply')}</button>
          </div>
        </form>
      </dialog>`;
    dialog.append(tpl.content);
    for (const control of $('toolbar').querySelectorAll('button[value=""]:not(.ql-align)')) control.removeAttribute('value');
    quill = new Quill($('body'), {
      theme: 'snow', placeholder: t('Начните писать новость…','Start writing…'),
      modules: { history: { userOnly: true }, uploader: { handler: () => openUrl(true) }, toolbar: {
        container: $('toolbar'),
        handlers: { link: () => openUrl(false), image: () => openUrl(true) }
      } },
      formats: ['bold','italic','underline','strike','list','indent','script','blockquote','code','code-block',
        'link','image','header','align','size','font','color','background']
    });
    quill.clipboard.addMatcher('IMG', node => {
      const src = safeLink(node.getAttribute('src'), true);
      const delta = new window.Quill.imports.delta();
      return src ? delta.insert({ image: src }) : delta;
    });
    quill.root.addEventListener('click', event => {
      if (event.target.localName !== 'img') return;
      const index = quill.getIndex(Quill.find(event.target));
      openUrl(true, index);
    });
    for (const type of ['paste','drop']) quill.root.addEventListener(type, e => {
      const files = (e.clipboardData || e.dataTransfer)?.files;
      if (files?.length) {
        e.preventDefault();
        e.stopImmediatePropagation();
        openUrl(true);
      }
    }, true);
    for (const prop of ['font','size','header','color','background']) {
      const field = $(prop);
      field.onchange = () => {
        if (prop === 'font') loadFont(field.value);
        if (selected) quill.setSelection(selected.index, selected.length, 'silent');
        quill.format(prop, (prop === 'header' ? Number(field.value) : field.value) || false, 'user');
        quill.focus();
      };
    }
    $('font').onfocus = () => Object.keys(fonts).forEach(loadFont);
    quill.on('selection-change', range => {
      if (!range) return;
      selected = range;
      const format = quill.getFormat(range);
      for (const prop of ['font','size','header']) $(prop).value = format[prop] || '';
    });
    quill.on('text-change', () => {
      dirty = true;
      $('stats').textContent = t('Знаков — ', 'Characters — ') + (quill.getLength() - 1);
    });
    $('undo').onclick = () => quill.history.undo();
    $('redo').onclick = () => quill.history.redo();
    $('url-close').onclick = () => $('url-dialog').close();
    $('url').oninput = () => {
      $('url').setCustomValidity('');
      thumbnail($('image-preview'), $('image-options').hidden ? '' : $('url').value);
    };
    $('scale').oninput = () => $('scale-output').value = $('scale').value + '%';
    let thumbTimer;
    $('cover').oninput = () => {
      clearTimeout(thumbTimer);
      thumbTimer = setTimeout(() => thumbnail($('thumb'), $('cover').value), 300);
    };
    $('mentions').onchange = event => {
      if (event.target.checked) {
        for (const input of $('mentions').querySelectorAll('input')) {
          if (input !== event.target && (event.target.value === 'everyone' || input.value === 'everyone')) input.checked = false;
        }
      }
    };
    $('timing').onchange = refreshButtons;
    $('category').onchange = refreshDestinations;
    $('edit').oninput = () => { dirty = true; };
    $('close').onclick = close;
    dialog.oncancel = event => { event.preventDefault(); close(); };
    $('save').onclick = () => submit(false);
    $('publish').onclick = () => submit(true);
    $('preview').onclick = () => {
      const preview = $('view').hidden;
      $('view').hidden = !preview;
      $('edit').hidden = preview;
      $('preview').textContent = preview ? t('Редактировать','Edit') : t('Предпросмотр','Preview');
      $('scroll').scrollTop = 0;
      if (preview) showPreview(0);
    };
    for (const node of dialog.querySelectorAll('[data-view]')) node.onclick = () => showPreview(Number(node.dataset.view));
  }

  function imageHint() {
    return t('Вставьте ссылку на изображение из Discord, Imgur или другого хостинга.',
      'Paste an image link from Discord, Imgur or another image host.');
  }
  function imageWarning(src) {
    if (!src) return '';
    const url = new URL(src);
    if (!['cdn.discordapp.com', 'media.discordapp.net'].includes(url.hostname) || !url.pathname.startsWith('/attachments/')) return '';
    const expires = parseInt(url.searchParams.get('ex'), 16) * 1000;
    return (Number.isFinite(expires) ? t('Ссылка Discord действует до ', 'Discord link expires on ') + date(expires) + '. '
      : t('Ссылка Discord может истечь. ', 'Discord links may expire. ')) +
      t('Для долгого хранения лучше выбрать постоянную ссылку.', 'Use a permanent URL for long-lived posts.');
  }
  function thumbnail(img, value) {
    const src = safeLink(value, true);
    const statusBox = img === $('thumb') ? $('cover-status') : img === $('image-preview') ? $('url-status') : null;
    const announce = text => { if (statusBox) statusBox.textContent = text; };
    img.hidden = !src;
    img.onload = () => announce(imageWarning(src));
    img.onerror = () => {
      img.hidden = true;
      announce(t('Фото не открылось. Проверьте прямую ссылку и доступ к ней.', 'Cannot open this image. Check the URL and sharing permissions.'));
    };
    if (src) {
      announce(t('Проверяем изображение…', 'Checking image…'));
      if (img.src === src && img.complete && img.naturalWidth) img.onload();
      else img.src = src;
    } else {
      img.removeAttribute('src');
      announce(!value ? imageHint() : t('Нужна прямая HTTPS-ссылка на одну картинку.', 'Enter a direct HTTPS link to one image.'));
    }
  }
  function openUrl(image, index) {
    const existing = index !== undefined;
    const range = existing ? { index, length: 1 } : quill.getSelection() || selected || { index: quill.getLength() - 1, length: 0 };
    const op = existing ? quill.getContents(index, 1).ops[0] : null;
    const attrs = op?.attributes || {};
    const link = quill.getFormat(range).link;
    $('url-heading').textContent = image ? t('Изображение','Image') : t('Гиперссылка','Hyperlink');
    $('url').value = image ? op?.insert.image || '' : link || '';
    $('image-options').hidden = !image;
    $('link-text').hidden = image || !!range.length;
    $('link-text').value = '';
    $('placement').value = attrs.placement || 'center';
    $('crop').value = attrs.crop || '';
    $('scale').value = attrs.scale || 100;
    $('caption').value = attrs.caption || '';
    $('scale').oninput();
    $('url').oninput();
    $('unlink').hidden = image ? !existing : !link;
    $('unlink').textContent = image ? t('Удалить','Delete') : t('Убрать ссылку','Remove link');
    $('unlink').onclick = () => {
      if (image) quill.deleteText(index, 1, 'user');
      else quill.formatText(range.index, range.length || 1, 'link', false, 'user');
      $('url-dialog').close();
    };
    $('url-form').onsubmit = event => {
      event.preventDefault();
      const src = safeLink($('url').value, image);
      if (!src) {
        $('url').setCustomValidity(t('Проверьте ссылку. Для картинок нужен HTTPS.', 'Enter a valid URL. Use HTTPS for images.'));
        $('url').reportValidity();
        return;
      }
      const delta = new window.Quill.imports.delta().retain(range.index);
      if (image) {
        if (existing) delta.delete(1);
        delta.insert({ image: src }, { placement: $('placement').value, crop: $('crop').value,
          scale: Number($('scale').value), caption: $('caption').value.trim() });
        quill.updateContents(delta, 'user');
      } else if (range.length) quill.formatText(range.index, range.length, 'link', src, 'user');
      else quill.insertText(range.index, $('link-text').value || src, 'link', src, 'user');
      $('url-dialog').close();
      quill.focus();
    };
    $('url-dialog').showModal();
    $('url').focus();
  }
  function close() {
    if (!saving && (!dirty || confirm(t('Закрыть без сохранения?', 'Discard changes?')))) {
      dirty = false;
      dialog.close();
    }
  }
  function refreshButtons() {
    const scheduled = $('timing').value === 'schedule';
    $('datebox').hidden = !scheduled;
    $('save').textContent = visible(draft) ? t('Снять с публикации', 'Unpublish') : t('Сохранить черновик','Save draft');
    $('publish').textContent = scheduled ? t('Запланировать','Schedule') : visible(draft) ? t('Сохранить','Save') : t('Опубликовать','Publish');
  }
  function refreshDestinations() {
    const sneakPeek = $('category').value === 'sneak-peeks';
    dialog.querySelector('[data-view="4"]').hidden = sneakPeek;
    $('hint').textContent = visible(draft)
      ? t('Изменения на сайте не отправляются повторно в каналы.', 'Editing does not resend a post to channels.')
      : sneakPeek
        ? t('Бот отправит карточку только в канал сникпиков в Discord. Для пинга отметьте нужные роли.',
            'The bot will post only in the Discord sneak peeks channel. Select roles to mention them.')
        : t('При выходе бот отправит карточку со ссылкой в Discord и Telegram. Без галочек — без упоминаний.',
            'The bot posts a linked card to Discord and Telegram. Uncheck all to skip mentions.');
  }
  async function edit(row) {
    status('');
    const [, result] = await Promise.all([assets(), row ? request('list', { id: row.id }) : null]);
    if (!identity) return;
    if (!quill) makeEditor();
    draft = result?.article || { title: '', cover: '', category: 'project', ops: [], author };
    selected = null;
    $('label').textContent = row ? t('Редактирование','Edit article') : t('Новая публикация','New article');
    for (const field of ['title','category','cover','summary']) $(field).value = draft[field] || '';
    const scheduled = draft.publishedAt && !visible(draft);
    $('timing').value = scheduled ? 'schedule' : 'now';
    const when = new Date(scheduled ? draft.publishedAt : Date.now() + 3600000);
    $('date').value = new Date(when.getTime() - when.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    $('pin').checked = !!draft.pinned;
    for (const box of $('mentions').querySelectorAll('input')) box.checked = draft.mentions?.includes(box.value) || false;
    $('mentions').disabled = !!visible(draft);
    refreshDestinations();
    thumbnail($('thumb'), draft.cover);
    $('edit').hidden = false;
    $('view').hidden = true;
    $('preview').textContent = t('Предпросмотр', 'Preview');
    refreshButtons();
    dialog.showModal();
    status('');
    quill.setContents(draft.ops, 'silent');
    for (const op of draft.ops) loadFont(op.attributes?.font);
    quill.history.clear();
    $('stats').textContent = t('Знаков — ', 'Characters — ') + (quill.getLength() - 1);
    $('scroll').scrollTop = 0;
    $('title').focus();
    dirty = false;
  }
  function values() {
    return {
      id: draft.id, revision: draft.revision, title: $('title').value.trim(), ops: quill.getContents().ops,
      category: $('category').value, summary: $('summary').value.trim(),
      cover: safeLink($('cover').value, true) || $('cover').value.trim(),
      pinned: $('pin').checked, mentions: [...$('mentions').querySelectorAll('input:checked')].map(i => i.value)
    };
  }
  function showPreview(mode) {
    for (const node of dialog.querySelectorAll('[data-view]')) node.setAttribute('aria-pressed', String(Number(node.dataset.view) === mode));
    const data = values();
    data.author = draft.author;
    data.publishedAt = $('timing').value === 'schedule' ? $('date').value : draft.publishedAt;
    data.title ||= t('Заголовок новости', 'News title');
    data.cover ||= data.ops.find(o => o.insert?.image)?.insert.image || '';
    const excerpt = quill.getText().replace(/\s+/g,' ').trim();
    data.summary ||= excerpt.length > 220 ? excerpt.slice(0,219) + '…' : excerpt;
    const sample = $('sample');
    sample.dataset.mode = mode;
    if (mode < 3) sample.replaceChildren(mode === 2 ? card(data, true) : article(data, true));
    else {
      const discord = mode === 3;
      const post = el('div', discord ? 'ne-discord' : 'ne-telegram');
      post.append(el('strong', 'ne-source', 'TRP RP Systems' + (discord ? '   •   БОТ' : '')));
      if (discord && data.mentions.length) post.append(el('p', 'ne-pings', data.mentions.map(id => '@' + roles[id]).join(' ')));
      const content = el('section');
      const img = el('img');
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      thumbnail(img, data.cover);
      if (!discord) content.append(img);
      content.append(el('h3', '', data.title), el('p', '', data.summary));
      if (discord) content.append(img);
      content.append(el('span', 'ne-go', 'Читать на сайте ↗'));
      post.append(content);
      sample.replaceChildren(post);
    }
  }
  async function submit(publish) {
    if (saving) return;
    const data = values();
    if (!data.title || (!quill.getText().trim() && !data.ops.some(op => op.insert?.image))) return status(t('Заполните заголовок и текст.', 'Add a title and content.'));
    if (data.cover && !safeLink(data.cover, true)) return status(t('Нужна HTTPS-ссылка на обложку.', 'Use an HTTPS cover URL.'));
    if (data.ops.some(op => op.insert?.image && !safeLink(op.insert.image,true))) return status(t('Проверьте ссылки на картинки.', 'Check image URLs.'));
    const scheduled = $('timing').value === 'schedule';
    data.publishedAt = null;
    if (publish) {
      if (scheduled) {
        const when = new Date($('date').value);
        if (!(when > new Date())) return status(t('Выберите будущее время.', 'Choose a future time.'));
        data.publishedAt = when.toISOString();
      } else data.publishedAt = visible(draft) ? draft.publishedAt : 'now';
      if (!visible(draft)) {
        const pings = data.mentions.map(id => '@' + roles[id]).join(' ');
        const destination = data.category === 'sneak-peeks'
          ? t(' на сайте и в канале сникпиков в Discord?', ' on the website and in the Discord sneak peeks channel?')
          : t(' на сайте, в Discord и Telegram?', ' on the website, Discord and Telegram?');
        if (!confirm((scheduled ? t('Запланировать на ', 'Schedule for ') + date(data.publishedAt) : t('Опубликовать сейчас', 'Publish now')) +
            destination + (pings ? '\nDiscord — ' + pings : ''))) return;
      }
    } else if (draft.publishedAt && !confirm(t('Перевести в черновик? Уже отправленные сообщения останутся в каналах.', 'Move to drafts? Sent messages will stay in their channels.'))) return;
    saving = true;
    $('scroll').inert = true;
    $('publish').disabled = $('save').disabled = $('preview').disabled = true;
    try {
      status(t('Сохранение…','Saving…'));
      const { article: row } = await request('save', data);
      dirty = false;
      dialog.close();
      rows = [row, ...rows.filter(r => r.id !== row.id)];
      updateIndex(row.id, row);
      draw();
      status(t('Сохранено', 'Saved'));
      load().catch(() => {});
    } catch (e) { status(e.message); }
    finally {
      $('scroll').inert = false;
      $('publish').disabled = $('save').disabled = $('preview').disabled = false;
      saving = false;
    }
  }
  window.addEventListener('beforeunload', event => {
    if (dialog.open && dirty) { event.preventDefault(); event.returnValue = ''; }
  });
})();
