(() => {
  const normalize = value => String(value).normalize('NFKC').toLowerCase().replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

  const copy = {
    ru: {
      help: [
        'Отвечаю на вопросы о TRP RP по материалам сайта. Спроси, например, «Как стать водителем?», «Как записаться на смену?» или «Чем занимается отдел ОБД?»',
        '«Открой команду проекта» или «Найди анкету на экзамен».',
        '«Сгенерируй код спавна Мегаполиса, борт 1022, Slot_7».',
        '«Включи тёмную тему», «Поставь тему Полночь», «Какие темы есть?»',
        '«Сделай фон #182030» или «Поставь цвет текста #FFFFFF».',
        '«Поменяй язык на английский», «Верни старый интерфейс», «Отключи анимации».',
        '«Включи резервный плеер», «Скрой переключатель плеера», «Сверни переключатель».',
        '«Добавь эту страницу в избранное», «Очисти историю», «Экспортируй настройки» или «Импортируй настройки».'
      ].join('\n\n'),
      saved: 'Настройки сохранены.',
      theme: name => `Применена тема «${name}».`,
      themes: names => `Доступные темы\n${names.join(', ')}\n\nНапример, «Поставь тему Полночь».`,
      colorHelp: 'Укажи цвет в формате #RRGGBB. Например, «Сделай фон #182030».',
      export: 'Файл настроек скачивается.',
      import: 'Настройки из файла применены.',
      importError: 'Не удалось прочитать файл настроек. Выбери JSON, экспортированный с сайта.'
    },
    en: {
      help: [
        'I answer TRP RP questions using the project website. Ask me “How do I become a driver?”, “How do I sign up for a shift?”, or “What does the Traffic Safety Department do?”',
        '“Open the project team” or “Search for the exam form”.',
        '“Generate a Megapolis spawn code, fleet number 1022, Slot_7”.',
        '“Enable dark mode”, “Set the theme to Midnight”, or “List themes”.',
        '“Set the background to #182030” or “Set the text color to #FFFFFF”.',
        '“Switch the language to Russian”, “Use the classic interface”, or “Disable animations”.',
        '“Use the backup player”, “Hide the player switcher”, or “Collapse the switcher”.',
        '“Add this page to favorites”, “Clear history”, “Export settings”, or “Import settings”.'
      ].join('\n\n'),
      saved: 'Settings saved.',
      theme: name => `The ${name} theme is active.`,
      themes: names => `Available themes\n${names.join(', ')}\n\nFor example, “Set the theme to Midnight”.`,
      colorHelp: 'Use a color in #RRGGBB format. For example, “Set the background to #182030”.',
      export: 'Downloading the settings file.',
      import: 'Settings imported.',
      importError: 'Could not read the file. Choose a JSON file exported from the site.'
    }
  };
  const colorFields = [
    ['background', /^(?:фон(?:а)?|background)(?: |$)/u],
    ['surface', /^(?:панел(?:и|ей)|surface|panels?)(?: |$)/u],
    ['text', /^(?:текст(?:а)?|text)(?: |$)/u],
    ['accent', /^(?:акцент(?:а)?|accent)(?: |$)/u],
    ['navigation', /^(?:навигаци(?:ю|и|я)|navigation)(?: |$)/u]
  ];

  function downloadSettings(settings) {
    const url = URL.createObjectURL(new Blob([settings.exportStateText()], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'trp-rp-settings.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function importSettings(settings, respond, language) {
    const picker = document.createElement('input');
    picker.type = 'file';
    picker.accept = '.json,application/json';
    picker.addEventListener('change', async () => {
      const file = picker.files[0];
      if (!file) return;
      try {
        const content = await file.text();
        const state = JSON.parse(content);
        if (!state?.preferences || typeof state.preferences !== 'object' || Array.isArray(state.preferences)) {
          throw new Error('Invalid settings file');
        }
        settings.importStateText(content);
        respond(copy[language()].import);
      } catch {
        respond(copy[language()].importError);
      }
    }, { once: true });
    picker.click();
  }

  function applyPreference(command, question, settings, respond, language) {
    const match = command.match(/^(выключи|отключи|включи|сделай|поставь|установи|поменяй|измени|смени|верни|переключи|покажи|скрой|разверни|сверни|turn off|turn on|disable|enable|make|set|change|switch|use|show|hide|expand|collapse) (.+)$/u);
    if (!match) return false;
    const [, verb, target] = match;
    const text = copy[language()];
    const { TrpColorSchemes: schemes } = window;
    const value = target.replace(/\bthe\b/g, ' ').replace(/\bto\b/g, ' ')
      .split(' ').filter(word => word && !/^(?:на|тему|темой|тема|режим|theme|mode|цветовую|схему|color|scheme)$/u.test(word))
      .join(' ');
    const switcher = /^(?:переключател[ья](?: плеера)?|(?:player )?switcher)$/u.test(value);
    const disabled = /^(?:выключи|отключи|turn off|disable)$/u.test(verb);
    const enabled = /^(?:включи|turn on|enable)$/u.test(verb);
    const selecting = !disabled && !/^(?:покажи|скрой|разверни|сверни|show|hide|expand|collapse)$/u.test(verb);
    let update;

    if (/^(?:анимаци[июя]|animations?)$/u.test(value) && (enabled || disabled)) {
      update = { animations: disabled ? 'off' : 'on' };
    } else if (switcher && /^(?:покажи|скрой|show|hide)$/u.test(verb)) {
      update = { modeSwitcherVisible: /^(?:покажи|show)$/u.test(verb) };
    } else if (switcher && /^(?:разверни|сверни|expand|collapse)$/u.test(verb)) {
      update = { modeSwitcherExpanded: /^(?:разверни|expand)$/u.test(verb) };
    } else if (selecting && /^(?:резервн(?:ый|ого) плеер|backup player|плеер резервный)$/u.test(value)) {
      update = { launchPlayer: 'alt' };
    } else if (selecting && /^(?:плеер )?youtube(?: player)?$/u.test(value)) {
      update = { launchPlayer: 'youtube' };
    } else if (selecting && /(?:^| )(?:язык|сайт|language|site)(?: |$)/u.test(value)) {
      if (/(?:^| )(?:русский|русском|russian|ru)(?: |$)/u.test(value)) update = { language: 'ru' };
      if (/(?:^| )(?:английский|английском|english|en)(?: |$)/u.test(value)) update = { language: 'en' };
    } else if (selecting && /(?:^| )(?:интерфейс|interface)(?: |$)/u.test(value)) {
      if (/(?:^| )(?:старый|классический|classic|old)(?: |$)/u.test(value)) update = { interfaceStyle: 'classic' };
      if (/(?:^| )(?:новый|современный|modern|new)(?: |$)/u.test(value)) update = { interfaceStyle: 'modern' };
    }

    if (update) {
      settings.setPreferences(update);
      respond(copy[language()].saved);
      return true;
    }
    if (!schemes) return false;

    const field = colorFields.find(([, pattern]) => pattern.test(value.replace(/^цвет /u, '')));
    if (field && selecting) {
      const hex = question.match(/#[0-9a-f]{6}(?![\p{L}\p{N}])/iu)?.[0];
      if (!hex) {
        respond(text.colorHelp);
        return true;
      }
      const { colorScheme, customColors } = settings.getPreferences();
      settings.setPreferences({
        colorScheme: 'custom',
        customColors: { ...schemes.resolve(colorScheme, customColors), [field[0]]: hex.toLowerCase() }
      });
      respond(text.saved);
      return true;
    }

    const alias = /^(?:темн(?:ая|ую|ый)|ночн(?:ая|ую|ой)|dark)$/u.test(value) ? 'dark' :
      /^(?:светл(?:ая|ую|ый)|дневн(?:ая|ую|ой)|light)$/u.test(value) ? 'light' : value;
    const preset = schemes.presets.find(item => [item.id, normalize(item.ru), normalize(item.en)].includes(alias));
    if (preset && selecting) {
      settings.setPreferences({ colorScheme: preset.id });
      respond(text.theme(preset[language()]));
      return true;
    }
    if (selecting && /^(?:свои цвета|свою|мою|custom|custom colors)$/u.test(value)) {
      if (settings.getPreferences().customColors) {
        settings.setPreferences({ colorScheme: 'custom' });
        respond(text.saved);
      } else {
        respond(text.colorHelp);
      }
      return true;
    }
    if (/^(?:переключи|switch)$/u.test(verb) && /^(?:тему|темы|theme|the theme)$/u.test(target)) {
      const id = settings.getPreferences().theme === 'dark' ? 'light' : 'dark';
      settings.setPreferences({ colorScheme: id });
      respond(text.theme(schemes.presets.find(item => item.id === id)[language()]));
      return true;
    }
    if (/(?:^| )(?:тему|тема|theme|схему|scheme)(?: |$)/u.test(target)) {
      respond(text.themes(schemes.presets.map(item => item[language()])));
      return true;
    }
    return false;
  }

  function run(question, { respond, openSearch, language }) {
    const command = normalize(question).replace(/^(?:пожалуйста |please )?(?:можешь |можете |can you |could you )?/u, '');
    const text = copy[language()];
    const settings = window.TrpSiteSettings;
    const search = command.match(/^(?:найди|поищи|поиск по сайту|search(?: the site)?(?: for)?) (.+)$/u);
    if (search && window.TrpSiteSearch) {
      openSearch(search[1]);
      return true;
    }
    if (/^(?:команды чата|что ты умеешь|помощь по чату|chat commands|what can you do|chat help)$/u.test(command)) {
      respond(text.help);
      return true;
    }
    if (!settings) return false;
    const schemes = window.TrpColorSchemes;
    if (schemes && /^(?:темы|какие темы есть|покажи темы|список тем|list themes|show themes)$/u.test(command)) {
      respond(text.themes(schemes.presets.map(item => item[language()])));
      return true;
    }
    if (applyPreference(command, question, settings, respond, language)) return true;

    const currentPage = /^(?:добавь (?:эту )?страницу в избранное|сохрани (?:эту )?страницу|add this page to favou?rites|bookmark this page)$/u;
    const removePage = /^(?:(?:удали|убери) (?:эту )?страницу из избранного|remove this page from favou?rites)$/u;
    if (currentPage.test(command)) {
      const title = document.querySelector('main h1, h1')?.textContent || document.title;
      settings.addFavorite({ path: settings.getCurrentSitePath(), title });
    } else if (removePage.test(command)) {
      settings.removeFavorite(settings.getCurrentSitePath());
    } else if (/^(?:очисти историю(?: посещений)?|clear (?:site )?history)$/u.test(command)) {
      settings.clearRecentPages();
    } else if (/^(?:очисти избранное|clear favou?rites)$/u.test(command)) {
      settings.replaceFavorites([]);
    } else if (/^(?:(?:экспортируй|скачай) настройки(?: json)?|export settings)$/u.test(command)) {
      downloadSettings(settings);
      respond(text.export);
      return true;
    } else if (/^(?:импортируй настройки(?: json)?|import settings)$/u.test(command)) {
      importSettings(settings, respond, language);
      return true;
    } else {
      return false;
    }
    respond(text.saved);
    return true;
  }

  window.TrpAssistantActions = { run };
})();
