(() => {
  'use strict';

  const navigationEnglish = {
  "Главная": "Home",
  "Команда проекта": "Project Team",
  "События и смены": "Events and Shifts",
  "Документация": "Documentation",
  "Анкеты": "Forms",
  "Прочее": "Other",
  "Социальные сети": "Social Media",
  "TRP RP": "TRP RP",
  "← Назад": "← Back",
  "Устав проекта": "Project Charter",
  "ПДД": "Traffic Rules",
  "Для сотрудников": "For Employees",
  "Маршруты": "Routes",
  "Регламент радиообмена": "Radio Communication Regulations",
  "Инструкция ДТУ и ДТД": "DTU and DTD Instructions",
  "Инструкция ДКС и ДТД": "DKS and DTD Instructions",
  "Инструкция водителей": "Driver Instructions",
  "Для отделов": "For Departments",
  "Директор ГТОП/ТПОХ": "Director GTOP/TPOH",
  "КОУП": "KOUP",
  "ФАО": "FAO",
  "ОБД": "OBD",
  "УбЦ": "UbTs",
  "Лекции": "Lectures",
  "Запуск троллейбусов": "Trolleybus Launch",
  "Схемы депо и маршрутов": "Depot and Route Schemes",
  "Заявления": "Applications",
  "Экзамен и обучение": "Exam and Training",
  "Отпуск & Больничный": "Vacation & Sick Leave",
  "Увольнение & Восстановление": "Dismissal & Reinstatement",
  "Регистрация & Замена троллейбуса": "Registration & Trolleybus Replacement",
  "Ремонт троллейбусов": "Trolleybus Repair",
  "Персонал": "Personnel",
  "ЗНГТУ": "ZNGTU",
  "ДТПГО & ДТПоХ": "DTPGO & DTPokH",
  "ДТУ": "DTU",
  "ДКС": "DKS",
  "Тесты": "Tests",
  "Теоретический экзамен": "Theoretical Exam",
  "Подать апелляцию": "Submit Appeal",
  "Регистрация на смену": "Shift Registration",
  "Прочие анкеты": "Other Forms",
  "Редакторы и генераторы": "Editors and Generators",
  "Генератор спавна машин": "Vehicle Spawn Generator",
  "Логические схемы": "Logical Circuits",
  "Создание окрасок": "Create Liveries",
  "Редактор маршрутов": "Route Editor",
  "Редактор карт": "Map Editor",
  "Конфигуратор опубликованной карты": "Published Map Configurator",
  "Информатор": "Informer",
  "Расписание": "Schedule",
  "Трибуна TDW": "TDW Tribune",
  "Правила проекта \"TRP RP\"": "TRP RP Project Rules",
  "ЧАВО - Частые вопросы": "FAQ - Frequently Asked Questions",
  "Официальная документация": "Official Documentation",
  "Обновления сайта": "Website Updates",
  "База данных": "Database",
  "Список автотранспорта": "Vehicle List",
  "Команды": "Commands",
  "Идентификатор работника": "Employee ID",
  "Административный сайт": "Admin Site",
  "Discord": "Discord",
  "TeamSpeak": "TeamSpeak",
  "YouTube": "YouTube",
  "TikTok": "TikTok",
  "Telegram": "Telegram",
  "ВКонтакте": "VKontakte",
  "Контакты проекта \"TRP RP\"": "TRP RP Project Contacts",
  "Юридическая документация проекта \"TRP RP\"": "Legal Documentation of the TRP RP Project",
  "Политика конфиденциальности": "Privacy Policy",
  "Пользовательское соглашение": "Terms of Use",
  "Проект \"TRP RP\" не является юридическим лицом и не предоставляет никаких услуг!": "The \"TRP RP\" project is not a legal entity and does not provide any services!",
  "© 2026 TRP RP. Все права защищены.": "© 2026 TRP RP. All rights reserved."
};

  const settings = window.TrpSiteSettings;
  const language = () => settings.getPreferences().language;

  function localizeMarkup(root, englishMarkup) {
    const items = [];
    function pair(ru, en) {
      if (ru.nodeType !== en.nodeType || ru.nodeName !== en.nodeName) return;
      if (ru.nodeType === Node.TEXT_NODE && ru.data !== en.data) {
        const original = ru.data;
        items.push(enMode => { ru.data = enMode ? en.data : original; });
      }
      if (ru.nodeType === Node.ELEMENT_NODE) {
        for (const name of ['title', 'placeholder', 'aria-label']) {
          const original = ru.getAttribute(name);
          const translated = en.getAttribute(name);
          if (original !== translated && translated !== null) {
            items.push(enMode => ru.setAttribute(name, enMode ? translated : original ?? ''));
          }
        }
      }
      for (let index = 0; index < ru.childNodes.length && index < en.childNodes.length; index++) {
        pair(ru.childNodes[index], en.childNodes[index]);
      }
    }
    for (let index = 0; index < root.childNodes.length; index++) {
      if (englishMarkup.childNodes[index]) pair(root.childNodes[index], englishMarkup.childNodes[index]);
    }
    return items;
  }

  function mount() {
    const root = document.querySelector('#form-wrapper > .trp-native-editor');
    const english = document.getElementById('editor-english-copy');
    const translatedEditor = english ? localizeMarkup(root, english.content) : [];
    english?.remove();
    const siteCopy = [];
    for (const area of document.querySelectorAll('.navbar, .contacts-section, .docs-section, .footer')) {
      const walker = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const value = node.data;
        const key = value.trim();
        if (Object.hasOwn(navigationEnglish, key)) {
          siteCopy.push(english => { node.data = english ? value.replace(key, navigationEnglish[key]) : value; });
        }
      }
    }

    let currentLang;
    const langButton = document.getElementById('lang-btn');
    const themeButton = document.getElementById('theme-btn');
    function sync() {
      const preferences = settings.getPreferences();
      if (themeButton) themeButton.textContent = preferences.theme === 'dark' ? '☀️' : '🌙';
      root.dataset.theme = preferences.theme;
      root.classList.toggle('dark-mode', preferences.theme === 'dark');
      if (currentLang === preferences.language) return;
      currentLang = preferences.language;
      const english = currentLang === 'en';
      document.documentElement.lang = currentLang;
      if (langButton) langButton.textContent = english ? 'RU' : 'EN';
      for (const apply of siteCopy) apply(english);
      for (const apply of translatedEditor) apply(english);
      root.dispatchEvent(new Event('trp-editor-language-change'));
    }
    langButton?.addEventListener('click', () => settings.setPreferences({ language: language() === 'en' ? 'ru' : 'en' }));
    themeButton?.addEventListener('click', () => {
      settings.setPreferences({ theme: settings.getPreferences().theme === 'dark' ? 'light' : 'dark' });
    });
    window.addEventListener('trp-site-settings-change', sync);
    document.body.classList.add('loaded');
    sync();
    return root;
  }

  function copy(dictionaries) {
    return new Proxy({}, { get: (_, property) => dictionaries[language()][property] });
  }

  function circuitMenus() {
    const palette = document.getElementById('circuit-palette');
    const selection = document.getElementById('circuit-selection');
    const properties = document.getElementById('props-content');
    const menus = [palette, selection];
    function syncSelection() {
      selection.hidden = !properties.querySelector('.prop-row, .multi-box');
      if (selection.hidden) selection.open = false;
    }
    const observer = new MutationObserver(syncSelection);
    observer.observe(properties, { childList: true });
    syncSelection();

    function close(menu, restoreFocus = false) {
      menu.open = false;
      if (restoreFocus) menu.querySelector('summary').focus();
    }
    for (const menu of menus) {
      menu.addEventListener('keydown', event => {
        if (event.code === 'Space' && event.target.matches('summary, button')) event.stopPropagation();
      });
      menu.addEventListener('toggle', () => {
        if (menu.open) for (const other of menus) if (other !== menu) close(other);
      });
    }
    palette.addEventListener('click', event => {
      if (event.target.closest('.tb-btn')) close(palette, event.detail === 0);
    });
    document.addEventListener('pointerdown', event => {
      for (const menu of menus) if (menu.open && !menu.contains(event.target)) close(menu);
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      for (const menu of menus) if (menu.open) close(menu, menu.contains(document.activeElement));
    });
  }

  window.TrpNativeEditor = { mount, copy, language, circuitMenus };
})();
