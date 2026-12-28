(function () {
  'use strict';
  if (window.TrpAccount) return;
  const root = new URL('../', document.currentScript.src);
  const api = window.TRP_APPLICATIONS_API_URL || window.TRP_TRAINING_APPLICATIONS_API_URL ||
    'https://trp-rp-api.trprpofficial.workers.dev/api';
  const sessionKey = 'trp-employee-session-v1';
  const previewKey = 'trp-employee-avatar-v1';
  const legacyKey = 'trp-rp-worker-identifier';
  const secretFormat = /^TRP-RP-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
  const tokenFormat = /^TRPS-[A-F0-9]{64}$/;
  const cookieHandle = /^TRPC-[a-f0-9]{32}$/;
  const wrappedPrefix = 'TRPE-1.';
  const relayApi = 'https://trp-rp-api.trprpofficial.workers.dev/api';
  // Test actual cross-site cookie support before asking the Worker to replace
  // a session with an HttpOnly cookie. No credentials are sent to the probe.
  async function prepareSession() {
    if (api !== relayApi) throw accountError('ACCOUNT_ROUTING');
    try {
      await fetch(new URL('/session', api), {
        credentials:'include', redirect:'error', cache:'no-store', signal:AbortSignal.timeout(4500)
      });
    } catch { /* If cookies are blocked, use the encrypted store below. */ }
  }

  // Safari and privacy modes can block cookies on a different site. Keep a
  // non-exportable key in IndexedDB and only ciphertext in localStorage there.
  async function browserKey(create) {
    const db = await new Promise((resolve, reject) => {
      const open = indexedDB.open('trp-session-keys', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('keys');
      open.onsuccess = () => resolve(open.result);
      open.onerror = open.onblocked = () => reject(new Error('Storage unavailable'));
    });
    try {
      const candidate = create && await crypto.subtle.generateKey({ name:'AES-GCM', length:256 }, false, ['encrypt','decrypt']);
      return await new Promise((resolve,reject) => {
        const tx = db.transaction('keys', create ? 'readwrite' : 'readonly');
        const keys = tx.objectStore('keys');
        const read = keys.get('account');
        let key;
        read.onsuccess = () => {
          key = read.result || candidate;
          if (!read.result && candidate) keys.add(candidate, 'account');
        };
        tx.oncomplete = () => key ? resolve(key) : reject(new Error('No key'));
        tx.onabort = () => reject(new Error('Storage failed'));
      });
    } finally { db.close(); }
  }

  async function wrapSession(value) {
    if (cookieHandle.test(value)) return value;
    if (!tokenFormat.test(value)) throw new Error('Invalid session');
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await browserKey(true);
    const sealed = await crypto.subtle.encrypt({ name:'AES-GCM', iv }, key, new TextEncoder().encode(value));
    return wrappedPrefix + btoa(String.fromCharCode(...iv, ...new Uint8Array(sealed)));
  }

  async function unwrapSession(value) {
    if (cookieHandle.test(value) || tokenFormat.test(value)) return value;
    if (!value.startsWith(wrappedPrefix) || value.length > 200) return '';
    const bytes = Uint8Array.from(atob(value.slice(wrappedPrefix.length)), c => c.charCodeAt(0));
    const key = await browserKey(false);
    const raw = await crypto.subtle.decrypt({ name:'AES-GCM', iv:bytes.slice(0,12) }, key, bytes.slice(12));
    const result = new TextDecoder().decode(raw);
    return tokenFormat.test(result) ? result : '';
  }

  const bindings = new Map();
  const storage = {
    read(key) { try { return localStorage.getItem(key) || ''; } catch { return ''; } },
    write(key, value) {
      try {
        if (value) localStorage.setItem(key, value);
        else localStorage.removeItem(key);
        return true;
      } catch { return false; }
    }
  };
  const language = () => storage.read('language') === 'en' ? 'en' : 'ru';
  const t = (ru, en) => language() === 'en' ? en : ru;
  const buttonTitle = () => t('Войти по идентификатору', 'Sign in with employee ID');
  const loading = () => t('Проверяем профиль…', 'Checking profile…');
  const retry = () => t('Повторить', 'Try again');
  function failureMessage(code) {
    switch (code) {
      case 'SITE_DISCONNECTED':
        return t('Администратор отключил связь сайта с ботом. Вход и заявки временно недоступны.',
          'An administrator disconnected the website from the bot. Sign-in and applications are temporarily unavailable.');
      case 'ACCOUNT_ROUTING':
        return t('Сервис входа требует обновления. Передайте администрации код ACCOUNT_ROUTING.',
          'The sign-in service needs an update. Report ACCOUNT_ROUTING to the administrators.');
      case 'UNAUTHORIZED':
        return t('Сервер отклонил запрос сайта. Сообщите администрации об ошибке связи с ботом.',
          'The server rejected the website request. Please contact the administrators.');
      case 'ACCOUNT_PROXY_UNAVAILABLE':
        return t('Сайт не смог подключиться к боту. Повторите попытку через минуту.',
          'The website could not reach the bot. Try again in a minute.');
      case 'ACCOUNT_UNAVAILABLE':
      case 'DATABASE_UNAVAILABLE':
        return t('Бот временно не может загрузить данные аккаунта. Попробуйте позже.',
          'The bot cannot load your account data right now. Please try again later.');
      case 'INVALID_BOT_RESPONSE':
      case 'INVALID_RESPONSE':
        return t('Сервис аккаунтов вернул неожиданный ответ. Сообщите администрации об ошибке.',
          'The account service returned an unexpected response. Please contact the administrators.');
      case 'TIMEOUT':
        return t('Сервер долго не отвечает. Попробуйте ещё раз.', 'The server took too long to respond. Please retry.');
      default:
        return t('Не удалось подключиться к сервису аккаунтов. Проверьте соединение и повторите попытку.',
          'Could not reach the account service. Check your connection and try again.');
    }
  }
  const expired = () => t('Сессия истекла или идентификатор изменился. Войдите снова.', 'Session expired or employee ID changed. Please sign in again.');
  const deniedCodes = ['INVALID_WORKER_IDENTIFIER', 'NOT_MEMBER', 'NOT_VERIFIED'];
  let stored = storage.read(sessionKey);
  let token = cookieHandle.test(stored) || tokenFormat.test(stored) ? stored : '';
  let legacy = storage.read(legacyKey).trim().toUpperCase();
  if (legacy) storage.write(legacyKey, '');
  if (tokenFormat.test(stored)) { stored = ''; storage.write(sessionKey, ''); }
  if (!secretFormat.test(legacy)) legacy = '';
  let profile = null;
  let busy = false;
  let message = '';
  let tab = 'profile';
  let filter = 'all';
  let applications = null;
  let penalties = [], penaltiesBusy = false, penaltiesError = '', penaltiesMore = false;
  let historyUpdated = 0;
  let historyBusy = false;
  let historyError = false;
  let shiftsBusy = false;
  let shiftsError = false;
  const shiftRefreshDelay = 10 * 60 * 1000;
  let shiftsUpdated = 0;
  let shiftsRevision = 0;
  let persistent = true;
  let sessionVersion = 0;
  let returnToForm = false;
  let preview = null;
  if (token || stored) {
    try { preview = JSON.parse(sessionStorage.getItem(previewKey)); } catch { /* Optional. */ }
  }
  function rememberAvatar(value) {
    preview = value ? { name: value.name, avatar: value.avatar } : null;
    try {
      if (preview) sessionStorage.setItem(previewKey, JSON.stringify(preview));
      else sessionStorage.removeItem(previewKey);
    } catch { /* The full profile is always loaded from the server. */ }
  }

  function accountError(code) {
    return Object.assign(new Error(failureMessage(code)), { code });
  }
  async function post(payload) {
    if (api !== relayApi) throw accountError('ACCOUNT_ROUTING');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 35000);
    try {
      const response = await fetch(api, {
        method: 'POST', cache: 'no-store', credentials: 'include', redirect:'error',
        body: new URLSearchParams({ payload: JSON.stringify(payload) }),
        signal: controller.signal
      });
      if (response.status >= 500) throw accountError('ACCOUNT_PROXY_UNAVAILABLE');
      const body = payload.system === 'worker-profile' ? response.clone() : response;
      const data = await body.json().catch(() => null);
      if (!data || typeof data.ok !== 'boolean') throw accountError('INVALID_RESPONSE');
      // The old application submission handler includes expiresAt on errors.
      // A failure from that handler cannot tell us whether this session is valid.
      if (data.code === 'INVALID_APPLICATION_TYPE' ||
          (payload.system === 'site-account' && !data.ok && 'expiresAt' in data)) {
        throw accountError('ACCOUNT_ROUTING');
      }
      if (data.code === 'INVALID_REQUEST' && /https?:\/\//i.test(data.error || '')) {
        throw accountError('ACCOUNT_PROXY_UNAVAILABLE');
      }
      if (['ACCOUNT_PROXY_UNAVAILABLE', 'INVALID_BOT_RESPONSE', 'UNAUTHORIZED'].includes(data.code)) {
        throw accountError(data.code);
      }
      return { data, response };
    } catch (error) {
      if (controller.signal.aborted) throw accountError('TIMEOUT');
      if (error instanceof TypeError) throw accountError('NETWORK_ERROR');
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }
  async function readAccount(payload) {
    const version = sessionVersion;
    try {
      return await post(payload);
    } catch (error) {
      // Only retry reads, never create a second session or repeat a submission.
      if (!['NETWORK_ERROR','ACCOUNT_PROXY_UNAVAILABLE'].includes(error.code)) throw error;
      await new Promise(resolve => setTimeout(resolve, 850));
      if (version !== sessionVersion) throw error;
      return post(payload);
    }
  }
  async function request(action, fields) {
    const send = ['profile','history','shifts','penalties'].includes(action) ? readAccount : post;
    const { data } = await send({ system: 'site-account', language: language(), action, ...fields });
    if (!data.ok) throw accountError(data.code);
    return data;
  }
  // Report only a local script name and line. Never send exception text, URLs, input or stacks.
  let lastErrorAt=0;
  function reportClientError(event) {
    if(!profile || !token || Date.now()-lastErrorAt<60000) return;
    let file='';
    if(event.filename) {
      let script;
      try {script=new URL(event.filename,location.href);} catch {return;}
      if(script.origin!==location.origin)return;
      const name=script.pathname.split('/').pop();
      if(/^[a-z0-9._-]{1,60}\.js$/i.test(name))file=name;
    }
    const page=location.pathname.split('/').find(part=>['admin','forms','events','other','news','team','documentation','settings'].includes(part))||'home';
    // Only send a built-in error category and coordinates. Messages and stacks may contain account data.
    const asyncError=event.type==='unhandledrejection';
    const error=asyncError ? event.reason : event.error;
    const type=[ReferenceError,TypeError,SyntaxError,RangeError,URIError,EvalError,Error].find(cls=>error instanceof cls);
    lastErrorAt=Date.now();
    void post({system:'site-account',action:'client-error',token,file,page,
      line:event.lineno||0,column:event.colno||0,errorType:type?.name || '',asyncError}).catch(()=>{});
  }
  window.addEventListener('error',reportClientError);
  window.addEventListener('unhandledrejection',reportClientError);
  function clearSession() {
    document.getElementById("trp-cancel-registration")?.close();
    sessionVersion++;
    profile = applications = null;
    penalties = [];
    penaltiesError = '';
    penaltiesBusy = penaltiesMore = false;
    for (const binding of bindings.values()) binding.pending = null;
    rememberAvatar(null);
    tab = 'profile';
    stored = token = legacy = '';
    storage.write(sessionKey, '');
    storage.write(legacyKey, '');
    document.documentElement.removeAttribute('data-trp-admin');
  }
  async function logout() {
    const old = token;
    clearSession();
    busy = true;
    update();
    try {
      if (old) await request('logout', { token: old });
    } catch {
      try { sessionStorage.setItem('trp-signout-warning', '1'); } catch { /* Optional. */ }
    } finally {
      // Clear any in-memory personal data in the independent forms and admin tools.
      location.reload();
    }
  }
  function invalidate() {
    clearSession();
    try { sessionStorage.setItem('trp-session-expired', '1'); } catch { /* Optional. */ }
    location.reload();
  }
  async function authenticate(code = legacy) {
    if (busy || profile) return;
    busy = true;
    message = '';
    update();
    const login = !token;
    const version = sessionVersion;
    try {
      const migrate = tokenFormat.test(token) && !stored;
      if (login || migrate) await prepareSession();
      const result = login ? await request('login', { workerIdentifier: code, sessionMode:'cookie' }) :
        await request('profile', { token, ...(migrate ? { sessionMode:'cookie' } : {}) });
      if (version !== sessionVersion) return;
      if (!result.profile || !Array.isArray(result.profile.sections) || ((login || result.token) && !tokenFormat.test(result.token) && !cookieHandle.test(result.token))) {
        throw accountError('INVALID_RESPONSE');
      }
      if (result.token) token = result.token;
      profile = result.profile;
      setShifts(profile.shifts);
      rememberAvatar(profile);
      // Never persist a bearer token in plaintext, even if IndexedDB is unavailable.
      try {
        if (login || migrate || result.token) stored = await wrapSession(token);
        if (version !== sessionVersion) return;
        persistent = Boolean(stored) && storage.write(sessionKey, stored);
      } catch {
        stored = '';
        storage.write(sessionKey, '');
        persistent = false;
      }
      legacy = '';
      storage.write(legacyKey, '');
      document.documentElement.toggleAttribute('data-trp-admin', profile.sections.length > 0);
      for (const link of document.querySelectorAll('a[data-trp-admin-link]')) {
        (link.closest('li') || link).hidden = !profile.sections.length;
      }
      if (returnToForm && dialog.open) dialog.close();
    } catch (error) {
      for (const binding of bindings.values()) binding.pending = null;
      if (deniedCodes.includes(error.code)) {
        clearSession();
        message = error.code === 'NOT_MEMBER' ? t('Аккаунт не найден на сервере проекта.', 'Account not found on the project server.')
          : login ? t('Проверьте идентификатор работника. Код недействителен.', 'Check your employee ID. This code is invalid.') : expired();
      } else message = failureMessage(error.code);
    } finally {
      busy = false;
      update();
    }
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }
  function action(text, handler, cls = '') {
    const button = el('button', cls, text);
    button.type = 'button';
    button.addEventListener('click', handler);
    return button;
  }
  function link(label, path, cls = '') {
    const a = el('a', cls, label);
    a.href = new URL(path, root).href;
    return a;
  }
  function date(value, time = false) {
    const d = new Date(value);
    if (!value || !Number.isFinite(d.getTime())) return '—';
    return d.toLocaleString(t('ru-RU', 'en-GB'), { dateStyle: 'medium', ...(time ? { timeStyle: 'short' } : {}) });
  }
  function avatar(identity = profile) {
    const node = el('span', 'ac-avatar');
    if (!identity) {
      node.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="3.7"/><path d="M4.6 20c.7-4.1 3.2-6 7.4-6s6.7 1.9 7.4 6"/></svg>';
    } else {
      node.textContent = Array.from(identity.name || '?')[0].toUpperCase();
      if (/^https:\/\/(?:cdn\.discordapp\.com|media\.discordapp\.net)\//.test(identity.avatar)) {
        const img = el('img');
        img.alt = '';
        img.referrerPolicy = 'no-referrer';
        img.onerror = () => img.remove();
        img.src = identity.avatar;
        node.append(img);
      }
    }
    return node;
  }
  const launcher = action('', () => open());
  launcher.id = 'trp-account-toggle';
  launcher.setAttribute('aria-haspopup', 'dialog');
  launcher.setAttribute('aria-controls', 'trp-account');
  const dialog = el('dialog');
  dialog.id = 'trp-account';
  dialog.setAttribute('aria-labelledby', 'ac-title');
  const main = el('div', 'ac-main');
  const header = el('header', 'ac-header');
  const title = el('h2');
  title.id = 'ac-title';
  const close = action('×', () => dialog.close(), 'ac-close');
  header.append(title, close);
  dialog.append(header, main);
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
  });
  function mount() {
    // Language changes can restore a snapshot of the whole body. The copies
    // have the same IDs but lack the account's handlers and current state.
    for (const node of document.querySelectorAll('#trp-account-toggle, #trp-account')) {
      if (node !== launcher && node !== dialog) node.remove();
    }
    if (!dialog.isConnected) document.body.append(dialog);
    const parent = document.querySelector('.navbar-container .trp-nav-tools, .memory-topbar__actions') ||
      document.querySelector('.navbar-container');
    if (parent && launcher.parentNode !== parent) {
      parent.insertBefore(launcher, parent.querySelector(':scope > .menu-toggle'));
    }
  }
  function open(fromForm = false, shiftCode = '') {
    mount();
    returnToForm = fromForm;
    tab = profile && shiftCode ? 'shifts' : 'profile';
    render();
    if (!dialog.open) dialog.showModal();
    main.scrollTop = 0;
    if (shiftCode) {
      const card = [...main.querySelectorAll('[data-shift-code]')].find(item => item.dataset.shiftCode === shiftCode);
      card?.scrollIntoView({ block: 'nearest' });
    }
    if (profile && Date.now() - shiftsUpdated >= shiftRefreshDelay) loadShifts();
    main.querySelector('input')?.focus();
  }
  function loginPanel() {
    if (busy) {
      main.append(el('p', 'ac-muted', loading()));
      return;
    }
    if (message) {
      const warning = el('p', 'ac-warning', message);
      warning.setAttribute('role', 'alert');
      main.append(warning);
    }
    if (token || legacy) {
      main.append(action(retry(), () => authenticate(), 'ac-primary'),
        action(t('Выйти на этом устройстве', 'Sign out on this device'), logout, 'ac-text'));
      return;
    }
    const form = el('form', 'ac-form');
    const label = el('label', '', t('Идентификатор работника', 'Employee ID'));
    const input = el('input');
    input.type = 'password';
    input.id = 'ac-worker-code';
    input.required = true;
    input.autocomplete = 'off';
    input.placeholder = 'TRP-RP-XXXX-XXXX-XXXX';
    input.spellcheck = false;
    label.htmlFor = input.id;
    input.addEventListener('input', () => input.setCustomValidity(''));
    const submit = el('button', 'ac-primary', t('Войти', 'Sign in'));
    submit.type = 'submit';
    form.addEventListener('submit', event => {
      event.preventDefault();
      const code = input.value.toUpperCase().replace(/\s+/g, '');
      if (!secretFormat.test(code)) {
        input.setCustomValidity(t('Введите код в формате TRP-RP-XXXX-XXXX-XXXX.', 'Use the format TRP-RP-XXXX-XXXX-XXXX.'));
        input.reportValidity();
        return;
      }
      input.value = '';
      authenticate(code);
    });
    form.append(label, input, el('p', 'ac-muted', t('Вход сохранится на этом устройстве на 30 дней. На общем компьютере выйдите из профиля после работы.', 'You will stay signed in on this device for 30 days. Sign out after using a shared computer.')), submit);
    main.append(form, link(t('Получить идентификатор', 'Get an employee ID'), 'other/employee_number/', 'ac-text'));
  }
  function info(label, value) {
    const row = el('div', 'ac-row');
    const dd = el('dd');
    if (value instanceof Node) dd.append(value);
    else dd.textContent = value ?? '—';
    row.append(el('dt', '', label), dd);
    return row;
  }
  function theoryCard(result) {
    const card = el('div', 'ac-theory');
    const head = el('div', 'ac-meta');
    head.append(el('h3', '', t('Теория на 1-й класс', 'First-class theory')));
    card.append(head);
    if (!result) {
      card.append(el('span', 'ac-muted', t('Не удалось получить результат.', 'Result unavailable.')));
      return card;
    }
    const { status, score, maximumScore, passingScore } = result;
    const passed = status === 'passed';
    const pending = status === 'pending';
    if (score != null && !pending) head.append(el('strong', 'ac-score', score + ' / ' + maximumScore));
    const label = passed ? t('Зачтено', 'Passed') : pending ? t('На проверке', 'Under review')
      : status === 'failed' ? t('Не зачтено', 'Not passed') : t('Тест не пройден', 'Not taken yet');
    const threshold = t('Проходной балл — ', 'Pass mark — ') + passingScore + t(' из ', ' of ') + maximumScore;
    const note = [label, result.date && date(result.date), threshold].filter(Boolean).join(' · ');
    card.append(el('span', 'ac-muted', note));
    if (!pending) {
      card.append(passed
        ? link(t('Подать заявку на практику', 'Apply for the practical exam'), 'forms/applications/exam/')
        : link(t('Перейти к тесту', 'Open test'), 'forms/tests/'));
    }
    return card;
  }
  function details() {
    const p = profile;
    const next = currentShifts()[0];
    if (next) main.append(nextShiftButton(next));
    if (!persistent) main.append(el('p', 'ac-warning', t('Браузер заблокировал сохранение входа.', 'Your browser blocked session storage.')));
    if (p.sections.length) main.append(link(t('Администрация', 'Administration') + '  ↗', 'admin/', 'ac-admin'));
    if (p.firstClassTheory !== undefined) main.append(theoryCard(p.firstClassTheory));
    const rows = el('dl', 'ac-list');
    const roblox = link(p.roblox || p.robloxId, 'https://www.roblox.com/users/' + encodeURIComponent(p.robloxId) + '/profile');
    roblox.target = '_blank';
    roblox.rel = 'noopener noreferrer';
    rows.append(info('Roblox', roblox), info('Roblox ID', p.robloxId), info('Discord', '@' + p.discord),
      info('Discord ID', p.id), info(t('На сервере с', 'Joined'), date(p.joined)),
      info(t('Верификация', 'Verified'), date(p.verifiedAt)));
    main.append(rows);
    if (p.balance) {
      const balance = el('div', 'ac-balance');
      for (const [label, value] of [[t('Поинты','Points'), p.balance.points], [t('В резерве','Reserved'), p.balance.reserved], [t('Штрафы','Fines'), p.balance.fine]]) {
        const item = el('div');
        item.append(el('span', 'ac-muted', label), el('strong','', Number(value).toLocaleString(t('ru-RU','en-GB'))));
        balance.append(item);
      }
      main.append(balance);
    }
    if (p.roles.length) {
      const group = el('div','ac-roles');
      main.append(el('h3','', t('Роли на сервере','Server roles') + ' · ' + p.roles.length), group);
      for (const role of p.roles) group.append(el('span', '', role));
    }
    main.append(action(t('Выйти из аккаунта', 'Sign out'), logout, 'ac-text ac-signout'));
  }

  async function loadHistory() {
    if (historyBusy || !profile) return;
    const version = sessionVersion;
    historyBusy = true;
    historyError = false;
    render();
    try {
      const result = await request('history', { token });
      if (version !== sessionVersion) return;
      if (!Array.isArray(result.applications)) throw new Error('Invalid application history');
      applications = result.applications;
      historyUpdated = Date.now();
    } catch (error) {
      if (version !== sessionVersion) return;
      if (deniedCodes.includes(error.code)) return invalidate();
      historyError = failureMessage(error.code);
    } finally {
      historyBusy = false;
      if (dialog.open && tab === 'history' && version === sessionVersion) render();
    }
  }
  async function loadPenalties(next = false) {
    if (penaltiesBusy || !profile) return;
    const version = sessionVersion;
    penaltiesBusy = true;
    penaltiesError = '';
    if (!next) { penalties = []; penaltiesMore = false; }
    render();
    try {
      const result = await request('penalties', {token, offset:penalties.length});
      if (version !== sessionVersion) return;
      if (!Array.isArray(result.entries)) throw new Error('Invalid penalty history');
      penalties.push(...result.entries);
      penaltiesMore = result.more;
    } catch (error) {
      if (version !== sessionVersion) return;
      if (deniedCodes.includes(error.code)) return invalidate();
      penaltiesError = failureMessage(error.code);
    } finally {
      if (version === sessionVersion) {
        penaltiesBusy = false;
        if (dialog.open && tab === 'penalties') render();
      }
    }
  }

  function penaltiesPanel() {
    const tools = el('div','ac-tools');
    const refresh = action(t('Обновить','Refresh'), () => loadPenalties(), 'ac-refresh');
    refresh.disabled = penaltiesBusy;
    tools.append(el('strong','',t('Мои взыскания','My penalties')),refresh);
    main.append(tools);
    for (const item of penalties) {
      const card = el('article','ac-application');
      const heading = item.converted ? t('Пятое предупреждение и выговор','Fifth warning and reprimand')
        : item.penalty === 'reprimand' ? t('Выговор','Reprimand') : t('Предупреждение','Warning');
      card.append(el('h3','',heading),el('p','ac-muted',date(item.date,true)),el('p','ac-note',item.reason));
      const label = t('Приказ №','Order #') + item.number;
      if (/^https:\/\/discord\.com\/channels\/\d+\/\d+\/\d+$/.test(item.url)) {
        const order = link(label+' ↗',item.url,'ac-order-link');
        order.target = '_blank';
        order.rel = 'noopener noreferrer';
        card.append(order);
      } else card.append(el('p','ac-muted',label));
      main.append(card);
    }
    if (penaltiesBusy) main.append(el('p','ac-muted',t('Загружаем приказы…','Loading orders…')));
    else if (penaltiesError) main.append(el('p','ac-warning',penaltiesError));
    else if (!penalties.length) main.append(el('p','ac-empty',t('Приказов о взысканиях пока нет.','No disciplinary orders yet.')));
    if (penaltiesMore && !penaltiesBusy) main.append(action(t('Показать ещё','Show more'),()=>loadPenalties(true),'ac-refresh'));
  }

  function historyPanel() {
    const types = {
      all: t('Все','All'), active: t('На проверке','In review'),
      accepted: t('Приняты','Approved'), rejected: t('Отклонены','Declined')
    };
    const state = r => ['accepted','rejected'].includes(r.status) ? r.status : 'active';
    const tools = el('div', 'ac-tools');
    const select = el('select');
    select.setAttribute('aria-label', t('Статус заявки', 'Application status'));
    for (const [key,label] of Object.entries(types)) {
      const count = applications?.filter(r => key === 'all' || state(r) === key).length;
      select.add(new Option(label + (count == null ? '' : ' · ' + count), key));
    }
    select.value = filter;
    select.onchange = () => { filter = select.value; render(); };
    const refresh = action(t('Обновить','Refresh'), loadHistory, 'ac-refresh');
    refresh.disabled = select.disabled = historyBusy;
    tools.append(select, refresh);
    main.append(tools, el('p','ac-muted', t('Решения доступны 30 дней с даты проверки.','Decisions are available for 30 days after review.')));
    if (historyBusy) return main.append(el('p','ac-muted', t('Загружаем заявки…','Loading applications…')));
    if (historyError) return main.append(el('p','ac-warning',historyError));
    const items = (applications || []).filter(r => filter === 'all' || state(r) === filter);
    if (!items.length) main.append(el('p','ac-empty', t('Заявок пока нет','No applications yet')));
    for (const r of items) {
      const card = el('article','ac-application');
      const status = state(r);
      const label = status === 'accepted' ? t('Принята','Approved') : status === 'rejected' ? t('Отклонена','Declined') :
        r.status === 'stage1_review' ? t('Проверка · этап 1','Review · stage 1') :
        r.status === 'stage2_review' ? t('Проверка · этап 2','Review · stage 2') : types.active;
      const meta = el('div','ac-meta');
      meta.append(el('span','ac-status ac-' + status, label),el('span','ac-muted',r.code));
      card.append(meta,el('h3','',r.title),el('p','ac-muted', [date(r.submittedAt,true), r.source === 'website' ? t('Сайт','Website') : 'Discord'].join(' · ')));
      if (r.reviewedAt) card.append(el('p','ac-muted', t('Решение','Reviewed') + ' · ' + date(r.reviewedAt,true)));
      if (r.score != null) card.append(el('p','', t('Баллы','Score') + ' · ' + r.score));
      if (r.note) card.append(el('p','ac-note',r.note));
      main.append(card);
    }
  }

  function currentShifts() {
    return (profile?.shifts || []).filter(shift => Date.parse(shift.endAt) > Date.now());
  }
  function setShifts(items) {
    shiftsRevision++;
    shiftsUpdated = Date.now();
    shiftsError = !Array.isArray(items);
    profile.shifts = shiftsError ? null : items.slice().sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));
    document.dispatchEvent(new Event('trp-my-shifts-change'));
  }
  async function loadShifts() {
    if (shiftsBusy || !profile) return;
    const version = sessionVersion;
    const revision = shiftsRevision;
    shiftsBusy = true;
    shiftsUpdated = Date.now();
    if (dialog.open && tab === 'shifts') render();
    try {
      const result = await request('shifts', { token });
      if (version === sessionVersion && revision === shiftsRevision) setShifts(result.shifts);
    } catch (error) {
      if (version !== sessionVersion || revision !== shiftsRevision) return;
      if (deniedCodes.includes(error.code)) return invalidate();
      shiftsError = true;
    } finally {
      shiftsBusy = false;
      if (version === sessionVersion && dialog.open && tab !== 'history') render();
    }
  }
  const formatLocal = (value, options) => new Date(value).toLocaleString(t('ru-RU','en-GB'), options);
  const localClock = value => formatLocal(value, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const shiftDay = value => formatLocal(value, { weekday: 'short', day: 'numeric', month: 'long' });
  const shiftTime = (shift, value) => new Date(value).toDateString() === new Date(shift.startAt).toDateString()
    ? localClock(value) : formatLocal(value, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const shiftRange = shift => localClock(shift.startAt) + ' – ' + shiftTime(shift, shift.endAt);
  function shiftStage(shift, upcoming) {
    const now = Date.now();
    if (shift.status === 'ongoing' || Date.parse(shift.startAt) <= now) return t('Смена идёт','In progress');
    if (shift.gatheringAt && Date.parse(shift.gatheringAt) <= now) return t('Идёт сбор','Gathering now');
    return upcoming;
  }
  function nextShiftButton(shift) {
    const button = action('', () => open(false, shift.code), 'ac-next');
    const badge = el('span','ac-day');
    badge.append(el('strong','',new Date(shift.startAt).getDate()),el('span','',formatLocal(shift.startAt,{month:'short'})));
    const copy = el('span','ac-next-copy');
    copy.append(el('strong','', shiftStage(shift,t('Ближайшая смена','Next shift')) + ' · ' + shift.code),
      el('span','', shiftRange(shift) + (shift.removalPending ? t(' · Запрошено снятие',' · Removal requested')
        : shift.gatheringAt && Date.parse(shift.startAt) > Date.now() ? t(' · Сбор ',' · Gather ') + shiftTime(shift,shift.gatheringAt) : '')));
    const arrow = el('span','ac-chevron','›');
    arrow.setAttribute('aria-hidden','true');
    button.append(badge, copy, arrow);
    return button;
  }
  function shiftDetails(shift) {
    const role = [shift.position?.[language()], shift.station?.[language()]].filter(Boolean).join(' · ');
    const vehicle = [shift.vehicleModel, shift.vehicleNumber ? '№' + shift.vehicleNumber : ''].filter(Boolean).join(' ');
    const times = [];
    if (shift.gatheringAt) times.push([t('Сбор','Gathering'), shiftTime(shift,shift.gatheringAt)]);
    if (shift.breakStartAt && shift.breakEndAt) times.push([t('Перерыв','Break'),
      shiftTime(shift,shift.breakStartAt) + '–' + shiftTime(shift,shift.breakEndAt)]);
    if (shift.departureAt) times.push([t('В парк','To depot'),shiftTime(shift,shift.departureAt)]);
    return { role, vehicle, times };
  }

  // iCalendar content lines may contain at most 75 octets, including a continuation space.
  function calendarLine(value) {
    const encoder = new TextEncoder();
    let line = '', length = 0;
    for (const char of value) {
      const bytes = encoder.encode(char).length;
      if (length + bytes > 75) { line += '\r\n '; length = 1; }
      line += char;
      length += bytes;
    }
    return line;
  }
  function calendarFile(shift) {
    const utc = value => new Date(value).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
    const escape = value => value.replace(/([\\;,])/g, '\\$1').replace(/\r\n?|\n/g, '\\n');
    const { role, vehicle, times } = shiftDetails(shift);
    const title = 'TRP RP · ' + t('Смена ','Shift ') + shift.code;
    const description = [shiftDay(shift.startAt) + ' · ' + shiftRange(shift), role, vehicle,
      ...times.map(pair => pair.join(' · ')), shift.organizerName && t('Организатор · ','Organizer · ') + shift.organizerName,
      shift.publicationUrl].filter(Boolean).join('\n');
    return [
      'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//TRP RP//My shifts//EN','BEGIN:VEVENT',
      'UID:' + escape(shift.code) + '@trp-rp', 'DTSTAMP:' + utc(Date.now()),
      'DTSTART:' + utc(shift.gatheringAt || shift.startAt), 'DTEND:' + utc(shift.endAt),
      'SUMMARY:' + escape(title), 'DESCRIPTION:' + escape(description),
      'BEGIN:VALARM','TRIGGER:-PT15M','ACTION:DISPLAY','DESCRIPTION:' + escape(title),
      'END:VALARM','END:VEVENT','END:VCALENDAR',''
    ].map(calendarLine).join('\r\n');
  }
  function downloadShift(shift) {
    const url = URL.createObjectURL(new Blob([calendarFile(shift)], { type: 'text/calendar;charset=utf-8' }));
    const anchor = el('a');
    anchor.href = url;
    anchor.download = 'TRP-' + shift.code.replace(/[^a-z0-9_-]/gi,'-') + '.ics';
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function cancelRegistration(code) {
    const shift=currentShifts().find(row=>row.code===code);
    if(!shift || shift.removalPending || !token || document.getElementById('trp-cancel-registration')) return;
    const owner=token, version=sessionVersion;
    const prompt=el('dialog');
    prompt.id='trp-cancel-registration';
    const title=el('h2','',t('Отменить запись?','Cancel registration?'));
    title.id='ac-cancel-title';
    prompt.setAttribute('aria-labelledby',title.id);
    const summary=el('strong','',shiftDay(shift.startAt)+' · '+shiftRange(shift));
    summary.append(el('span','',code));
    const explanation=el('p','',t('Организатор рассмотрит запрос в ветке смены Discord. До одобрения запись остаётся в силе.',
      'The organizer will review your request in the shift’s Discord thread. You remain registered until approval.'));
    const label=el('label','',t('Причина для организатора','Reason for the organizer'));
    const reason=el('textarea');
    reason.rows=4;
    reason.minLength=5;
    reason.maxLength=1000;
    reason.placeholder=t('От 5 до 1000 символов','5 to 1000 characters');
    label.append(reason);
    const status=el('p');
    status.setAttribute('role','status');
    const back=action(t('Оставить запись','Keep registration'),()=>prompt.close());
    const send=action(t('Отправить запрос','Send request'),async()=>{
      if(send.disabled || version!==sessionVersion || token!==owner)return;
      if(reason.value.trim().length<5) {
        status.textContent=t('Укажите причину от 5 символов.','Enter at least 5 characters.');
        reason.focus();
        return;
      }
      send.disabled=reason.disabled=true;
      back.textContent=t('Закрыть','Close');
      status.textContent=t('Отправляем…','Sending…');
      try {
        const {data}=await post({system:'shift-registration',action:'cancel',language:language(),
          workerIdentifier:owner,shiftCode:code,reason:reason.value.trim()});
        if(version!==sessionVersion || owner!==token)return;
        if(!data.ok)throw accountError(data.code);
        if(data.registration?.code!==code || !data.registration.removalPending)throw accountError('INVALID_RESPONSE');
        window.TrpAccount.shiftRegistered(data.registration);
        title.textContent=t('Запрос на рассмотрении','Request pending');
        explanation.textContent=t('Решение организатора придёт в Discord.','You’ll get the organizer’s decision in Discord.');
        label.remove(); send.remove(); status.remove();
        if(prompt.open)back.focus();
      } catch(error) {
        if(version!==sessionVersion || owner!==token)return;
        if(deniedCodes.includes(error.code))return invalidate();
        const ended=['NOT_REGISTERED','SHIFT_NOT_FOUND'].includes(error.code);
        if(ended) {
          status.textContent=t('Активная запись не найдена. Обновляем смены.','Registration no longer active. Refreshing shifts.');
          send.remove();label.remove();
          void loadShifts();
        } else {
          status.textContent=error.code==='THREAD_UNAVAILABLE'?t('Ветка смены недоступна. Обратитесь к организатору.','Shift thread unavailable. Contact the organizer.'):
            error.code==='SERVICE_PAUSED'?t('Регистрация приостановлена администратором.','An administrator paused registration.'):
            t('Не удалось подтвердить отправку. Обновите записи или попробуйте ещё раз.','Could not confirm delivery. Refresh your shifts or try again.');
          send.disabled=reason.disabled=false;
        }
      }
    });
    const footer=el('div');
    footer.append(back,send);
    prompt.append(title,summary,explanation,label,status,footer);
    prompt.addEventListener('close',()=>prompt.remove(),{once:true});
    document.body.append(prompt);
    prompt.showModal();
    reason.focus();
  }
  function shiftCard(shift) {
    const { role, vehicle, times } = shiftDetails(shift);
    const card = el('article','ac-shift');
    card.dataset.shiftCode = shift.code;
    const meta = el('div','ac-meta');
    const label = shift.removalPending ? t('Запрошено снятие','Removal requested')
      : shiftStage(shift,t('Вы записаны','Registered'));
    meta.append(el('span','ac-status ' + (shift.removalPending ? 'ac-pending' : 'ac-accepted'),label),
      el('strong','ac-code',shift.code));
    card.append(meta,el('h3','',shiftDay(shift.startAt)),el('strong','ac-hours',shiftRange(shift)));
    if (times.length) {
      const schedule = el('dl','ac-times');
      for (const [label, value] of times) schedule.append(info(label,value));
      card.append(schedule);
    }
    if (role) card.append(el('p','ac-duty',role));
    if (vehicle) card.append(el('p','ac-vehicle',vehicle));
    if (shift.organizerName) card.append(el('p','ac-muted',t('Организатор · ','Organizer · ') + shift.organizerName));
    const actions = el('div','ac-actions');
    if (shift.publicationUrl?.startsWith('https://discord.com/channels/')) {
      const thread = link('Discord ↗',shift.publicationUrl);
      thread.target = '_blank';
      thread.rel = 'noopener noreferrer';
      actions.append(thread);
    }
    if (Date.parse(shift.startAt) > Date.now()) {
      actions.append(action(t('В календарь','Add to calendar'), () => downloadShift(shift), 'ac-export'));
    }
    if(!shift.removalPending)actions.append(action(t('Отменить запись','Cancel registration'),()=>cancelRegistration(shift.code),'ac-export'));
    if (actions.childElementCount) card.append(actions);
    return card;
  }
  function shiftsPanel() {
    const shifts = currentShifts();
    const tools = el('div','ac-tools');
    const refresh = action(shiftsBusy ? t('Загрузка…','Loading…') : t('Обновить','Refresh'),loadShifts,'ac-refresh');
    refresh.disabled = shiftsBusy;
    tools.append(el('span','ac-muted',t('Местное время','Local time') + ' · ' + Intl.DateTimeFormat().resolvedOptions().timeZone),refresh);
    main.append(tools);
    if (shiftsError && !shiftsBusy) main.append(el('p','ac-warning',shifts.length
      ? t('Не удалось обновить список. Показаны последние полученные данные.','Could not refresh. Showing the last available schedule.')
      : t('Не удалось загрузить смены. Попробуйте ещё раз.','Could not load your shifts. Please try again.')));
    if (!shifts.length && !shiftsError && !shiftsBusy) main.append(el('p','ac-empty',
      t('У вас нет записей на текущие и предстоящие смены.','You have no current or upcoming shift registrations.')));
    for (const shift of shifts) main.append(shiftCard(shift));
    if (main.querySelector('.ac-export')) main.append(el('p','ac-muted',
      t('Файл .ics содержит напоминание за 15 минут до сбора. При изменении расписания скачайте его заново.',
        'The .ics file includes a reminder 15 minutes before gathering. Download it again if the schedule changes.')));
    const calendar = link(t('Все смены и РП-сессии','All shifts and RP sessions'),'events/#calendar','ac-admin');
    calendar.addEventListener('click', () => dialog.close());
    main.append(calendar);
  }

  function render() {
    main.replaceChildren();
    close.setAttribute('aria-label', t('Закрыть','Close'));
    title.textContent = profile ? t('Личный кабинет','My account') : t('Вход на сайт','Sign in');
    if (!profile) return loginPanel();
    const identity = el('div','ac-identity');
    const bio = el('div');
    bio.append(el('strong','',profile.name),el('p','ac-muted', profile.position || profile.roblox));
    identity.append(avatar(), bio);
    const tabs = el('div','ac-tabs');
    for (const [key, label] of [['profile',t('Профиль','Profile')],['shifts',t('Мои смены','My shifts')],['history',t('Мои заявки','My applications')],['penalties',t('Взыскания','Penalties')]]) {
      const b = action(label, () => {
        if (tab === key) return;
        tab = key;
        if (key === 'penalties') loadPenalties();
        if (key === 'history') {
          filter = 'all';
          if (!applications || historyError || Date.now() - historyUpdated > 20000) loadHistory();
        }
        if (key === 'shifts' && Date.now() - shiftsUpdated >= shiftRefreshDelay) loadShifts();
        render();
        main.scrollTop = 0;
      });
      b.setAttribute('aria-pressed', String(tab === key));
      tabs.append(b);
    }
    main.append(identity, tabs);
    if (tab === 'penalties') penaltiesPanel();
    else if (tab === 'history') historyPanel();
    else if (tab === 'shifts') shiftsPanel();
    else details();
  }

  function readWorkerProfile(action, lang) {
    return readAccount({ system: 'worker-profile', action, language: lang, workerIdentifier: token });
  }
  // Both endpoints validate the session. Overlap the two reads on a returning
  // visit, but only hand the form its result after account verification.
  function prepareForm(binding) {
    if (!token || !binding.form || binding.pending) return;
    const lang = language();
    const { action, configUrl } = binding.form;
    if (configUrl) Promise.resolve().then(() => window.TrpApplicationAccess.fetchConfig(configUrl())).catch(() => {});
    const request = readWorkerProfile(action, lang);
    request.catch(() => {}); // The form may never open if authentication fails.
    binding.pending = { action, lang, request };
  }

  // The token never becomes a DOM value, a URL parameter or a form field.
  function syncButton(button, binding) {
    if (!button.isConnected) { bindings.delete(button); return; }
    if (binding.started) return;
    button.classList.add('ac-entry');
    if (button.dataset.accessClosed) {
      binding.pending = null;
      button.hidden = true;
      return;
    }
    if (!profile) {
      if (busy) prepareForm(binding);
      button.disabled = busy;
      button.textContent = busy ? loading() : buttonTitle();
      return;
    }
    if (button.id === 'admin-login' && !profile.sections.length) {
      button.disabled = false;
      button.textContent = t('Нет доступа к администрации · Профиль', 'No administration access · Profile');
      return;
    }
    binding.started = true;
    button.disabled = false;
    button.textContent = retry();
    button.hidden = true;
    Promise.resolve().then(binding.check).then(ready => {
      button.hidden = Boolean(ready || button.dataset.accessClosed);
    }).catch(() => { button.hidden = false; }).finally(() => { binding.pending = null; });
  }
  function bind(button, check, form) {
    if (!button || bindings.has(button)) return;
    const binding = { check, form, started: false };
    bindings.set(button, binding);
    button.addEventListener('click', () => {
      if (!binding.started) return open(true);
      binding.started = false;
      syncButton(button, binding);
    });
    syncButton(button, binding);
  }
  function update() {
    mount();
    launcher.replaceChildren(avatar(profile || (busy && preview)));
    launcher.title = profile?.name || (busy ? loading() : buttonTitle());
    launcher.setAttribute('aria-label', launcher.title);
    launcher.classList.toggle('ac-loading', busy);
    if (dialog.open) render();
    for (const [button, binding] of bindings) syncButton(button, binding);
    document.dispatchEvent(new Event('trp-account-change'));
  }
  async function start() {
    if (stored && !token) {
      busy = true;
      try { token = await unwrapSession(stored); } catch { token = ''; }
      if (!token) { stored = ''; storage.write(sessionKey, ''); }
      busy = false;
    }
    update();
    new MutationObserver(() => {
      if (!dialog.isConnected || !launcher.isConnected) mount();
    }).observe(document.body, { childList: true });
    if (legacy || token) authenticate();
    try {
      if (sessionStorage.getItem('trp-session-expired')) { message = expired(); open(); }
      if (sessionStorage.getItem('trp-signout-warning')) {
        message = t('Вы вышли на этом устройстве. Сервер не подтвердил завершение сессии.', 'Signed out locally. The server could not confirm sign-out.');
        open();
      }
      sessionStorage.removeItem('trp-session-expired');
      sessionStorage.removeItem('trp-signout-warning');
    } catch { /* Storage is optional. */ }
  }
  window.TrpAccount = {
    bind, open, profile: () => profile, credential: () => profile ? token : '',
    myShifts: currentShifts,
    applicationSubmitted(type) {
      historyUpdated = 0;
      if (type !== 'first-class-exam') return;
      const result = profile?.firstClassTheory;
      if (!result || result.status === 'passed') return;
      profile.firstClassTheory = { ...result, status: 'pending', score: null, number: null, date: new Date() };
      if (dialog.open && tab === 'profile') render();
    },
    cancelRegistration,
    openShift: code => open(false, code),
    shiftRegistered(shift) {
      if (!profile) return;
      if (!shift || !Array.isArray(profile.shifts)) return loadShifts();
      setShifts([...profile.shifts.filter(item => item.code !== shift.code), shift]);
      if (dialog.open && (tab === 'shifts' || tab === 'profile')) render();
    },
    async fetchProfile(action, lang) {
      if (!profile || !token) throw accountError('INVALID_WORKER_IDENTIFIER');
      let prepared;
      for (const binding of bindings.values()) {
        if (binding.pending?.action !== action || binding.pending.lang !== lang) continue;
        prepared = binding.pending.request;
        binding.pending = null;
        break;
      }
      const version = sessionVersion;
      const { response, data } = await (prepared || readWorkerProfile(action, lang));
      if (version !== sessionVersion) throw accountError('INVALID_WORKER_IDENTIFIER');
      if (data.code === 'INVALID_WORKER_IDENTIFIER') invalidate();
      return response;
    }
  };
  document.dispatchEvent(new Event('trp-account-ready'));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !profile || document.getElementById('server-button') ||
        Date.now() - shiftsUpdated < shiftRefreshDelay) return;
    if (document.getElementById('trp-shift-calendar') || (dialog.open && tab !== 'history')) loadShifts();
  });
  window.addEventListener('storage', e => {
    if ((e.key === sessionKey || !e.key) && storage.read(sessionKey) !== stored) {
      rememberAvatar(null);
      location.reload();
    }
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted && (profile || storage.read(sessionKey) !== stored)) location.reload();
  });
  document.addEventListener('click', event => {
    if (event.target.closest('#lang-btn')) setTimeout(update, 100);
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
  window.addEventListener('load', mount, { once: true });
}());
