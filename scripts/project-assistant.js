(() => {
  const script = document.currentScript;
  const root = new URL('../', script.src);
  const publicRoot = new URL('https://novogrey.github.io/TRP-RP-RolePlay-Project/');
  const assistantName = 'TRP RP Systems';
  const avatarUrl = new URL('images/avatar-nav.webp', root);
  const endpoint = window.TRP_RELAY_API_URL || window.TRP_PROJECT_ASSISTANT_API_URL ||
    'https://script.google.com/macros/s/AKfycbwEm3aHpguw2kZKSeaVRpiJHKH6ZugIAIfoZUuGXQa0lEssHBUSUhEKVCkQDuqUZLWc/exec';
  const copy = {
    ru: {
      open: 'Открыть чат', close: 'Закрыть чат', search: 'Поиск по сайту',
      welcome: 'Отвечаю на вопросы о правилах, заявках и работе в TRP RP. Спросите, например, «Как подать заявку на экзамен?» или напишите «Что ты умеешь?», чтобы посмотреть другие возможности.',
      placeholder: 'Напишите сообщение', send: 'Отправить', typing: 'TRP RP Systems готовит ответ',
      sources: 'Источники', failed: 'Помощник временно недоступен. Попробуйте позже.',
      limited: 'Слишком много запросов. Попробуйте чуть позже.',
      disconnected: 'Администратор отключил связь сайта с ботом.',
      choosePage: 'Какую страницу открыть?', noPage: 'Не нашёл страницу по этому названию.',
      codeReady: 'Код готов.', copyCode: 'Копировать', copiedCode: 'Скопировано', downloadCode: 'Скачать'
    },
    en: {
      open: 'Open chat', close: 'Close chat', search: 'Search the site',
      welcome: 'I answer questions about TRP RP rules, applications, and jobs. Try “How do I apply for the exam?” or type “What can you do?” to see more.',
      placeholder: 'Write a message', send: 'Send', typing: 'TRP RP Systems is preparing a reply',
      sources: 'Sources', failed: 'The assistant is temporarily unavailable. Please try again later.',
      limited: 'Too many requests. Please try again shortly.',
      disconnected: 'An administrator disconnected the website from the bot.',
      choosePage: 'Which page would you like to open?', noPage: 'I could not find a page with that name.',
      codeReady: 'Your code is ready.', copyCode: 'Copy', copiedCode: 'Copied', downloadCode: 'Download'
    }
  };
  const language = () => (window.TrpSiteSettings?.getPreferences().language ?? document.documentElement.lang) === 'en' ? 'en' : 'ru';
  const words = () => copy[language()];
  const browserIdKey = 'trp-assistant-browser-id';
  let browserId;
  let stylesheet;
  let panel;
  let launcher;
  let input;
  let log;
  let typingBubble;
  let typingStatus;
  let busy = false;
  const history = [];

  function loadStylesheet(url) {
    return new Promise((resolve, reject) => {
      const element = document.createElement('link');
      element.rel = 'stylesheet';
      element.href = url;
      element.onload = resolve;
      element.onerror = () => {
        element.remove();
        reject(new Error('Asset unavailable'));
      };
      document.head.append(element);
    });
  }

  function localize() {
    if (launcher) {
      launcher.title = words().open;
      launcher.setAttribute('aria-label', words().open);
    }
    if (!panel) return;
    for (const element of panel.querySelectorAll('[data-copy]')) element.textContent = words()[element.dataset.copy];
    panel.querySelector('.trp-assistant-close').setAttribute('aria-label', words().close);
    panel.querySelector('.trp-assistant-search').setAttribute('aria-label', words().search);
    input.setAttribute('aria-label', words().placeholder);
    input.placeholder = words().placeholder;
    if (!typingBubble.hidden) typingStatus.textContent = words().typing;
  }

  function setTyping(active) {
    typingBubble.hidden = !active;
    typingStatus.textContent = active ? words().typing : '';
    if (active) log.scrollTop = log.scrollHeight;
  }

  function createAvatar() {
    const avatar = document.createElement('img');
    avatar.className = 'trp-assistant-avatar';
    avatar.src = avatarUrl;
    avatar.alt = '';
    avatar.width = 40;
    avatar.height = 40;
    return avatar;
  }

  function siteUrl(value) {
    try {
      const url = new URL(value);
      if (url.username || url.password) return;
      const base = [root, publicRoot].find(candidate => url.protocol === candidate.protocol &&
        url.host === candidate.host && url.pathname.startsWith(candidate.pathname));
      if (!base) return;
      const local = new URL('./' + url.pathname.slice(base.pathname.length), root);
      if (local.protocol === 'file:' && local.pathname.endsWith('/')) local.pathname += 'index.html';
      local.hash = url.hash;
      return local;
    } catch {
      return;
    }
  }

  function openSearch(query = '') {
    panel.close();
    void window.TrpSiteSearch?.open(query);
  }

  function codeBlock({ name, text }) {
    const block = document.createElement('div');
    block.className = 'trp-assistant-code';
    const header = document.createElement('div');
    const filename = document.createElement('span');
    filename.textContent = name;
    const copyButton = document.createElement('button');
    const downloadButton = document.createElement('button');
    copyButton.type = downloadButton.type = 'button';
    copyButton.dataset.copy = 'copyCode';
    downloadButton.dataset.copy = 'downloadCode';
    copyButton.textContent = words().copyCode;
    downloadButton.textContent = words().downloadCode;
    const preview = document.createElement('pre');
    const code = document.createElement('code');
    preview.tabIndex = 0;
    code.textContent = text;
    preview.append(code);
    copyButton.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(text);
        copyButton.textContent = words().copiedCode;
        setTimeout(() => { copyButton.textContent = words().copyCode; }, 1400);
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
    });
    downloadButton.addEventListener('click', () => {
      const url = URL.createObjectURL(new Blob([text], {
        type: name.endsWith('.json') ? 'application/json' : 'text/plain'
      }));
      const link = document.createElement('a');
      link.href = url;
      link.download = name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
    header.append(filename, copyButton, downloadButton);
    block.append(header, preview);
    return block;
  }

  function readReply(result) {
    const artifact = result.artifact;
    if (artifact && typeof artifact.name === 'string' && /^[a-z0-9_-]+\.(?:json|txt)$/.test(artifact.name) &&
        typeof artifact.text === 'string' && artifact.text.length > 0 && artifact.text.length <= 5000) {
      return { answer: words().codeReady, artifact };
    }
    const match = result.answer.match(/^([\s\S]*?)\n```trp ([a-z0-9_-]+\.(?:json|txt))\n([\s\S]+)\n```$/);
    if (match) return { answer: match[1], artifact: { name: match[2], text: match[3] } };
    return { answer: result.answer };
  }

  function appendMessage(text, kind, { links = [], linkLabel, search, welcome = false, artifact } = {}) {
    const message = document.createElement('article');
    message.className = 'trp-assistant-message trp-assistant-' + kind;
    const bubble = document.createElement('div');
    bubble.className = 'trp-assistant-bubble';
    if (kind === 'reply') {
      message.append(createAvatar());
      const name = document.createElement('strong');
      name.className = 'trp-assistant-name';
      name.textContent = assistantName;
      bubble.append(name);
    }
    const body = document.createElement('p');
    body.textContent = text;
    if (welcome) body.dataset.copy = 'welcome';
    bubble.append(body);
    if (artifact) bubble.append(codeBlock(artifact));
    const references = document.createElement('ul');
    for (const source of links) {
      const url = siteUrl(source?.url);
      if (!url || typeof source.title !== 'string') continue;
      const link = document.createElement('a');
      link.href = url;
      link.textContent = source.title;
      const item = document.createElement('li');
      item.append(link);
      references.append(item);
    }
    if (references.childElementCount) {
      references.setAttribute('aria-label', linkLabel);
      bubble.append(references);
    }
    if (search && window.TrpSiteSearch) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'trp-assistant-search-results';
      button.dataset.copy = 'search';
      button.textContent = words().search;
      button.addEventListener('click', () => openSearch(search));
      bubble.append(button);
    }
    message.append(bubble);
    typingBubble.before(message);
    log.scrollTop = log.scrollHeight;
  }

  function getBrowserId() {
    if (browserId) return browserId;
    try {
      const saved = localStorage.getItem(browserIdKey);
      if (saved && /^[a-f0-9-]{36}$/.test(saved)) {
        browserId = saved;
        return browserId;
      }
    } catch { /* Continue without storage access. */ }
    browserId = crypto.randomUUID();
    try { localStorage.setItem(browserIdKey, browserId); } catch { /* Use the ID for this page. */ }
    return browserId;
  }

  async function queueRequest(endpoint, payload) {
    const response = await fetch(endpoint, {
      method: 'POST',
      body: new URLSearchParams({ payload: JSON.stringify({ system: 'project-assistant', ...payload }) }),
      signal: AbortSignal.timeout(endpoint === window.TRP_RELAY_API_URL ? 75000 : 10000)
    });
    if (!response.ok) throw new Error('Chat endpoint unavailable');
    return response.json();
  }

  async function waitForReply(endpoint, ticket) {
    if (!ticket.ok || ticket.status !== 'pending') return ticket;
    if (typeof ticket.id !== 'string') throw new Error('Missing chat ticket');
    const deadline = Date.now() + 75000;
    while (Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 2200));
      try {
        const reply = await queueRequest(endpoint, { action: 'result', id: ticket.id });
        if (!reply.ok || reply.status !== 'pending') return reply;
      } catch {
        // A temporary connection failure does not invalidate the queued question.
      }
    }
    throw new Error('Chat reply timed out');
  }

  async function send(event) {
    event.preventDefault();
    const question = input.value.trim();
    if (!question || busy) return;
    const submit = panel.querySelector('button[type="submit"]');
    submit.disabled = true;
    busy = true;
    appendMessage(question, 'user');
    input.value = '';
    try {
      if (window.TrpAssistantActions?.run(question, {
        respond: text => appendMessage(text, 'reply'), openSearch, language
      })) return;

      setTyping(true);
      const page = window.TrpAssistantActions?.requestedPage(question);
      if (page && window.TrpSiteSearch) {
        const { entries, destination } = await window.TrpSiteSearch.findPages(page);
        const url = siteUrl(destination?.url);
        if (url && panel.open) {
          window.location.assign(url.href);
          return;
        }
        appendMessage(entries.length ? words().choosePage : words().noPage, 'reply', {
          links: entries, linkLabel: words().search, search: page
        });
        return;
      }

      const ticket = await queueRequest(endpoint, {
        action: 'submit', question, previousQuestions: history.slice(-2).map(text => text.slice(0, 400)),
        language: language(), browserId: getBrowserId()
      });
      const result = await waitForReply(endpoint, ticket);
      if (result.ok && typeof result.answer === 'string') {
        if (!result.rateLimited) {
          history.push(question);
          if (history.length > 2) history.shift();
        }
        const reply = readReply(result);
        appendMessage(reply.answer, 'reply', {
          links: Array.isArray(result.sources) ? result.sources : [], linkLabel: words().sources, artifact: reply.artifact
        });
      } else {
        appendMessage(result.code === 'SITE_DISCONNECTED' ? words().disconnected
          : result.code === 'RATE_LIMITED' ? words().limited : words().failed, 'reply');
      }
    } catch {
      appendMessage(words().failed, 'reply');
    } finally {
      busy = false;
      setTyping(false);
      submit.disabled = false;
    }
  }

  function createPanel() {
    panel = document.createElement('dialog');
    panel.className = 'trp-assistant-panel';
    panel.setAttribute('aria-labelledby', 'trp-assistant-title');
    panel.innerHTML = `
      <header>
        <div class="trp-assistant-identity"><h2 id="trp-assistant-title"></h2></div>
        <div class="trp-assistant-actions">
          <button type="button" class="trp-assistant-search">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg>
          </button>
          <button type="button" class="trp-assistant-close">×</button>
        </div>
      </header>
      <div class="trp-assistant-log" role="log" aria-live="polite">
        <div class="trp-assistant-message trp-assistant-typing" hidden aria-hidden="true">
          <div class="trp-assistant-bubble"><span></span><span></span><span></span></div>
        </div>
      </div>
      <p class="trp-assistant-status" role="status"></p>
      <form><textarea rows="2" maxlength="1000" required autofocus></textarea>
        <button type="submit" data-copy="send"></button></form>`;
    input = panel.querySelector('textarea');
    log = panel.querySelector('[role="log"]');
    typingBubble = log.querySelector('.trp-assistant-typing');
    typingStatus = panel.querySelector('[role="status"]');
    typingBubble.prepend(createAvatar());
    panel.querySelector('.trp-assistant-identity').prepend(createAvatar());
    panel.querySelector('h2').textContent = assistantName;
    appendMessage(words().welcome, 'reply', { welcome: true });
    const form = panel.querySelector('form');
    form.addEventListener('submit', send);
    input.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        form.requestSubmit();
      }
    });
    const search = panel.querySelector('.trp-assistant-search');
    search.hidden = !window.TrpSiteSearch;
    search.addEventListener('click', () => openSearch());
    panel.querySelector('.trp-assistant-close').addEventListener('click', () => panel.close());
    panel.addEventListener('close', () => launcher?.setAttribute('aria-expanded', 'false'));
    document.body.append(panel);
  }

  async function open() {
    if (document.querySelector('dialog[open]')) return;
    try {
      stylesheet ||= loadStylesheet(new URL('css/project-assistant.css?v=4', root));
      await stylesheet;
    } catch {
      stylesheet = undefined;
    }
    if (document.querySelector('dialog[open]')) return;
    if (!panel?.isConnected) createPanel();
    localize();
    const draft = window.TrpAssistantActions?.readDraft?.(location.hash, window.TrpColorSchemes?.presets);
    if (draft && !input.value) {
      input.value = draft;
      window.history.replaceState(window.history.state, '', location.pathname + location.search);
    }
    panel.showModal();
    launcher.setAttribute('aria-expanded', 'true');
  }

  function mount() {
    const nav = document.querySelector('.navbar-container');
    if (!nav) return;
    launcher = document.getElementById('trp-assistant-toggle');
    if (!launcher) {
      launcher = document.createElement('button');
      launcher.id = 'trp-assistant-toggle';
      launcher.className = 'theme-btn';
      launcher.type = 'button';
      launcher.style.cssText = 'display:grid;place-items:center;flex:none;width:40px;min-width:40px;padding-inline:0';
      launcher.setAttribute('aria-haspopup', 'dialog');
      launcher.setAttribute('aria-expanded', 'false');
      launcher.innerHTML = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10l-5 3v-3a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/><path d="M7 9h10M7 13h7"/></svg>';
      const actions = nav.querySelector('.trp-nav-tools') || nav;
      const menu = actions.querySelector('.menu-toggle');
      if (menu) menu.before(launcher);
      else actions.append(launcher);
    }
    localize();
  }

  document.addEventListener('click', event => {
    if (event.target.closest('#trp-assistant-toggle')) void open();
  });
  window.addEventListener('trp-site-settings-change', mount);
  new MutationObserver(mount).observe(document.body, { childList: true });
  mount();
  function openDraft() {
    if (launcher && window.TrpAssistantActions?.readDraft?.(location.hash, window.TrpColorSchemes?.presets)) void open();
  }
  window.addEventListener('hashchange', openDraft);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', openDraft, { once: true });
  else openDraft();
})();
