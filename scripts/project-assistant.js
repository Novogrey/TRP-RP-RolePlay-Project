(() => {
  const script = document.currentScript;
  const root = new URL('../', script.src);
  const endpoint = window.TRP_PROJECT_ASSISTANT_API_URL ||
    'https://script.google.com/macros/s/AKfycbwEm3aHpguw2kZKSeaVRpiJHKH6ZugIAIfoZUuGXQa0lEssHBUSUhEKVCkQDuqUZLWc/exec';
  const copy = {
    ru: {
      title: 'Помощник TRP RP', open: 'Открыть чат', close: 'Закрыть чат',
      welcome: 'Спросите о правилах, заявках, редакторах или работе на маршруте.',
      placeholder: 'Ваш вопрос о TRP RP', send: 'Отправить', waiting: 'Ищу ответ в материалах проекта…',
      sources: 'Источники', failed: 'Помощник временно недоступен. Попробуйте позже.',
      limited: 'Слишком много запросов. Попробуйте чуть позже.'
    },
    en: {
      title: 'TRP RP assistant', open: 'Open chat', close: 'Close chat',
      welcome: 'Ask about the rules, applications, editors, or driving a route.',
      placeholder: 'Your question about TRP RP', send: 'Send', waiting: 'Checking the project materials…',
      sources: 'Sources', failed: 'The assistant is temporarily unavailable. Please try again later.',
      limited: 'Too many requests. Please try again shortly.'
    }
  };
  const language = () => (window.TrpSiteSettings?.getPreferences().language ?? document.documentElement.lang) === 'en' ? 'en' : 'ru';
  const words = () => copy[language()];
  let stylesheet;
  let panel;
  let launcher;
  let input;
  let log;
  let status;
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
      launcher.title = words().title;
      launcher.setAttribute('aria-label', words().open);
    }
    if (!panel) return;
    for (const element of panel.querySelectorAll('[data-copy]')) element.textContent = words()[element.dataset.copy];
    panel.querySelector('.trp-assistant-close').setAttribute('aria-label', words().close);
    input.setAttribute('aria-label', words().placeholder);
    input.placeholder = words().placeholder;
    if (busy) status.textContent = words().waiting;
  }

  function appendMessage(text, kind, sources = []) {
    const message = document.createElement('article');
    message.className = 'trp-assistant-message trp-assistant-' + kind;
    const body = document.createElement('p');
    body.textContent = text;
    message.append(body);
    const references = document.createElement('ul');
    for (const source of sources) {
      const link = document.createElement('a');
      try {
        const url = new URL(source.url);
        const publicRoot = new URL('https://novogrey.github.io/TRP-RP-RolePlay-Project/');
        if (url.origin !== publicRoot.origin || !url.pathname.startsWith(publicRoot.pathname)) continue;
        link.href = new URL(url.pathname.slice(publicRoot.pathname.length) + url.hash || './', root);
      } catch {
        continue;
      }
      link.textContent = source.title;
      const item = document.createElement('li');
      item.append(link);
      references.append(item);
    }
    if (references.childElementCount) {
      references.setAttribute('aria-label', words().sources);
      message.append(references);
    }
    log.append(message);
    log.scrollTop = log.scrollHeight;
  }

  async function queueRequest(endpoint, payload) {
    const response = await fetch(endpoint, {
      method: 'POST',
      body: new URLSearchParams({ payload: JSON.stringify({ system: 'project-assistant', ...payload }) }),
      signal: AbortSignal.timeout(10000)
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
    status.textContent = words().waiting;
    try {
      const ticket = await queueRequest(endpoint, {
        action: 'submit', question, previousQuestions: history.slice(-2).map(text => text.slice(0, 400)),
        language: language()
      });
      const result = await waitForReply(endpoint, ticket);
      if (result.ok && typeof result.answer === 'string') {
        history.push(question);
        if (history.length > 2) history.shift();
        appendMessage(result.answer, 'reply', Array.isArray(result.sources) ? result.sources : []);
      } else {
        appendMessage(result.code === 'RATE_LIMITED' ? words().limited : words().failed, 'reply');
        input.value ||= question;
      }
    } catch {
      appendMessage(words().failed, 'reply');
      input.value ||= question;
    } finally {
      busy = false;
      status.textContent = '';
      submit.disabled = false;
    }
  }

  function createPanel() {
    panel = document.createElement('dialog');
    panel.className = 'trp-assistant-panel';
    panel.setAttribute('aria-labelledby', 'trp-assistant-title');
    panel.innerHTML = `
      <header><h2 id="trp-assistant-title" data-copy="title"></h2>
        <button type="button" class="trp-assistant-close">×</button></header>
      <div class="trp-assistant-log" role="log" aria-live="polite">
        <p class="trp-assistant-welcome" data-copy="welcome"></p>
      </div>
      <p class="trp-assistant-status" role="status"></p>
      <form><textarea rows="2" maxlength="1000" required autofocus></textarea>
        <button type="submit" data-copy="send"></button></form>`;
    input = panel.querySelector('textarea');
    log = panel.querySelector('[role="log"]');
    status = panel.querySelector('[role="status"]');
    const form = panel.querySelector('form');
    form.addEventListener('submit', send);
    input.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        form.requestSubmit();
      }
    });
    panel.querySelector('.trp-assistant-close').addEventListener('click', () => panel.close());
    panel.addEventListener('close', () => launcher?.setAttribute('aria-expanded', 'false'));
    document.body.append(panel);
  }

  async function open() {
    if (document.querySelector('dialog[open]')) return;
    try {
      stylesheet ||= loadStylesheet(new URL('css/project-assistant.css?v=1', root));
      await stylesheet;
    } catch {
      stylesheet = undefined;
    }
    if (document.querySelector('dialog[open]')) return;
    if (!panel?.isConnected) createPanel();
    localize();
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
})();
