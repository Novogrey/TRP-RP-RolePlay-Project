(() => {
  'use strict';
  let active;
  function reset() {
    if (!active) return;
    clearTimeout(active.timer);
    if (active.dialog) {
      active.dialog.onclose = null;
      active.dialog.close();
    }
    active.root.replaceChildren();
    active = null;
  }

  async function open(root, post, language) {
    reset();
    const loading = active = { root };
    const config = await post({ action: 'config' });
    if (active === loading) render(root, post, language, config);
  }

  function dismissal(source) {
    const view = active;
    if (!view?.config?.canDismiss || view.dialog || view.busy || !source?.recordId) return false;
    const {root,post,language,config} = view;
    const previous = [...root.childNodes];
    const restore = completed => {
      active = view;
      root.replaceChildren(...previous);
      if (completed && !source.applicationId) render(root,post,language,config,'discipline');
      source.onClose?.();
    };
    active = null;
    try {
      render(root, post, language, config, 'dismiss', {...source, restore});
      return true;
    } catch (error) {
      reset();
      restore();
      throw error;
    }
  }

  function render(root, post, language, config, selected, prefill) {
    reset();
    const session = active = { root, post, language, config };
    const en = language === 'en';
    const t = (ru, english) => en ? english : ru;
    const title = value => value?.split(' | ')[Number(en)] || value || '—';
    const level = index => config.levels[index][Number(en)];
    const get = id => root.querySelector('#staff-' + id);
    const actions = [
      ['hire', config.canHire, 'Приём', 'Appointment'],
      ['restore', config.canRestore, 'Восстановление', 'Reinstatement'],
      ['promote', config.canPromote, 'Повышение', 'Promotion'],
      ['demote', config.canDemote, 'Понижение', 'Demotion'],
      ['discipline', config.canDiscipline, 'Предупреждения и выговоры', 'Warnings and reprimands'],
      ['dismiss', config.canDismiss, 'Увольнение', 'Dismissal'],
      ['rights', config.canRights, 'Выдача и снятие прав', 'Driver permissions']
    ].filter(action => action[1]);
    if (!actions.length) throw new Error(t('Нет доступа к управлению персоналом.', 'Staff access denied.'));
    const kind = selected || actions[0][0];
    const restoring = kind === 'restore';
    const dismiss = kind === 'dismiss', rightsMode = kind === 'rights', up = kind === 'promote', transfer = up || kind === 'demote';
    const action = actions.find(item => item[0] === kind);
    const heading = rightsMode ? t('Водительские права', 'Driver permissions')
      : t(action[2] + ' сотрудника', 'Staff ' + action[3].toLowerCase());
    const publish = restoring ? t('Восстановить и опубликовать', 'Reinstate and publish') : rightsMode ? t('Сохранить допуски', 'Save permissions')
      : transfer ? (up ? t('Повысить и опубликовать', 'Promote and publish') : t('Понизить и опубликовать', 'Demote and publish'))
      : dismiss ? t('Уволить и опубликовать', 'Dismiss and publish') : t('Оформить и опубликовать', 'Appoint and publish');
    const refresh = t('Проверить заново', 'Check again');
    const modes = !prefill && actions.length > 1 ? '<div class="staff-modes" role="group" aria-label="' + t('Действие', 'Action') + '">' +
      actions.map(([key,,ru,english]) => '<button type="button" aria-pressed="' + (key === kind) + '">' +
        t(ru,english) + '</button>').join('') + '</div>' : '';
    if (kind === 'discipline') {
      root.innerHTML = modes + `
        <div class="staff-heading"><h2>${t('Предупреждения и выговоры','Warnings and reprimands')}</h2></div>
        <div class="staff-grid">
          <form id="staff-warning-form" class="staff-card staff-fields" autocomplete="off">
            <div class="staff-identifiers"><label class="admin-field">Discord ID
              <input id="staff-id" type="text" inputmode="numeric" maxlength="20" required placeholder="000000000000000000">
            </label><label class="admin-field">${t('№ приказа','Order no.')}
              <input id="staff-number" type="text" inputmode="numeric" required pattern="[1-9][0-9]{0,14}" maxlength="15" placeholder="419">
            </label></div>
            <div class="staff-penalty" role="group" aria-label="${t('Вид взыскания','Penalty type')}">
              <button type="button" aria-pressed="true" data-penalty="warning">${t('Предупреждение','Warning')}</button>
              <button type="button" aria-pressed="false" data-penalty="reprimand">${t('Выговор','Reprimand')}</button>
            </div>
            <label class="admin-field">${t('Причина','Reason')}
              <textarea id="staff-warning-reason" rows="3" maxlength="500" required></textarea>
              <small>${t('Полная причина будет опубликована в канале приказов Discord.','The full reason will be published in the Discord orders channel.')}</small>
            </label>
            <button type="submit" class="admin-primary-button" id="staff-warn" disabled>${t('Выдать предупреждение','Issue warning')}</button>
          </form>
          <div class="staff-card staff-fields">
            <div class="staff-caption">
              <strong id="staff-name"></strong>
              <button type="button" class="staff-clear" id="staff-refresh" hidden>${refresh}</button>
            </div>
            <small id="staff-position-info"></small>
            <div id="staff-counters" hidden>
              <label>${t('Предупреждения','Warnings')}<strong id="staff-warning-count"></strong></label>
              <div id="staff-warning-bar" aria-hidden="true"></div>
              <label>${t('Выговоры','Reprimands')}<strong id="staff-reprimand-count"></strong></label>
              <div id="staff-reprimand-bar" aria-hidden="true"></div>
            </div>
            <small id="staff-penalty-hint">${t('Каждые 5 предупреждений превращаются в один выговор. После трёх выговоров можно оформить увольнение.','Every 5 warnings count as one reprimand. After 3 reprimands you can review dismissal.')}</small>
            <div id="staff-warning-status" role="status"></div>
            <div id="staff-offer" hidden>
              <strong>${t('Три выговора','Three reprimands')}</strong>
              <p>${config.canDismiss ? t('Оформить увольнение сотрудника?', 'Prepare a dismissal order?') : t('Решение может принять сотрудник с правом на увольнение.', 'An authorized staff member can review dismissal.')}</p>
              <button class="admin-secondary-button" type="button" id="staff-exit">${t('Оформить увольнение','Prepare dismissal')}</button>
              <button class="staff-clear" type="button" id="staff-later">${t('Закрыть','Close')}</button>
            </div>
          </div>
        </div>
        <section id="staff-order-history" hidden><h3>${t('История взысканий','Disciplinary history')}</h3>
          <div id="staff-entries"></div><button id="staff-more" class="staff-clear" type="button" hidden>${t('Показать ещё','Show more')}</button>
        </section>`;
      const switches = [...root.querySelectorAll('.staff-modes button')];
      switches.forEach((button,i) => {
        button.onclick = () => {
          if (!session.busy && kind !== actions[i][0]) render(root,post,language,config,actions[i][0]);
        };
      });
      const id = get('id'), warn = get('warn'), reason = get('warning-reason'), status = get('warning-status');
      const types = [...root.querySelectorAll('[data-penalty]')];
      const number = get('number'), entries = get('entries'), more = get('more');
      number.oninput = () => { number.value = number.value.replace(/\D/g,''); };
      function history(orders) {
        for (const order of orders.entries) {
          const card = document.createElement('article');
          card.className = 'staff-card';
          const header = document.createElement('div'), label = document.createElement('strong');
          header.className = 'staff-caption';
          label.textContent = order.converted ? t('Пятое предупреждение и выговор','Fifth warning and reprimand')
            : order.penalty === 'reprimand' ? t('Выговор','Reprimand') : t('Предупреждение','Warning');
          const link = document.createElement('a');
          link.textContent = t('Приказ №','Order #') + order.number + ' ↗';
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          if (/^https:\/\/discord\.com\/channels\/\d+\/\d+\/\d+$/.test(order.url)) link.href = order.url;
          header.append(label,link);
          const date = document.createElement('small'), text = document.createElement('p');
          date.textContent = new Date(order.date).toLocaleString(en ? 'en-GB':'ru-RU') + ' · Discord ID ' + order.actorId;
          text.textContent = order.reason;
          card.append(header,date,text);
          entries.append(card);
        }
        more.hidden = !orders.more;
        get('order-history').hidden = !entries.childElementCount;
      }
      more.onclick = async () => {
        const subject = person;
        more.disabled = true;
        try {
          const data = await post({action:'discipline-history',discordId:id.value,offset:entries.childElementCount});
          if (active===session && subject===person) history(data);
        } catch (error) {
          if (active===session && subject===person) status.textContent = error.message;
        } finally { more.disabled = false; }
      };
      const hint = get('penalty-hint'), defaultHint = hint.textContent;
      let person, version = 0, penalty = 'warning';
      function selectPenalty(type) {
        penalty = type;
        for (const button of types) button.setAttribute('aria-pressed',String(button.dataset.penalty === penalty));
        warn.textContent = penalty === 'reprimand' ? t('Выдать выговор и опубликовать','Issue reprimand and publish') : t('Выдать предупреждение и опубликовать','Issue warning and publish');
        hint.textContent = penalty === 'reprimand'
          ? t('Выговор засчитывается сразу. Накопленные предупреждения сохранятся.', 'The reprimand takes effect immediately. Existing warnings stay on record.')
          : defaultHint;
      }
      types.forEach(button => { button.onclick = () => selectPenalty(button.dataset.penalty); });
      function display(data) {
        person = data;
        const employee = data?.employee;
        get('name').textContent = employee ? '@' + employee.discord : t('Сотрудник','Employee');
        get('position-info').textContent = employee ? employee.roblox + ' · ' + title(employee.position)
          : t('Введите Discord ID сотрудника.', 'Enter an employee Discord ID.');
        get('counters').hidden = !data;
        get('offer').hidden = data?.reprimands !== 3;
        get('exit').hidden = !config.canDismiss;
        entries.replaceChildren();
        get('order-history').hidden = true;
        if (data?.orders) history(data.orders);
        warn.disabled = !data || (!data.pending && data.reprimands >= 3);
        number.readOnly = reason.readOnly = Boolean(data?.pending);
        if (data?.pending) {
          get('offer').hidden = true;
          number.value = data.pending.number;
          reason.value = data.pending.reason;
          selectPenalty(data.pending.penalty);
          warn.textContent = t('Продолжить публикацию приказа','Resume order publication');
        } else selectPenalty(penalty);
        types.forEach(button => { button.disabled = Boolean(data?.pending); });
        if (!data) return;
        for (const [key,count,max] of [['warning',data.warnings,5],['reprimand',data.reprimands,3]]) {
          get(key+'-count').textContent = count + ' / ' + max;
          get(key+'-bar').replaceChildren(...Array.from({length:max},(_,i) => {
            const bar = document.createElement('span');
            bar.classList.toggle('filled',i < count);
            return bar;
          }));
        }
      }
      function lookup(immediate) {
        const token = ++version;
        clearTimeout(session.timer);
        const discordId = id.value;
        display(null);
        status.textContent = '';
        get('refresh').hidden = true;
        if (!/^[1-9]\d{16,19}$/.test(discordId)) {
          if (discordId) status.textContent = t('Нужно от 17 до 20 цифр.', 'Use 17 to 20 digits.');
          return;
        }
        status.textContent = t('Ищем сотрудника…','Looking up employee…');
        session.timer = setTimeout(async () => {
          try {
            const data = await post({action:'discipline-preview',discordId});
            if (active !== session || version !== token) return;
            if (data.employee?.discordId !== id.value || !data.revision) throw new Error(refresh);
            display(data);
            status.textContent = data.pending ? t('Есть незавершённый приказ. Продолжение не удвоит взыскание.', 'A pending order can be resumed without duplicating the penalty.') : '';
          } catch (error) {
            if (active === session && version === token) status.textContent = error.message;
          } finally {
            if (active === session && version === token) get('refresh').hidden = false;
          }
        },immediate ? 0 : 350);
      }
      id.oninput = () => { id.value = id.value.replace(/\D/g,''); reason.value = ''; number.value = ''; selectPenalty('warning'); lookup(false); };
      get('refresh').onclick = () => lookup(true);
      get('later').onclick = () => { get('offer').hidden = true; };
      get('exit').onclick = () => {
        if (person?.reprimands === 3) dismissal({discordId:person.employee.discordId, recordId:person.recordId});
      };
      get('warning-form').onsubmit = async event => {
        event.preventDefault();
        if (session.busy || warn.disabled || !person || id.value !== person.employee.discordId) return;
        if (!reason.value.trim()) { reason.focus(); status.textContent = t('Укажите причину.','Enter a reason.'); return; }
        const prompt = person.pending ? t('Продолжить публикацию приказа для @','Resume publication for @') + person.employee.discord + '?'
          : penalty === 'reprimand'
          ? t('Выдать выговор №','Issue reprimand #') + (person.reprimands+1) + t(' сотруднику @',' to @') + person.employee.discord + '? ' +
            t('Предупреждения сохранятся.', 'Warnings will be retained.')
          : t('Выдать предупреждение @','Issue a warning to @') + person.employee.discord + '?' +
            (person.warnings >= 4 ? t(' Будет оформлен выговор №',' This will issue reprimand #') + (person.reprimands+1) + '.' : '');
        if (!window.confirm([t('Приказ №','Order #') + number.value, prompt,
          t('Причина в Discord','Reason in Discord'),reason.value.trim()].join('\n\n'))) return;
        const controls = [id,number,reason,get('refresh'),...switches,...types];
        session.busy = warn.disabled = true;
        controls.forEach(control => { control.disabled = true; });
        status.textContent = t('Сохраняем…','Saving…');
        try {
          const data = await post({action:'discipline',penalty,number:number.value,discordId:id.value,revision:person.pending?.revision || person.revision,reason:reason.value.trim()});
          if (active !== session) return;
          display(data);
          reason.value = number.value = '';
          status.textContent = t('Приказ №','Order #') + data.order.number + t(' опубликован. ',' published. ') + (data.order.converted ? t('Пять предупреждений заменены выговором.', 'Five warnings were converted into a reprimand.')
            : penalty === 'reprimand' ? t('Выговор выдан.','Reprimand issued.') : t('Предупреждение выдано.','Warning issued.'));
          const target = data.reprimands === 3 ? get('offer') : status;
          target.scrollIntoView({block:'nearest'});
        } catch (error) {
          if (active === session) {
            if (!['STAFF_NUMBER','STAFF_ORDER','STAFF_REASON','STAFF_CHANNEL'].includes(error.code)) display(null);
            else warn.disabled = false;
            status.textContent = error.message;
          }
        } finally {
          session.busy = false;
          controls.forEach(control => { control.disabled = false; });
          if (person?.pending) types.forEach(button => { button.disabled = true; });
        }
      };
      lookup(true);
      return;
    }
    const supportsRights = typeof config.canRights === 'boolean';
    const permissionEditor = !dismiss && !supportsRights
      ? '<p role="status">' + t('Для выдачи прав обновите файлы бота и перезапустите его.',
        'Update and restart the bot to manage driver permissions.') + '</p>'
      : !dismiss
      ? '<div class="staff-rights-editor"><strong>' + t('Водительские допуски', 'Vehicle permissions') + '</strong>' +
        '<small id="staff-rights-hint"></small>' +
        '<div id="staff-rights-picker" class="staff-rights-picker"></div>' +
        '<small>' + (restoring ? t('При восстановлении допуски и класс возвращаются бесплатно.', 'Permissions and classes are reinstated at no charge.') : t('За новые допуски и класс списывается одна сумма по наибольшему тарифу. Снятие прав бесплатно.',
          'New permissions and classes are charged once at the highest applicable rate. Revoking permissions is free.')) + '</small></div>' : '';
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
      '<div class="staff-card staff-fields">' +
      (restoring ? '<label class="admin-field">' + t('Найти в УПС','Search DHSW') +
        '<input type="search" id="staff-find" placeholder="' + t('Ник Discord, Roblox или ID', 'Discord, Roblox or ID') + '"></label>' +
        '<label class="admin-field">' + t('Запись об увольнении','Dismissal record') +
        '<select required id="staff-source" disabled></select></label><small>' +
        t('Проверьте актуальные данные, должность и допуски. Повторной оплаты нет. Запись об увольнении сохранится.',
          'Review the current accounts, position and permissions. No new charge. The dismissal record will be kept.') + '</small>' : '') +
      '<div class="staff-identifiers">' +
      '<label class="admin-field">Discord ID<input id="staff-id" type="text" inputmode="numeric" required maxlength="20" placeholder="000000000000000000"></label>' +
      '<label id="staff-number-field" class="admin-field"' + (rightsMode ? ' hidden' : '') + '>' + t('№ приказа', 'Order no.') + '<input id="staff-number" type="text" inputmode="numeric" maxlength="15" placeholder="419"></label></div>' +
      assignment +
      (restoring ? '<section id="staff-record" hidden><strong>'+t('Данные для основной базы','Staff register details')+'</strong>'+
        '<div class="staff-record-fields"><label class="admin-field">'+t('Ник Roblox','Roblox username')+
        '<input id="staff-roblox-name" required maxlength="32" pattern="[A-Za-z0-9_]+"></label>'+
        '<label class="admin-field">'+t('Ник Discord','Discord username')+
        '<input id="staff-discord-name" required maxlength="32" pattern="[A-Za-z0-9_.]+"></label></div>'+
        '<small>'+t('Ники изменятся в таблице. Роли и приказ привязаны к проверенному Discord ID.',
        'These names appear in the register. Roles and orders use the verified Discord ID.')+'</small>'+
        '<details><summary>'+t('Служебные отметки и взыскания','Staff permissions and penalties')+'</summary>'+
        '<div class="staff-record-fields" id="staff-flags"></div></details></section>' : '') +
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
        : restoring ? t('Проверить восстановление', 'Review reinstatement') : dismiss ? t('Проверить увольнение', 'Review dismissal') : rightsMode ? t('Проверить допуски', 'Review permissions') : t('Проверить назначение', 'Review appointment')) + '</button></div></div>' +
      '<div class="staff-card" id="staff-result" role="status" hidden><h3></h3><p></p><a target="_blank" rel="noopener noreferrer">' +
      t('Открыть приказ в Discord ↗', 'View order in Discord ↗') + '</a></div>';

    const id = get('id'), number = get('number'), position = get('position'), submit = get('submit');
    const reason = get('reason'), basis = get('basis');
    const recordFields = [];
    if (restoring) {
      recordFields.push(get('roblox-name'),get('discord-name'));
      const flags = [t('Диспетчер конечной станции','Terminal dispatcher'),t('Диспетчер депо','Depot dispatcher'),
        t('Диспетчер управления','Control dispatcher'),t('Инструктор УБЦ','Instructor'),
        t('Сотрудник ОБД','Safety officer'),t('Администратор Discord','Discord admin'),
        t('Администратор Roblox','Roblox admin'),t('Регистрация','Registration')];
      const addField = (name, choices) => {
        const label=document.createElement('label'), field=document.createElement('select');
        label.className='admin-field';
        for(const [text,value] of choices) field.add(new Option(text,value));
        label.append(name,field);
        get('flags').append(label);
        recordFields.push(field);
      };
      for(const name of flags) addField(name,[[t('По должности','Automatic'),'auto'],[t('Имеются','Yes'),'yes'],[t('Отсутствуют','No'),'no']]);
      for(const [name,max] of [[t('Предупреждения','Warnings'),5],[t('Выговоры','Reprimands'),3]]) {
        addField(name,Array.from({length:max+1},(_,i)=>[i+'/'+max,i]));
      }
      for(const field of recordFields) field.addEventListener(field.tagName==='SELECT'?'change':'input',update);
    }
    function fillRecord(result) {
      get('record').hidden = !result;
      if (!result) return;
      const saved=result.pendingRecord;
      const values=[saved?.roblox ?? result.employee.roblox,saved?.discord ?? result.employee.discord,
        ...Array.from({length:8},(_,i)=>saved?.flags[i]==null?'auto':saved.flags[i]?'yes':'no'),
        saved?.warnings ?? 0,saved?.reprimands ?? 0];
      recordFields.forEach((field,i)=>{field.disabled=Boolean(result.pendingNumber);field.value=String(values[i]);});
    }
    function recordData() {
      if (!restoring) return;
      if (candidate.pendingNumber) return candidate.pendingRecord;
      const [roblox,discord,...values]=recordFields.map(field=>field.value.trim());
      return {roblox,discord,flags:values.slice(0,8).map(v=>v==='auto'?null:v==='yes'),
        warnings:Number(values[8]),reprimands:Number(values[9])};
    }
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
    const initial = restoring ? t('Выберите сотрудника из журнала УПС.', 'Choose a dismissed employee.') : rightsMode ? t('Введите Discord ID сотрудника, чтобы изменить водительские допуски.', 'Enter the employee Discord ID to change vehicle permissions.')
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
      if (restoring && result?.source?.position) position.value = String(config.positions.findIndex(p => p.title === result.source.position));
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
        : restoring ? t('Восстановить @' + employee.discord + ' в должности «' + title(choice.title) + '».', 'Reinstate @' + employee.discord + ' as ' + title(choice.title) + '.')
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
        [t('Баланс поинтов','Points balance'), t('Обнулить при увольнении','Reset to zero upon dismissal')],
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
        basis.disabled = Boolean(prefill);
        number.readOnly = reason.readOnly = false;
        showBlock();
      }
      candidate = null;
      if (restoring) fillRecord(null);
      editedRights.clear();
      if (position && (restoring || transfer || number.readOnly)) {
        if (number.readOnly) number.value = '';
        number.readOnly = false;
        fillPositions();
      }
      if (!dismiss) fillRights();
      get('refresh').hidden = profile.hidden = get('current').hidden = true;
      placeholder.hidden = false;
      placeholder.textContent = discordId ? t('Discord ID должен содержать 17–20 цифр.', 'Discord IDs contain 17–20 digits.') : initial;
      update();
      if (restoring && !get('source').value) return;
      if (!/^[1-9]\d{16,19}$/.test(discordId)) return;
      placeholder.textContent = dismiss ? t('Проверяем основную базу и Discord…', 'Checking the staff register and Discord…')
        : t('Проверяем привязку и должности…', 'Looking up linked accounts and roles…');
      session.timer = setTimeout(async () => {
        try {
          const result = await post({ action: kind === 'hire' ? 'preview' : kind + '-preview', restoreId:get('source')?.value, discordId, applicationId:prefill?.applicationId });
          if (active !== session || version !== token) return;
          if (prefill && (result.recordId !== prefill.recordId || (result.pendingNumber && result.basis !== basis.value))) {
            throw new Error(t('Сотрудник изменился или уже есть другой приказ.', 'The record changed or a different order is pending.'));
          }
          const employee = result.employee;
          if (employee?.discordId !== id.value || (dismiss || rightsMode ? !result.revision : !Array.isArray(result.options))) throw new Error(t('Обновите данные.', 'Refresh the data.'));
          candidate = result;
          if (restoring) fillRecord(result);
          if (restoring && !result.pendingNumber) {
            for (const column of result.source.rights) editedRights.set(column, true);
          }
          if (position && (restoring || transfer || result.pendingNumber)) {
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
      if (restoring) return render(root,post,language,config,kind);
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
          ? t('Бот обнулит баланс поинтов и перенесёт запись в УПС, снимет все должности и водительский класс, оставит в Roblox только «Пассажир», обновит Discord и исключит участника с сервера 1373200686677758054, если он там есть.',
            'The bot will reset the points balance, archive the record, revoke staff positions and driver class, retain only Passenger in Roblox, sync Discord and remove the member from server 1373200686677758054 if present.')
          : restoring ? t('Бот восстановит сотрудника в основной базе без оплаты, обновит роли и опубликует приказ. Запись УПС сохранится.', 'Reinstate without charging, update roles and publish the order. The original DHSW record will be kept.')
          : transfer ? t('Бот изменит должность и роли, обновит доступ ко второму серверу и опубликует приказ. Запись в УПС не добавляется.',
            'The bot will update the position, roles and staff server access, then publish the order. The DHSW list stays unchanged.')
          : t('Бот обновит роли, запишет сотрудника в базу и опубликует приказ с упоминанием роли «Приказы».',
          'The bot will update roles, save the employee and publish the order with an Orders role mention.');
        if (dismiss) {
          submit.classList.add('staff-danger');
          get('ack').hidden = false;
          get('ack').querySelector('span').textContent = t('Подтверждаю увольнение и обнуление баланса @', 'I confirm dismissal and points reset for @') + candidate.employee.discord;
          submit.disabled = true;
          ack.focus();
        }
        submit.textContent = candidate.pendingNumber || candidate.pendingFee ? t('Продолжить оформление', 'Resume') : publish;
        if (restoring && recordData()) {
          const record=recordData();
          get('confirm').querySelector('p').textContent += ' Roblox — '+record.roblox+', Discord — '+record.discord+'.';
        }
        if (dismiss && ban.checked) get('confirm').querySelector('p').textContent += ' '+t('ЧС — ','Blacklist — ')+blockSummary();
        return;
      }
      const payload = rightsMode ? { action: 'rights', discordId: id.value,
        grants: rightsDelta().grants, revoke: rightsDelta().revoke, revision: candidate.revision }
        : dismiss ? { action: 'dismiss', discordId: id.value, applicationId:prefill?.applicationId, number: number.value,
          basis: basis.value, reason: reason.value.trim(), blacklist:blacklist(), revision: candidate.revision } : { action: kind, restoreId:get('source')?.value, discordId: id.value, position: config.positions[position.value].title,
          number: number.value, directoryRecord:recordData(), rightsSelection: supportsRights ? selectedRights() : undefined, revision: candidate.options[position.value].revision };
      session.busy = pending = true;
      const controls = [id, number, ...recordFields, ...(restoring ? [get('source'),get('find')] : []), position || reason, get('back'), get('refresh'), get('clear'), submit,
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
        if (!['STAFF_PROFILE','STAFF_ORDER','STAFF_NUMBER','STAFF_POINTS','STAFF_FINE'].includes(error.code)) candidate = null;
        pending = false;
        update();
        showError(error.message);
      } finally {
        session.busy = pending = false;
        controls.forEach(control => { if (control !== submit) control.disabled = false; });
        if (basis && (prefill || number.readOnly)) basis.disabled = true;
        showBlock();
        if (transfer && (!candidate || candidate.pendingNumber)) position.disabled = true;
        if (!candidate) submit.disabled = true;
      }
    };
    if (prefill) {
      id.value = prefill.discordId;
      id.readOnly = true;
      basis.value = prefill.applicationId ? 'voluntary' : 'reprimands';
      reason.value = prefill.applicationId
        ? t('Одобренное заявление на увольнение по собственному желанию.', 'Approved voluntary resignation.')
        : t('Три выговора.', 'Three reprimands.');
      const dialog = session.dialog = document.createElement('dialog');
      dialog.className = 'staff-exit-dialog';
      dialog.setAttribute('aria-label',heading);
      dialog.append(...root.childNodes);
      root.append(dialog);
      const note = document.createElement('p');
      note.className = 'staff-exit-note';
      note.textContent = (prefill.applicationId ? t('Заявление №','Application #') + prefill.number + t(' принято. ', ' approved. ') : '') +
        t('Можно закрыть форму. Без подтверждения сотрудник останется в штате.', 'You can close this form. Employment continues unless you confirm dismissal.');
      root.querySelector('.staff-heading').after(note);
      get('clear').textContent = t('Закрыть','Close');
      get('clear').onclick = () => { if (!pending) dialog.close(); };
      dialog.oncancel = event => { if (pending) event.preventDefault(); };
      dialog.onclose = () => {
        if (active !== session) return;
        clearTimeout(session.timer);
        prefill.restore(!get('result').hidden);
      };
      number.autofocus = true;
      dialog.showModal();
    }
    lookup(Boolean(prefill));
    if (restoring) {
      const field = get('find'), source = get('source');
      source.add(new Option(t('Загрузка…','Loading…'), ''));
      post({action:'restore-list'}).then(({people}) => {
        if (active !== session || !source.isConnected) return;
        function filter() {
          const term = field.value.trim().toLowerCase();
          const matches = people.filter(p => [p.discord,p.roblox,p.discordId,p.number].some(v=>String(v).toLowerCase().includes(term)));
          const previous = source.value;
          source.replaceChildren(new Option(matches.length ? t('Выберите сотрудника','Choose employee') : t('Нет совпадений','No matches'), ''));
          for (const p of matches) source.add(new Option(p.discord+' · '+p.roblox+' · '+p.date+' '+p.number,p.id));
          source.disabled = !matches.length;
          if (previous && matches.some(p=>p.id===previous)) source.value = previous;
          else if (previous) source.onchange();
        }
        source.onchange = () => {
          id.value = people.find(p=>p.id===source.value)?.discordId || '';
          lookup(true);
        };
        field.oninput = filter;
        filter();
      }).catch(error=>{ if (source.isConnected) { source.replaceChildren(); showError(error.message); } });
    }
  }
  window.TrpStaff = { open, reset, dismissal };
})();
