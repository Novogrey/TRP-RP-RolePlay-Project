(function loadSiteAnnouncements() {
  'use strict';

  const FALLBACK_API_URL = 'https://trp-rp-api.trprpofficial.workers.dev/api';
  const useCloudflare = true;
  if (useCloudflare && window.location?.origin === 'https://novogrey.github.io' &&
      window.location.pathname.startsWith('/TRP-RP-RolePlay-Project/')) {
    window.TRP_RELAY_API_URL = FALLBACK_API_URL;
    window.TRP_APPLICATIONS_API_URL = window.TRP_RELAY_API_URL;
    window.TRP_TRAINING_APPLICATIONS_API_URL = window.TRP_RELAY_API_URL;
  }
  const REFRESH_INTERVAL_MS = 10 * 60 * 1000;
  const cacheKey = 'trp-public-announcements-v1';
  let loading = false;
  let nextCheck = 0, timer;
  const home = () => Boolean(document.getElementById?.('server-button'));
  const withStatus = () => window.TRP_RELAY_API_URL && home();

  window.TRP_SITE_ANNOUNCEMENTS = [];

  function endpoint() {
    return window.TRP_APPLICATIONS_API_URL
      || window.TRP_TRAINING_APPLICATIONS_API_URL
      || FALLBACK_API_URL;
  }

  async function refresh() {
    if (loading) return;
    loading = true;
    const requestStatus = withStatus();
    nextCheck = home() ? Infinity : Date.now() + REFRESH_INTERVAL_MS;
    try {
      const url = new URL(endpoint());
      url.searchParams.set('action', 'site-announcements');
      if (requestStatus) {
        url.searchParams.set('includeStatus', '1');
        let language = 'ru';
        try { if (localStorage.getItem('language') === 'en') language = 'en'; } catch { /* Optional. */ }
        url.searchParams.set('language', language);
      }
      url.searchParams.set('_', String(Date.now()));
      const response = await fetch(url.toString(), { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result?.ok || !Array.isArray(result.announcements)) {
        throw new Error(result?.error || 'Announcement API returned an invalid response.');
      }
      window.TRP_SITE_ANNOUNCEMENTS = result.announcements;
      if (result.serverTime) window.dispatchEvent(new CustomEvent('trp-server-time', { detail: result.serverTime }));
      if (requestStatus && result.status?.state) window.TRP_SERVER_STATUS = result.status;
      try {
        sessionStorage.setItem(cacheKey, JSON.stringify({
          endpoint: endpoint(), time: Date.now(), announcements: result.announcements
        }));
      } catch { /* Optional, including when storage is disabled. */ }
      if (Array.isArray(result.news)) {
        window.dispatchEvent(new CustomEvent('trp-news-index', { detail: result.news }));
      }
      window.dispatchEvent(new CustomEvent('trp-site-announcements-updated'));
    } catch (error) {
      console.warn('[TRP Site Announcements] Failed to load announcements:', error?.message || error);
    } finally {
      if (requestStatus) {
        // undefined = still loading, null = the combined request had no status.
        window.TRP_SERVER_STATUS ??= null;
        window.dispatchEvent(new CustomEvent('trp-server-status'));
      }
      loading = false;
      schedule();
    }
  }

  function schedule() {
    window.clearTimeout?.(timer);
    if (document.hidden || loading || nextCheck === Infinity) return;
    const remaining = nextCheck - Date.now();
    if (remaining > 0) timer = window.setTimeout(schedule, remaining);
    else refresh();
  }

  function start() {
    // Keep the original poll deadline across navigation. The news page itself
    // needs a fresh index, and manual refreshes after edits always bypass this.
    document.addEventListener?.('visibilitychange', schedule);
    try {
      const saved = JSON.parse(sessionStorage.getItem(cacheKey));
      const age = Date.now() - saved?.time;
      if (!home() && saved?.endpoint === endpoint() && age >= 0 && age < REFRESH_INTERVAL_MS &&
          Array.isArray(saved.announcements) && !location.pathname.includes('/news/')) {
        window.TRP_SITE_ANNOUNCEMENTS = saved.announcements;
        window.dispatchEvent(new CustomEvent('trp-site-announcements-updated'));
        nextCheck = saved.time + REFRESH_INTERVAL_MS;
      }
    } catch { /* Fetch normally if the cache cannot be read. */ }
    schedule();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }

  window.TRP_REFRESH_SITE_ANNOUNCEMENTS = refresh;
})();
