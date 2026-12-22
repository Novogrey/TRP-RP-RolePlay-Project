(function () {
  'use strict';

  const MENU_ID = 'trp-install-menu';
  const SITE_ROOT = new URL('../', document.currentScript?.src || location.href);
  const assetLoads = new Map();

  function currentLanguage() {
    try {
      return localStorage.getItem('language') === 'en' ? 'en' : 'ru';
    } catch (error) {
      return 'ru';
    }
  }

  function createMenu() {
    const nav = document.getElementById('nav-menu');
    if (!nav || document.getElementById(MENU_ID)) return;

    const item = document.createElement('li');
    item.id = MENU_ID;
    item.className = 'nav-item';

    const link = document.createElement('a');
    link.className = 'nav-link';
    link.href = siteUrl('added/');
    if (/\/added\/(?:index\.html)?$/i.test(window.location.pathname)) link.classList.add('active');
    item.append(link);

    const insertionPoint = nav.querySelector('.language-selector, .theme-selector, .settings-selector');
    nav.insertBefore(item, insertionPoint || null);
    syncLabels();
  }

  function syncLabels() {
    const admin = document.querySelectorAll('a[data-trp-admin-link]');
    for (const link of admin) {
      const label = currentLanguage() === 'en' ? 'Administration' : 'Администрация';
      if (link.textContent !== label) link.textContent = label;
    }
    const item = document.getElementById(MENU_ID);
    if (!item) return;
    const language = currentLanguage();
    const link = item.querySelector('.nav-link');
    if (link) link.textContent = language === 'en' ? 'Add bot' : 'Добавить бота';
  }

  function siteUrl(path) {
    return new URL(path, SITE_ROOT).href;
  }

  // Each form keeps its own eligibility check. The account supplies the signed-in identity.
  function bindAccount(button, check, form) {
    const connect = () => window.TrpAccount.bind(button, check, form);
    if (window.TrpAccount) connect();
    else document.addEventListener('trp-account-ready', connect, { once: true });
  }

  function installAdministrationLink() {
    for (const link of document.querySelectorAll('a[data-trp-admin-link], a[href*="sites.google.com/view/trp-rp-control"]')) {
      link.href = siteUrl('admin/');
      link.removeAttribute('target');
      link.dataset.trpAdminLink = 'true';
      (link.closest('li') || link).hidden = !document.documentElement.hasAttribute('data-trp-admin');
      link.classList.toggle('active', /\/admin\/(?:index\.html)?$/i.test(location.pathname));
    }
  }

  function injectCurrentWebsiteUpdate() {
    if (!/\/other\/website_updates\//i.test(window.location.pathname)) return;
    const container = document.querySelector('.updates-section .container');
    if (!container || document.getElementById('update-2026-08-08')) return;
    const article = document.createElement('article');
    article.id = 'update-2026-08-08';
    article.className = 'update-entry';
    article.innerHTML = `
      <h2 class="update-date">Большое обновление от 08.08.2026</h2>
      <p class="update-label">Список изменений:</p>
      <ul class="update-list">
        <li>Исправлены множественные ошибки навигации, форм и интерактивных элементов сайта.</li>
        <li>Обновлена система идентификаторов работников и добавлено локальное сохранение между всеми заявлениями.</li>
        <li>Обновлены заявления и теоретический экзамен на водителя 1-го класса.</li>
        <li>Административные инструменты перенесены на сайт проекта.</li>
        <li>Обновлена система событий, смен и РП-сессий.</li>
        <li>Добавлена автоматическая регистрация на смены через интерактивный календарь.</li>
        <li>Обновлена работа списка автотранспорта и управления его записями.</li>
        <li>Добавлены новые кадровые заявления и единая панель заявлений в Discord.</li>
        <li>Добавлен дополнительный способ Roblox-верификации через специальный плейс.</li>
        <li>Улучшена работа редакторов транспорта и исправлены настройки моделей ZiU.</li>
      </ul>`;
    container.prepend(article);
  }

  function loadAsset(tagName, attributes) {
    const urlAttribute = tagName === 'script' ? 'src' : 'href';
    const url = new URL(attributes[urlAttribute]);
    const key = url.origin + url.pathname;
    if (assetLoads.has(key)) return assetLoads.get(key);
    // The shared navigation starts after the page's deferred scripts.
    const present = [...document.querySelectorAll(`${tagName}[${urlAttribute}]`)].some(element => {
      const current = new URL(element[urlAttribute]);
      return current.origin === url.origin && current.pathname === url.pathname;
    });
    if (present) return Promise.resolve();

    const loaded = new Promise((resolve, reject) => {
      const element = document.createElement(tagName);
      Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
      element.addEventListener('load', () => {
        element.dataset.loaded = 'true';
        resolve();
      }, { once: true });
      element.addEventListener('error', reject, { once: true });
      document.head.append(element);
    });
    assetLoads.set(key, loaded);
    return loaded;
  }

  async function loadPersonnelApplicationPage() {
    if (!/\/forms\/personnel\/(?:tc|hrdpc|dtc|tsd|dfs|dhuta|fad|dtdmi_&_dtdhi)\//i.test(window.location.pathname)) return;
    await Promise.all([
      loadAsset('link', { rel: 'stylesheet', href: siteUrl('css/form-exam-styles.css?v=20260808') }),
      loadAsset('link', { rel: 'stylesheet', href: siteUrl('css/personnel-applications.css?v=20260808') })
    ]);
    if (!window.TRP_APPLICATIONS_API_URL) {
      await loadAsset('script', { src: siteUrl('scripts/training-applications-config.js?v=20260808c') });
    }
    await loadAsset('script', { src: siteUrl('scripts/form-application-access.js?v=account2') });
    await loadAsset('script', { src: siteUrl('scripts/personnel-applications.js?v=account2') });
  }

  async function loadFirstClassExamPage() {
    if (!/\/forms\/tests\/(?:index\.html)?$/i.test(window.location.pathname)) return;
    await Promise.all([
      loadAsset('link', { rel: 'stylesheet', href: siteUrl('css/form-exam-styles.css?v=20260808') }),
      loadAsset('link', { rel: 'stylesheet', href: siteUrl('css/personnel-applications.css?v=20260808') }),
      loadAsset('link', { rel: 'stylesheet', href: siteUrl('css/first-class-exam.css?v=20260811a') })
    ]);
    if (!window.TRP_APPLICATIONS_API_URL) {
      await loadAsset('script', { src: siteUrl('scripts/training-applications-config.js?v=20260808c') });
    }
    await loadAsset('script', { src: siteUrl('scripts/form-application-access.js?v=account2') });
    await loadAsset('script', { src: siteUrl('scripts/first-class-exam.js?v=account2') });
  }

  async function loadShiftCalendarPage() {
    if (!/\/events\/(?:index\.html)?$/i.test(window.location.pathname)) return;
    await loadAsset('link', { rel: 'stylesheet', href: siteUrl('css/shift-calendar.css?v=20260808b') });
    if (!window.TRP_APPLICATIONS_API_URL) {
      await loadAsset('script', { src: siteUrl('scripts/training-applications-config.js?v=20260808c') });
    }
    await loadAsset('script', { src: siteUrl('scripts/shift-calendar.js?v=account2') });
  }

  async function loadServerStatusIndicator() {
    if (!document.getElementById('server-button')) return;
    if (!window.TRP_APPLICATIONS_API_URL) {
      await loadAsset('script', { src: siteUrl('scripts/training-applications-config.js?v=20260808c') });
    }
    await loadAsset('script', { src: siteUrl('scripts/site-server-status.js?v=20260809a') });
  }

  async function loadVehicleDatabasePage() {
    if (!/\/other\/vehicle_list\/(?:index\.html)?$/i.test(window.location.pathname)) return;
    if (!window.TRP_APPLICATIONS_API_URL) {
      await loadAsset('script', { src: siteUrl('scripts/training-applications-config.js?v=20260808c') });
    }
    await loadAsset('script', { src: siteUrl('scripts/vehicle-list-database.js?v=20261202b') });
  }

  function boot() {
    createMenu();
    installAdministrationLink();
    injectCurrentWebsiteUpdate();
    loadPersonnelApplicationPage().catch(error => console.error('Personnel application page failed:', error));
    loadFirstClassExamPage().catch(error => console.error('First-class exam page failed:', error));
    loadShiftCalendarPage().catch(error => console.error('Shift calendar page failed:', error));
    loadServerStatusIndicator().catch(error => console.error('Server status indicator failed:', error));
    loadVehicleDatabasePage().catch(error => console.error('Vehicle database page failed:', error));
    syncLabels();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }

  window.addEventListener('storage', syncLabels);
  window.addEventListener('trp-site-settings-change', syncLabels);
  document.addEventListener('click', (event) => {
    if (!event.target.closest('#lang-btn')) return;
    window.setTimeout(syncLabels, 0);
    window.setTimeout(syncLabels, 500);
  });
  window.TrpInstallNavigation = { sync: syncLabels, boot, bindAccount };
  Promise.all([
    loadAsset('link', { rel: 'stylesheet', href: siteUrl('css/site-controls.css?v=1') }),
    loadAsset('script', { src: siteUrl('scripts/site-controls.js?v=1') })
  ]).then(() => window.TrpSiteControls?.install())
    .catch(() => console.warn('Using native form controls.'));
  loadAsset('link', { rel: 'stylesheet', href: siteUrl('css/site-account.css?v=3') });
  loadAsset('script', { src: siteUrl('scripts/site-account.js?v=5') })
    .catch(() => console.error('Site account unavailable'));
}());
