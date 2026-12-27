(() => {
  'use strict';
  let active;
  function reset() {
    if (!active) return;
    clearTimeout(active.timer);
    active.root.replaceChildren();
    active = null;
  }

  async function open(root, post, language) {
    reset();
    const loading = active = { root };
    const config = await post({ action: 'config' });
    if (active === loading) render(root, post, language, config);
  }

  function render(root, post, language, config, selected) {
    reset();
    const session = active = { root };
    const en = language === 'en';
    const t = (ru, english) => en ? english : ru;
    const title = value => value?.split(' | ')[Number(en)] || value || '—';
    const level = index => config.levels[index][Number(en)];
    const get = id => root.querySelector('#staff-' + id);
    const actions = [
      ['hire', config.canHire, 'Приём', 'Appointment'],
      ['promote', config.canPromote, 'Повышение', 'Promotion'],
      ['demote', config.canDemote, 'Понижение', 'Demotion'],
      ['dismiss', config.canDismiss, 'Увольнение', 'Dismissal'],
      ['rights', config.canRights, 'Выдача и снятие прав', 'Driver permissions']
    ].filter(action => action[1]);
    if (!actions.length) throw new Error(t('Нет доступа к управлению персоналом.', 'Staff access denied.'));
    const kind = selected || actions[0][0];
    const dismiss = kind === 'dismiss', rightsMode = kind === 'rights', up = kind === 'promote', transfer = up || kind === 'demote';
    const action = actions.find(item => item[0] === kind);
    const heading = rightsMode ? t('Водительские права', 'Driver permissions')
      : t(action[2] + ' сотрудника', 'Staff ' + action[3].toLowerCase());
    const publish = rightsMode ? t('Сохранить допуски', 'Save permissions')
      : transfer ? (up ? t('Повысить и опубликовать', 'Promote and publish') : t('Понизить и опубликовать', 'Demote and publish'))
      : dismiss ? t('Уволить и опубликовать', 'Dismiss and publish') : t('Оформить и опубликовать', 'Appoint and publish');
    const refresh = t('Проверить заново', 'Check again');
    const modes = actions.length > 1 ? '<div class="staff-modes" role="group" aria-label="' + t('Действие', 'Action') + '">' +
      actions.map(([key,,ru,english]) => '<button type="button" aria-pressed="' + (key === kind) + '">' +
        t(ru,english) + '</button>').join('') + '</div>' : '';
    const supportsRights = typeof config.canRights === 'boolean';
    const permissionEditor = !dismiss && !supportsRights
      ? '<p role="status">' + t('Для выдачи прав обновите файлы бота и перезапустите его.',
        'Update and restart the bot to manage driver permissions.') + '</p>'
      : !dismiss
      ? '<div class="staff-rights-editor"><strong>' + t('Водительские допуски', 'Vehicle permissions') + '</strong>' +
        '<small id="staff-rights-hint"></small>' +
        '<div id="staff-rights-picker" class="staff-rights-picker"></div>' +
        '<small>' + t('За новые допуски и класс списывается одна сумма по наибольшему тарифу. Снятие прав бесплатно.',
          'New permissions and classes are charged once at the highest applicable rate. Revoking permissions is free.') + '</small></div>' : '';
    const assignment = rightsMode ? permissionEditor : dismiss
      ? '<label class="admin-field">' + t('Основание для приказа в Discord', 'Public reason for the Discord order') +
        '<select id="staff-basis" required></select></label>' +
        '<label class="admin-field">' + t('Полная причина для УПС', 'Detailed reason for the DHSW list') +
        '<textarea id="staff-reason" rows="3" maxlength="1500" required></textarea><small>' +
        t('Видна всем читателям базы проекта. В Discord публикуется только выбранное основание.',
          'Anyone with access to the project directory can read the reason in the DHSW list. It will be omitted from Discord.') + '</small></label>' +
        '<div class="staff-block"><label><input id="staff-ban" type="checkbox">' + t('Добавить в ЧС', 'Add to project blacklist') + '</label>' +
        '<div id="staff-ban-fields" hidden><label class="admin-field">' + t('Начало · МСК','Start · Moscow time') +
        '<input type="datetime-local" id="staff-ban-start"></label>' +
        '<label id="staff-ban-until" class="admin-field">' + t('Окончание · МСК','End · Moscow time') +
        '<input type="datetime-local" id="staff-ban-end"></label>' +
        '<label><input type="checkbox" id="staff-ban-forever">' + t('Бессрочно','Permanent') + '</label>' +
        '<small>' + t('В ЧС будет видна причина из УПС. Запрет действует на приём и экзамен бота.',
          'The reason from the DHSW list will be visible. The restriction applies to hiring and bot exams.') + '</small></div></div>'
      : '<label class="admin-field">' + (transfer ? t('Новая должность','New position') : t('Должность', 'Position')) +
        '<select id="staff-position" required></select></label>' + permissionEditor;
    root.innerHTML = modes + '<div class="staff-heading"><h2>' + heading + '</h2>' +
      '<button class="staff-clear" type="button" id="staff-clear">' + t('Сбросить форму', 'Reset form') + '</button></div>' +
      '<div class="staff-grid"><form id="staff-form" autocomplete="off">' +
      '<div class="staff-card staff-fields"><div class="staff-identifiers">' +
      '<label class="admin-field">Discord ID<input id="staff-id" type="text" inputmode="numeric" required maxlength="20" placeholder="000000000000000000"></label>' +
      '<label id="staff-number-field" class="admin-field"' + (rightsMode ? ' hidden' : '') + '>' + t('№ приказа', 'Order no.') + '<input id="staff-number" type="text" inputmode="numeric" maxlength="15" placeholder="419"></label></div>' +
      assignment +
      '<div class="staff-lookup" aria-live="polite"><div id="staff-placeholder"></div>' +
      '<div id="staff-profile" hidden><img alt="" width="50" height="50"><div><strong></strong><div></div></div></div>' +
      '<dl id="staff-current" hidden></dl><details id="staff-rights" hidden><summary>' +
      t('Допуски в таблице', 'Permissions in the register') + '</summary><dl id="staff-licences"></dl></details>' +
      '<button id="staff-refresh" class="staff-clear" type="button" hidden>' + refresh + '</button></div></div>' +
      '</form><div class="staff-card staff-review"><div class="staff-caption">' +
      '<span>' + t(rightsMode ? 'Предпросмотр изменений' : 'Предпросмотр приказа', rightsMode ? 'Change preview' : 'Order preview') + '</span><span class="staff-badge">' + (rightsMode ? t('Таблица', 'Register') : 'Discord') + '</span></div>' +
      (rightsMode ? '' : '<div class="staff-order"><img alt="" src="../images/avatar-nav.webp" width="40" height="40"><div>' +
      '<strong>TRP RP Project | Orders</strong><small>' + t('Приказы', 'Orders') + ' · RU / EN</small></div></div>') +
      '<h3 id="staff-order"></h3><p id="staff-text"></p><p id="staff-ground" hidden></p><small id="staff-sign"></small>' +
      '<dl id="staff-changes" hidden></dl>' +
      '<div id="staff-fee" aria-live="polite" hidden><span></span><strong></strong></div>' +
      '<div id="staff-error" role="alert" hidden></div>' +
      '<div id="staff-confirm" hidden><p></p><button class="admin-secondary-button" type="button" id="staff-back">' +
      t('Отмена', 'Cancel') + '</button></div>' +
      (dismiss ? '<label id="staff-ack" hidden><input type="checkbox"><span></span></label>' : '') +
      '<button type="submit" form="staff-form" id="staff-submit" class="admin-primary-button" disabled>' +
      (transfer ? (up ? t('Проверить повышение','Review promotion') : t('Проверить понижение','Review demotion'))
        : dismiss ? t('Проверить увольнение', 'Review dismissal') : rightsMode ? t('Проверить допуски', 'Review permissions') : t('Проверить назначение', 'Review appointment')) + '</button></div></div>' +
      '<div class="staff-card" id="staff-result" role="status" hidden><h3></h3><p></p><a target="_blank" rel="noopener noreferrer">' +
      t('Открыть приказ в Discord ↗', 'View order in Discord ↗') + '</a></div>';

    const id = get('id'), number = get('number'), position = get('position'), submit = get('submit');
    const reason = get('reason'), basis = get('basis');
    const ban = get('ban'), start = get('ban-start'), end = get('ban-end'), permanent = get('ban-forever');
    const banInputs = dismiss ? [ban,start,end,permanent] : [];
    const moscowNow = () => new Date(Date.now()+10800000).toISOString().slice(0,16);
    const blacklist = () => ban?.checked ? {start:start.value, end:permanent.checked?'':end.value, permanent:permanent.checked} : null;
    function showBlock() {
      if (!dismiss) return;
      get('ban-fields').hidden = !ban.checked;
      get('ban-until').hidden = permanent.checked;
      if (ban.checked && !start.value) start.value = moscowNow();
      for (const control of banInputs) control.disabled = number.readOnly;
      start.required = ban.checked;
      end.required = ban.checked && !permanent.checked;
      end.disabled ||= !end.required;
      end.setCustomValidity(!number.readOnly && end.required && end.value &&
        (end.value<=start.value || end.value<=moscowNow())
        ? t('Укажите окончание позже начала и текущего времени.', 'End time must be in the future and after the start.') : '');
    }
    function blockSummary() {
      const term = blacklist();
      const showDate = value => en ? value.replace('T',' ') : value.replace(/^(\d{4})-(\d\d)-(\d\d)T/,'$3.$2.$1 ');
      return term ? showDate(term.start)+' — '+(term.permanent?t('бессрочно','permanent'):showDate(term.end))+' '+t('МСК','MSK') : '';
    }
    for (const field of banInputs) field.oninput = () => { showBlock(); update(); };
    if (number) number.required = !rightsMode;
    if (basis) {
      basis.add(new Option(t('Выберите основание', 'Choose a reason'), ''));
      for (const item of config.dismissalGrounds) basis.add(new Option(item.labels[Number(en)], item.id));
      basis.onchange = update;
    }
    const ack = get('ack')?.querySelector('input');
    if (ack) ack.onchange = () => { submit.disabled = !ack.checked || !confirming || pending; };
    const switches = [...root.querySelectorAll('.staff-modes button')];
    switches.forEach((button, i) => {
      button.onclick = () => {
        if (kind !== actions[i][0] && !pending) render(root, post, language, config, actions[i][0]);
      };
    });
    const form = get('form'), profile = get('profile'), placeholder = get('placeholder');
    const initial = rightsMode ? t('Введите Discord ID сотрудника, чтобы изменить водительские допуски.', 'Enter the employee Discord ID to change vehicle permissions.')
      : dismiss ? t('Введите Discord ID сотрудника из основной базы.', 'Enter the Discord ID from the staff register.')
      : t('Введите Discord ID. Аккаунт Roblox и роли загрузятся автоматически.',
      'Enter a Discord ID to load the linked Roblox account and roles.');
    const check = submit.textContent;
    function fillPositions(result) {
      if (!position) return;
      const current = config.positions.findIndex(p => p.title === result?.currentPosition);
      position.replaceChildren(new Option(transfer && !result ? t('Сначала введите Discord ID', 'Enter a Discord ID first')
        : t('Выберите должность', 'Choose position'), ''));
      config.levels.forEach((_, index) => {
        const group = document.createElement('optgroup');
        group.label = level(index);
        config.positions.forEach((p, i) => {
          if (transfer && (current < 0 || (up ? i >= current : i <= current) || !result?.options[i]?.revision)) return;
          if (p.level === index) group.append(new Option(title(p.title), String(i)));
        });
        if (group.children.length) position.append(group);
      });
      if (result?.pendingPosition) position.value = String(config.positions.findIndex(p => p.title === result.pendingPosition));
      position.disabled = position.options.length < 2 || Boolean(result?.pendingPosition);
    }
    const grantedRight = value => /^(?:имеются|есть|have)(?:\/|$)/i.test(String(value || '').trim());
    const rightNames = [
      [5, 'ЗиУ-9', 'ZiU-9'], [6, 'ЗиУ-10', 'ZiU-10'], [7, 'ЗиУ-9 СМЕ', 'ZiU-9 EMU'],
      [8, 'ЗиУ-9 Техпомощь', 'ZiU-9 Service vehicle'], [14, 'ТролЗа-5265 «Мегаполис»', 'TrolZa-5265 Megapolis']
    ];
    const editedRights = new Map();
    function fillRights(result, proposal) {
      const picker = get('rights-picker');
      if (!picker) return;
      const selected = result?.pendingRights || proposal?.permissionRights || result?.permissionRights;
      const values = result?.rights || candidate?.rights || [];
      const locked = Boolean(result?.pendingNumber || result?.pendingFee);
      get('rights-hint').textContent = !result
        ? t('Введите Discord ID, чтобы загрузить текущие права.', 'Enter a Discord ID to load current permissions.')
        : locked ? t('Продолжите начатую операцию с выбранными правами.', 'Resume the pending operation with these permissions.')
        : t('Поставьте галочку, чтобы выдать права. Уберите её, чтобы снять.', 'Check a vehicle to grant permission or uncheck it to revoke permission.');
      picker.replaceChildren();
      for (const [column, ru, english] of rightNames) {
        const label = document.createElement('label');
        label.className = 'staff-right-option';
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.dataset.column = String(column);
        const mandatory = proposal?.mandatoryRights?.includes(column);
        const baseline = Array.isArray(selected) ? selected.includes(column) : grantedRight(values[column - 5]);
        input.checked = mandatory || (editedRights.get(column) ?? baseline);
        input.disabled = !result || locked || mandatory;
        input.onchange = () => { editedRights.set(column, input.checked); update(); };
        const text = document.createElement('span');
        text.textContent = t(ru, english);
        label.append(input, text);
        picker.append(label);
      }
    }
    function selectedRights() {
      return [...(get('rights-picker')?.querySelectorAll('input[data-column]') || [])]
        .filter(input => input.checked).map(input => Number(input.dataset.column));
    }
    function rightsDelta() {
      const current = new Set((candidate?.rights || []).map((value, index) =>
        grantedRight(value) ? index + 5 : 0).filter(Boolean));
      const selected = new Set(selectedRights());
      return {
        grants: [...selected].filter(column => !current.has(column)),
        revoke: [...current].filter(column => [5, 6, 7, 8, 14].includes(column) && !selected.has(column))
      };
    }
    fillPositions();
    let candidate = null, version = 0, pending = false, confirming = false;
    function rows(el, fields) {
      el.replaceChildren();
      for (const [label, value] of fields) {
        if (!value) continue;
        const dt = document.createElement('dt'), dd = document.createElement('dd');
        dt.textContent = label;
        dd.textContent = value;
        el.append(dt, dd);
      }
      el.hidden = !el.children.length;
    }
    function showError(reason) {
      get('error').textContent = reason || '';
      get('error').hidden = !reason;
    }
    function showFee(plan, changes) {
      const panel = get('fee');
      panel.hidden = !changes || !plan?.fees || !plan.revision || Boolean(plan.issue);
      if (panel.hidden) return;
      const fee = candidate.pendingFee ?? Math.max(0, plan.fees.category || 0,
        ...changes.grants.map(column => plan.fees.rights[column] || 0));
      panel.querySelector('span').textContent = candidate.pendingFee
        ? t('Сумма за всю операцию', 'Total for this operation') : t('К списанию у сотрудника', 'Employee charge');
      panel.querySelector('strong').textContent = fee ? fee + t(' поинтов', ' points') : t('Бесплатно', 'Free');
    }
    function update() {
      confirming = false;
      if (ack) {
        ack.checked = false;
        get('ack').hidden = true;
      }
      get('confirm').hidden = true;
      const employee = candidate?.employee;
      const choice = position && config.positions[position.value];
      const plan = rightsMode ? candidate : dismiss ? candidate : candidate?.options[position.value];
      const issue = plan?.issue || candidate?.issue || (transfer && candidate && position.options.length < 2
        ? t('Нет доступных должностей для этого перевода. Водительский класс сохраняется.', 'No eligible positions. The driver class is retained.') : '');
      const ground = dismiss && config.dismissalGrounds.find(item => item.id === basis.value);
      get('ground').hidden = !ground;
      get('ground').textContent = ground ? t('Основание — ', 'Basis — ') + ground.text[Number(en)] : '';
      showError(issue);
      get('order').textContent = rightsMode
        ? t('Изменение допусков', 'Permission change')
        : t('Приказ №', 'Order No. ') + (number.value || '…');
      get('sign').textContent = (rightsMode ? t('Изменяет @', 'Edited by @') : t('Подписывает @', 'Signed by @')) + config.actor;
      get('text').textContent = rightsMode ? (employee
        ? t('Изменить водительские допуски для @' + employee.discord + ' (' + employee.roblox + ').',
          'Change vehicle permissions for @' + employee.discord + ' (' + employee.roblox + ').')
        : t('Здесь появятся сотрудник и его водительские допуски.', 'The employee and vehicle permissions will appear here.'))
        : dismiss ? (employee
        ? t('Уволить @' + employee.discord + ' (' + employee.roblox + ') с должности «' + title(candidate.currentPosition) + '».',
          'Dismiss @' + employee.discord + ' (' + employee.roblox + ') from the position of ' + title(candidate.currentPosition) + '.')
        : t('Здесь появятся должность сотрудника и действия по приказу.', 'The employee’s position and planned actions will appear here.'))
        : employee && choice
        ? transfer ? t((up ? 'Повысить' : 'Понизить') + ' @' + employee.discord + ' с должности «' + title(candidate.currentPosition) + '» до должности «' + title(choice.title) + '».',
          (up ? 'Promote' : 'Demote') + ' @' + employee.discord + ' from ' + title(candidate.currentPosition) + ' to ' + title(choice.title) + '.')
        : t('Назначить @' + employee.discord + ' (' + employee.roblox + ') на должность «' + title(choice.title) + '».',
          'Appoint @' + employee.discord + ' (' + employee.roblox + ') to the position of ' + title(choice.title) + '.')
        : t('Укажите сотрудника и должность, чтобы увидеть текст назначения и изменения ролей.',
          'Choose an employee and position to review the appointment and role changes.');
      const unchanged = t('Без изменений', 'Unchanged');
      const permissionDelta = supportsRights && !dismiss && employee ? rightsDelta() : null;
      const syncStaffServer = choice?.staffServer === true && plan?.serverAction === 'sync';
      showFee(plan, permissionDelta);
      get('rights').hidden = !employee;
      if (employee) {
        const rights = ['ЗиУ-9', 'ЗиУ-10', t('ЗиУ-9 СМЕ', 'ZiU-9 EMU'), t('ЗиУ-9 Техпомощь', 'ZiU-9 Service'),
          t('ДКС', 'DFS'), t('ДТД', 'TDD'), t('ДТУ', 'DTC'), t('Инструктор', 'Instructor'), t('ОБД', 'TSD'), 'TrolZa-5265 Megapolis'];
        rows(get('licences'), rights.map((name, i) => {
          if (dismiss && i > 3 && i !== 9) return [name, ''];
          const value = candidate.rights?.[i];
          const granted = grantedRight(value);
          const changes = permissionDelta && rightNames.some(r => r[0] === i + 5) ? permissionDelta : plan;
          const grant = changes?.grants?.includes(i + 5);
          return [name, changes?.revoke?.includes(i + 5) && granted ? t('− Снять', '− Revoke')
            : grant && !granted ? t('+ Выдать', '+ Grant') : value?.split('/')[Number(en)] || t('Не указано', 'Unspecified')];
        }));
      }
      const delta = (add, remove) => [...add.map(r => '+ ' + r), ...remove.map(r => '− ' + r)].join('\n') || unchanged;
      rows(get('changes'), rightsMode && employee ? [
        [t('Основная база', 'Main database'), t('Выдать: ', 'Grant: ') + (permissionDelta.grants.map(column => t(rightNames.find(item => item[0] === column)[1], rightNames.find(item => item[0] === column)[2])).join(', ') || unchanged)],
        ['', t('Снять: ', 'Revoke: ') + (permissionDelta.revoke.map(column => t(rightNames.find(item => item[0] === column)[1], rightNames.find(item => item[0] === column)[2])).join(', ') || unchanged)],
        ['Roblox', t('Бот подберёт роль по классу и допускам.', 'The bot will match the role to the class and permissions.')]
      ] : dismiss && employee ? [
        [t('Чёрный список проекта','Project blacklist'), blockSummary()],
        [t('Список УПС', 'DHSW list'), candidate.recorded ? t('Запись добавлена', 'Archived') : t('Увольнение, причина и допуски', 'Dismissal, reason and licences')],
        [t('Основная база', 'Main database'), candidate.recorded ? t('Запись удалена', 'Removed') : t('Удалить запись', 'Remove employee')],
        [t('Второй сервер', 'Secondary server'), candidate.kick
          ? candidate.kickChecked ? t('Участник исключён', 'Member removed') : t('Исключить участника', 'Kick member')
          : t('Участника нет на сервере', 'Not a member')],
        ['Roblox', candidate.passenger ? '[P] Passenger' : t('Оставить только [P] Passenger', 'Keep only [P] Passenger')],
        [t('Основной Discord', 'Main Discord'), candidate.synced ? t('Роли обновлены', 'Roles updated')
          : candidate.discordSync ? t('Снять должности и обновить роли', 'Remove staff positions and refresh roles') : t('Участника нет на сервере', 'Not a member')],
        [t('Продолжение', 'Resume'), candidate.pendingNumber ? t('Приказ №', 'Order No. ') + candidate.pendingNumber : '']
      ] : plan?.position ? [
        [t('Раздел базы', 'Section'), level(plan.level)],
        [t('Основная должность', 'Primary position'), title(plan.position)],
        [t('Идентификатор работника','Employee ID'), syncStaffServer && plan.autoIdentifier
          ? t('Если кода ещё нет, бот создаст его и отправит сотруднику в ЛС.', 'If needed, the bot will create an ID and send it to the employee by DM.') : ''],
        [t('Список УПС', 'DHSW list'), plan.history ? t('Принятие', 'Hiring') : unchanged],
        ['Roblox', delta(plan.add ? [plan.add] : [], plan.remove)],
        ['Discord', delta(plan.discordAdd, plan.discordRemove)],
        [t('Водительские допуски', 'Vehicle permissions'), permissionDelta
          ? t('Выдать: ', 'Grant: ') + (permissionDelta.grants.map(column => t(rightNames.find(item => item[0] === column)[1], rightNames.find(item => item[0] === column)[2])).join(', ') || unchanged) +
            '\n' + t('Снять: ', 'Revoke: ') + (permissionDelta.revoke.map(column => t(rightNames.find(item => item[0] === column)[1], rightNames.find(item => item[0] === column)[2])).join(', ') || unchanged)
          : ''],
        [t('Второй сервер', 'Staff server'), plan.serverAction === 'kick'
          ? t('Отозвать приглашение и исключить участника, если он на сервере', 'Revoke the invite and remove the member if present')
          : syncStaffServer ? t('Обновить роли или пригласить в ЛС', 'Update roles or invite by DM') : ''],
        [t('Роль на втором сервере','Staff server role'), syncStaffServer && plan.missingRole ? t('Для этой должности нет отдельной роли. Будет выдана роль состава.',
          'No matching position role. The staff level will be assigned.') : '']
      ] : []);
      submit.textContent = check;
      submit.classList.remove('staff-danger');
      submit.disabled = pending || !plan?.revision || Boolean(issue) || (!rightsMode && !/^[1-9]\d{0,14}$/.test(number.value)) ||
        (rightsMode && (!permissionDelta || (!permissionDelta.grants.length && !permissionDelta.revoke.length)))
        || (dismiss && (!ground || !reason.value.trim()));
    }
    function lookup(immediate = false) {
      const token = ++version;
      const discordId = id.value;
      clearTimeout(session.timer);
      if (dismiss) {
        if (candidate?.employee.discordId !== discordId && candidate?.pendingNumber) number.value = '';
        if (candidate?.employee.discordId !== discordId && candidate) {
          reason.value = '';
          basis.value = '';
          ban.checked = permanent.checked = false;
          start.value = end.value = '';
        }
        basis.disabled = false;
        number.readOnly = reason.readOnly = false;
        showBlock();
      }
      candidate = null;
      editedRights.clear();
      if (position && (transfer || number.readOnly)) {
        if (number.readOnly) number.value = '';
        number.readOnly = false;
        fillPositions();
      }
      if (!dismiss) fillRights();
      get('refresh').hidden = profile.hidden = get('current').hidden = true;
      placeholder.hidden = false;
      placeholder.textContent = discordId ? t('Discord ID должен содержать 17–20 цифр.', 'Discord IDs contain 17–20 digits.') : initial;
      update();
      if (!/^[1-9]\d{16,19}$/.test(discordId)) return;
      placeholder.textContent = dismiss ? t('Проверяем основную базу и Discord…', 'Checking the staff register and Discord…')
        : t('Проверяем привязку и должности…', 'Looking up linked accounts and roles…');
      session.timer = setTimeout(async () => {
        try {
          const result = await post({ action: kind === 'hire' ? 'preview' : kind + '-preview', discordId });
          if (active !== session || version !== token) return;
          const employee = result.employee;
          if (employee?.discordId !== id.value || (dismiss || rightsMode ? !result.revision : !Array.isArray(result.options))) throw new Error(t('Обновите данные.', 'Refresh the data.'));
          candidate = result;
          if (position && (transfer || result.pendingNumber)) {
            fillPositions(result);
            if (result.pendingNumber) { number.value = result.pendingNumber; number.readOnly = true; }
          }
          if (!dismiss) fillRights(result, result.options?.[position?.value]);
          if (dismiss && result.pendingNumber) {
            number.value = result.pendingNumber;
            reason.value = result.reason;
            basis.value = result.basis;
            basis.disabled = true;
            number.readOnly = reason.readOnly = true;
            ban.checked = Boolean(result.blacklist);
            start.value = result.blacklist?.start || '';
            end.value = result.blacklist?.end || '';
            permanent.checked = Boolean(result.blacklist?.permanent);
            showBlock();
          }
          placeholder.hidden = true;
          profile.hidden = false;
          profile.querySelector('img').hidden = !employee.avatar;
          if (employee.avatar) profile.querySelector('img').src = employee.avatar;
          profile.querySelector('strong').textContent = employee.display;
          profile.querySelector('strong + div').textContent = '@' + employee.discord;
          rows(get('current'), [
            ['Roblox', [employee.roblox, employee.robloxId].filter(Boolean).join(' · ')],
            [dismiss ? t('Снять в Roblox', 'Remove in Roblox') : t('Роли в группе', 'Group roles'), result.roles?.join(', ')],
            [t('В Discord', 'Discord positions'), result.positions?.map(title).join('\n')],
            [t('В основной базе', 'Current position'), result.currentPosition ? title(result.currentPosition) : t('Новый сотрудник', 'New employee')]
          ]);
          update();
        } catch (error) {
          if (active !== session || version !== token) return;
          placeholder.textContent = error.message;
        } finally {
          if (active === session && version === token) get('refresh').hidden = false;
        }
      }, immediate ? 0 : 420);
    }
    function digits(input) { input.value = input.value.replace(/\D/g, ''); }
    id.oninput = () => { digits(id); lookup(); };
    number.oninput = () => { digits(number); update(); };
    if (position) position.onchange = () => {
      if (!dismiss) fillRights(candidate, candidate?.options?.[position.value]);
      update();
    };
    if (reason) reason.oninput = update;
    get('back').onclick = update;
    get('refresh').onclick = () => lookup(true);
    get('clear').onclick = () => {
      form.reset();
      get('result').hidden = true;
      root.querySelector('.staff-grid').hidden = false;
      lookup();
      id.focus();
    };
    form.onsubmit = async event => {
      event.preventDefault();
      if (submit.disabled || pending || !candidate || (confirming && ack && !ack.checked)) return;
      if (!confirming) {
        confirming = true;
        get('confirm').hidden = false;
        get('confirm').querySelector('p').textContent = rightsMode
          ? t('Бот изменит допуски в основной базе и при необходимости обновит роль Roblox. Приказ не публикуется.',
            'The bot will update permissions in the register and adjust the Roblox role if needed. No order will be published.')
          : dismiss
          ? t('Бот перенесёт запись в УПС, снимет все должности и водительский класс, оставит в Roblox только «Пассажир», обновит Discord и исключит участника с сервера 1373200686677758054, если он там есть.',
            'The bot will archive the record, revoke staff positions and driver class, retain only Passenger in Roblox, sync Discord and remove the member from server 1373200686677758054 if present.')
          : transfer ? t('Бот изменит должность и роли, обновит доступ ко второму серверу и опубликует приказ. Запись в УПС не добавляется.',
            'The bot will update the position, roles and staff server access, then publish the order. The DHSW list stays unchanged.')
          : t('Бот обновит роли, запишет сотрудника в базу и опубликует приказ с упоминанием роли «Приказы».',
          'The bot will update roles, save the employee and publish the order with an Orders role mention.');
        if (dismiss) {
          submit.classList.add('staff-danger');
          get('ack').hidden = false;
          get('ack').querySelector('span').textContent = t('Подтверждаю увольнение @', 'I confirm the dismissal of @') + candidate.employee.discord;
          submit.disabled = true;
          ack.focus();
        }
        submit.textContent = candidate.pendingNumber || candidate.pendingFee ? t('Продолжить оформление', 'Resume') : publish;
        if (dismiss && ban.checked) get('confirm').querySelector('p').textContent += ' '+t('ЧС — ','Blacklist — ')+blockSummary();
        return;
      }
      const payload = rightsMode ? { action: 'rights', discordId: id.value,
        grants: rightsDelta().grants, revoke: rightsDelta().revoke, revision: candidate.revision }
        : dismiss ? { action: 'dismiss', discordId: id.value, number: number.value,
          basis: basis.value, reason: reason.value.trim(), blacklist:blacklist(), revision: candidate.revision } : { action: kind, discordId: id.value, position: config.positions[position.value].title,
          number: number.value, rightsSelection: supportsRights ? selectedRights() : undefined, revision: candidate.options[position.value].revision };
      pending = true;
      const controls = [id, number, position || reason, get('back'), get('refresh'), get('clear'), submit,
        ...(get('rights-picker') ? [...get('rights-picker').querySelectorAll('input')] : []), ...switches, ...banInputs, ...(ack ? [ack, basis] : [])]
        .filter(control => control && !control.disabled);
      controls.forEach(control => { control.disabled = true; });
      submit.textContent = rightsMode ? t('Сохраняем допуски…', 'Saving permissions…') : t('Оформляем приказ…', 'Processing order…');
      try {
        const receipt = await post(payload);
        if (active !== session) return;
        const result = get('result');
        if (!rightsMode && !/^https:\/\/discord\.com\/channels\/\d+\/\d+\/\d+$/.test(receipt.url)) throw new Error(t('Проверьте канал приказов.', 'Check the orders channel.'));
        result.querySelector('h3').textContent = rightsMode ? t('Допуски сохранены', 'Permissions saved')
          : t('Приказ №' + receipt.number + ' опубликован', 'Order No. ' + receipt.number + ' published');
        const delivery = {
          invited: t('Приглашение отправлено в ЛС.', 'Invitation sent by DM.'),
          pending: t('У сотрудника уже есть действующее приглашение.', 'The employee already has an invitation.'),
          closed: t('Discord не принял личное сообщение. Приглашение не доставлено.', 'Discord blocked the DM. The invitation was not delivered.'),
          synced: t('Роли на втором сервере обновлены.', 'Staff server roles updated.'),
          kicked: t('Сотрудник исключён со второго сервера.', 'The employee was removed from the staff server.'),
          absent: t('Сотрудника нет на втором сервере.', 'The employee is not on the staff server.')
        };
        const identifier = {
          sent: t('Идентификатор работника отправлен в ЛС.', 'Employee ID sent by DM.'),
          closed: t('Идентификатор создан, но Discord не принял сообщение. Сотрудник может получить код на странице «Идентификатор работника».',
            'The employee ID was created, but Discord blocked the DM. The employee can retrieve the code on the Employee ID page.')
        };
        result.querySelector('p').textContent = rightsMode
          ? t('Изменения допусков записаны в основную базу.', 'Permission changes were saved to the main register.')
          : [get('text').textContent, delivery[receipt.serverResult], identifier[receipt.identifierResult]].filter(Boolean).join(' ');
        if (receipt.charged) result.querySelector('p').textContent += t(' За операцию списано ' + receipt.charged + ' поинтов.',
          ' Charged ' + receipt.charged + ' points for this operation.');
        result.querySelector('a').hidden = rightsMode;
        if (!rightsMode) result.querySelector('a').href = receipt.url;
        result.hidden = false;
        root.querySelector('.staff-grid').hidden = true;
        candidate = null;
      } catch (error) {
        if (active !== session) return;
        if (!['STAFF_ORDER','STAFF_NUMBER','STAFF_POINTS','STAFF_FINE'].includes(error.code)) candidate = null;
        pending = false;
        update();
        showError(error.message);
      } finally {
        pending = false;
        controls.forEach(control => { if (control !== submit) control.disabled = false; });
        if (basis && number.readOnly) basis.disabled = true;
        showBlock();
        if (transfer && (!candidate || candidate.pendingNumber)) position.disabled = true;
        if (!candidate) submit.disabled = true;
      }
    };
    lookup();
  }
  window.TrpStaff = { open, reset };
})();
