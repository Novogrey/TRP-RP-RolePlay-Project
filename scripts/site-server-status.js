(function () {
  'use strict';

  const api = String(window.TRP_APPLICATIONS_API_URL || '').trim();
  const findButton = () => document.getElementById('server-button');
  const initial = findButton();
  if (!api || !initial) return;
  const originalUrl = initial.getAttribute('href');
  const cacheKey = 'trp-home-server-state-v1';
  const states = new Set(['offline', 'restarting', 'non_rp', 'rp', 'shift']);
  let current, renderedButton, fallbackRequested = false;

  function language() {
    try { return localStorage.getItem('language') === 'en' ? 'en' : 'ru'; }
    catch { return 'ru'; }
  }

  function render() {
    const button = findButton();
    if (!current || !button) return;
    renderedButton = button;
    const unavailable = current.state === 'offline' || current.state === 'restarting';
    const indicatorColor = unavailable ? '#D83C3E' : '#2E7D32';
    // Don't animate from the palette's default blue on a replacement node.
    button.style.transitionProperty = 'opacity, transform';
    button.dataset.serverState = current.state;
    button.classList?.toggle('red', unavailable);
    button.classList?.toggle('green', !unavailable);
    button.textContent = language() === 'en' ? 'Roblox Server' : 'Сервер Roblox';
    button.style.backgroundColor = indicatorColor;
    button.style.borderColor = indicatorColor;
    button.style.color = '#ffffff';
    button.title = current.reason || current.label || (language() === 'en' ? 'Last known status' : 'Последний известный статус');
    button.setAttribute('aria-disabled', unavailable ? 'true' : 'false');
    if (unavailable) button.removeAttribute('href');
    else button.href = current.joinUrl || originalUrl;
  }

  function accept(status) {
    if (!states.has(status?.state)) return false;
    current = status;
    render();
    try {
      // Cache only the color/state, never a URL from storage. Refresh on each visit.
      sessionStorage.setItem(cacheKey, JSON.stringify({ state: status.state, time: Date.now() }));
    } catch { /* Optional. */ }
    return true;
  }

  async function fallback() {
    if (fallbackRequested) return;
    fallbackRequested = true;
    const url = new URL(api);
    url.searchParams.set('action', 'server-status-public');
    url.searchParams.set('language', language());
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) return;
    const payload = await response.json();
    if (payload?.ok && !states.has(window.TRP_SERVER_STATUS?.state)) accept(payload.status);
  }

  try {
    const saved = JSON.parse(sessionStorage.getItem(cacheKey));
    const age = Date.now() - saved?.time;
    if (age >= 0 && age < 600000 && states.has(saved?.state)) {
      current = { state: saved.state };
      render();
    }
  } catch { /* Storage may be disabled. */ }

  // The home translator replaces the body's children after a delayed render,
  // both at startup and on language changes. Restore only a replaced button.
  if (typeof MutationObserver !== 'undefined' && document.body) {
    new MutationObserver(() => {
      if (current && findButton() !== renderedButton) render();
    }).observe(document.body, { childList: true });
  }
  window.addEventListener('pageshow', event => { if (event.persisted) render(); });
  if (window.TRP_RELAY_API_URL) {
    const sync = () => {
      const status = window.TRP_SERVER_STATUS;
      if (status !== undefined && !accept(status)) fallback().catch(() => null);
    };
    window.addEventListener('trp-server-status', sync);
    sync();
  } else {
    fallback().catch(() => null);
  }
}());
