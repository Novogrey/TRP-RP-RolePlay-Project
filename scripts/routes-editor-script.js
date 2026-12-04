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

  const routeCopy = {
    "ru": {
      "title": "Редактор маршрутов",
      "routeNumLbl": "Номер маршрута:",
      "routeNumPh": "Введите номер (до 3 символов)",
      "routeNumErr": "Пожалуйста, введите номер маршрута (не более 3 символов).",
      "dest1Lbl": "Начальная остановка:",
      "dest1Ph": "Введите начальную остановку",
      "dest1Err": "Пожалуйста, введите начальную остановку.",
      "dest2Lbl": "Конечная остановка:",
      "dest2Ph": "Введите конечную остановку",
      "lockedLbl": "Заблокировано:",
      "lockedNo": "Нет",
      "lockedYes": "Да",
      "lockedErr": "Пожалуйста, выберите значение для \"Заблокировано\".",
      "deleteLbl": "Удалить маршрут:",
      "deleteNo": "Нет",
      "deleteYes": "Да",
      "deleteErr": "Пожалуйста, выберите значение для \"Удалить маршрут\".",
      "stopsTitle": "Остановки:",
      "thStop": "Остановка",
      "thDir": "Направление",
      "thInterval": "Интервал",
      "thType": "Тип",
      "midEndErr": "Маршрут должен содержать хотя бы одну остановку типа \"Середина маршрута\" или \"Конечная\".",
      "addCustomStop": "Добавить пользовательскую остановку",
      "addStop": "Добавить остановку",
      "generateBtn": "Генерировать маршрут",
      "saveBtn": "Сохранить маршрут",
      "loadBtn": "Загрузить сохранённый маршрут",
      "resultTitle": "Результат:",
      "resultPh": "Результат будет здесь...",
      "copyBtn": "Копировать",
      "jsonTitle": "Вставить JSON маршрута:",
      "jsonPh": "Вставьте JSON маршрута",
      "jsonLoadBtn": "Загрузить",
      "instrTitle": "Инструкция по использованию редактора маршрутов",
      "instrIntro": "Принцип работы редактора маршрутов в <span class=\"font-semibold\">Ved's Trolleybus Place</span>. Внимательно ознакомьтесь с инструкцией во избежание недопонимания.",
      "instrItems": [
        "<span class=\"font-semibold\">Номер маршрута</span> – указывается числовое значение маршрута, не превышающее 3 символов. <span class=\"text-red-600\">(Обязательный параметр)</span>",
        "<span class=\"font-semibold\">Начальная остановка</span> – указывается наименование начальной остановки или произвольный текст. <span class=\"text-red-600\">(Обязательный параметр)</span>",
        "<span class=\"font-semibold\">Конечная остановка</span> – указывается наименование конечной остановки или произвольный текст.",
        "<span class=\"font-semibold\">Заблокировано</span> – параметр, определяющий доступность табличек для взятия с коробки. При активации, например, таблички \"Service\" становятся недоступными.",
        "<span class=\"font-semibold\">Остановки:</span><ul class=\"list-circle list-inside ml-4 space-y-1\"><li><span class=\"font-semibold\">Направление</span> определяется по отношению к центральной части города (перекрёсток у Yellow Avenue и Town Monument). Если маршрут направлен в сторону центра, указывается параметр «В центр». Если маршрут направлен от центра, указывается параметр «От центра».</li><li><span class=\"font-semibold\">Интервал</span> – указывается время в минутах от предыдущей остановки до текущей.</li><li><span class=\"font-semibold\">Тип остановки:</span><ul class=\"list-square list-inside ml-4 space-y-1\"><li><span class=\"font-semibold\">Конечная</span> – осуществляется обязательная высадка всех пассажиров.</li><li><span class=\"font-semibold\">Середина маршрута (оборот)</span> – условная середина маршрута или промежуточная остановка, на которой пассажиры могут выйти по желанию.</li></ul></li></ul>",
        "<span class=\"font-semibold\">Сохранение маршрута</span> – нажмите \"Сохранить маршрут\", введите уникальное имя в модальном окне и сохраните. <span class=\"text-red-600\">(Имя обязательно)</span>"
      ],
      "instrNote": "<span class=\"font-semibold\">Примечание:</span> Для применения маршрута вставьте заготовленный код в TrPEditLines.",
      "saveModalTitle": "Сохранить маршрут",
      "saveNamePh": "Введите название маршрута",
      "saveConfirmBtn": "Сохранить",
      "cancelBtn": "Отмена",
      "loadModalTitle": "Загрузить сохранённый маршрут",
      "exportBtn": "Экспортировать маршруты",
      "importBtn": "Импортировать маршруты",
      "closeBtn": "Закрыть",
      "stopPh": "Выберите остановку",
      "dirPh": "Выберите направление",
      "dirIn": "В центр",
      "dirOut": "От центра",
      "dirIn1": "В центр 1",
      "dirIn2": "В центр 2",
      "dirIn3": "В центр 3",
      "typeNormal": "Обычная",
      "typeMid": "Середина маршрута",
      "typeEnd": "Конечная",
      "customPh": "Название (ReferenceName)",
      "intervalPh": "Минуты (например, 5,3)",
      "removeBtn": "Удалить",
      "nGenOk": "Маршрут успешно сгенерирован!",
      "nEnterRouteNum": "Пожалуйста, введите номер маршрута.",
      "nRouteNumLen": "Номер маршрута должен быть не длиннее 3 символов.",
      "nEnterDest1": "Пожалуйста, введите начальную остановку.",
      "nNoStop": "Остановка не указана.",
      "nMidEnd": "Маршрут должен содержать хотя бы одну остановку типа \"Середина маршрута\" или \"Конечная\".",
      "nEnterName": "Введите название маршрута!",
      "nNameLong": "Название маршрута не должно превышать 50 символов.",
      "nFillForm": "Заполните форму корректно перед сохранением!",
      "nSaved": "Маршрут успешно сохранён!",
      "nLoaded": "Маршрут успешно загружен!",
      "nNotFound": "Маршрут не найден!",
      "nDeleted": "Маршрут успешно удалён!",
      "nExported": "Маршруты успешно экспортированы!",
      "nImported": "Маршруты успешно импортированы!",
      "nBadJson": "Ошибка: Неверный JSON-файл.",
      "nBadJsonLoad": "Ошибка при разборе JSON. Проверьте формат данных.",
      "nCopied": "Код скопирован в буфер обмена!",
      "nCopyFail": "Не удалось скопировать код!",
      "nJsonLoaded": "Код успешно загружен из текстового поля!",
      "nNoRoutes": "Нет сохранённых маршрутов",
      "loadRouteBtn": "Загрузить",
      "deleteRouteBtn": "Удалить",
      "saveWarning": "⚠️ Маршруты сохраняются в локальном хранилище браузера. Они будут удалены при очистке данных браузера."
    },
    "en": {
      "title": "Route Editor",
      "routeNumLbl": "Route number:",
      "routeNumPh": "Enter number (up to 3 chars)",
      "routeNumErr": "Please enter route number (max 3 chars).",
      "dest1Lbl": "Start stop:",
      "dest1Ph": "Enter start stop",
      "dest1Err": "Please enter start stop.",
      "dest2Lbl": "End stop:",
      "dest2Ph": "Enter end stop",
      "lockedLbl": "Locked:",
      "lockedNo": "No",
      "lockedYes": "Yes",
      "lockedErr": "Please select a value for \"Locked\".",
      "deleteLbl": "Delete route:",
      "deleteNo": "No",
      "deleteYes": "Yes",
      "deleteErr": "Please select a value for \"Delete route\".",
      "stopsTitle": "Stops:",
      "thStop": "Stop",
      "thDir": "Direction",
      "thInterval": "Interval",
      "thType": "Type",
      "midEndErr": "Route must have at least one \"Mid\" or \"Terminal\" stop.",
      "addCustomStop": "Add custom stop",
      "addStop": "Add stop",
      "generateBtn": "Generate route",
      "saveBtn": "Save route",
      "loadBtn": "Load saved route",
      "resultTitle": "Result:",
      "resultPh": "Result will appear here...",
      "copyBtn": "Copy",
      "jsonTitle": "Paste route JSON:",
      "jsonPh": "Paste route JSON",
      "jsonLoadBtn": "Load",
      "instrTitle": "Route Editor Instructions",
      "instrIntro": "How the route editor works in <span class=\"font-semibold\">Ved's Trolleybus Place</span>. Please read carefully.",
      "instrItems": [
        "<span class=\"font-semibold\">Route number</span> – numeric value, max 3 characters. <span class=\"text-red-600\">(Required)</span>",
        "<span class=\"font-semibold\">Start stop</span> – name of the start stop or custom text. <span class=\"text-red-600\">(Required)</span>",
        "<span class=\"font-semibold\">End stop</span> – name of the end stop or custom text.",
        "<span class=\"font-semibold\">Locked</span> – controls whether sign boards can be taken from boxes. When enabled, e.g. \"Service\" boards become unavailable.",
        "<span class=\"font-semibold\">Stops:</span><ul class=\"list-circle list-inside ml-4 space-y-1\"><li><span class=\"font-semibold\">Direction</span> is defined relative to the city centre (intersection near Yellow Avenue and Town Monument). \"To centre\" if heading towards it, \"From centre\" if heading away.</li><li><span class=\"font-semibold\">Interval</span> – time in minutes from previous stop to current.</li><li><span class=\"font-semibold\">Stop type:</span><ul class=\"list-square list-inside ml-4 space-y-1\"><li><span class=\"font-semibold\">Terminal</span> – mandatory passenger disembarkation.</li><li><span class=\"font-semibold\">Mid route (turnaround)</span> – midpoint or intermediate stop where passengers may alight.</li></ul></li></ul>",
        "<span class=\"font-semibold\">Save route</span> – click \"Save route\", enter a unique name, save. <span class=\"text-red-600\">(Name required)</span>"
      ],
      "instrNote": "<span class=\"font-semibold\">Note:</span> To apply the route, paste the generated code into TrPEditLines.",
      "saveModalTitle": "Save route",
      "saveNamePh": "Enter route name",
      "saveConfirmBtn": "Save",
      "cancelBtn": "Cancel",
      "loadModalTitle": "Load saved route",
      "exportBtn": "Export routes",
      "importBtn": "Import routes",
      "closeBtn": "Close",
      "stopPh": "Select stop",
      "dirPh": "Select direction",
      "dirIn": "To centre",
      "dirOut": "From centre",
      "dirIn1": "To centre 1",
      "dirIn2": "To centre 2",
      "dirIn3": "To centre 3",
      "typeNormal": "Normal",
      "typeMid": "Mid route",
      "typeEnd": "Terminal",
      "customPh": "Name (ReferenceName)",
      "intervalPh": "Minutes (e.g. 5.3)",
      "removeBtn": "Remove",
      "nGenOk": "Route generated successfully!",
      "nEnterRouteNum": "Please enter route number.",
      "nRouteNumLen": "Route number must be max 3 characters.",
      "nEnterDest1": "Please enter start stop.",
      "nNoStop": "Stop name missing.",
      "nMidEnd": "Route must have at least one Mid or Terminal stop.",
      "nEnterName": "Enter route name!",
      "nNameLong": "Name must not exceed 50 characters.",
      "nFillForm": "Fill in the form correctly before saving!",
      "nSaved": "Route saved successfully!",
      "nLoaded": "Route loaded successfully!",
      "nNotFound": "Route not found!",
      "nDeleted": "Route deleted successfully!",
      "nExported": "Routes exported successfully!",
      "nImported": "Routes imported successfully!",
      "nBadJson": "Error: Invalid JSON file.",
      "nBadJsonLoad": "Error parsing JSON. Check data format.",
      "nCopied": "Code copied to clipboard!",
      "nCopyFail": "Failed to copy code!",
      "nJsonLoaded": "Code loaded from text field!",
      "nNoRoutes": "No saved routes",
      "loadRouteBtn": "Load",
      "deleteRouteBtn": "Delete",
      "saveWarning": "⚠️ Routes are saved in your browser' s localStorage. They will be deleted if you clear your browser data."
    }
  };

  const stopNames={light:"Lighthouse",trolls:"Trolleybus Street",catm:"Cat Mountain (Hardbass Mountain)",townm:"Town Monument",yellowa:"Yellow Avenue",docks:"Docks",greenv:"Green Village",inds:"Industrial Street",tatra:"Tatra Forest",anti:"Antidisestablishmentarianism Street",orangea:"Orange Avenue",derails:"Derailment Street",sky:"Skyscraper Street",depot:"Depot",firstsr:"1st Sand Road",snipers:"Sniper street",greyh:"Grey hills",anchors:"Anchor street",newgv:"New Green Village",secondsr:"2nd Sand Road",newb12:"NGV Building 12",townp:"Town Park №1039",newb28:"NGV Building 28",soviet:"Soviet street",red:"Red Forest",bridge:"Bridge Road",rockyi:"Rocky Island"};
  const directionsByStop={catm:["i"],derails:["i"],docks:["i"],firstsr:["i"],greenv:["i"],greyh:["i"],rockyi:["i"],sky:["i"],soviet:["i"],townm:["o"],trolls:["i"],light:["o"],newb12:["o"],newb28:["o"],newgv:["o"],red:["i"],secondsr:["o"],townp:["i1","i2","i3","o"]};
  const predefinedStops=["light_o","trolls_i","catm_i","townm_o","yellowa_o","docks_i","yellowa_i","greenv_i","inds_i","tatra_o","anti_o","anti_i","inds_o","orangea_o","orangea_i","derails_i","tatra_i","sky_i","depot_i","firstsr_i","snipers_o","greyh_i","anchors_o","newgv_o","secondsr_o","newb12_o","townp_i2","newb28_o","depot_o","townp_o","soviet_i","red_i","bridge_o","bridge_i","snipers_i","rockyi_i","anchors_i","townp_i1","townp_i3"];

  const STORAGE_KEY = 'trprp_routes';
  const editor = document.getElementById('route-editor');
  const all = selector => [...editor.querySelectorAll(selector)];
  const field = id => document.getElementById(id);
  const form = field('route-form');
  const stopTable = field('stop-table-body');
  const saveDialog = field('saveModal');
  const loadDialog = field('loadModal');
  const notice = field('notification');
  const settings = window.TrpSiteSettings;

  const navText = [];
  for (const area of document.querySelectorAll('.navbar, .contacts-section, .docs-section, .footer')) {
    const walker = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const original = node.textContent;
      const key = original.trim();
      if (Object.hasOwn(navigationEnglish, key)) {
        navText.push({ node, original, english: original.replace(key, navigationEnglish[key]) });
      }
    }
  }

  let language;
  let ui;
  let notificationTimer;
  let draggedRow;
  let dropMarker;

  const typeLabels = { NORMAL: 'typeNormal', MID: 'typeMid', END: 'typeEnd' };
  const directionLabels = { i: 'dirIn', o: 'dirOut', i1: 'dirIn1', i2: 'dirIn2', i3: 'dirIn3' };

  function syncPreferences() {
    const preferences = settings.getPreferences();
    const themeButton = field('theme-btn');
    themeButton.textContent = preferences.theme === 'dark' ? '☀️' : '🌙';
    if (preferences.language === language) return;

    language = preferences.language;
    ui = routeCopy[language];
    document.documentElement.lang = language;
    field('lang-btn').textContent = language === 'ru' ? 'EN' : 'RU';
    for (const { node, original, english } of navText) {
      node.textContent = language === 'en' ? english : original;
    }
    for (const node of all('[data-route-text]')) {
      node.textContent = ui[node.dataset.routeText];
    }
    for (const node of all('[data-route-placeholder]')) {
      node.placeholder = ui[node.dataset.routePlaceholder];
    }
    field('route-instructions-intro').innerHTML = ui.instrIntro;
    field('route-instructions-list').innerHTML = ui.instrItems.map(item => `<li>${item}</li>`).join('');
    field('route-instructions-note').innerHTML = ui.instrNote;
    for (const row of stopTable.rows) localizeStopRow(row);
    if (loadDialog.open) refreshRoutesList();
  }

  function showNotification(message, isError = false) {
    const activeDialog = editor.querySelector('dialog[open]');
    (activeDialog || editor).append(notice);
    notice.textContent = message;
    notice.classList.toggle('route-notification-error', isError);
    notice.classList.add('route-notification-visible');
    clearTimeout(notificationTimer);
    notificationTimer = setTimeout(() => notice.classList.remove('route-notification-visible'), 3000);
  }

  function setFormDisabled(disabled) {
    const exceptions = ['delete-select', 'route-number', 'generate-route'];
    for (const control of form.elements) {
      control.disabled = disabled && !exceptions.includes(control.id);
      if (control.classList.contains('stop-direction') && !control.value) {
        control.disabled = true;
      }
    }
    for (const handle of all('.drag-handle')) handle.draggable = !disabled;
  }

  function readSavedRoutes() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch {
      return {};
    }
  }

  function writeSavedRoutes(routes) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(routes));
  }

  function compressRoute(route) {
    const compressed = pako.deflate(JSON.stringify(route));
    return btoa(Array.from(compressed, byte => String.fromCharCode(byte)).join(''));
  }

  function decompressRoute(route) {
    const compressed = Uint8Array.from(atob(route), byte => byte.charCodeAt(0));
    return JSON.parse(pako.inflate(compressed, { to: 'string' }));
  }

  function localizeStopRow(row) {
    for (const node of row.querySelectorAll('[data-route-text]')) {
      node.textContent = ui[node.dataset.routeText];
    }
    for (const node of row.querySelectorAll('[data-route-placeholder]')) {
      node.placeholder = ui[node.dataset.routePlaceholder];
    }
    for (const node of row.querySelectorAll('[data-route-label]')) {
      node.setAttribute('aria-label', ui[node.dataset.routeLabel]);
    }
  }

  function attachDrag(row, handle) {
    handle.addEventListener('dragstart', event => {
      draggedRow = row;
      row.classList.add('dragging-row');
      event.dataTransfer.effectAllowed = 'move';
      dropMarker = document.createElement('tr');
      dropMarker.className = 'drag-placeholder';
      dropMarker.insertCell().colSpan = 6;
      row.after(dropMarker);
      event.dataTransfer.setDragImage(row, 0, 0);
    });
    handle.addEventListener('dragend', () => {
      draggedRow = null;
      row.classList.remove('dragging-row');
      dropMarker?.remove();
      dropMarker = null;
    });
    row.addEventListener('dragover', event => {
      if (!dropMarker || row === draggedRow) return;
      event.preventDefault();
      const bounds = row.getBoundingClientRect();
      if (event.clientY < bounds.top + bounds.height / 2) row.before(dropMarker);
      else row.after(dropMarker);
    });
    row.addEventListener('drop', event => {
      if (!dropMarker || row === draggedRow) return;
      event.preventDefault();
      dropMarker.replaceWith(draggedRow);
      dropMarker = null;
    });
  }

  function tuneDirection(select, base, current) {
    select.replaceChildren();
    if (!base) {
      const hint = new Option(ui.dirPh, '', true, true);
      hint.dataset.routeText = 'dirPh';
      hint.disabled = true;
      select.add(hint);
    } else {
      for (const direction of directionsByStop[base] || ['i', 'o']) {
        const key = directionLabels[direction];
        const option = new Option(ui[key], direction, false, direction === current);
        option.dataset.routeText = key;
        select.add(option);
      }
    }
    select.disabled = !base;
  }

  function addStopRow({ base = '', direction = '', interval = '', type = 'NORMAL', custom = false } = {}) {
    const row = stopTable.insertRow();
    const handle = row.insertCell();
    handle.className = 'drag-handle';
    handle.textContent = '⋮';
    handle.draggable = true;
    attachDrag(row, handle);

    const baseCell = row.insertCell();
    baseCell.className = 'route-stop-name';
    if (custom) {
      baseCell.colSpan = 2;
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'custom-stop';
      input.dataset.routeLabel = 'thStop';
      input.dataset.routePlaceholder = 'customPh';
      input.value = base;
      baseCell.append(input);
    } else {
      const baseSelect = document.createElement('select');
      baseSelect.className = 'stop-base';
      baseSelect.dataset.routeLabel = 'thStop';
      const hint = new Option(ui.stopPh, '', false, !base);
      hint.dataset.routeText = 'stopPh';
      hint.disabled = true;
      baseSelect.add(hint);
      for (const [id, name] of Object.entries(stopNames)) {
        baseSelect.add(new Option(name, id, false, id === base));
      }
      baseCell.append(baseSelect);

      const directionSelect = document.createElement('select');
      directionSelect.className = 'stop-direction';
      directionSelect.dataset.routeLabel = 'thDir';
      row.insertCell().append(directionSelect);
      tuneDirection(directionSelect, base, direction);
      baseSelect.addEventListener('change', () => tuneDirection(directionSelect, baseSelect.value));
    }

    const time = document.createElement('input');
    time.type = 'text';
    time.className = 'stop-time';
    time.inputMode = 'decimal';
    time.dataset.routeLabel = 'thInterval';
    time.dataset.routePlaceholder = 'intervalPh';
    time.value = String(interval).replace('.', ',');
    time.addEventListener('input', () => {
      let value = time.value.replace(',', '.');
      if (value && !/^\d*\.?\d*$/.test(value)) value = value.slice(0, -1);
      time.value = parseFloat(value) <= 0 ? '' : value.replace('.', ',');
    });
    row.insertCell().append(time);

    const typeSelect = document.createElement('select');
    typeSelect.className = 'stop-type';
    typeSelect.dataset.routeLabel = 'thType';
    for (const [value, key] of Object.entries(typeLabels)) {
      const option = new Option(ui[key], value, false, type === value);
      option.dataset.routeText = key;
      typeSelect.add(option);
    }
    row.insertCell().append(typeSelect);

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'remove-stop';
    remove.dataset.routeText = 'removeBtn';
    remove.addEventListener('click', () => row.remove());
    row.insertCell().append(remove);
    localizeStopRow(row);
  }

  function generateRouteData() {
    const number = field('route-number').value.trim();
    const origin = field('destination1').value.trim();
    const destination = field('destination2').value.trim();
    const deleteRoute = field('delete-select').value === 'true';
    for (const error of all('#route-form .error')) error.style.display = 'none';
    if (!number || (!deleteRoute && number.length > 3)) {
      field('route-number-error').style.display = 'block';
      showNotification(deleteRoute ? ui.nEnterRouteNum : ui.nRouteNumLen, true);
      if (deleteRoute) return null;
    }
    if (deleteRoute) return { NumberText: number, Delete: true };
    if (!origin) {
      field('destination1-error').style.display = 'block';
      showNotification(ui.nEnterDest1, true);
    }
    if (!number || number.length > 3 || !origin) return null;

    const data = [];
    let hasRequiredStop = false;
    for (const row of stopTable.rows) {
      if (row === dropMarker) continue;
      const base = row.querySelector('.stop-base, .custom-stop').value;
      const direction = row.querySelector('.stop-direction')?.value;
      const interval = row.querySelector('.stop-time').value;
      const type = row.querySelector('.stop-type').value;
      if (!base) {
        showNotification(ui.nNoStop, true);
        continue;
      }
      if (interval) data.push(parseFloat(interval.replace(',', '.')));
      data.push(direction && !base.includes('_') ? `${base}_${direction}` : base);
      if (type !== 'NORMAL') {
        hasRequiredStop = true;
        data.push(type);
      }
    }
    if (data.length && !hasRequiredStop) {
      field('mid-end-error').style.display = 'block';
      showNotification(ui.nMidEnd, true);
      return null;
    }
    return {
      NumberText: number,
      DestinationText1: origin,
      Locked: field('locked').value === 'true',
      ...(destination && { DestinationText2: destination }),
      ...(data.length && { Data: data }),
    };
  }

  function populateForm(route) {
    const data = route.Data ?? [];
    if (!Array.isArray(data) || data.some(value => typeof value !== 'string' && typeof value !== 'number')) {
      throw new Error('Invalid route stop data');
    }
    field('route-number').value = route.NumberText || '';
    field('destination1').value = route.DestinationText1 || '';
    field('destination2').value = route.DestinationText2 || '';
    field('locked').value = String(Boolean(route.Locked));
    field('input-json').value = JSON.stringify(route);
    field('delete-select').value = String(route.Delete === true);
    stopTable.replaceChildren();
    if (route.Delete !== true) {
      for (let index = 0; index < data.length;) {
        const interval = typeof data[index] === 'number' ? data[index++] : '';
        const stop = typeof data[index] === 'string' ? data[index++] : '';
        const type = data[index] === 'MID' || data[index] === 'END' ? data[index++] : 'NORMAL';
        const [base] = stop.split('_');
        const standard = predefinedStops.includes(stop);
        const custom = stop.includes('_') ? !standard : !predefinedStops.some(name => name.startsWith(stop + '_'));
        addStopRow({ base: standard ? base : stop, direction: standard ? stop.slice(base.length + 1) : '', interval, type, custom });
      }
    }
    setFormDisabled(route.Delete === true);
  }

  function refreshRoutesList() {
    const list = field('savedRoutesList');
    list.replaceChildren();
    const names = Object.keys(readSavedRoutes());
    if (!names.length) {
      const empty = document.createElement('li');
      empty.textContent = ui.nNoRoutes;
      list.append(empty);
      return;
    }
    for (const name of names) {
      const item = document.createElement('li');
      const title = document.createElement('span');
      const actions = document.createElement('div');
      actions.className = 'route-actions';
      title.textContent = name;
      const load = document.createElement('button');
      load.type = 'button';
      load.textContent = ui.loadRouteBtn;
      load.addEventListener('click', () => loadSavedRoute(name));
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'remove-stop';
      remove.textContent = ui.deleteRouteBtn;
      remove.addEventListener('click', () => deleteSavedRoute(name));
      actions.append(load, remove);
      item.append(title, actions);
      list.append(item);
    }
  }

  function saveRoute() {
    const name = field('saveName').value.trim();
    if (!name || name.length > 50) {
      showNotification(name ? ui.nNameLong : ui.nEnterName, true);
      return;
    }
    const route = generateRouteData();
    if (!route) return;
    try {
      writeSavedRoutes({ ...readSavedRoutes(), [name]: compressRoute(route) });
      saveDialog.close();
      showNotification(ui.nSaved);
    } catch {
      showNotification(ui.nFillForm, true);
    }
  }

  function loadSavedRoute(name) {
    const saved = readSavedRoutes()[name];
    if (!saved) {
      showNotification(ui.nNotFound, true);
      return;
    }
    try {
      populateForm(decompressRoute(saved));
      loadDialog.close();
      showNotification(ui.nLoaded);
    } catch {
      showNotification(ui.nBadJsonLoad, true);
    }
  }

  function deleteSavedRoute(name) {
    const saved = readSavedRoutes();
    delete saved[name];
    writeSavedRoutes(saved);
    refreshRoutesList();
    showNotification(ui.nDeleted);
  }

  function exportRoutes() {
    const link = document.createElement('a');
    const url = URL.createObjectURL(new Blob([JSON.stringify(readSavedRoutes())], { type: 'application/json' }));
    link.href = url;
    link.download = 'saved_routes.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showNotification(ui.nExported);
  }

  async function importRoutes() {
    const input = field('importFile');
    if (!input.files.length) return;
    try {
      const data = JSON.parse(await input.files[0].text());
      if (!data || Array.isArray(data) || typeof data !== 'object') throw new Error('Invalid routes file');
      writeSavedRoutes({ ...readSavedRoutes(), ...data });
      refreshRoutesList();
      showNotification(ui.nImported);
    } catch {
      showNotification(ui.nBadJson, true);
    } finally {
      input.value = '';
    }
  }

  async function copyOutput() {
    const output = field('output');
    try {
      await navigator.clipboard.writeText(output.value);
      showNotification(ui.nCopied);
    } catch {
      output.select();
      const copied = document.execCommand('copy');
      showNotification(copied ? ui.nCopied : ui.nCopyFail, !copied);
    }
  }

  form.addEventListener('submit', event => event.preventDefault());
  field('delete-select').addEventListener('change', event => setFormDisabled(event.target.value === 'true'));
  field('add-stop').addEventListener('click', () => addStopRow());
  field('add-custom-stop').addEventListener('click', () => addStopRow({ custom: true }));
  field('generate-route').addEventListener('click', () => {
    const route = generateRouteData();
    if (!route) return;
    field('output').value = JSON.stringify(route);
    setFormDisabled(route.Delete === true);
    showNotification(ui.nGenOk);
  });
  field('open-save-modal').addEventListener('click', () => {
    if (generateRouteData()) saveDialog.showModal();
  });
  field('open-load-modal').addEventListener('click', () => {
    refreshRoutesList();
    loadDialog.showModal();
  });
  field('save-route').addEventListener('click', saveRoute);
  field('saveName').addEventListener('keydown', event => {
    if (event.key === 'Enter') saveRoute();
  });
  field('cancel-save').addEventListener('click', () => saveDialog.close());
  field('close-load').addEventListener('click', () => loadDialog.close());
  field('export-routes').addEventListener('click', exportRoutes);
  field('importFile').addEventListener('change', importRoutes);
  saveDialog.addEventListener('close', () => { field('saveName').value = ''; });
  loadDialog.addEventListener('close', () => { field('importFile').value = ''; });
  field('load-json').addEventListener('click', () => {
    try {
      populateForm(JSON.parse(field('input-json').value));
      showNotification(ui.nJsonLoaded);
    } catch {
      showNotification(ui.nBadJsonLoad, true);
    }
  });
  field('copy-output').addEventListener('click', copyOutput);
  field('lang-btn').addEventListener('click', () => settings.setPreferences({ language: language === 'ru' ? 'en' : 'ru' }));
  field('theme-btn').addEventListener('click', () => {
    const { theme } = settings.getPreferences();
    settings.setPreferences({ theme: theme === 'dark' ? 'light' : 'dark' });
  });
  window.addEventListener('trp-site-settings-change', syncPreferences);
  syncPreferences();
  document.body.classList.add('loaded');
})();
