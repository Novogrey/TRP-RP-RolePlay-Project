(function () {
  'use strict';

  const API = String(window.TRP_APPLICATIONS_API_URL || '').trim();
  const state = {
    language: localStorage.getItem('language') === 'en' ? 'en' : 'ru',
    identifier: '',
    applications: [],
    shiftProfile: null,
    shiftOffers: [],
    rpSessions: [],
    shiftPage: 0,
    shiftTotalPages: 1,
    shiftReservation: null, shiftPublishing: false, shiftClaiming: false,
    statusProfile: null,
    vehicleDatabase: { sections: [], vehicles: [] },
    vehicleSectionFilter: '',
    selectedVehicleIds: new Set(),
    savingVehicles: false,
    decisionScores: null,
    decisionAutomaticScores: null
  };
  const copy = {
    ru: {
      dtu: 'Журнал ДТУ',
      alts: 'Твинки',
      'bot-settings': 'Бот',
      staff: 'Управление персоналом',
      disconnected: 'Администратор отключил связь сайта с ботом. Управление недоступно.',
      eyebrow: 'Внутренние инструменты TRP RP', title: 'Администрирование', accessTitle: 'Доступ',
      accessText: 'Введите личный идентификатор работника. Доступ к каждому разделу определяется отдельно.',
      denied: 'Для этого идентификатора нет доступных разделов администрации.',
      failedSection: 'Не удалось получить данные раздела.',
      botOffline: 'Сервер бота временно недоступен. Повторите попытку через несколько секунд.',
      connectionLost: 'Сервер не ответил. Проверьте соединение и повторите попытку.',
      unconfirmed: 'Действие не подтверждено. Проверьте результат перед повторной отправкой.',
      fleetUnavailable: 'Не удалось загрузить список действующих машин. Проверьте подключение к базе транспорта.',
      botUpdate: 'Сервер бота не поддерживает эту версию журнала ДТУ. Обновите файлы бота и перезапустите его.',
      journalFailed: 'Ошибка журнала ДТУ. Проверьте запись [DTU] в консоли бота.',
      journalProxy: 'Запрос журнала попал в раздел заявок. Обновите бота.',
      retrySection: 'Повторить',
      failedNews: 'Не удалось загрузить редактор новостей. Нажмите на вкладку «Новости» ещё раз.',
      checking: 'Проверяем права доступа…',
      identifier: 'Идентификатор работника', login: 'Войти', applications: 'Заявления', shifts: 'Смены и РП-сессии', serverStatus: 'Статус сервера',
      vehicles: 'Автотранспорт', openApplications: 'Открытые заявления',
      openApplicationsText: 'Показываются только заявления, доступные вам для проверки.', refresh: 'Обновить',
      serverStatusText: 'Изменение сохраняется в MongoDB и публикуется в Discord.', newStatus: 'Новый статус',
      comment: 'Комментарий', publishStatus: 'Опубликовать статус', vehicleDatabase: 'База автотранспорта',
      vehicleDatabaseText: 'Изменения сразу доступны в списке транспорта, журнале ДТУ и при регистрации на смены.', importCurrent: 'Импортировать текущий список',
      addVehicle: 'Добавить транспорт', sections: 'Категории и разделы', filterSection: 'Фильтр по категории или разделу', allSections: 'Все категории и разделы',
      vehicleCount: 'Показано: {shown} из {total}', noVehiclesInSection: 'В выбранном разделе нет записей.',
      bulkSelect: 'Выбрать транспорт', bulkSelectAll: 'Выбрать весь транспорт', bulkClear: 'Снять выбор', bulkApply: 'Применить к выбранным',
      bulkCount: 'Выбрано {selected} из {total}', bulkSelectVehicle: 'Выбрать транспорт {number}',
      bulkConfirm: 'Установить статус «{status}» для выбранного транспорта ({count})?',
      bulkSelectionHint: 'Отметьте нужные категории и модели. Если в списке нет отметок, подходят все его варианты.',
      bulkModels: 'Модели', bulkNoModel: 'Модель не указана', bulkNoModels: 'В выбранных категориях нет транспорта.',
      bulkMatchingCount: 'Подходит {selected} из {total}', bulkConfirmSelection: 'Выбрать',
      manageVehicleStatuses: 'Статусы транспорта', createVehicleStatus: 'Создать новый статус', close: 'Закрыть',
      vehicleStatusColor: 'Цвет', vehicleStatusPreview: 'Пример статуса',
      removeVehicleStatus: 'Удалить статус', replacementVehicleStatus: 'Статус на замену',
      vehicleStatusUseCount: 'Машин с этим статусом: {count}',
      confirmDeleteVehicleStatus: 'Удалить статус «{status}»?',
      confirmReplaceVehicleStatus: 'Удалить статус «{status}» и назначить «{replacement}» для машин ({count})?',
      vehicleStatusNeedsDeployment: 'Для управления статусами обновите бота.',
      vehicleBulkNeedsDeployment: 'Для массового обновления статусов обновите бота.',
      cancel: 'Отмена', confirm: 'Подтвердить', save: 'Сохранить',
      vehicleRecord: 'Запись автотранспорта', addVehicleRecord: 'Регистрация транспорта', editVehicleRecord: 'Редактирование транспорта',
      sectionRecord: 'Категория или раздел списка', section: 'Раздел', sortOrder: 'Порядок',
      parentCategory: 'Родительская категория', rootCategory: 'Без родительской категории',
      boardNumber: 'Бортовой номер', model: 'Модель', status: 'Статус', factoryNumber: 'Заводской номер',
      built: 'Построен', arrived: 'Поступил', assignmentRu: 'Назначение (RU)', assignmentEn: 'Назначение (EN)',
      livery: 'Окраска', drivers: 'Закреплённые водители', informationRu: 'Дополнительная информация (RU)',
      informationEn: 'Дополнительная информация (EN)', code: 'Код', photos: 'Фотографии', nameRu: 'Название (RU)',
      vehicleMain: 'Основные данные', vehicleMainText: 'Раздел, идентификаторы и текущее состояние транспорта.',
      vehicleDetails: 'Эксплуатационные данные', vehicleDetailsText: 'Даты, назначение, окраска и закреплённые сотрудники.',
      vehicleInformation: 'Информация и код', vehicleInformationText: 'Тексты для обеих языковых версий и служебный код.',
      photosHelp: 'Добавьте прямую ссылку на изображение и данные для подписи.', addPhoto: 'Добавить фотографию',
      photo: 'Фотография', imageUrl: 'URL изображения', depotRu: 'Депо (RU)', depotEn: 'Депо (EN)', photoDate: 'Дата',
      photoAuthor: 'Автор', authorUrl: 'Ссылка на автора', photoEventRu: 'Событие или подпись (RU)',
      photoEventEn: 'Событие или подпись (EN)', removePhoto: 'Удалить фото',
      photoLoading: 'Загрузка фото…', photoUnavailable: 'Фото недоступно. Проверьте ссылку и доступ к файлу.',
      noPhotos: 'Фотографии не добавлены.', invalidPhotoUrl: 'Укажите корректную ссылку на изображение.',
      nameEn: 'Название (EN)', loading: 'Проверяем доступ к разделам...', ready: 'Доступ проверен.', invalidId: 'Укажите идентификатор формата TRP-RP-XXXX-XXXX-XXXX.',
      requestFailed: 'Не удалось выполнить запрос.', noApplications: 'Нет доступных заявлений на проверку.',
      noVehicleData: 'В базе пока нет разделов и записей.', applicant: 'Заявитель', position: 'Должность', points: 'Поинты',
      submitted: 'Подано', accept: 'Принять', reject: 'Отклонить', sendScores: 'Передать баллы',
      acceptanceDetails: 'Дополнительная информация', rejectionReason: 'Причина отклонения',
      decisionSaved: 'Решение сохранено. Заявление удалено из открытого списка.', statusSaved: 'Статус опубликован.',
      vehicleSaved: 'Изменения сохранены.', vehicleConflict: 'Данные изменились. Обновите список перед сохранением.', importConfirm: 'Заменить всю базу автотранспорта данными текущей страницы списка?',
      vehicleSavePending: 'Дождитесь завершения текущего сохранения.',
      importDone: 'Текущий список импортирован.', deleteConfirm: 'Удалить эту запись?', edit: 'Изменить', delete: 'Удалить',
      selectModel: 'Выберите модель', selectStatus: 'Выберите статус', selectLivery: 'Выберите окраску',
      liveriesUnavailable: 'Для этой модели окраски недоступны.', duplicateBoard: 'Этот бортовой номер уже используется.',
      duplicateFactory: 'Этот заводской номер уже используется.',
      currentScore: 'Автоматические баллы', manualScore: 'Баллы за развёрнутые ответы', totalScore: 'Итоговый результат',
      answer: 'Ответ участника', expectedAnswer: 'Правильный ответ', score: 'Баллы', accessDenied: 'У вас нет доступа к этому разделу.',
      automaticReview: 'Проверка автоматических ответов', automaticReviewText: 'Сверьте ответ участника, правильный ответ и начисленные системой баллы.',
      passedAutocheck: 'Засчитано', failedAutocheck: 'Не засчитано', stage1Reviewer: 'Первый этап проверил',
      stage1ReviewedAt: 'Первый этап завершён', saveScores: 'Сохранить баллы', scoresSaved: 'Баллы и итоговый результат сохранены.',
      show: 'Показать', hide: 'Скрыть',
      addShiftDate: 'Добавить дату', createShift: 'Опубликовать сразу', offerDay: 'Дата по Москве',
      adminShiftHint: 'Добавьте свободную дату для диспетчеров или опубликуйте смену либо РП-сессию от своего имени.',
      openDates: 'График диспетчеров', reservedDate: 'Дата временно забронирована', freeDate: 'Свободная дата по Москве',
      offerHint: 'Дата появится в общем графике. Диспетчер сможет взять её и выбрать время. Бот уведомит диспетчеров в Discord.',
      manualHint: 'Организатор — {name}. Бот сразу опубликует событие в Discord. Укажите дату и время по Москве.',
      offerAdded: 'Дата {date} добавлена в график диспетчеров.', openShift: 'Открыть в Discord ↗',
      shiftAlreadyPublished: 'Это событие уже опубликовано — {code}.', shiftSaving: 'Сохраняем…',
      shiftTooShort: 'Окончание должно быть минимум через 15 минут после начала.',
      invalidShiftBreak: 'Укажите начало и конец перерыва внутри смены в правильном порядке.',
      availableShifts: 'Доступные смены и РП-сессии', availableShiftsText: 'Здесь и в команде /график-смен используется один график. Выберите свободную дату, чтобы создать смену или РП-сессию.',
      availableOffers: 'Можно взять', upcomingRpSessions: 'Предстоящие РП-сессии', previous: 'Назад', next: 'Далее',
      takeShift: 'Взять', noShiftOffers: 'Свободных дат сейчас нет.', noRpSessions: 'Предстоящих РП-сессий нет.',
      page: 'Страница {page} из {total}', createScheduledEvent: 'Создание публикации', eventType: 'Тип события',
      regularShift: 'Смена', rpSession: 'РП-сессия', publicationLanguage: 'Язык публикации', startTime: 'Начало по Москве',
      endTime: 'Окончание по Москве', breakStart: 'Начало перерыва', breakEnd: 'Окончание перерыва',
      breakHelp: 'Для события продолжительностью от 4 часов необходимо указать начало и окончание перерыва.',
      publish: 'Опубликовать', reservationUntil: 'Резерв действует до {time}.', shiftPublished: 'Публикация создана: {code}.',
      shiftDate: 'Дата по Москве: {date}', organizer: 'Организатор: {name}', lockPanel: 'Заблокировать панель',
      unlockPanel: 'Разблокировать панель', panelLocked: 'Панель временно заблокирована.',
      lockReason: 'Причина блокировки', lockDuration: 'Срок в минутах',
      lockDurationHelp: 'Укажите 0 для бессрочной блокировки.', permanentLock: 'бессрочно',
      lockedUntil: 'до {time}', lockedDetails: '{reason}; {duration}'
    },
    en: {
      dtu: 'DTC log',
      alts: 'Alt accounts',
      'bot-settings': 'Bot',
      staff: 'Staff management',
      disconnected: 'An administrator disconnected the website from the bot. Administration is unavailable.',
      eyebrow: 'TRP RP internal tools', title: 'Administration', accessTitle: 'Access',
      accessText: 'Enter your personal employee identifier. Access is checked separately for each section.',
      denied: 'No administration sections are available for this identifier.',
      failedSection: 'Could not load the section data.',
      botOffline: 'The bot server is temporarily unavailable. Try again in a few seconds.',
      connectionLost: 'No response from the server. Check your connection and try again.',
      unconfirmed: 'The action was not confirmed. Check the result before retrying.',
      fleetUnavailable: 'Could not load active vehicles. Check the vehicle database connection.',
      botUpdate: 'This log requires a newer bot version. Update the bot files and restart the bot.',
      journalFailed: 'Shift log error. Check the [DTU] entry in the bot console.',
      journalProxy: 'The shift log request was routed to applications. Update the bot and try again.',
      retrySection: 'Retry',
      failedNews: 'Could not load the news editor. Select News again to retry.',
      checking: 'Checking your permissions…',
      identifier: 'Employee identifier', login: 'Sign in', applications: 'Applications', shifts: 'Shifts and RP sessions', serverStatus: 'Server status',
      vehicles: 'Vehicles', openApplications: 'Open applications', openApplicationsText: 'Only applications available for your review are shown.',
      refresh: 'Refresh', serverStatusText: 'Changes are stored in MongoDB and published to Discord.', newStatus: 'New status',
      comment: 'Comment', publishStatus: 'Publish status', vehicleDatabase: 'Vehicle database',
      vehicleDatabaseText: 'Changes are immediately available in the vehicle directory, the dispatch log and shift registration.', importCurrent: 'Import current list',
      addVehicle: 'Add vehicle', sections: 'Categories and sections', filterSection: 'Filter by category or section', allSections: 'All categories and sections',
      vehicleCount: 'Showing {shown} of {total}', noVehiclesInSection: 'There are no records in the selected section.',
      bulkSelect: 'Select vehicles', bulkSelectAll: 'Select all vehicles', bulkClear: 'Clear selection', bulkApply: 'Apply to selected',
      bulkCount: '{selected} of {total} selected', bulkSelectVehicle: 'Select vehicle {number}',
      bulkConfirm: 'Set the status of the selected vehicles ({count}) to “{status}”?',
      bulkSelectionHint: 'Check the categories and models you need. Leaving a list unchecked includes all its options.',
      bulkModels: 'Models', bulkNoModel: 'Model not specified', bulkNoModels: 'There are no vehicles in the selected categories.',
      bulkMatchingCount: '{selected} of {total} match', bulkConfirmSelection: 'Select',
      manageVehicleStatuses: 'Vehicle statuses', createVehicleStatus: 'Create a new status', close: 'Close',
      vehicleStatusColor: 'Color', vehicleStatusPreview: 'Status preview',
      removeVehicleStatus: 'Delete status', replacementVehicleStatus: 'Replacement status',
      vehicleStatusUseCount: 'Vehicles using this status: {count}',
      confirmDeleteVehicleStatus: 'Delete the status “{status}”?',
      confirmReplaceVehicleStatus: 'Delete “{status}” and assign “{replacement}” to the affected vehicles ({count})?',
      vehicleStatusNeedsDeployment: 'Update the bot to manage statuses.',
      vehicleBulkNeedsDeployment: 'Update the bot to enable bulk status updates.',
      cancel: 'Cancel', confirm: 'Confirm', save: 'Save',
      vehicleRecord: 'Vehicle record', addVehicleRecord: 'Register vehicle', editVehicleRecord: 'Edit vehicle',
      sectionRecord: 'List category or section', section: 'Section', sortOrder: 'Order',
      parentCategory: 'Parent category', rootCategory: 'No parent category',
      boardNumber: 'Fleet number', model: 'Model', status: 'Status', factoryNumber: 'Factory number', built: 'Built',
      arrived: 'Arrived', assignmentRu: 'Assignment (RU)', assignmentEn: 'Assignment (EN)', livery: 'Livery',
      drivers: 'Assigned drivers', informationRu: 'Additional information (RU)', informationEn: 'Additional information (EN)',
      code: 'Code', photos: 'Photos', nameRu: 'Name (RU)', nameEn: 'Name (EN)',
      vehicleMain: 'Main data', vehicleMainText: 'Section, identifiers and current vehicle status.',
      vehicleDetails: 'Operational data', vehicleDetailsText: 'Dates, assignment, livery and assigned employees.',
      vehicleInformation: 'Information and code', vehicleInformationText: 'Text for both language versions and the service code.',
      photosHelp: 'Add a direct image URL and the information displayed with it.', addPhoto: 'Add photo',
      photo: 'Photo', imageUrl: 'Image URL', depotRu: 'Depot (RU)', depotEn: 'Depot (EN)', photoDate: 'Date',
      photoAuthor: 'Author', authorUrl: 'Author URL', photoEventRu: 'Event or caption (RU)',
      photoEventEn: 'Event or caption (EN)', removePhoto: 'Remove photo',
      photoLoading: 'Loading photo…', photoUnavailable: 'Photo unavailable. Check the URL and file permissions.',
      noPhotos: 'No photos added.', invalidPhotoUrl: 'Enter a valid image URL.', loading: 'Checking section access...',
      ready: 'Access check completed.', invalidId: 'Enter an identifier in the TRP-RP-XXXX-XXXX-XXXX format.',
      requestFailed: 'The request could not be completed.', noApplications: 'No applications are available for review.',
      noVehicleData: 'The vehicle database has no sections or records yet.', applicant: 'Applicant', position: 'Position',
      points: 'Points', submitted: 'Submitted', accept: 'Accept', reject: 'Reject', sendScores: 'Submit scores',
      acceptanceDetails: 'Additional information', rejectionReason: 'Rejection reason',
      decisionSaved: 'The decision was saved. The application was removed from the open list.', statusSaved: 'Status published.',
      vehicleSaved: 'Changes saved.', vehicleConflict: 'The list has changed. Reload it before saving.', importConfirm: 'Replace the entire vehicle database with the current vehicle-list page data?',
      vehicleSavePending: 'Wait for the current save to finish.',
      importDone: 'The current list was imported.', deleteConfirm: 'Delete this record?', edit: 'Edit', delete: 'Delete',
      selectModel: 'Select a model', selectStatus: 'Select a status', selectLivery: 'Select a livery',
      liveriesUnavailable: 'No liveries are available for this model.', duplicateBoard: 'This fleet number is already in use.',
      duplicateFactory: 'This factory number is already in use.',
      currentScore: 'Automatic score', manualScore: 'Extended-answer score', totalScore: 'Total score',
      answer: 'Participant answer', expectedAnswer: 'Correct answer', score: 'Score', accessDenied: 'You do not have access to this section.',
      automaticReview: 'Automatic answer review', automaticReviewText: 'Compare the participant answer, correct answer, and points awarded by the system.',
      passedAutocheck: 'Accepted', failedAutocheck: 'Not accepted', stage1Reviewer: 'First stage reviewed by',
      stage1ReviewedAt: 'First stage completed', saveScores: 'Save scores', scoresSaved: 'Scores and total result saved.',
      show: 'Show', hide: 'Hide',
      addShiftDate: 'Add date', createShift: 'Publish directly', offerDay: 'Date in Moscow',
      adminShiftHint: 'Offer a date to dispatchers or publish a shift or RP session as its organizer.',
      openDates: 'Dispatcher schedule', reservedDate: 'Date temporarily reserved', freeDate: 'Available date in Moscow time',
      offerHint: 'The date will appear on the shared schedule. A dispatcher can claim it and set the time. The bot will notify dispatchers on Discord.',
      manualHint: 'Organizer — {name}. The bot will publish this event directly on Discord. Use Moscow time.',
      offerAdded: 'Added {date} to the dispatcher schedule.', openShift: 'Open in Discord ↗',
      shiftAlreadyPublished: 'This event is already published — {code}.', shiftSaving: 'Saving…',
      shiftTooShort: 'The event must end at least 15 minutes after it starts.',
      invalidShiftBreak: 'Enter a break that starts and ends during the shift.',
      availableShifts: 'Available shifts and RP sessions', availableShiftsText: 'This page uses the same schedule as /shift-schedule. Choose an available date to create a shift or RP session.',
      availableOffers: 'Available to claim', upcomingRpSessions: 'Upcoming RP sessions', previous: 'Previous', next: 'Next',
      takeShift: 'Claim', noShiftOffers: 'There are no available dates.', noRpSessions: 'There are no upcoming RP sessions.',
      page: 'Page {page} of {total}', createScheduledEvent: 'Create publication', eventType: 'Event type',
      regularShift: 'Shift', rpSession: 'RP session', publicationLanguage: 'Publication language', startTime: 'Start time in Moscow',
      endTime: 'End time in Moscow', breakStart: 'Break start', breakEnd: 'Break end',
      breakHelp: 'Events lasting 4 hours or more require a break start and end time.',
      publish: 'Publish', reservationUntil: 'Reservation is valid until {time}.', shiftPublished: 'Publication created: {code}.',
      shiftDate: 'Moscow date: {date}', organizer: 'Organizer: {name}', lockPanel: 'Lock panel',
      unlockPanel: 'Unlock panel', panelLocked: 'The panel is temporarily locked.',
      lockReason: 'Lock reason', lockDuration: 'Duration in minutes',
      lockDurationHelp: 'Enter 0 for a permanent lock.', permanentLock: 'permanently',
      lockedUntil: 'until {time}', lockedDetails: '{reason}; {duration}'
    }
  };

  const t = key => copy[state.language][key] || key;
  const byId = id => document.getElementById(id);
  const vehicleStatuses = [
    'Эксплуатируется',
    'В ремонте',
    'Не эксплуатируется',
    'Выведен из эксплуатации / ожидание исключения',
    'Капитально-восстановительный ремонт',
    'Аварийно-восстановительный ремонт',
    'Загружается',
    'Модернизация',
    'Списан',
    'Передан в другой город',
    'Местонахождение и судьба неизвестны'
  ];
  const vehicleStatusCopy = Object.freeze({
    'Эксплуатируется': 'In service',
    'В ремонте': 'Under repair',
    'Не эксплуатируется': 'Not in service',
    'Выведен из эксплуатации / ожидание исключения': 'Withdrawn from service / awaiting removal',
    'Капитально-восстановительный ремонт': 'Capital restoration repair',
    'Аварийно-восстановительный ремонт': 'Emergency restoration repair',
    'Загружается': 'Loading',
    'Модернизация': 'Modernization',
    'Списан': 'Decommissioned',
    'Передан в другой город': 'Transferred to another city',
    'Местонахождение и судьба неизвестны': 'Location and fate unknown'
  });

  function setNotice(id, message, type) {
    const element = byId(id);
    if (!element) return;
    element.textContent = formatDiscordTimestamps(message || '');
    element.classList.toggle('is-error', type === 'error');
    element.classList.toggle('is-success', type === 'success');
  }

  function sectionError(code) {
    return ({
      SITE_DISCONNECTED: 'disconnected', VEHICLE_CONFLICT: 'vehicleConflict',
      ADMIN_PROXY_UNAVAILABLE: 'botOffline', BOT_UNAVAILABLE: 'botOffline',
      INVALID_BOT_RESPONSE: 'botOffline', NETWORK_ERROR: 'connectionLost',
      FLEET_UNAVAILABLE: 'fleetUnavailable', DTU_UPDATE_REQUIRED: 'botUpdate', DTU_FAILED: 'journalFailed',
      DTU_PROXY_OUTDATED: 'journalProxy'
    })[code];
  }

  async function post(payload) {
    if (!API) throw new Error(t('requestFailed'));
    const read = ['admin-applications-list','admin-status-profile','admin-shifts-profile','vehicle-admin-load'].includes(payload.system)
      || (payload.system === 'admin-alts' && ['list','show'].includes(payload.action))
      || (payload.system === 'admin-bot' && ['load','lookup'].includes(payload.action))
      || (payload.system === 'admin-staff' && ['restore-list','restore-preview','config','preview','rights-preview','dismiss-preview','promote-preview','demote-preview'].includes(payload.action))
      || (payload.system === 'admin-dtu' && ['list','load','sandbox'].includes(payload.action));
    const body = new URLSearchParams({ payload: JSON.stringify(payload) });
    const signal = read ? window.AbortSignal?.timeout?.(35000) : undefined;
    for (let attempt = 0; ; attempt++) {
      let response, result;
      try {
        response = await fetch(API, { method: 'POST', credentials: 'include', redirect: 'error', signal, body });
        result = await response.json();
      } catch {
        result = null;
      }
      if (result && result.ok !== false && response.ok) return result;
      if (result?.code === 'SITE_DISCONNECTED') {
        byId('admin-workspace').hidden = true;
        document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
        setNotice('admin-notice', t('disconnected'), 'error');
      }
      // Older deployments return a localized UrlFetchApp exception that contains
      // the bot URL. Do not display it. New deployments retry that hop themselves.
      const oldProxyError = result?.code === 'INVALID_REQUEST' && /https?:\/\//i.test(result.error || '');
      const unavailable = !result || [408,502,503,504].includes(response?.status);
      if (read && !attempt && !signal?.aborted && (oldProxyError || unavailable)) {
        await new Promise(resolve => setTimeout(resolve, 850));
        if (state.identifier === payload.workerIdentifier && !signal?.aborted) continue;
      }
      const code = oldProxyError ? 'ADMIN_PROXY_UNAVAILABLE' : unavailable ? 'NETWORK_ERROR'
        : payload.system === 'admin-dtu' && result.code === 'INVALID_APPLICATION_TYPE' ? 'DTU_PROXY_OUTDATED' : result.code;
      const message = sectionError(code);
      const uncertain = !read && ['NETWORK_ERROR','ADMIN_PROXY_UNAVAILABLE','INVALID_BOT_RESPONSE'].includes(code);
      throw Object.assign(new Error(uncertain ? t('unconfirmed') : message ? t(message) : result?.error || t('requestFailed')), { code });
    }
  }

  function payload(system, extra = {}) {
    return { system, workerIdentifier: state.identifier, language: state.language, ...extra };
  }

  function applyCopy() {
    document.documentElement.lang = state.language;
    document.querySelectorAll('[data-copy]').forEach(element => {
      if (t(element.dataset.copy) !== element.dataset.copy) element.textContent = t(element.dataset.copy);
    });
    const langButton = byId('lang-btn');
    if (langButton) langButton.textContent = state.language === 'ru' ? 'EN' : 'RU';
    renderApplications();
    renderShifts();
    renderStatus();
    renderVehicles();
    window.dispatchEvent(new CustomEvent('trp-admin-language-change', {
      detail: { language: state.language }
    }));
  }

  async function syncSiteShell() {
    if (!/^https?:$/.test(location.protocol)) return;
    try {
      const rootUrl = new URL('../', location.href);
      const html = await fetch(rootUrl).then(response => response.text());
      const parsed = new DOMParser().parseFromString(html, 'text/html');
      const sourceNav = parsed.querySelector('.navbar');
      const sourceContacts = parsed.querySelector('.contacts-section');
      const sourceDocs = parsed.querySelector('.docs-section');
      const sourceFooter = parsed.querySelector('footer');

      const rebaseShellLinks = shell => {
        shell?.querySelectorAll('[href], [src]').forEach(element => {
          for (const attribute of ['href', 'src']) {
            const value = element.getAttribute(attribute);
            if (!value || /^(?:https?:|mailto:|tel:|data:)/i.test(value)) continue;
            if (value.startsWith('#')) {
              if (attribute === 'href' && element.matches('a.logo, a.nav-link')) {
                element.setAttribute(attribute, new URL(value, rootUrl).href);
              }
              continue;
            }
            element.setAttribute(attribute, new URL(value, rootUrl).href);
          }
        });
      };

      [sourceNav, sourceContacts, sourceDocs, sourceFooter].forEach(rebaseShellLinks);
      if (sourceNav) {
        sourceNav.querySelector('.nav-link.active')?.classList.remove('active');
        document.querySelector('.navbar')?.replaceWith(sourceNav);
      }
      if (sourceContacts) document.querySelector('.contacts-section')?.replaceWith(sourceContacts);
      if (sourceDocs) document.querySelector('.docs-section')?.replaceWith(sourceDocs);
      if (sourceFooter) document.querySelector('footer')?.replaceWith(sourceFooter);
      window.TrpInstallNavigation?.boot?.();
      window.TrpSharedMenu?.init?.();
      const settingsLink = document.querySelector('#trp-settings-link, .trp-settings-btn');
      if (settingsLink) settingsLink.href = new URL('settings/', rootUrl).href;
      bindShellControls();
      applyCopy();
    } catch (error) {
      // The local file fallback shell remains available when index.html cannot be fetched.
    }
  }

  function bindShellControls() {
    const langButton = byId('lang-btn');
    if (langButton && langButton.dataset.adminBound !== 'true') {
      langButton.dataset.adminBound = 'true';
      langButton.addEventListener('click', () => {
        state.language = state.language === 'ru' ? 'en' : 'ru';
        localStorage.setItem('language', state.language);
        applyCopy();
      });
    }
    const themeButton = byId('theme-btn');
    if (themeButton && themeButton.dataset.adminBound !== 'true') {
      themeButton.dataset.adminBound = 'true';
      themeButton.textContent = document.body.classList.contains('dark-mode') ? '☀️' : '🌙';
      themeButton.addEventListener('click', () => {
        const dark = !document.body.classList.contains('dark-mode');
        document.body.classList.toggle('dark-mode', dark);
        localStorage.setItem('theme', dark ? 'dark' : 'light');
        themeButton.textContent = dark ? '☀️' : '🌙';
      });
    }
  }

  function formatRelativeTime(date) {
    const seconds = Math.round((date.getTime() - Date.now()) / 1000);
    const units = [
      ['year', 31536000],
      ['month', 2592000],
      ['week', 604800],
      ['day', 86400],
      ['hour', 3600],
      ['minute', 60],
      ['second', 1]
    ];
    const [unit, divisor] = units.find(([, amount]) => Math.abs(seconds) >= amount) || units[units.length - 1];
    return new Intl.RelativeTimeFormat(state.language, { numeric: 'auto' }).format(Math.round(seconds / divisor), unit);
  }

  function formatDiscordTimestamps(value) {
    return String(value ?? '').replace(/<t:(\d+)(?::([tTdDfFR]))?>/g, (token, rawSeconds, style = 'f') => {
      const date = new Date(Number(rawSeconds) * 1000);
      if (!Number.isFinite(date.getTime())) return token;
      if (style === 'R') return formatRelativeTime(date);
      const options = style === 't' ? { hour: '2-digit', minute: '2-digit' }
        : style === 'T' ? { hour: '2-digit', minute: '2-digit', second: '2-digit' }
          : style === 'd' ? { day: '2-digit', month: '2-digit', year: 'numeric' }
            : style === 'D' ? { day: 'numeric', month: 'long', year: 'numeric' }
              : style === 'F'
                ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }
                : { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' };
      return new Intl.DateTimeFormat(state.language, options).format(date);
    });
  }

  function detail(label, value) {
    const item = document.createElement('div');
    item.className = 'admin-detail';
    const name = document.createElement('span');
    name.textContent = label;
    const content = document.createElement('strong');
    const displayValue = value == null || value === '' ? '—' : formatDiscordTimestamps(value);
    content.textContent = displayValue;
    if (String(displayValue).length > 80 || String(displayValue).includes('\n')) {
      item.classList.add('admin-detail--wide');
    }
    item.append(name, content);
    return item;
  }

  function button(label, className, handler) {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = className;
    element.textContent = label;
    element.addEventListener('click', handler);
    return element;
  }

  function applicantName(application) {
    return application.applicant?.displayName
      || application.applicant?.discordUsername
      || application.applicant?.robloxUsername
      || '—';
  }

  function reviewerName(reviewer) {
    if (!reviewer) return '—';
    const displayName = reviewer.displayName || reviewer.discordUsername || reviewer.userId || '—';
    return reviewer.discordUsername && reviewer.discordUsername !== displayName
      ? `${displayName} (@${reviewer.discordUsername})`
      : displayName;
  }

  function collectScoreInputs(article, selector, datasetKey) {
    const scores = {};
    for (const input of article.querySelectorAll(selector)) {
      if (input.value.trim() === '' || !input.checkValidity()) {
        input.focus();
        return null;
      }
      scores[input.dataset[datasetKey]] = Number(input.value);
    }
    return scores;
  }

  function collectScores(article) {
    return collectScoreInputs(article, '[data-score-question]', 'scoreQuestion');
  }

  function collectAutomaticScores(article) {
    return collectScoreInputs(article, '[data-automatic-score-question]', 'automaticScoreQuestion');
  }

  function updateExamScoreSummary(article, application) {
    const automaticInputs = [...article.querySelectorAll('[data-automatic-score-question]')];
    const automatic = automaticInputs.length
      ? automaticInputs.reduce((sum, input) => sum + (Number.isFinite(Number(input.value)) ? Number(input.value) : 0), 0)
      : Number(application.automaticScore || 0);
    const automaticMaximum = (application.automaticQuestions || []).reduce((sum, question) => sum + Number(question.maximumScore || 0), 0);
    let manual = 0;
    article.querySelectorAll('[data-score-question]').forEach(input => {
      const value = Number(input.value);
      if (Number.isFinite(value)) manual += value;
    });
    const automaticNode = article.querySelector('[data-exam-score="automatic"]');
    const manualNode = article.querySelector('[data-exam-score="manual"]');
    const totalNode = article.querySelector('[data-exam-score="total"]');
    if (automaticNode) automaticNode.textContent = `${automatic}/${automaticMaximum}`;
    if (manualNode) manualNode.textContent = String(manual);
    if (totalNode) totalNode.textContent = `${automatic + manual}/${application.maximumScore}`;
    const acceptButton = article.querySelector('[data-exam-accept]');
    if (acceptButton) acceptButton.disabled = automatic + manual < Number(application.passingScore || 0);
    const automaticReviewSummary = article.querySelector('[data-automatic-review-summary]');
    if (automaticReviewSummary) automaticReviewSummary.textContent = `${t('automaticReview')} · ${automatic}/${automaticMaximum}`;
  }

  function examScoreSummary(application) {
    const summary = document.createElement('div');
    summary.className = 'admin-exam-score-summary';
    [
      ['automatic', t('currentScore')],
      ['manual', t('manualScore')],
      ['total', t('totalScore')]
    ].forEach(([key, label]) => {
      const item = document.createElement('div');
      const name = document.createElement('span');
      const value = document.createElement('strong');
      name.textContent = label;
      value.dataset.examScore = key;
      item.append(name, value);
      summary.append(item);
    });
    return summary;
  }

  function automaticReview(application, article) {
    const disclosure = document.createElement('details');
    disclosure.className = 'admin-auto-review';
    const summary = document.createElement('summary');
    summary.textContent = `${t('automaticReview')} · ${application.automaticScore}/${(application.automaticQuestions || []).reduce((sum, question) => sum + Number(question.maximumScore || 0), 0)}`;
    summary.dataset.automaticReviewSummary = 'true';
    const intro = document.createElement('p');
    intro.className = 'admin-auto-review-intro';
    intro.textContent = t('automaticReviewText');
    const list = document.createElement('div');
    list.className = 'admin-auto-question-list';
    (application.automaticQuestions || []).forEach(question => {
      const item = document.createElement('article');
      item.className = `admin-auto-question ${question.passed ? 'is-passed' : 'is-failed'}`;
      const head = document.createElement('div');
      head.className = 'admin-auto-question-head';
      const title = document.createElement('strong');
      title.textContent = `${question.id.toUpperCase()}. ${question.label}`;
      const badge = document.createElement('span');
      badge.textContent = `${question.passed ? t('passedAutocheck') : t('failedAutocheck')} · ${question.computedScore ?? question.score}/${question.maximumScore}`;
      head.append(title, badge);
      item.append(head);
      if (question.image) {
        const image = document.createElement('img');
        image.src = question.image;
        image.alt = question.label;
        image.loading = 'lazy';
        item.append(image);
      }
      const answerGrid = document.createElement('div');
      answerGrid.className = 'admin-answer-comparison';
      answerGrid.append(
        detail(t('answer'), question.answer),
        detail(t('expectedAnswer'), question.expectedAnswer)
      );
      item.append(answerGrid, scoreControl(question, application, article, 'automatic'));
      list.append(item);
    });
    disclosure.append(summary, intro, list);
    return disclosure;
  }

  function scoreControl(question, application, article, kind = 'manual') {
    const field = document.createElement('label');
    field.className = 'admin-score-field';
    const label = document.createElement('span');
    label.textContent = t('score');
    const control = document.createElement('span');
    control.className = 'admin-score-control';
    const decrement = document.createElement('button');
    decrement.type = 'button';
    decrement.textContent = '−';
    decrement.title = state.language === 'ru' ? 'Уменьшить балл' : 'Decrease score';
    const input = document.createElement('input');
    input.type = 'number';
    input.min = '0';
    input.max = String(question.maximumScore);
    input.step = '1';
    input.required = true;
    if (kind === 'automatic') input.dataset.automaticScoreQuestion = question.id;
    else input.dataset.scoreQuestion = question.id;
    input.value = question.score == null ? '' : String(question.score);
    input.placeholder = '0';
    input.setAttribute('aria-label', `${t('score')} 0-${question.maximumScore}`);
    const maximum = document.createElement('span');
    maximum.className = 'admin-score-maximum';
    maximum.textContent = `/ ${question.maximumScore}`;
    const increment = document.createElement('button');
    increment.type = 'button';
    increment.textContent = '+';
    increment.title = state.language === 'ru' ? 'Увеличить балл' : 'Increase score';
    const change = delta => {
      const current = input.value === '' ? 0 : Number(input.value);
      input.value = String(Math.min(Number(input.max), Math.max(Number(input.min), current + delta)));
      input.dispatchEvent(new Event('input', { bubbles: true }));
    };
    decrement.addEventListener('click', () => change(-1));
    increment.addEventListener('click', () => change(1));
    input.addEventListener('input', () => updateExamScoreSummary(article, application));
    control.append(decrement, input, maximum, increment);
    field.append(label, control);
    return field;
  }

  function manualReview(application, article) {
    const questions = document.createElement('div');
    questions.className = 'admin-list admin-manual-review';
    (application.manualQuestions || []).forEach(question => {
      const block = document.createElement('article');
      block.className = 'admin-manual-question';
      const header = document.createElement('div');
      header.className = 'admin-manual-question-head';
      const label = document.createElement('strong');
      label.textContent = `${question.id.toUpperCase()}. ${question.label}`;
      const maximum = document.createElement('span');
      maximum.textContent = `0–${question.maximumScore}`;
      header.append(label, maximum);
      block.append(header);
      if (question.image) {
        const image = document.createElement('img');
        image.className = 'admin-question-image';
        image.src = question.image;
        image.alt = question.label;
        image.loading = 'lazy';
        block.append(image);
      }
      const answer = document.createElement('p');
      answer.className = 'admin-question-answer';
      answer.textContent = `${t('answer')}: ${question.answer}`;
      block.append(answer, scoreControl(question, application, article));
      questions.append(block);
    });
    return questions;
  }

  function renderApplications() {
    const list = byId('application-list');
    if (!list) return;
    list.replaceChildren();
    if (!state.applications.length) {
      const empty = document.createElement('div');
      empty.className = 'admin-empty';
      empty.textContent = t('noApplications');
      list.append(empty);
      return;
    }
    state.applications.forEach(application => {
      const article = document.createElement('article');
      article.className = 'admin-application';
      const head = document.createElement('div');
      head.className = 'admin-item-head';
      const titleWrap = document.createElement('div');
      const title = document.createElement('h3');
      title.className = 'admin-item-title';
      title.textContent = `${application.code} · ${application.type}`;
      const meta = document.createElement('p');
      meta.className = 'admin-item-meta';
      meta.textContent = `${t('applicant')}: ${applicantName(application)}`;
      titleWrap.append(title, meta);
      const actions = document.createElement('div');
      actions.className = 'admin-item-actions';
      head.append(titleWrap, actions);
      const details = document.createElement('div');
      details.className = 'admin-detail-grid';
      details.append(
        detail(t('position'), application.applicant?.positionLabel),
        detail(t('points'), application.applicant?.points),
        detail(t('submitted'), application.submittedAt ? new Date(application.submittedAt).toLocaleString(state.language) : '—')
      );
      (application.fields || []).forEach(field => details.append(detail(field.label, field.value)));
      article.append(head, details);

      if (application.category === 'first_class') {
        if (application.stage === 'stage2_review') {
          details.append(
            detail(t('stage1Reviewer'), reviewerName(application.stage1Reviewer)),
            detail(t('stage1ReviewedAt'), application.stage1ReviewedAt ? new Date(application.stage1ReviewedAt).toLocaleString(state.language) : '—')
          );
        }
        article.append(examScoreSummary(application), automaticReview(application, article), manualReview(application, article));
        updateExamScoreSummary(article, application);
      }

      if (application.stage === 'stage1_review') {
        actions.append(button(t('sendScores'), 'admin-primary-button', () => submitScores(application, article)));
      } else if (application.category === 'first_class') {
        const acceptButton = button(t('accept'), 'admin-primary-button', () => openDecision(application, 'accepted', article));
        acceptButton.dataset.examAccept = 'true';
        actions.append(
          button(t('saveScores'), 'admin-secondary-button', () => submitScores(application, article)),
          acceptButton,
          button(t('reject'), 'admin-danger-button', () => openDecision(application, 'rejected', article))
        );
        updateExamScoreSummary(article, application);
      } else {
        actions.append(
          button(t('accept'), 'admin-primary-button', () => openDecision(application, 'accepted', article)),
          button(t('reject'), 'admin-danger-button', () => openDecision(application, 'rejected', article))
        );
      }
      list.append(article);
    });
  }

  async function refreshApplications() {
    const result = await post(payload('admin-applications-list'));
    if (!Array.isArray(result.applications)) throw new Error(t('requestFailed'));
    if (result.canReview !== true && !result.applications.length) {
      throw Object.assign(new Error(t('accessDenied')), { code:'NO_ACCESS' });
    }
    state.applications = result.applications;
    renderApplications();
  }

  function openDecision(application, decision, article) {
    state.decisionScores = application.category === 'first_class' ? collectScores(article) : null;
    state.decisionAutomaticScores = application.category === 'first_class' ? collectAutomaticScores(article) : null;
    if (application.category === 'first_class' && (!state.decisionScores || !state.decisionAutomaticScores)) return;
    byId('decision-application-id').value = application.id;
    byId('decision-category').value = application.category;
    byId('decision-value').value = decision;
    byId('decision-note').value = '';
    byId('decision-note').required = decision === 'rejected';
    byId('decision-title').textContent = decision === 'accepted' ? t('accept') : t('reject');
    byId('decision-note-label').textContent = decision === 'accepted' ? t('acceptanceDetails') : t('rejectionReason');
    byId('decision-dialog').showModal();
  }

  async function submitDecision() {
    const decision = byId('decision-value').value;
    const note = byId('decision-note').value.trim();
    if (decision === 'rejected' && note.length < 3) return;
    const openResignation = state.openResignation;
    const result = await post(payload('admin-applications-decision', {
      applicationId: byId('decision-application-id').value,
      category: byId('decision-category').value,
      decision,
      reason: note,
      details: note,
      ...(state.decisionScores ? { scores: state.decisionScores } : {}),
      ...(state.decisionAutomaticScores ? { automaticScores: state.decisionAutomaticScores } : {})
    }));
    state.decisionScores = null;
    state.decisionAutomaticScores = null;
    byId('decision-dialog').close();
    setNotice('admin-notice', t('decisionSaved'), 'success');
    const refreshed = refreshApplications().catch(error => setNotice('admin-notice', error.message, 'error'));
    if (decision === 'accepted' && Object.hasOwn(result,'dismissal') && openResignation === state.openResignation) {
      const shown = result.dismissal && await openResignation?.(result.dismissal).catch(() => false);
      if (!shown) setNotice('admin-notice', state.language === 'en'
        ? 'Application approved. An authorized staff member can process the dismissal separately.'
        : 'Заявление принято. Оформить увольнение можно отдельно с правом на увольнение.', 'success');
    }
    await refreshed;
  }

  async function submitScores(application, article) {
    const scores = collectScores(article);
    const automaticScores = collectAutomaticScores(article);
    if (!scores || !automaticScores) return;
    await post(payload('admin-applications-decision', {
      applicationId: application.id,
      category: application.category,
      scores,
      automaticScores
    }));
    setNotice('admin-notice', application.stage === 'stage2_review' ? t('scoresSaved') : t('decisionSaved'), 'success');
    await refreshApplications();
  }

  function renderStatus() {
    const profile = state.statusProfile;
    const badge = byId('current-server-status');
    const select = byId('server-status-select');
    if (!badge || !select) return;
    select.replaceChildren();
    if (!profile) {
      badge.textContent = t('accessDenied');
      badge.style.color = '';
      return;
    }
    badge.textContent = profile.status.label;
    badge.style.color = profile.status.color;
    profile.options.forEach(item => {
      const optionElement = document.createElement('option');
      optionElement.value = item.id;
      optionElement.textContent = item.label;
      optionElement.selected = item.id === profile.status.state;
      select.append(optionElement);
    });
    const lockButton = byId('toggle-status-lock');
    const saveButton = byId('save-server-status');
    const locked = Boolean(profile.lock?.locked);
    lockButton.hidden = !profile.lock?.canManage;
    lockButton.textContent = t(locked ? 'unlockPanel' : 'lockPanel');
    select.disabled = locked && !profile.lock?.canManage;
    saveButton.disabled = locked && !profile.lock?.canManage;
    if (locked) {
      const duration = profile.lock?.expiresAt
        ? t('lockedUntil').replace('{time}', formatMoscowDate(profile.lock.expiresAt, true))
        : t('permanentLock');
      const details = t('lockedDetails')
        .replace('{reason}', profile.lock?.reason || t('panelLocked'))
        .replace('{duration}', duration);
      setNotice('server-status-notice', `${t('panelLocked')} ${details}`, profile.lock?.canManage ? '' : 'error');
    }
  }

  async function loadStatusProfile(checkAccess = false) {
    try {
      const result = await post(payload('admin-status-profile'));
      if (!result.profile?.status) throw new Error(t('requestFailed'));
      state.statusProfile = result.profile;
      setNotice('server-status-notice', '', '');
    } catch (error) {
      state.statusProfile = null;
      setNotice('server-status-notice', error.message, 'error');
      if (checkAccess) throw error;
    }
    renderStatus();
  }

  async function saveStatus() {
    const result = await post(payload('admin-status-update', {
      state: byId('server-status-select').value,
      reason: byId('server-status-reason').value.trim()
    }));
    state.statusProfile.status = result.status;
    renderStatus();
    setNotice('server-status-notice', t('statusSaved'), 'success');
  }

  async function toggleStatusLock() {
    const locked = Boolean(state.statusProfile?.lock?.locked);
    if (!locked) {
      byId('status-lock-reason').value = '';
      byId('status-lock-duration').value = '60';
      setNotice('status-lock-notice', '', '');
      byId('status-lock-dialog').showModal();
      return;
    }
    await post(payload('admin-status-update', { action: 'unlock' }));
    await loadStatusProfile();
  }

  async function submitStatusLock() {
    const durationMinutes = Number(byId('status-lock-duration').value);
    const lockReason = byId('status-lock-reason').value.trim();
    await post(payload('admin-status-update', {
      action: 'lock',
      lockReason,
      durationMinutes
    }));
    byId('status-lock-dialog').close();
    await loadStatusProfile();
  }

  function formatMoscowDate(value, includeTime = false) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat(state.language === 'ru' ? 'ru-RU' : 'en-GB', {
      timeZone: 'Europe/Moscow',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {})
    }).format(date);
  }

  function shiftRow(title, description, action = null) {
    const row = document.createElement('article');
    row.className = 'admin-shift-row';
    const heading = document.createElement('h4');
    heading.textContent = title;
    const body = document.createElement('p');
    body.textContent = description;
    row.append(heading, body);
    if (action) row.append(action);
    return row;
  }

  function renderShifts() {
    const offers = byId('available-shift-list');
    const sessions = byId('upcoming-rp-list');
    if (!offers || !sessions) return;
    byId('shift-offer').hidden = byId('shift-create').hidden = !state.shiftProfile?.canCreate;
    byId('shifts').querySelector('[data-copy="availableShiftsText"]').textContent =
      t(state.shiftProfile?.canCreate ? 'adminShiftHint' : 'availableShiftsText');
    byId('shifts').querySelector('[data-copy="availableOffers"]').textContent =
      t(state.shiftProfile?.canClaim === false ? 'openDates' : 'availableOffers');
    offers.replaceChildren();
    sessions.replaceChildren();

    if (!state.shiftOffers.length) {
      const empty = document.createElement('div');
      empty.className = 'admin-empty';
      empty.textContent = t('noShiftOffers');
      offers.append(empty);
    } else {
      state.shiftOffers.forEach(offer => {
        const date = formatMoscowDate(offer.windowStartAt);
        const eventType = offer.eventType === 'rp_session' ? t('rpSession') : t('regularShift');
        offers.append(shiftRow(
          `${eventType} · ${date}`,
          t(offer.reserved ? 'reservedDate' : 'freeDate'),
          state.shiftProfile?.canClaim === false ? null : button(t('takeShift'), 'admin-primary-button', () => claimShift(offer))
        ));
      });
    }

    if (!state.rpSessions.length) {
      const empty = document.createElement('div');
      empty.className = 'admin-empty';
      empty.textContent = t('noRpSessions');
      sessions.append(empty);
    } else {
      state.rpSessions.forEach(session => {
        const row = shiftRow(
          `${formatMoscowDate(session.startAt, true)} - ${formatMoscowDate(session.endAt, true)}`,
          t('organizer').replace('{name}', session.organizerName || '—')
        );
        if (session.threadUrl) {
          const link = document.createElement('a');
          link.href = session.threadUrl;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.className = 'admin-secondary-button';
          link.textContent = state.language === 'ru' ? 'Открыть публикацию' : 'Open publication';
          row.append(link);
        }
        sessions.append(row);
      });
    }

    byId('shift-page-indicator').textContent = t('page')
      .replace('{page}', String(state.shiftPage + 1))
      .replace('{total}', String(state.shiftTotalPages));
    byId('shift-page-previous').disabled = state.shiftPage <= 0;
    byId('shift-page-next').disabled = state.shiftPage >= state.shiftTotalPages - 1;
  }

  async function loadShifts(page = state.shiftPage, checkAccess = false) {
    try {
      const result = await post(payload('admin-shifts-profile', { page }));
      if (!result.profile) throw new Error(t('requestFailed'));
      state.shiftProfile = result.profile;
      state.shiftOffers = result.offers || [];
      state.rpSessions = result.rpSessions || [];
      state.shiftPage = Number(result.page) || 0;
      state.shiftTotalPages = Math.max(1, Number(result.totalPages) || 1);
      setNotice('shift-notice', '', '');
    } catch (error) {
      state.shiftProfile = null;
      state.shiftOffers = [];
      state.rpSessions = [];
      state.shiftPage = 0;
      state.shiftTotalPages = 1;
      setNotice('shift-notice', error.message, 'error');
      if (checkAccess) throw error;
    }
    renderShifts();
  }

  const shiftTimes = {
    startAt:'shift-start-time', endAt:'shift-end-time',
    breakStartAt:'shift-break-start', breakEndAt:'shift-break-end'
  };

  function showShiftForm(mode, claimed) {
    const offer = mode === 'offer', manual = mode === 'create';
    const dialog = byId('shift-dialog');
    const form = byId('shift-form');
    if (dialog.open || state.shiftPublishing) return;
    if (!claimed && !state.shiftProfile?.canCreate) return;
    state.shiftReservation = claimed?.reservation || null;
    form.dataset.mode = mode;
    form.reset();
    byId('shift-dialog-title').textContent = t(offer ? 'addShiftDate' : 'createScheduledEvent');
    byId('shift-selected-date').textContent = claimed
      ? t('shiftDate').replace('{date}',formatMoscowDate(claimed.offer.windowStartAt))+' '+t('reservationUntil').replace('{time}',formatMoscowDate(claimed.reservation.expiresAt,true))
      : offer ? t('offerHint') : t('manualHint').replace('{name}',state.shiftProfile.displayName);
    const type = byId('shift-event-type');
    type.value = claimed?.offer.eventType === 'rp_session' ? 'rp_session' : 'shift';
    type.disabled = Boolean(claimed);
    const setField = (id,visible) => {
      const field = byId(id);
      field.disabled = !visible;
      field.closest('label').hidden = !visible;
    };
    setField('shift-offer-date',offer);
    byId('shift-offer-date').min = new Date(Date.now()+10800000).toISOString().slice(0,10);
    setField('shift-language',!offer);
    byId('shift-language').value = state.language;
    for (const id of Object.values(shiftTimes)) {
      setField(id,!offer);
      const field = byId(id);
      field.type = manual ? 'datetime-local' : 'time';
      field.value = '';
      field.setCustomValidity('');
    }
    form.querySelector('.admin-form-help').hidden = offer;
    byId('publish-shift').textContent = t(offer ? 'addShiftDate' : 'publish');
    setNotice('shift-dialog-notice','','');
    dialog.showModal();
  }

  async function claimShift(offer) {
    if (state.shiftClaiming || state.shiftPublishing || byId('shift-dialog').open) return;
    state.shiftClaiming = true;
    setNotice('shift-notice', '', '');
    const actor = state.identifier;
    try {
      const result = await post(payload('admin-shifts-claim', { offerId: offer.id }));
      if (state.identifier === actor && !byId('shifts').hidden) showShiftForm('claim',result);
    } catch (error) {
      setNotice('shift-notice',error.message,'error');
    } finally { state.shiftClaiming = false; }
  }

  async function publishShiftForm() {
    const form = byId('shift-form');
    const mode = form.dataset.mode;
    const offer = mode === 'offer', manual = mode === 'create';
    if (state.shiftPublishing || !byId('shift-dialog').open) return;
    if ((manual || offer) ? !state.shiftProfile?.canCreate : !state.shiftReservation) throw new Error(t('requestFailed'));
    const request = { eventType:byId('shift-event-type').value };
    if (offer) {
      request.action = 'offer';
      request.date = byId('shift-offer-date').value;
    } else {
      const schedule = Object.fromEntries(Object.entries(shiftTimes).map(([name,id])=>[name,byId(id).value]));
      const stamp = time => time && Date.parse((manual ? time : state.shiftReservation.dateKey+'T'+time)+':00+03:00');
      const [start,end,from,to] = [schedule.startAt,schedule.endAt,schedule.breakStartAt,schedule.breakEndAt].map(stamp);
      if (!(end - start >= 15 * 60000)) throw new Error(t('shiftTooShort'));
      if (end-start >= 4*3600000 && !(from && to)) throw new Error(t('breakHelp'));
      if ((from || to) && !(start < from && from < to && to < end)) throw new Error(t('invalidShiftBreak'));
      request.publicationLanguage=byId('shift-language').value;
      if (manual) Object.assign(request,{ action:'create',schedule });
      else Object.assign(request,{ reservation:state.shiftReservation, startTime:schedule.startAt,endTime:schedule.endAt,
        breakStartTime:schedule.breakStartAt,breakEndTime:schedule.breakEndAt });
    }
    const actor=state.identifier;
    const controls=[...form.elements].filter(el=>!el.disabled);
    state.shiftPublishing=true;
    controls.forEach(el=>{el.disabled=true;});
    setNotice('shift-dialog-notice',t('shiftSaving'),'');
    try {
      const result = await post(payload('admin-shifts-publish',request));
      if (actor !== state.identifier) return;
      state.shiftReservation=null;
      byId('shift-dialog').close();
      await loadShifts(offer ? 0 : state.shiftPage);
      if (actor !== state.identifier) return;
      const text = offer ? t('offerAdded').replace('{date}',request.date.split('-').reverse().join('.'))
        : t(result.existing ? 'shiftAlreadyPublished' : 'shiftPublished').replace('{code}',result.code);
      setNotice('shift-notice',text,'success');
      if (/^https:\/\/discord\.com\/channels\/\d+\/\d+$/.test(result.threadUrl || '')) {
        const link=document.createElement('a');
        link.href=result.threadUrl;
        link.target='_blank';
        link.rel='noopener noreferrer';
        link.textContent=t('openShift');
        byId('shift-notice').append(' ',link);
      }
    } catch (error) {
      if (actor === state.identifier) setNotice('shift-dialog-notice',error.message,'error');
    } finally {
      state.shiftPublishing=false;
      controls.forEach(el=>{el.disabled=false;});
    }
  }

  function orderedVehicleSections(sections) {
    const sorted = [...sections].sort((left, right) => Number(left.sortOrder) - Number(right.sortOrder));
    const ids = new Set(sorted.map(section => section.id));
    const children = new Map();
    sorted.forEach(section => {
      const parentId = ids.has(section.parentId) ? section.parentId : '';
      if (!children.has(parentId)) children.set(parentId, []);
      children.get(parentId).push(section);
    });
    const result = [];
    const visited = new Set();
    const visit = (section, depth) => {
      if (visited.has(section.id)) return;
      visited.add(section.id);
      result.push({ section, depth });
      (children.get(section.id) || []).forEach(child => visit(child, depth + 1));
    };
    (children.get('') || []).forEach(section => visit(section, 0));
    sorted.forEach(section => visit(section, 0));
    return result;
  }

  function vehicleSectionLabel(section) {
    return state.language === 'ru' ? section.nameRu : section.nameEn;
  }

  function vehicleSectionPath(section, sectionsById) {
    const names = [];
    const visited = new Set();
    let current = section;
    while (current && !visited.has(current.id)) {
      visited.add(current.id);
      names.unshift(vehicleSectionLabel(current));
      current = sectionsById.get(current.parentId);
    }
    return names.join(' / ');
  }

  function vehicleSectionFilterIds(sectionId, sections) {
    if (!sectionId) return null;
    const result = new Set([sectionId]);
    let changed = true;
    while (changed) {
      changed = false;
      sections.forEach(section => {
        if (result.has(section.parentId) && !result.has(section.id)) {
          result.add(section.id);
          changed = true;
        }
      });
    }
    return result;
  }

  function renderVehicles() {
    const sectionList = byId('vehicle-sections');
    const vehicleList = byId('vehicle-list');
    const sectionSelect = byId('vehicle-section');
    const sectionFilter = byId('vehicle-section-filter');
    const vehicleCount = byId('vehicle-count');
    if (!sectionList || !vehicleList || !sectionSelect || !sectionFilter) return;
    sectionList.replaceChildren();
    vehicleList.replaceChildren();
    sectionSelect.replaceChildren();
    sectionFilter.replaceChildren();
    const sections = [...state.vehicleDatabase.sections];
    const orderedSections = orderedVehicleSections(sections);
    const childParentIds = new Set(sections.map(section => section.parentId).filter(Boolean));
    const vehicleIds = new Set(getVehicleIds());
    for (const id of state.selectedVehicleIds) {
      if (!vehicleIds.has(id)) state.selectedVehicleIds.delete(id);
    }
    const bulkStatus = byId('vehicle-bulk-status');
    populateVehicleSelect(bulkStatus, vehicleStatusValues(), bulkStatus.value, t('selectStatus'), vehicleStatusLabel);
    updateVehicleBulkControls();
    if (state.vehicleSectionFilter && !sections.some(section => section.id === state.vehicleSectionFilter)) {
      state.vehicleSectionFilter = '';
    }
    const allSections = document.createElement('option');
    allSections.value = '';
    allSections.textContent = t('allSections');
    sectionFilter.append(allSections);
    orderedSections.forEach(({ section, depth }) => {
      const row = document.createElement('div');
      row.className = 'admin-section-row';
      row.style.setProperty('--section-depth', String(Math.min(depth, 12)));
      row.classList.toggle('is-child', depth > 0);
      row.classList.toggle('is-category', childParentIds.has(section.id));
      row.classList.toggle('is-active', state.vehicleSectionFilter === section.id);
      const label = button(
        vehicleSectionLabel(section),
        'admin-section-name',
        () => {
          state.vehicleSectionFilter = section.id;
          renderVehicles();
        }
      );
      row.append(
        label,
        button('✎', 'admin-icon-button', () => openSection(section)),
        button('×', 'admin-icon-button', () => deleteSection(section))
      );
      sectionList.append(row);
      const optionElement = document.createElement('option');
      optionElement.value = section.id;
      optionElement.textContent = `${depth ? '— '.repeat(depth) : ''}${label.textContent}`;
      optionElement.disabled = childParentIds.has(section.id);
      sectionSelect.append(optionElement);
      const filterOption = optionElement.cloneNode(true);
      filterOption.disabled = false;
      sectionFilter.append(filterOption);
    });
    sectionFilter.value = state.vehicleSectionFilter;
    if (!sections.length && !state.vehicleDatabase.vehicles.length) {
      const empty = document.createElement('div');
      empty.className = 'admin-empty';
      empty.textContent = t('noVehicleData');
      vehicleList.append(empty);
      if (vehicleCount) vehicleCount.textContent = '';
      return;
    }
    const visibleSectionIds = vehicleSectionFilterIds(state.vehicleSectionFilter, sections);
    const sectionOrder = new Map(orderedSections.map(({ section }, index) => [section.id, index]));
    const vehicles = [...state.vehicleDatabase.vehicles]
      .filter(vehicle => !visibleSectionIds || visibleSectionIds.has(vehicle.sectionId))
      .sort((a, b) => (sectionOrder.get(a.sectionId) ?? 9999) - (sectionOrder.get(b.sectionId) ?? 9999) || a.sortOrder - b.sortOrder);
    if (vehicleCount) {
      vehicleCount.textContent = t('vehicleCount')
        .replace('{shown}', String(vehicles.length))
        .replace('{total}', String(state.vehicleDatabase.vehicles.length));
    }
    if (!vehicles.length) {
      const empty = document.createElement('div');
      empty.className = 'admin-empty';
      empty.textContent = t('noVehiclesInSection');
      vehicleList.append(empty);
      return;
    }
    const sectionsById = new Map(sections.map(section => [section.id, section]));
    const sectionMap = new Map(sections.map(section => {
      return [section.id, vehicleSectionPath(section, sectionsById)];
    }));
    vehicles.forEach(vehicle => {
      const row = document.createElement('article');
      row.className = 'admin-vehicle-row';
      const head = document.createElement('div');
      head.className = 'admin-item-head';
      const info = document.createElement('div');
      const title = document.createElement('h3');
      title.className = 'admin-item-title';
      title.textContent = `${vehicle.boardNumber} · ${vehicle.model}`;
      const meta = document.createElement('p');
      meta.className = 'admin-item-meta';
      meta.textContent = `${sectionMap.get(vehicle.sectionId) || vehicle.sectionId} · ${vehicleStatusLabel(vehicle.status)}`;
      info.append(title, meta);
      const identity = document.createElement('div');
      identity.className = 'admin-vehicle-identity';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'admin-vehicle-checkbox';
      checkbox.value = vehicle.id;
      checkbox.checked = state.selectedVehicleIds.has(vehicle.id);
      checkbox.disabled = state.savingVehicles;
      checkbox.setAttribute('aria-label', t('bulkSelectVehicle').replace('{number}', vehicle.boardNumber));
      checkbox.addEventListener('change', () => {
        if (checkbox.checked) state.selectedVehicleIds.add(vehicle.id);
        else state.selectedVehicleIds.delete(vehicle.id);
        updateVehicleBulkControls();
      });
      identity.append(checkbox, info);
      const actions = document.createElement('div');
      actions.className = 'admin-item-actions';
      actions.append(
        button(t('edit'), 'admin-secondary-button', () => openVehicle(vehicle)),
        button(t('delete'), 'admin-danger-button', () => deleteVehicle(vehicle))
      );
      head.append(identity, actions);
      row.append(head);
      vehicleList.append(row);
    });
  }

  function getVehicleIds() {
    return state.vehicleDatabase.vehicles.map(vehicle => vehicle.id);
  }

  function vehiclePickerOption(value, name, count, depth = 0) {
    const option = document.createElement('label');
    option.className = 'admin-vehicle-picker-option';
    option.style.setProperty('--section-depth', String(Math.min(depth, 4)));
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = value;
    const label = document.createElement('span');
    label.textContent = name;
    const badge = document.createElement('span');
    badge.className = 'admin-vehicle-picker-option-count';
    badge.textContent = count;
    badge.setAttribute('aria-hidden', 'true');
    option.append(checkbox, label, badge);
    return option;
  }

  function openVehiclePicker() {
    const { sections, vehicles } = state.vehicleDatabase;
    const categoryOptions = orderedVehicleSections(sections).map(({ section, depth }) => {
      const sectionIds = vehicleSectionFilterIds(section.id, sections);
      const count = vehicles.filter(vehicle => sectionIds.has(vehicle.sectionId)).length;
      const name = vehicleSectionLabel(section) || section.nameRu || section.id;
      const option = vehiclePickerOption(section.id, name, count, depth);
      option.querySelector('input').checked = section.id === state.vehicleSectionFilter;
      return option;
    });
    const modelNames = [...new Set(vehicles.map(vehicle => vehicle.model || ''))]
      .sort((left, right) => left.localeCompare(right, state.language, { numeric: true }));
    byId('vehicle-picker-sections').replaceChildren(...categoryOptions);
    byId('vehicle-picker-models').replaceChildren(...modelNames.map(name => vehiclePickerOption(name, name || t('bulkNoModel'), 0)));
    byId('vehicle-picker-clear').hidden = !state.selectedVehicleIds.size;
    updateVehiclePicker();
    byId('vehicle-picker').showModal();
  }

  function updateVehiclePicker() {
    const { sections, vehicles } = state.vehicleDatabase;
    const chosenCategories = byId('vehicle-picker-sections').querySelectorAll('input:checked');
    const sectionIds = new Set();
    chosenCategories.forEach(input => {
      vehicleSectionFilterIds(input.value, sections).forEach(id => sectionIds.add(id));
    });
    const modelOptions = byId('vehicle-picker-models');
    const chosenModels = new Set(Array.from(modelOptions.querySelectorAll('input:checked'), input => input.value));
    const modelCounts = new Map();
    const matches = [];
    for (const vehicle of vehicles) {
      if (sectionIds.size && !sectionIds.has(vehicle.sectionId)) continue;
      const model = vehicle.model || '';
      modelCounts.set(model, (modelCounts.get(model) || 0) + 1);
      if (!chosenModels.size || chosenModels.has(model)) matches.push(vehicle.id);
    }

    for (const option of modelOptions.children) {
      const input = option.querySelector('input');
      const count = modelCounts.get(input.value) || 0;
      option.hidden = !count && !input.checked;
      option.lastElementChild.textContent = count;
    }
    byId('vehicle-picker-no-models').hidden = Boolean(modelCounts.size || chosenModels.size);
    byId('vehicle-picker-count').textContent = t('bulkMatchingCount')
      .replace('{selected}', matches.length).replace('{total}', vehicles.length);
    byId('vehicle-picker-confirm').disabled = matches.length === 0;
    return matches;
  }

  function applyVehicleSelection(ids) {
    state.selectedVehicleIds = new Set(ids);
    byId('vehicle-picker').close();
    updateVehicleBulkControls();
  }

  function updateVehicleBulkControls() {
    const total = state.vehicleDatabase.vehicles.length;
    const selected = state.selectedVehicleIds.size;
    const pending = state.savingVehicles;
    const status = byId('vehicle-bulk-status');
    byId('vehicle-bulk-form').hidden = total === 0;
    byId('vehicle-bulk-select').disabled = pending;
    status.disabled = pending;
    byId('vehicle-bulk-apply').disabled = pending || !selected || !status.value;
    byId('vehicle-bulk-count').textContent = t('bulkCount').replace('{selected}', selected).replace('{total}', total);
    byId('vehicle-list').querySelectorAll('.admin-vehicle-checkbox').forEach(checkbox => {
      checkbox.checked = state.selectedVehicleIds.has(checkbox.value);
      checkbox.disabled = pending;
    });
  }

  async function saveSelectedVehicleStatuses() {
    const status = byId('vehicle-bulk-status').value;
    const vehicleIds = [...state.selectedVehicleIds];
    if (state.savingVehicles || !vehicleIds.length || !vehicleStatusValues().includes(status)) return;
    if (!confirm(t('bulkConfirm').replace('{count}', vehicleIds.length).replace('{status}', vehicleStatusLabel(status)))) return;
    setNotice('vehicle-notice', '', '');
    try {
      await saveVehicleOperation({ action: 'bulkVehicleStatus', vehicleIds, status });
      state.selectedVehicleIds.clear();
      byId('vehicle-bulk-status').value = '';
      updateVehicleBulkControls();
    } catch (error) {
      const message = /Unknown vehicle database operation/i.test(error.message) ? t('vehicleBulkNeedsDeployment') : error.message;
      setNotice('vehicle-notice', message, 'error');
    }
  }

  async function loadVehicles(checkAccess = false) {
    try {
      const result = await post(payload('vehicle-admin-load'));
      if (!Array.isArray(result.database?.vehicles) || !Array.isArray(result.database?.sections)) throw new Error(t('requestFailed'));
      state.vehicleDatabase = result.database;
      setNotice('vehicle-notice', '', '');
    } catch (error) {
      state.vehicleDatabase = { sections: [], vehicles: [] };
      setNotice('vehicle-notice', error.message, 'error');
      if (checkAccess) throw error;
    }
    renderVehicles();
  }

  async function saveVehicleOperation(operation, successMessage = t('vehicleSaved')) {
    if (state.savingVehicles) throw new Error(t('vehicleSavePending'));
    state.savingVehicles = true;
    updateVehicleBulkControls();
    try {
      const result = await post(payload('vehicle-admin-save', { operation, revision: state.vehicleDatabase.revision }));
      state.vehicleDatabase = result.database;
      renderVehicles();
      setNotice('vehicle-notice', successMessage, 'success');
    } finally {
      state.savingVehicles = false;
      updateVehicleBulkControls();
    }
  }

  function openSection(section = null) {
    const parentSelect = byId('section-parent');
    parentSelect.replaceChildren();
    const emptyParent = document.createElement('option');
    emptyParent.value = '';
    emptyParent.textContent = t('rootCategory');
    parentSelect.append(emptyParent);
    const sections = state.vehicleDatabase.sections;
    const excludedParentIds = section ? vehicleSectionFilterIds(section.id, sections) : new Set();
    orderedVehicleSections(sections)
      .filter(({ section: entry }) => !excludedParentIds.has(entry.id))
      .forEach(({ section: entry, depth }) => {
        const option = document.createElement('option');
        option.value = entry.id;
        const visibleDepth = Math.min(depth, 10);
        option.textContent = `${'— '.repeat(visibleDepth)}${depth > visibleDepth ? '… ' : ''}${vehicleSectionLabel(entry)}`;
        option.disabled = state.vehicleDatabase.vehicles.some(vehicle => vehicle.sectionId === entry.id);
        parentSelect.append(option);
      });
    byId('section-id').value = section?.id || '';
    byId('section-id').readOnly = Boolean(section);
    byId('section-name-ru').value = section?.nameRu || '';
    byId('section-name-en').value = section?.nameEn || '';
    byId('section-order').value = section?.sortOrder ?? state.vehicleDatabase.sections.length;
    parentSelect.value = section?.parentId || '';
    parentSelect.disabled = false;
    byId('section-dialog').showModal();
  }

  async function saveSection() {
    await saveVehicleOperation({
      action: 'upsertSection',
      section: {
        id: byId('section-id').value.trim(),
        nameRu: byId('section-name-ru').value.trim(),
        nameEn: byId('section-name-en').value.trim(),
        sortOrder: Number(byId('section-order').value) || 0,
        parentId: byId('section-parent').value
      }
    });
    byId('section-dialog').close();
  }

  async function deleteSection(section) {
    if (!confirm(t('deleteConfirm'))) return;
    await saveVehicleOperation({ action: 'deleteSection', sectionId: section.id });
  }

  const vehicleFieldIds = {
    id: 'vehicle-id', sectionId: 'vehicle-section', sortOrder: 'vehicle-order', boardNumber: 'vehicle-board',
    model: 'vehicle-model', status: 'vehicle-status', factoryNumber: 'vehicle-factory', built: 'vehicle-built',
    arrived: 'vehicle-arrived', assignmentRu: 'vehicle-assignment-ru', assignmentEn: 'vehicle-assignment-en',
    livery: 'vehicle-livery', drivers: 'vehicle-drivers', informationRu: 'vehicle-info-ru',
    informationEn: 'vehicle-info-en', code: 'vehicle-code'
  };

  function normalizedVehicleValue(value) {
    return String(value || '').trim().toLocaleLowerCase('ru-RU').replace(/\s+/g, ' ');
  }

  function meaningfulFactoryNumber(value) {
    const normalized = normalizedVehicleValue(value);
    return normalized && !['-', '—', 'утерян', 'unknown', 'none', 'отсутствует'].includes(normalized)
      ? normalized
      : '';
  }

  function uniqueVehicleValues(key, extra = []) {
    return [...new Set([
      ...state.vehicleDatabase.vehicles.map(vehicle => String(vehicle[key] || '').trim()),
      ...extra.map(value => String(value || '').trim())
    ].filter(Boolean))].sort((left, right) => left.localeCompare(right, state.language === 'ru' ? 'ru' : 'en'));
  }

  function populateVehicleSelect(select, values, selected, placeholder, formatLabel = value => value) {
    select.replaceChildren();
    const empty = document.createElement('option');
    empty.value = '';
    empty.textContent = placeholder;
    empty.disabled = select.required;
    select.append(empty);
    values.forEach(value => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = formatLabel(value);
      select.append(option);
    });
    select.value = selected || '';
  }

  function vehicleStatusValues() {
    const statuses = state.vehicleDatabase.statuses;
    return Array.isArray(statuses) ? statuses.map(status => status.id) : vehicleStatuses;
  }

  function vehicleStatusLabel(value) {
    const status = state.vehicleDatabase.statuses?.find(entry => entry.id === value);
    if (status) return (state.language === 'en' && status.nameEn) || status.nameRu || value;
    return state.language === 'en' ? vehicleStatusCopy[value] || value : value;
  }

  function updateVehicleStatusPreview() {
    const preview = byId('vehicle-status-preview');
    const nameRu = byId('vehicle-status-name-ru').value.trim();
    const nameEn = byId('vehicle-status-name-en').value.trim();
    preview.textContent = (state.language === 'en' && nameEn) || nameRu || t('vehicleStatusPreview');
    preview.style.setProperty('--vehicle-status-preview-color', byId('vehicle-status-color').value);
  }

  function selectVehicleStatusEntry() {
    const id = byId('vehicle-status-entry').value;
    const status = state.vehicleDatabase.statuses?.find(entry => entry.id === id);
    byId('vehicle-status-name-ru').value = status?.nameRu || '';
    byId('vehicle-status-name-en').value = status?.nameEn || '';
    byId('vehicle-status-color').value = status?.color || '#6c757d';
    const assigned = state.vehicleDatabase.vehicles.filter(vehicle => vehicle.status === id).length;
    const remove = byId('vehicle-status-remove');
    remove.hidden = !status;
    remove.open = false;
    byId('vehicle-status-use-count').textContent = t('vehicleStatusUseCount').replace('{count}', assigned);
    byId('vehicle-status-replacement-field').hidden = !assigned;
    const replacement = byId('vehicle-status-replacement');
    replacement.required = false;
    populateVehicleSelect(replacement, vehicleStatusValues().filter(value => value !== id), '', t('selectStatus'), vehicleStatusLabel);
    byId('vehicle-status-delete').disabled = Boolean(assigned);
    setNotice('vehicle-status-notice', '', '');
    updateVehicleStatusPreview();
  }

  function renderVehicleStatusDialog(id = '') {
    populateVehicleSelect(byId('vehicle-status-entry'), vehicleStatusValues(), id, t('createVehicleStatus'), vehicleStatusLabel);
    selectVehicleStatusEntry();
  }

  function openVehicleStatusDialog() {
    if (!Array.isArray(state.vehicleDatabase.statuses)) {
      setNotice('vehicle-notice', t('vehicleStatusNeedsDeployment'), 'error');
      return;
    }
    renderVehicleStatusDialog();
    byId('vehicle-status-dialog').showModal();
  }

  async function submitVehicleStatus(remove = false) {
    const id = byId('vehicle-status-entry').value;
    const nameRu = byId('vehicle-status-name-ru').value.trim();
    const replacement = byId('vehicle-status-replacement').value;
    if (remove) {
      const count = state.vehicleDatabase.vehicles.filter(vehicle => vehicle.status === id).length;
      if (!id || (count && !replacement)) return;
      const message = t(count ? 'confirmReplaceVehicleStatus' : 'confirmDeleteVehicleStatus')
        .replace('{status}', vehicleStatusLabel(id)).replace('{replacement}', vehicleStatusLabel(replacement)).replace('{count}', count);
      if (!confirm(message)) return;
    }
    const operation = remove ? { action: 'deleteVehicleStatus', statusId: id, replacementStatusId: replacement } : {
      action: 'upsertVehicleStatus',
      status: { id, nameRu, nameEn: byId('vehicle-status-name-en').value, color: byId('vehicle-status-color').value }
    };
    const form = byId('vehicle-status-form');
    const controls = [...form.querySelectorAll('input, select, button')].map(control => [control, control.disabled]);
    controls.forEach(([control]) => { control.disabled = true; });
    setNotice('vehicle-status-notice', '', '');
    let saved = false;
    try {
      await saveVehicleOperation(operation);
      saved = true;
    } catch (error) {
      setNotice('vehicle-status-notice', error.message, 'error');
    } finally {
      controls.forEach(([control, disabled]) => { control.disabled = disabled; });
    }
    if (saved) {
      renderVehicleStatusDialog(remove ? '' : id || nameRu.replace(/\s+/g, ' '));
      setNotice('vehicle-status-notice', t('vehicleSaved'), 'success');
    }
  }

  function populateVehicleChoices(vehicle = null) {
    const catalogModels = window.TrpVehicleCatalog?.getModels?.() || [];
    populateVehicleSelect(
      byId('vehicle-model'),
      uniqueVehicleValues('model', [...catalogModels, ...(vehicle?.model ? [vehicle.model] : [])]),
      vehicle?.model || '',
      t('selectModel')
    );
    populateVehicleSelect(
      byId('vehicle-status'),
      uniqueVehicleValues('status', vehicleStatusValues()),
      vehicle?.status || '',
      t('selectStatus'),
      vehicleStatusLabel
    );
    populateLiveryChoices(vehicle?.livery || '', true);
  }

  function populateLiveryChoices(selected = '', preserveLegacy = false) {
    const select = byId('vehicle-livery');
    const model = byId('vehicle-model').value;
    const catalog = window.TrpVehicleCatalog;
    const values = catalog?.getLiveries ? catalog.getLiveries(model) : [];
    if (preserveLegacy && selected && selected !== '-' && !values.includes(selected)) values.push(selected);
    populateVehicleSelect(
      select,
      [...new Set(values)],
      selected === '-' ? '' : selected,
      values.length ? t('selectLivery') : t('liveriesUnavailable')
    );
    select.disabled = !values.length;
  }

  function photoField(key, label, value = '', type = 'text') {
    const field = document.createElement('label');
    field.className = 'admin-field';
    const caption = document.createElement('span');
    caption.dataset.copy = label;
    caption.textContent = t(label);
    const input = document.createElement('input');
    input.type = type;
    input.value = value || '';
    input.dataset.photoKey = key;
    input.autocomplete = 'off';
    field.append(caption, input);
    return field;
  }

  function updatePhotoPreview(card) {
    const input = card.querySelector('[data-photo-key="img"]');
    const preview = card.querySelector('.admin-photo-preview');
    const placeholder = card.querySelector('.admin-photo-placeholder');
    const value = input.value.trim();
    preview.querySelector('img')?.remove();
    function showStatus(key) {
      placeholder.dataset.copy = key;
      placeholder.textContent = t(key);
      placeholder.hidden = false;
    }
    if (!value) return showStatus('imageUrl');
    let url;
    try {
      url = new URL(value, new URL('../other/vehicle_list/', location.href));
    } catch {
      return showStatus('invalidPhotoUrl');
    }
    if (!/^https?:$/.test(url.protocol)) return showStatus('invalidPhotoUrl');
    showStatus('photoLoading');
    const image = new Image();
    image.alt = preview.getAttribute('aria-label');
    image.referrerPolicy = 'no-referrer';
    image.decoding = 'async';
    image.hidden = true;
    image.onload = () => {
      if (image.parentNode !== preview) return;
      image.hidden = false;
      placeholder.hidden = true;
    };
    image.onerror = () => {
      if (image.parentNode !== preview) return;
      const id = url.searchParams.get('id');
      if (url.hostname === 'drive.google.com' && url.pathname === '/thumbnail' && /^[\w-]+$/.test(id || '')) {
        url = new URL('https://lh3.googleusercontent.com/d/' + id + '=w800');
        image.src = url.href;
        return;
      }
      showStatus('photoUnavailable');
    };
    preview.append(image);
    image.src = url.href;
  }

  function photoCard(photo = {}, index = 0) {
    const card = document.createElement('article');
    card.className = 'admin-photo-card';
    const preview = document.createElement('div');
    preview.className = 'admin-photo-preview';
    preview.setAttribute('aria-label', `${t('photo')} ${index + 1}`);
    const placeholder = document.createElement('span');
    placeholder.className = 'admin-photo-placeholder';
    preview.append(placeholder);

    const fields = document.createElement('div');
    fields.className = 'admin-photo-fields';
    const imageField = photoField('img', 'imageUrl', photo.img, 'text');
    const authorField = photoField('authorUrl', 'authorUrl', photo.authorUrl, 'url');
    imageField.classList.add('admin-field-wide');
    authorField.classList.add('admin-field-wide');
    fields.append(
      imageField,
      photoField('depot_ru', 'depotRu', photo.depot_ru),
      photoField('depot_en', 'depotEn', photo.depot_en),
      photoField('date', 'photoDate', photo.date),
      photoField('author', 'photoAuthor', photo.author),
      authorField,
      photoField('event_ru', 'photoEventRu', photo.event_ru || photo.event),
      photoField('event_en', 'photoEventEn', photo.event_en)
    );

    const remove = button(t('removePhoto'), 'admin-danger-button admin-photo-remove', () => {
      card.remove();
      refreshPhotoEditorState();
    });
    remove.dataset.copy = 'removePhoto';
    card.append(preview, remove, fields);
    card.querySelector('[data-photo-key="img"]').addEventListener('input', () => updatePhotoPreview(card));
    updatePhotoPreview(card);
    return card;
  }

  function refreshPhotoEditorState() {
    const list = byId('vehicle-photos-list');
    if (!list) return;
    list.querySelector('.admin-photo-empty')?.remove();
    const cards = [...list.querySelectorAll('.admin-photo-card')];
    cards.forEach((card, index) => {
      const preview = card.querySelector('.admin-photo-preview');
      const label = `${t('photo')} ${index + 1}`;
      preview.setAttribute('aria-label', label);
      const image = preview.querySelector('img');
      if (image) image.alt = label;
    });
    if (!cards.length) {
      const empty = document.createElement('p');
      empty.className = 'admin-photo-empty';
      empty.dataset.copy = 'noPhotos';
      empty.textContent = t('noPhotos');
      list.append(empty);
    }
  }

  function addPhoto(photo = {}) {
    const list = byId('vehicle-photos-list');
    if (!list) return;
    list.querySelector('.admin-photo-empty')?.remove();
    list.append(photoCard(photo, list.querySelectorAll('.admin-photo-card').length));
    refreshPhotoEditorState();
  }

  function renderPhotoEditor(photos = []) {
    const list = byId('vehicle-photos-list');
    if (!list) return;
    list.replaceChildren();
    photos.forEach(photo => addPhoto(photo));
    refreshPhotoEditorState();
  }

  function collectVehiclePhotos() {
    return [...byId('vehicle-photos-list').querySelectorAll('.admin-photo-card')].map(card => {
      const photo = {};
      card.querySelectorAll('[data-photo-key]').forEach(input => { photo[input.dataset.photoKey] = input.value.trim(); });
      if (!photo.img) throw new Error(t('invalidPhotoUrl'));
      let resolved;
      try { resolved = new URL(photo.img, new URL('../other/vehicle_list/', location.href)); } catch (error) { throw new Error(t('invalidPhotoUrl')); }
      if (!/^https?:$/.test(resolved.protocol)) throw new Error(t('invalidPhotoUrl'));
      if (photo.authorUrl) {
        try {
          const authorUrl = new URL(photo.authorUrl, location.href);
          if (!/^https?:$/.test(authorUrl.protocol)) throw new Error('Invalid protocol');
        } catch (error) { throw new Error(t('invalidPhotoUrl')); }
      }
      return photo;
    });
  }

  function openVehicle(vehicle = null) {
    const title = byId('vehicle-dialog-title');
    title.dataset.copy = vehicle ? 'editVehicleRecord' : 'addVehicleRecord';
    title.textContent = t(title.dataset.copy);
    populateVehicleChoices(vehicle);
    Object.entries(vehicleFieldIds).forEach(([key, id]) => {
      byId(id).value = vehicle?.[key] ?? (key === 'sortOrder' ? state.vehicleDatabase.vehicles.length : '');
    });
    if (!vehicle && state.vehicleSectionFilter
        && !state.vehicleDatabase.sections.some(section => section.parentId === state.vehicleSectionFilter)) {
      byId('vehicle-section').value = state.vehicleSectionFilter;
    }
    renderPhotoEditor(vehicle?.photos || []);
    setNotice('vehicle-dialog-notice', '', '');
    byId('vehicle-dialog').showModal();
  }

  async function saveVehicle() {
    const saveButton = byId('save-vehicle');
    saveButton.disabled = true;
    setNotice('vehicle-dialog-notice', t('loading'), '');
    try {
      const vehicle = {};
      Object.entries(vehicleFieldIds).forEach(([key, id]) => {
        vehicle[key] = key === 'sortOrder' ? Number(byId(id).value) || 0 : byId(id).value.trim();
      });
      vehicle.id = vehicle.id || vehicle.boardNumber;
      const duplicateBoard = state.vehicleDatabase.vehicles.some(entry => (
        entry.id !== vehicle.id
        && normalizedVehicleValue(entry.boardNumber) === normalizedVehicleValue(vehicle.boardNumber)
      ));
      if (duplicateBoard) throw new Error(t('duplicateBoard'));
      const factoryNumber = meaningfulFactoryNumber(vehicle.factoryNumber);
      const previous = state.vehicleDatabase.vehicles.find(entry => entry.id === vehicle.id);
      const duplicateFactory = factoryNumber && factoryNumber !== meaningfulFactoryNumber(previous?.factoryNumber) && state.vehicleDatabase.vehicles.some(entry => (
        entry.id !== vehicle.id && meaningfulFactoryNumber(entry.factoryNumber) === factoryNumber
      ));
      if (duplicateFactory) throw new Error(t('duplicateFactory'));
      vehicle.photos = collectVehiclePhotos();
      await saveVehicleOperation({ action: 'upsertVehicle', vehicle });
      byId('vehicle-dialog').close();
    } finally {
      saveButton.disabled = false;
    }
  }

  async function deleteVehicle(vehicle) {
    if (!confirm(t('deleteConfirm'))) return;
    await saveVehicleOperation({ action: 'deleteVehicle', vehicleId: vehicle.id, boardNumber: vehicle.boardNumber });
  }

  async function importCurrentVehicleList() {
    if (!confirm(t('importConfirm'))) return;
    const url = new URL('../other/vehicle_list/', location.href);
    const html = await fetch(url).then(response => response.text());
    const parsed = new DOMParser().parseFromString(html, 'text/html');
    const blocks = [...parsed.querySelectorAll('.tables-section .table-block')];
    const sections = [];
    const vehicles = [];
    blocks.forEach((block, blockIndex) => {
      const id = `section_${blockIndex + 1}`;
      const name = block.querySelector('h2')?.textContent.trim() || id;
      sections.push({ id, nameRu: name, nameEn: name, sortOrder: blockIndex });
      [...block.querySelectorAll('tbody tr')].forEach((row, rowIndex) => {
        const cells = [...row.cells].map(cell => cell.textContent.trim());
        if (cells.length < 4) return;
        const boardNumber = row.querySelector('.tbus-link')?.dataset.id || cells[1];
        vehicles.push({
          id: boardNumber,
          sectionId: id,
          sortOrder: rowIndex,
          boardNumber,
          model: cells[2] || '—',
          status: cells[3] || '—',
          factoryNumber: cells[4] || '',
          livery: cells[5] || '',
          informationRu: cells[6] || '',
          informationEn: '',
          built: '', arrived: '', assignmentRu: '', assignmentEn: '', drivers: '', code: '', photos: []
        });
      });
    });
    await saveVehicleOperation({ action: 'replaceDatabase', sections, vehicles }, t('importDone'));
  }

  async function login() {
    if (byId('admin-login').disabled) return;
    const identifier = window.TrpAccount.credential();
    const workspace = byId('admin-workspace');
    const tabs = [...document.querySelectorAll('.admin-tab')];
    const requested = location.hash.slice(1);
    workspace.hidden = true;
    byId('admin-auth').hidden = false;
    tabs.forEach(tab => { tab.hidden = true; });
    document.querySelectorAll('.admin-panel').forEach(panel => { panel.hidden = true; });
    window.TrpNewsEditor?.reset();
    window.TrpDtu?.reset();
    state.openResignation = null;
    window.TrpStaff?.reset();
    window.TrpAlts?.reset();
    window.TrpBot?.reset();
    state.applications = [];
    byId('application-list').replaceChildren();
    state.vehicleSectionFilter = '';
    state.selectedVehicleIds.clear();
    state.shiftReservation = null;
    state.shiftProfile = null;
    state.shiftOffers = [];
    state.rpSessions = [];
    if (!identifier) {
      return setNotice('admin-notice', t('invalidId'), 'error');
    }
    state.identifier = identifier;
    setNotice('admin-notice', t('checking'), '');
    byId('admin-login').disabled = true;
    const checks = {
      applications: refreshApplications,
      news: () => window.TrpNewsEditor.authorize(identifier),
      shifts: () => loadShifts(0, true),
      dtu: () => window.TrpDtu.open(byId('dtu'), data => post(payload('admin-dtu', data)), state.language),
      alts: () => window.TrpAlts.open(byId('alts'), data => post(payload('admin-alts', data)), state.language),
      'bot-settings': () => window.TrpBot.open(byId('bot-settings'), data => post(payload('admin-bot', data)), state.language),
      staff: () => window.TrpStaff.open(byId('staff'), data => post(payload('admin-staff', data)), state.language),
      'server-status': () => loadStatusProfile(true),
      announcements: () => window.TrpAdminAnnouncements.authorize(identifier, state.language),
      vehicles: () => loadVehicles(true)
    };
    // The verified account supplies the navigation. Each panel still has its own
    // server-side check, but opening one panel need not fetch the other five.
    const loads = new Map();
    let selected;
    async function selectTab(tab) {
      if (tab.hidden || workspace.hidden || (selected === tab && loads.has(tab.dataset.tab))) return;
      const section = tab.dataset.tab;
      selected = tab;
      for (const item of tabs) {
        item.classList.toggle('is-active', item === tab);
        item.setAttribute('aria-selected', String(item === tab));
      }
      document.querySelectorAll('.admin-panel').forEach(panel => {
        panel.hidden = true;
        panel.classList.remove('is-active');
      });
      history.replaceState(null, '', '#' + section);
      if (!loads.has(section)) {
        tab.setAttribute('aria-busy', 'true');
        loads.set(section, Promise.resolve().then(checks[section]));
      }
      setNotice('admin-notice', t('checking'), '');
      try {
        await loads.get(section);
        if (selected !== tab) return;
        const panel = byId(section);
        panel.hidden = false;
        panel.classList.add('is-active');
        setNotice('admin-notice', '', 'success');
      } catch (error) {
        loads.delete(section);
        const denied = ['INVALID_WORKER_IDENTIFIER','NO_ACCESS','REVIEW_DENIED','NOT_MEMBER','NOT_VERIFIED'].includes(error?.code);
        if (denied) tab.hidden = true;
        if (selected !== tab) return;
        if (denied) {
          const next = tabs.find(item => !item.hidden);
          if (next) return selectTab(next);
        }
        const key = sectionError(error?.code) || (section === 'news' ? 'failedNews' : 'failedSection');
        setNotice('admin-notice', denied ? t('denied') : t(key), 'error');
        if (!denied) {
          const retry = document.createElement('button');
          retry.type = 'button';
          retry.className = 'admin-secondary-button';
          retry.textContent = t('retrySection');
          retry.onclick = () => selectTab(tab);
          byId('admin-notice').append(' ', retry);
        }
      } finally {
        tab.removeAttribute('aria-busy');
      }
    }
    state.openResignation = async source => {
      const previous = selected;
      const target = tabs.find(tab => !tab.hidden && tab.dataset.tab === 'staff');
      if (!target || previous?.dataset.tab !== 'applications' || workspace.hidden) return false;
      await selectTab(target);
      if (selected !== target || workspace.hidden) return false;
      if (!byId('staff').hidden && window.TrpStaff.dismissal({...source,onClose:() => selectTab(previous)})) return true;
      await selectTab(previous);
      return false;
    };
    for (const tab of tabs) {
      const section = tab.dataset.section || tab.dataset.tab;
      tab.hidden = !window.TrpAccount.profile().sections.includes(section);
      tab.onclick = () => selectTab(tab);
    }
    const initial = tabs.find(tab => !tab.hidden && tab.dataset.tab === requested) || tabs.find(tab => !tab.hidden);
    byId('admin-login').disabled = false;
    if (!initial) return setNotice('admin-notice', t('denied'), 'error');
    workspace.hidden = false;
    byId('admin-auth').hidden = true;
    await selectTab(initial);
    if (tabs.some(tab => !tab.hidden)) return true;
    workspace.hidden = true;
    byId('admin-auth').hidden = false;
    state.identifier = '';
    return false;
  }

  function bind() {
    document.body.classList.toggle('dark-mode', (localStorage.getItem('theme') || 'dark') === 'dark');
    byId('refresh-applications').addEventListener('click', () => refreshApplications().catch(error => setNotice('admin-notice', error.message, 'error')));
    byId('shift-dialog').addEventListener('cancel',e=>{ if (state.shiftPublishing) e.preventDefault(); });
    byId('shift-create').addEventListener('click',()=>{ if (!state.shiftClaiming) showShiftForm('create'); });
    byId('shift-offer').addEventListener('click',()=>{ if (!state.shiftClaiming) showShiftForm('offer'); });
    byId('refresh-shifts').addEventListener('click', () => loadShifts().catch(error => setNotice('shift-notice', error.message, 'error')));
    byId('shift-page-previous').addEventListener('click', () => loadShifts(Math.max(0, state.shiftPage - 1)));
    byId('shift-page-next').addEventListener('click', () => loadShifts(Math.min(state.shiftTotalPages - 1, state.shiftPage + 1)));
    byId('shift-form').addEventListener('submit', event => {
      event.preventDefault();
      publishShiftForm().catch(error => setNotice('shift-dialog-notice', error.message, 'error'));
    });
    byId('save-server-status').addEventListener('click', () => saveStatus().catch(error => setNotice('server-status-notice', error.message, 'error')));
    byId('toggle-status-lock').addEventListener('click', () => toggleStatusLock().catch(error => setNotice('server-status-notice', error.message, 'error')));
    byId('status-lock-form').addEventListener('submit', event => {
      event.preventDefault();
      submitStatusLock().catch(error => setNotice('status-lock-notice', error.message, 'error'));
    });
    byId('new-section').addEventListener('click', () => openSection());
    byId('new-vehicle').addEventListener('click', () => openVehicle());
    byId('manage-vehicle-statuses').addEventListener('click', openVehicleStatusDialog);
    byId('vehicle-status-entry').addEventListener('change', selectVehicleStatusEntry);
    ['vehicle-status-name-ru', 'vehicle-status-name-en', 'vehicle-status-color'].forEach(id => {
      byId(id).addEventListener('input', updateVehicleStatusPreview);
    });
    byId('vehicle-status-replacement').addEventListener('change', event => {
      byId('vehicle-status-delete').disabled = !event.currentTarget.value;
    });
    byId('vehicle-status-delete').addEventListener('click', () => submitVehicleStatus(true));
    byId('vehicle-status-form').addEventListener('submit', event => {
      event.preventDefault();
      submitVehicleStatus();
    });
    byId('vehicle-section-filter').addEventListener('change', event => {
      state.vehicleSectionFilter = event.currentTarget.value;
      renderVehicles();
    });
    byId('vehicle-bulk-select').addEventListener('click', openVehiclePicker);
    byId('vehicle-picker-all').addEventListener('click', () => applyVehicleSelection(getVehicleIds()));
    byId('vehicle-picker-clear').addEventListener('click', () => applyVehicleSelection([]));
    const pickerForm = byId('vehicle-picker-form');
    pickerForm.addEventListener('change', updateVehiclePicker);
    pickerForm.addEventListener('submit', event => {
      event.preventDefault();
      const ids = updateVehiclePicker();
      if (ids.length) applyVehicleSelection(ids);
    });
    byId('vehicle-bulk-status').addEventListener('change', updateVehicleBulkControls);
    byId('vehicle-bulk-form').addEventListener('submit', event => {
      event.preventDefault();
      saveSelectedVehicleStatuses();
    });
    byId('add-vehicle-photo').addEventListener('click', () => addPhoto());
    byId('vehicle-model').addEventListener('change', () => populateLiveryChoices());
    byId('import-vehicle-list').addEventListener('click', () => importCurrentVehicleList().catch(error => setNotice('vehicle-notice', error.message, 'error')));
    byId('decision-form').addEventListener('submit', event => { event.preventDefault(); submitDecision().catch(error => setNotice('admin-notice', error.message, 'error')); });
    byId('section-form').addEventListener('submit', event => { event.preventDefault(); saveSection().catch(error => setNotice('vehicle-notice', error.message, 'error')); });
    byId('vehicle-form').addEventListener('submit', event => {
      event.preventDefault();
      saveVehicle().catch(error => {
        setNotice('vehicle-dialog-notice', error.message, 'error');
        setNotice('vehicle-notice', error.message, 'error');
      });
    });
    document.querySelectorAll('.admin-dialog [value="cancel"]').forEach(control => {
      control.addEventListener('click', () => control.closest('dialog')?.close());
    });
    bindShellControls();
    applyCopy();
    syncSiteShell();
    window.TrpInstallNavigation.bindAccount(byId('admin-login'), () => login().catch(error => setNotice('admin-notice', error.message, 'error')));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind, { once: true });
  else bind();
}());
