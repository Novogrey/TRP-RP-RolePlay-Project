(function () {
  'use strict';

  const apiUrl = window.TRP_RELAY_API_URL || window.TRP_APPLICATIONS_API_URL;
  if (!document.getElementById('calendar') || window.__trpShiftCalendarClickBound) return;
  window.__trpShiftCalendarClickBound = true;

  const state = { events: [], selected: new Date(), status: 'loading' };
  const root = () => document.getElementById('trp-shift-calendar');
  const language = () => localStorage.getItem('language') === 'en' ? 'en' : 'ru';
  const t = (ru, en) => language() === 'en' ? en : ru;
  const format = (date, options) => new Date(date).toLocaleString(t('ru-RU', 'en-GB'), options);
  const time = date => format(date, { hour: '2-digit', minute: '2-digit', hour12: false });
  const calendarDate = date => format(date, { day: 'numeric', month: 'long' });
  const titleCase = text => text[0].toUpperCase() + text.slice(1);
  const isRP = item => item.eventType === 'rp_session';
  const eventTitle = item => isRP(item) ? t('РП-сессия', 'RP session') : t('Смена', 'Shift');
  const retry = () => t('Повторить', 'Retry');
  const iconPaths = {
    back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', close: 'M6 6l12 12M6 18L18 6',
    out: 'M6 18L18 6M6 6h12v12', arrow: 'M4 12h16m-7-7 7 7-7 7', check: 'M4 12l5 5L20 6',
    clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2',
    person: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 7 0 0 1 16 0',
    depot: 'M3 21V9l9-6 9 6v12M7 21V11h10v10M7 15h10m-10 3h10',
    calendar: 'M7 3v4m10-4v4M3 10h18M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2Z'
  };
  function icon(key) {
    return `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${iconPaths[key]}"/></svg>`;
  }
  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[c]);
  }
  function dayKey(value) {
    const d = new Date(value);
    return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-');
  }
  function dayTime(item) {
    const nextDay = dayKey(item.startAt) !== dayKey(item.endAt);
    return `${time(item.startAt)} – ${time(item.endAt)}${nextDay ? ' (+1)' : ''}`;
  }
  function openForRegistration(item) {
    return !isRP(item) && item.registrationOpen === true && Date.parse(item.startAt) > Date.now();
  }
  function myShift(code) {
    return window.TrpAccount?.myShifts?.()?.find(item => item.code === code);
  }
  const fetchFailed = () => t('Нет связи с сервером. Попробуйте ещё раз.', 'Unable to reach the server. Please try again.');
  const closed = () => t('Регистрация закрыта', 'Registration closed');
  async function read(response) {
    const data = await response.json().catch(() => null);
    if (!response.ok || data?.ok !== true) {
      const error = new Error(fetchFailed());
      error.code = data?.code;
      if (['REGISTRATION_REJECTED', 'ALREADY_REGISTERED', 'NO_REGISTRATION_ROLE', 'NOT_MEMBER', 'SITE_DISCONNECTED'].includes(data?.code) && data.error) {
        error.message = data.error;
      }
      if (data?.code === 'REGISTRATION_CLOSED') error.message = closed();
      if (data?.code === 'SHIFT_DATA_AUTH') error.message = t('Бот не может подключиться к кадровой базе. Сообщите администрации.', 'The bot cannot access the staff database. Contact an administrator.');
      if (data?.code === 'PROFILE_NOT_FOUND') error.message = t('В базе нет данных сотрудника. Обратитесь к администрации.', 'Employee record not found. Contact an administrator.');
      if (data?.code === 'INVALID_WORKER_IDENTIFIER') error.message = t('Войдите в аккаунт заново.', 'Please sign in again.');
      if (data?.code === 'RATE_LIMITED') error.message = t('Слишком много запросов. Попробуйте чуть позже.', 'Too many requests. Try again shortly.');
      throw error;
    }
    return data;
  }

  function monthGrid() {
    const year = state.selected.getFullYear(), month = state.selected.getMonth();
    const first = new Date(year, month, 1);
    const offset = (first.getDay() + 6) % 7;
    const total = new Date(year, month + 1, 0).getDate();
    const today = dayKey(new Date()), selection = dayKey(state.selected);
    const days = new Map();
    for (const item of state.events) {
      const key = dayKey(item.startAt);
      if (!days.has(key)) days.set(key, new Set());
      days.get(key).add(item.eventType);
    }
    let cells = '';
    for (let i = 1 - offset; i <= Math.ceil((offset + total) / 7) * 7 - offset; i++) {
      const day = new Date(year, month, i), key = dayKey(day);
      const types = days.get(key);
      const labels = Array.from(types || [], eventType => eventTitle({ eventType }));
      const label = [calendarDate(day), ...labels].join(', ');
      cells += `<button type="button" class="sc-day${day.getMonth() === month ? '' : ' sc-outside'}${types ? ' sc-marked' : ''}"
        data-date="${day.getTime()}" aria-label="${label}" aria-pressed="${key === selection}" ${key === today ? 'aria-current="date"' : ''}>
        ${day.getDate()}<span class="sc-marks">${types?.has('shift') ? '<i></i>' : ''}${types?.has('rp_session') ? '<i class="sc-rp"></i>' : ''}</span>
      </button>`;
    }
    const weekdays = t('Пн Вт Ср Чт Пт Сб Вс', 'Mon Tue Wed Thu Fri Sat Sun').split(' ');
    return `<div class="sc-month">
      <div class="sc-tools">
        <h2>${titleCase(format(first, { month: 'long' }))} ${year}</h2>
        <button type="button" data-today>${t('Сегодня', 'Today')}</button>
        <button type="button" data-month="-1" aria-label="${t('Предыдущий месяц', 'Previous month')}">${icon('back')}</button>
        <button type="button" data-month="1" aria-label="${t('Следующий месяц', 'Next month')}">${icon('next')}</button>
      </div>
      <div class="sc-grid">${weekdays.map(d => `<span>${d}</span>`).join('')}${cells}</div>
      <div class="sc-legend"><span><i></i>${t('Смена', 'Shift')}</span><span><i class="sc-rp"></i>${t('РП-сессия', 'RP session')}</span></div>
    </div>`;
  }

  function eventCard(item) {
    const mine = myShift(item.code);
    const code = escapeHtml(item.code);
    const rp = isRP(item);
    const status = mine ? (mine.removalPending ? t('Запрошено снятие', 'Removal requested') : t('Вы записаны', 'Registered'))
      : item.status === 'ongoing' ? t('Идёт сейчас', 'In progress')
      : rp ? '' : openForRegistration(item) ? t('Запись открыта', 'Registration open') : closed();
    const link = /^https:\/\/discord\.com\/channels\//.test(item.publicationUrl) ?
      `<a class="sc-link" href="${escapeHtml(item.publicationUrl)}" rel="noopener noreferrer" target="_blank">Discord ${icon('out')}</a>` : '';
    const action = mine ? `<button class="sc-primary" type="button" data-my-shift="${code}">${t('Моя запись', 'My registration')} ${icon('arrow')}</button>`
      : openForRegistration(item) ? `<button class="sc-primary" type="button" data-register="${code}">${t('Записаться на смену', 'Register for shift')} ${icon('arrow')}</button>` : '';
    const cancel=mine && !mine.removalPending && window.TrpAccount?.cancelRegistration
      ? `<button class="sc-link" type="button" data-cancel-shift="${code}">${t('Отменить запись','Cancel registration')}</button>` : '';
    function row(name, label, value) {
      return `<div><dt>${icon(name)}${label}</dt><dd>${escapeHtml(value)}</dd></div>`;
    }
    return `<article class="sc-event">
      <div class="sc-meta"><span><i class="${rp ? 'sc-rp' : ''}"></i>${eventTitle(item)}</span><small>${code}</small></div>
      <h3>${dayTime(item)}</h3>
      ${status ? `<p class="sc-status">${mine ? icon('check') : ''}${status}</p>` : ''}
      <dl>
        ${!rp && item.gatheringAt ? row('clock', t('Сбор', 'Gathering'), time(item.gatheringAt)) : ''}
        ${!rp && item.departureAt ? row('depot', t('Отъезд в парк', 'Departure to depot'), time(item.departureAt)) : ''}
        ${row('person', t('Организатор', 'Organizer'), item.organizerName || '—')}
      </dl>
      ${rp ? `<p class="sc-note">${t('На РП-сессию можно прийти без записи.', 'No advance registration is needed for an RP session.')}</p>` : ''}
      <div class="sc-actions">${action}${cancel}${link}</div>
    </article>`;
  }

  function render() {
    const target = root();
    if (!target) return;
    if (state.status !== 'ready') {
      target.innerHTML = state.status === 'loading'
        ? `<p class="sc-message" role="status">${t('Загружаем расписание…', 'Loading schedule…')}</p>`
        : `<div class="sc-message" role="alert">${fetchFailed()} <button type="button" data-retry>${retry()}</button></div>`;
      return;
    }
    const chosen = state.events.filter(item => dayKey(item.startAt) === dayKey(state.selected));
    const next = state.events.find(openForRegistration) || state.events[0];
    const empty = state.events.length ? t('На этот день событий нет.', 'No events on this day.') : t('Пока нет запланированных событий.', 'No upcoming events yet.');
    const upcoming = state.events.length > 1 ? `<div class="sc-upcoming">
      ${state.events.map(item => `<button type="button" data-jump="${Date.parse(item.startAt)}" aria-pressed="${chosen.includes(item)}">
        <i class="${isRP(item) ? 'sc-rp' : ''}"></i>${eventTitle(item)} <span>${calendarDate(item.startAt)}</span></button>`).join('')}
    </div>` : '';
    target.innerHTML = `<div class="sc-heading">
      <h1>${t('События и смены', 'Events and shifts')}</h1>
      <span>${icon('clock')}${t('Местное время', 'Local time')} · ${format(state.selected, { timeZoneName: 'shortOffset' }).split(' ').pop()}</span>
    </div>${upcoming}
    <div class="sc-layout">${monthGrid()}
      <div class="sc-details" id="register" aria-live="polite">
        <h2>${calendarDate(state.selected)}<span>${titleCase(format(state.selected, { weekday: 'long' }))}</span></h2>
        ${chosen.length ? chosen.map(eventCard).join('') :
          `<div class="sc-empty">${icon('calendar')}<p>${empty}</p>${next ? `<button type="button" data-jump="${Date.parse(next.startAt)}">${eventTitle(next)} · ${calendarDate(next.startAt)} ${icon('arrow')}</button>` : ''}</div>`}
      </div>
    </div>`;
  }

  async function load() {
    state.status = 'loading';
    render();
    try {
      const url = new URL(apiUrl);
      url.searchParams.set('action', 'shift-calendar');
      const data = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(25000) }).then(read);
      if (!Array.isArray(data.events)) throw new Error();
      state.events = data.events.filter(item => item?.code && Number.isFinite(Date.parse(item.startAt)) && Number.isFinite(Date.parse(item.endAt)))
        .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));
      const first = state.events.find(openForRegistration) || state.events[0];
      state.selected = first ? new Date(first.startAt) : new Date();
      state.status = 'ready';
    } catch { state.status = 'error'; }
    render();
  }

  function register(item) {
    if (document.getElementById('trp-shift-registration')) return;
    if (!openForRegistration(item)) return render();
    const dialog = document.createElement('dialog');
    dialog.className = 'trp-shift-registration';
    dialog.id = 'trp-shift-registration';
    dialog.setAttribute('aria-labelledby', 'sc-form-title');
    const accountStep = t('Аккаунт', 'Account');
    const registrationStep = t('Данные регистрации', 'Registration details');
    const close = t('Закрыть', 'Close');
    dialog.innerHTML = `<form id="trp-shift-registration-form">
      <header><div><h2 id="sc-form-title">${t('Регистрация на смену', 'Shift registration')}</h2>
      <p>${calendarDate(item.startAt)} · ${dayTime(item)}</p></div>
      <button type="button" data-close aria-label="${close}">${icon('close')}</button></header>
      <section class="trp-registration-section" aria-label="${accountStep}">
        <div id="trp-shift-profile" hidden></div>
        <button type="button" data-profile disabled>${t('Проверяем аккаунт…', 'Checking account…')}</button>
      </section>
      <fieldset class="trp-registration-section" aria-label="${registrationStep}" hidden disabled>
        <label for="shift-position">${t('Должность на смене', 'Position on shift')}</label>
        <select id="shift-position" name="position" required></select>
        <div data-driver hidden>
          <label for="shift-vehicle">${t('Бортовой номер', 'Fleet number')}</label>
          <input id="shift-vehicle" name="vehicleNumber" type="text" autocomplete="off" disabled>
          <div class="sc-vehicles"></div>
        </div>
        <label for="shift-additional">${t('Комментарий', 'Comment')} <small>${t('необязательно', 'optional')}</small></label>
        <textarea id="shift-additional" name="additionalInfo" rows="2" maxlength="1000"></textarea>
      </fieldset>
      <p id="trp-shift-registration-status" role="status" hidden></p>
      <button class="sc-primary" id="shift-register-submit" type="submit" hidden disabled>${t('Подтвердить запись', 'Confirm registration')}</button>
    </form>`;
    const get = selector => dialog.querySelector(selector);
    const fields = get('fieldset'), position = get('#shift-position'), vehicle = get('#shift-vehicle');
    const submit = get('[type="submit"]'), status = get('[role="status"]'), account = get('[data-profile]');
    const summary = get('#trp-shift-profile');
    let positions = [], owner = '', sending = false;
    function message(text, error = false) {
      status.hidden = !text;
      status.textContent = text;
      status.classList.toggle('sc-error', error);
    }
    function syncPosition() {
      const current = positions.find(row => row.value === position.value);
      const driver = Boolean(current?.driver);
      get('[data-driver]').hidden = !driver;
      vehicle.required = driver;
      vehicle.disabled = !driver;
      if (!driver) vehicle.value = '';
      submit.disabled = !current || sending;
    }
    function stopRegistration() {
      item.registrationOpen = false;
      fields.disabled = submit.disabled = true;
      fields.hidden = submit.hidden = true;
      message(closed(), true);
      render();
    }
    async function loadProfile() {
      if (!dialog.open) return true;
      if (myShift(item.code)) {
        dialog.close();
        window.TrpAccount.openShift(item.code);
        return true;
      }
      message(t('Проверяем доступные должности…', 'Checking available positions…'));
      try {
        owner = window.TrpAccount.credential();
        const data = await window.TrpAccount.fetchProfile('shift-registration-profile', language()).then(read);
        if (!dialog.open) return true;
        if (!Array.isArray(data.shifts) || !Array.isArray(data.positions) || !data.user) throw new Error();
        if (!data.shifts.some(s => s.code === item.code) || !openForRegistration(item)) {
          stopRegistration();
          return true;
        }
        const { discordName, robloxName, position: primary } = data.user;
        summary.hidden = false;
        summary.innerHTML = `${icon('person')}<div><strong>${escapeHtml(discordName)} · ${escapeHtml(robloxName)}</strong><small>${escapeHtml(primary)}</small></div>`;
        positions = data.positions;
        if (!positions.length) {
          message(t('Для вашего аккаунта нет доступных должностей на смене.', 'No shift positions are available for this account.'), true);
          return false;
        }
        position.replaceChildren();
        if (positions.length > 1) position.add(new Option(t('Выберите должность', 'Select a position'), ''));
        for (const row of positions) position.add(new Option(row.label, row.value));
        const container = get('.sc-vehicles');
        container.replaceChildren();
        for (const row of data.assignedVehicles || []) {
          if (!row.id) continue;
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.textContent = `№${row.id} · ${row.model}`;
          chip.addEventListener('click', () => { vehicle.value = row.id; vehicle.focus(); });
          container.appendChild(chip);
        }
        message('');
        fields.hidden = fields.disabled = submit.hidden = false;
        syncPosition();
        return true;
      } catch (error) {
        message(error.code ? error.message : fetchFailed(), true);
        return false;
      }
    }
    async function send(event) {
      event.preventDefault();
      if (sending || fields.disabled || submit.disabled || !event.currentTarget.reportValidity()) return;
      if (!owner || window.TrpAccount.credential() !== owner) {
        message(t('Аккаунт изменился. Откройте запись заново.', 'Account changed. Reopen registration.'), true);
        return;
      }
      if (!openForRegistration(item)) return stopRegistration();
      if (vehicle.required && !vehicle.value.trim()) {
        vehicle.focus();
        message(t('Введите бортовой номер.', 'Enter the fleet number.'), true);
        return;
      }
      const payload = {
        system: 'shift-registration', language: language(), workerIdentifier: owner, shiftCode: item.code,
        position: position.value, additionalInfo: get('#shift-additional').value.trim()
      };
      if (vehicle.required) payload.vehicleNumber = vehicle.value.trim();
      sending = fields.disabled = submit.disabled = true;
      message(t('Отправляем заявку…', 'Submitting registration…'));
      try {
        const body = new URLSearchParams({ payload: JSON.stringify(payload) });
        const result = await fetch(apiUrl, { method: 'POST', credentials: 'include', redirect: 'error', body, signal: AbortSignal.timeout(45000) }).then(read);
        if (result.registration?.code !== item.code) throw new Error();
        if (window.TrpAccount.credential() !== owner) return dialog.close();
        window.TrpAccount.shiftRegistered(result.registration);
        fields.hidden = submit.hidden = true;
        message(t('Вы записаны на смену.', 'You are registered for this shift.'));
        status.classList.add('sc-success');
        const done = document.createElement('button');
        done.type = 'button';
        done.className = 'sc-primary';
        done.textContent = t('Готово', 'Done');
        done.addEventListener('click', () => dialog.close());
        submit.replaceWith(done);
        done.focus();
      } catch (error) {
        if (error.code === 'REGISTRATION_CLOSED') return stopRegistration();
        fields.disabled = submit.disabled = false;
        message(error.code && typeof error.code === 'string' ? error.message :
          t('Не получили подтверждение. Проверьте раздел «Мои смены» в профиле перед повторной записью.',
            'No confirmation received. Check My shifts in your profile before retrying.'), true);
      } finally { sending = false; }
    }

    document.body.appendChild(dialog);
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    get('[data-close]').addEventListener('click', () => dialog.close());
    position.addEventListener('change', syncPosition);
    get('form').addEventListener('submit', send);
    dialog.showModal();
    window.TrpInstallNavigation.bindAccount(account, loadProfile);
  }

  function handleCalendarClick(event) {
    const button = event.target.closest('#trp-shift-calendar button');
    if (!button) return;
    const data = button.dataset;
    if ('retry' in data) return load();
    if (data.cancelShift) return window.TrpAccount.cancelRegistration(data.cancelShift);
    if (data.myShift) return window.TrpAccount.openShift(data.myShift);
    if (data.register) {
      const item = state.events.find(row => row.code === data.register);
      if (item) register(item);
      return;
    }
    if (data.month) {
      const month = new Date(state.selected.getFullYear(), state.selected.getMonth() + Number(data.month), 1);
      const first = state.events.find(e => {
        const d = new Date(e.startAt);
        return d.getFullYear() === month.getFullYear() && d.getMonth() === month.getMonth();
      });
      state.selected = first ? new Date(first.startAt) : month;
    } else if ('today' in data) state.selected = new Date();
    else if (data.date || data.jump) state.selected = new Date(Number(data.date || data.jump));
    else return;
    render();
    const selector = data.month ? `[data-month="${data.month}"]` : 'today' in data ? '[data-today]' : '.sc-day[aria-pressed="true"]';
    root().querySelector(selector)?.focus({ preventScroll: true });
    if ((data.date || data.jump) && matchMedia('(max-width: 800px)').matches) {
      document.getElementById('register').scrollIntoView({ block: 'nearest' });
    }
  }

  // The legacy language switch restores the original body. Repaint from memory
  // without resetting the date or issuing a second calendar request.
  if (typeof window.reinitializeEventListeners === 'function') {
    const previous = window.reinitializeEventListeners;
    window.reinitializeEventListeners = function () { previous(); queueMicrotask(render); };
  }
  document.addEventListener('click', handleCalendarClick);
  document.addEventListener('trp-my-shifts-change', render);
  load();
}());
