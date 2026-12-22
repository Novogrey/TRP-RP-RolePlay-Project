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
    if (active === loading) render(root, post, language, config, config.canHire === false);
  }

  function render(root, post, language, config, dismiss) {
    reset();
    const session = active = { root };
    const en = language === 'en';
    const t = (ru, english) => en ? english : ru;
    const title = value => value?.split(' | ')[Number(en)] || value || '—';
    const level = index => config.levels[index][Number(en)];
    const get = id => root.querySelector('#staff-' + id);
    const heading = dismiss ? t('Увольнение сотрудника', 'Staff dismissal') : t('Приём сотрудника', 'Staff appointment');
    const publish = dismiss ? t('Уволить и опубликовать', 'Dismiss and publish') : t('Оформить и опубликовать', 'Appoint and publish');
    const refresh = t('Проверить заново', 'Check again');
    const modes = config.canHire && config.canDismiss ? '<div class="staff-modes" role="group" aria-label="' + t('Действие', 'Action') + '">' +
      '<button type="button" aria-pressed="' + !dismiss + '">' + t('Приём', 'Appointment') + '</button>' +
      '<button type="button" aria-pressed="' + dismiss + '">' + t('Увольнение', 'Dismissal') + '</button></div>' : '';
    const assignment = dismiss
      ? '<label class="admin-field">' + t('Основание для приказа в Discord', 'Public reason for the Discord order') +
        '<select id="staff-basis" required></select></label>' +
        '<label class="admin-field">' + t('Полная причина для УПС', 'Detailed reason for the DHSW list') +
        '<textarea id="staff-reason" rows="3" maxlength="1500" required></textarea><small>' +
        t('Видна всем, у кого есть доступ к таблице. В Discord публикуется только выбранное основание.',
          'Anyone with access to the spreadsheet can read the reason in the DHSW list. It will be omitted from Discord.') + '</small></label>'
      : '<label class="admin-field">' + t('Должность', 'Position') + '<select id="staff-position" required></select></label>';
    root.innerHTML = modes + '<div class="staff-heading"><h2>' + heading + '</h2>' +
      '<button class="staff-clear" type="button" id="staff-clear">' + t('Сбросить форму', 'Reset form') + '</button></div>' +
      '<div class="staff-grid"><form id="staff-form" autocomplete="off">' +
      '<div class="staff-card staff-fields"><div class="staff-identifiers">' +
      '<label class="admin-field">Discord ID<input id="staff-id" type="text" inputmode="numeric" required maxlength="20" placeholder="000000000000000000"></label>' +
      '<label class="admin-field">' + t('№ приказа', 'Order no.') + '<input id="staff-number" type="text" inputmode="numeric" required maxlength="15" placeholder="419"></label></div>' +
      assignment +
      '<div class="staff-lookup" aria-live="polite"><div id="staff-placeholder"></div>' +
      '<div id="staff-profile" hidden><img alt="" width="50" height="50"><div><strong></strong><div></div></div></div>' +
      '<dl id="staff-current" hidden></dl><details id="staff-rights" hidden><summary>' +
      t('Допуски в таблице', 'Permissions in the register') + '</summary><dl id="staff-licences"></dl></details>' +
      '<button id="staff-refresh" class="staff-clear" type="button" hidden>' + refresh + '</button></div></div>' +
      '</form><div class="staff-card staff-review"><div class="staff-caption">' +
      '<span>' + t('Предпросмотр приказа', 'Order preview') + '</span><span class="staff-badge">Discord</span></div>' +
      '<div class="staff-order"><img alt="" src="../images/avatar-nav.webp" width="40" height="40"><div>' +
      '<strong>TRP RP Project | Orders</strong><small>' + t('Приказы', 'Orders') + ' · RU / EN</small></div></div>' +
      '<h3 id="staff-order"></h3><p id="staff-text"></p><p id="staff-ground" hidden></p><small id="staff-sign"></small>' +
      '<dl id="staff-changes" hidden></dl>' +
      '<div id="staff-error" role="alert" hidden></div>' +
      '<div id="staff-confirm" hidden><p></p><button class="admin-secondary-button" type="button" id="staff-back">' +
      t('Отмена', 'Cancel') + '</button></div>' +
      (dismiss ? '<label id="staff-ack" hidden><input type="checkbox"><span></span></label>' : '') +
      '<button type="submit" form="staff-form" id="staff-submit" class="admin-primary-button" disabled>' +
      (dismiss ? t('Проверить увольнение', 'Review dismissal') : t('Проверить назначение', 'Review appointment')) + '</button></div></div>' +
      '<div class="staff-card" id="staff-result" role="status" hidden><h3></h3><p></p><a target="_blank" rel="noopener noreferrer">' +
      t('Открыть приказ в Discord ↗', 'View order in Discord ↗') + '</a></div>';

    const id = get('id'), number = get('number'), position = get('position'), submit = get('submit');
    const reason = get('reason'), basis = get('basis');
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
        if (dismiss !== Boolean(i) && !pending) render(root, post, language, config, Boolean(i));
      };
    });
    const form = get('form'), profile = get('profile'), placeholder = get('placeholder');
    const initial = dismiss ? t('Введите Discord ID сотрудника из основной базы.', 'Enter the Discord ID from the staff register.')
      : t('Введите Discord ID. Аккаунт Roblox и роли загрузятся автоматически.',
      'Enter a Discord ID to load the linked Roblox account and roles.');
    const check = submit.textContent;
    position?.add(new Option(t('Выберите должность', 'Choose position'), ''));
    if (position) config.levels.forEach((_, index) => {
      const group = document.createElement('optgroup');
      group.label = level(index);
      config.positions.forEach((p, i) => {
        if (p.level === index) group.append(new Option(title(p.title), String(i)));
      });
      position.append(group);
    });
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
    function update() {
      confirming = false;
      if (ack) {
        ack.checked = false;
        get('ack').hidden = true;
      }
      get('confirm').hidden = true;
      const employee = candidate?.employee;
      const choice = position && config.positions[position.value];
      const plan = dismiss ? candidate : candidate?.options[position.value];
      const issue = plan?.issue || candidate?.issue;
      const ground = dismiss && config.dismissalGrounds.find(item => item.id === basis.value);
      get('ground').hidden = !ground;
      get('ground').textContent = ground ? t('Основание — ', 'Basis — ') + ground.text[Number(en)] : '';
      showError(issue);
      get('order').textContent = t('Приказ №', 'Order No. ') + (number.value || '…');
      get('sign').textContent = t('Подписывает @', 'Signed by @') + config.actor;
      get('text').textContent = dismiss ? (employee
        ? t('Уволить @' + employee.discord + ' (' + employee.roblox + ') с должности «' + title(candidate.currentPosition) + '».',
          'Dismiss @' + employee.discord + ' (' + employee.roblox + ') from the position of ' + title(candidate.currentPosition) + '.')
        : t('Здесь появятся должность сотрудника и действия по приказу.', 'The employee’s position and planned actions will appear here.'))
        : employee && choice
        ? t('Назначить @' + employee.discord + ' (' + employee.roblox + ') на должность «' + title(choice.title) + '».',
          'Appoint @' + employee.discord + ' (' + employee.roblox + ') to the position of ' + title(choice.title) + '.')
        : t('Укажите сотрудника и должность, чтобы увидеть текст назначения и изменения ролей.',
          'Choose an employee and position to review the appointment and role changes.');
      const unchanged = t('Без изменений', 'Unchanged');
      get('rights').hidden = !employee;
      if (employee) {
        const rights = ['ЗиУ-9', 'ЗиУ-10', t('ЗиУ-9 СМЕ', 'ZiU-9 EMU'), t('ЗиУ-9 Техпомощь', 'ZiU-9 Service'),
          t('ДКС', 'DFS'), t('ДТД', 'TDD'), t('ДТУ', 'DTC'), t('Инструктор', 'Instructor'), t('ОБД', 'TSD'), 'TrolZa-5265 Megapolis'];
        rows(get('licences'), rights.map((name, i) => {
          if (dismiss && i > 3 && i !== 9) return [name, ''];
          const value = candidate.rights?.[i];
          const granted = /^(имеются|have$)/i.test(value || '');
          const grant = plan?.grants?.includes(i + 5);
          return [name, grant && !granted ? t('+ Выдать', '+ Grant') : value?.split('/')[Number(en)] || t('Не указано', 'Unspecified')];
        }));
      }
      const delta = (add, remove) => [...add.map(r => '+ ' + r), ...remove.map(r => '− ' + r)].join('\n') || unchanged;
      rows(get('changes'), dismiss && employee ? [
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
        [t('Список УПС', 'DHSW list'), plan.history ? t('Принятие', 'Hiring') : unchanged],
        ['Roblox', delta(plan.add ? [plan.add] : [], plan.remove)],
        ['Discord', delta(plan.discordAdd, plan.discordRemove)]
      ] : []);
      submit.textContent = check;
      submit.classList.remove('staff-danger');
      submit.disabled = pending || !plan?.revision || Boolean(issue) || !/^[1-9]\d{0,14}$/.test(number.value)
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
        }
        basis.disabled = false;
        number.readOnly = reason.readOnly = false;
      }
      candidate = null;
      get('refresh').hidden = profile.hidden = get('current').hidden = true;
      placeholder.hidden = false;
      placeholder.textContent = discordId ? t('Discord ID должен содержать 17–20 цифр.', 'Discord IDs contain 17–20 digits.') : initial;
      update();
      if (!/^[1-9]\d{16,19}$/.test(discordId)) return;
      placeholder.textContent = dismiss ? t('Проверяем основную базу и Discord…', 'Checking the staff register and Discord…')
        : t('Проверяем привязку и должности…', 'Looking up linked accounts and roles…');
      session.timer = setTimeout(async () => {
        try {
          const result = await post({ action: dismiss ? 'dismiss-preview' : 'preview', discordId });
          if (active !== session || version !== token) return;
          const employee = result.employee;
          if (employee?.discordId !== id.value || (dismiss ? !result.revision : !Array.isArray(result.options))) throw new Error(t('Обновите данные.', 'Refresh the data.'));
          candidate = result;
          if (dismiss && result.pendingNumber) {
            number.value = result.pendingNumber;
            reason.value = result.reason;
            basis.value = result.basis;
            basis.disabled = true;
            number.readOnly = reason.readOnly = true;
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
    if (position) position.onchange = update;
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
        get('confirm').querySelector('p').textContent = dismiss
          ? t('Бот перенесёт запись в УПС, снимет все должности и водительский класс, оставит в Roblox только «Пассажир», обновит Discord и исключит участника с сервера 1373200686677758054, если он там есть.',
            'The bot will archive the record, revoke staff positions and driver class, retain only Passenger in Roblox, sync Discord and remove the member from server 1373200686677758054 if present.')
          : t('Бот обновит роли, запишет сотрудника в базу и опубликует приказ с упоминанием роли «Приказы».',
          'The bot will update roles, save the employee and publish the order with an Orders role mention.');
        if (dismiss) {
          submit.classList.add('staff-danger');
          get('ack').hidden = false;
          get('ack').querySelector('span').textContent = t('Подтверждаю увольнение @', 'I confirm the dismissal of @') + candidate.employee.discord;
          submit.disabled = true;
          ack.focus();
        }
        submit.textContent = candidate.pendingNumber ? t('Продолжить оформление', 'Resume dismissal') : publish;
        return;
      }
      const payload = dismiss ? { action: 'dismiss', discordId: id.value, number: number.value,
        basis: basis.value, reason: reason.value.trim(), revision: candidate.revision } : { action: 'hire', discordId: id.value, position: config.positions[position.value].title,
        number: number.value, revision: candidate.options[position.value].revision };
      pending = true;
      const controls = [id, number, position || reason, get('back'), get('refresh'), get('clear'), submit, ...switches, ...(ack ? [ack, basis] : [])];
      controls.forEach(control => { control.disabled = true; });
      submit.textContent = dismiss ? t('Оформляем увольнение…', 'Processing dismissal…') : t('Оформляем назначение…', 'Processing appointment…');
      try {
        const receipt = await post(payload);
        if (active !== session) return;
        const result = get('result');
        if (!/^https:\/\/discord\.com\/channels\/\d+\/\d+\/\d+$/.test(receipt.url)) throw new Error(t('Проверьте канал приказов.', 'Check the orders channel.'));
        result.querySelector('h3').textContent = t('Приказ №' + receipt.number + ' опубликован', 'Order No. ' + receipt.number + ' published');
        result.querySelector('p').textContent = get('text').textContent;
        result.querySelector('a').href = receipt.url;
        result.hidden = false;
        root.querySelector('.staff-grid').hidden = true;
        candidate = null;
      } catch (error) {
        if (active !== session) return;
        update();
        showError(error.message);
        if (!['STAFF_ORDER','STAFF_NUMBER'].includes(error.code)) candidate = null;
      } finally {
        pending = false;
        controls.forEach(control => { control.disabled = false; });
        if (basis && number.readOnly) basis.disabled = true;
        submit.disabled = !candidate;
      }
    };
    lookup();
  }
  window.TrpStaff = { open, reset };
})();
