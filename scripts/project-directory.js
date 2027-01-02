(() => {
  'use strict';
  const root = document.getElementById('project-directory');
  if (!root) return;
  const en = (localStorage.getItem('selectedLanguage') || document.documentElement.lang) === 'en';
  const t = (ru, english) => en ? english : ru;
  const api = window.TRP_RELAY_API_URL;
  const main = ['staff','activity','history','blacklist'];
  const activity = ['activity','pay','norms','rules'];
  const blockLabels = {
    active:t('Активен','Active'), scheduled:t('Запланирован','Scheduled'),
    expired:t('Срок истёк','Expired'),archived:t('Архив','Archived')
  };
  const titles = {
    staff:t('Сотрудники','Staff'), activity:t('Активность','Activity'),
    history:t('Список УПС','DHSW list'), blacklist:t('Чёрный список','Blacklist'),
    pay:t('Зарплаты','Pay'), norms:t('Нормативы','Activity targets'), rules:t('Правила выплат','Payment rules')
  };
  const roblox = 'Roblox', discord = 'Discord', userId = 'Discord ID', position = t('Должность','Position');
  const ziu9 = t('ЗиУ-9','ZiU-9'), mega = t('Мегаполис','Megapolis'), ziu10 = t('ЗиУ-10','ZiU-10');
  const emu = t('ЗиУ-9 СМЕ','ZiU-9 EMU'), service = t('ЗиУ-9 Техпомощь','ZiU-9 Service');
  const columns = {
    staff:[roblox,discord,userId,position,ziu9,mega,ziu10,emu,service,
      t('Диспетчер конечной станции','Terminal dispatcher'),t('Диспетчер депо','Depot dispatcher'),
      t('Диспетчер управления','Control dispatcher'),t('Инструктор УБЦ','Instructor'),
      t('Сотрудник ОБД','Safety officer'),t('Администратор Discord','Discord admin'),
      t('Администратор Roblox','Roblox admin'),t('Регистрация','Registration'),t('Предупреждения','Warnings'),t('Выговоры','Reprimands')],
    activity:[discord,roblox,position,t('Активность','Status'),t('Стажировка','Trainee'),
      t('ДКС','Terminal'),t('ДТУ','Control'),t('УБЦ · экзамены','Exams'),t('УБЦ · лекции','Lectures'),
      t('ОБД','Safety'),t('ФАО','Finance'),t('КОУП','HR'),t('Время хоста','Hosting time')],
    history:[roblox,discord,userId,t('Событие','Event'),position,ziu9,ziu10,emu,service,mega,t('Дата','Date'),
      t('Причина увольнения','Dismissal reason'),t('Приказ','Order')],
    blacklist:[discord,userId,roblox,t('Статус','Status'),t('Начало · МСК','Start · MSK'),t('Окончание · МСК','End · MSK'),t('Причина','Reason')],
    pay:[position,t('Поинты','Points'),'Robux'], norms:[position,t('Зима','Winter'),t('Лето','Summer')],
    rules:[t('Правила выдачи зарплаты','Payment rules')]
  };
  const bands = [t('Высший состав','Senior staff'),t('Средний состав','Middle staff'),t('Низший состав','Junior staff')];
  const lists = {
    staff:[1,0,3,'vehicles'], activity:[0,2,3,12], history:[1,3,4,10,12], blacklist:[0,3,4,5,6],
    pay:[0,1,2], norms:[0,1,2], rules:[0]
  };
  const icons = {
    staff:'M16 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M17 3a4 4 0 0 1 0 8M18 14a5 5 0 0 1 4 5v2',
    activity:'M2 12h5l4-9 4 18 3-9h4',
    history:'M3 11A9 9 0 1 1 6 19M3 4v7h6M12 7v5l3 2',
    blacklist:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM6 6l12 12',
    sort:'M8 19V5L4 9m12-4v14l4-4',
    next:'M9 5l7 7-7 7',close:'M6 6l12 12M6 18L18 6', refresh:'M20 5v6h-6M4 19v-6h6M5 8a8 8 0 0 1 15 3M4 13a8 8 0 0 0 15 3',
    search:'M18 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM16 16l5 5', add:'M12 4v16M4 12h16',
    lock:'M6 10h12q1 0 1 1v9H5v-9q0-1 1-1ZM8 10V7a4 4 0 0 1 8 0v3',
    edit:'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4',link:'M7 17L18 6M8 6h10v10'
  };
  const icon = key => `<svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[key]}"/></svg>`;
  const esc = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
  const tab = () => Object.hasOwn(titles,location.hash.slice(1)) ? location.hash.slice(1) : 'staff';
  const clean = s => s.toLowerCase().replaceAll('ё','е').trim();
  const status = (text,kind='') => `<p class="pd-note ${kind}" role="status">${esc(text)}</p>`;
  let data, key = tab(), query = '', filters = {}, page = 0, canEdit = false, credential = '', accessVersion = 0;
  let editableSections = [];
  let loading = false, saving = false, active, sort = null;
  const size = 25;
  const section = () => data.sections[key];
  const auth = () => window.TrpAccount?.credential() || '';
  const dialog = document.createElement('dialog');
  dialog.id = 'pd-dialog';
  dialog.setAttribute('aria-labelledby','pd-dialog-title');
  document.body.append(dialog);

  function local(value) {
    if (!value) return '—';
    if (/^\d+\/\d+$/.test(value)) return value;
    let parts = value.split(/\s*(?:\||╼+)\s*/);
    if (parts.length === 1 && /^[^/]+\/[a-z]/i.test(value)) parts = value.split('/');
    if (parts.length !== 2) return value;
    return en ? (value.match(/^(\d+) /)?.[0] || '') + parts[1].trim() : parts[0].trim();
  }
  function display(row,j) {
    const v = row.values[j];
    if (key==='blacklist' && j===3) return blockLabels[row.state] || local(v);
    if (key==='blacklist' && j===5 && row.liftedAt) return new Date(row.liftedAt).toLocaleString(t('ru-RU','en-GB'),{timeZone:'Europe/Moscow',dateStyle:'short',timeStyle:'short'});
    if (key==='blacklist' && j===5 && /^бессрочно/i.test(v)) return t('Бессрочно','Permanent');
    if (section().options[j] || (!j && ['pay','norms'].includes(key))) return local(v);
    if (key === 'rules') return v.replace(/\s+(?=\d+\.\s)/g,'\n\n');
    return v || '—';
  }
  function select(name, label, options, value, first, required=false) {
    const list = options?.length ? options.slice() :
      [...new Set(section().rows.map(row=>row.values[name]).filter(Boolean))];
    if (value && !list.includes(value)) list.unshift(value);
    return `<select name="${name}" aria-label="${esc(label)}" ${required?'required':''}><option value="">${esc(first)}</option>${list.map(v =>
      `<option value="${esc(v)}"${value===v?' selected':''}>${esc(local(v))}</option>`).join('')}</select>`;
  }
  async function request(payload, scope) {
    const url = new URL(api);
    const opts = {redirect:'error', cache:'no-store', signal:AbortSignal.timeout(25000)};
    if (payload) {
      opts.method = 'POST';
      opts.credentials = 'include';
      opts.body = new URLSearchParams({payload:JSON.stringify({...payload,system:'project-directory',language:t('ru','en'),workerIdentifier:auth()})});
    } else {
      url.searchParams.set('action','project-directory');
      if (scope) url.searchParams.set('scope',scope);
    }
    const result = await fetch(url,opts).then(r=>r.json());
    if (!result.ok) throw Object.assign(new Error(),{code:result.code});
    return result;
  }
  function avatar(row,name) {
    const id = key==='activity' ? row.discordId : row.values[key==='blacklist'?1:2];
    const initials = Array.from(name).slice(0,2).join('').toUpperCase();
    return `<span aria-hidden="true" class="pd-avatar" data-avatar-id="${esc(id)}" data-tone="${name.codePointAt(0)%5}"><span>${esc(initials)}</span></span>`;
  }
  function showAvatars(container) {
    if (!data.avatars) return;
    for (const node of container.querySelectorAll('.pd-avatar')) {
      const url = data.avatars[node.dataset.avatarId];
      const previous = node.querySelector('img');
      if (!/^https:\/\/(?:cdn\.discordapp\.com|media\.discordapp\.net)\/(?:embed\/)?avatars\//.test(url) ||
          previous?.src===url) continue;
      previous?.remove();
      const image = new Image();
      image.alt = '';
      image.referrerPolicy = 'no-referrer';
      image.decoding = 'async';
      image.loading = 'lazy';
      image.onload = () => image.classList.add('pd-loaded');
      image.onerror = () => image.remove();
      node.append(image);
      image.src = url;
    }
  }
  function refreshAvatars(view) {
    if (!view.avatarsPending) return;
    request(null,'avatars').then(result=>{
      if (data!==view || !result.avatars) return;
      view.avatars = result.avatars;
      showAvatars(root);
      if (dialog.open) showAvatars(dialog);
    }).catch(()=>{}); // The directory remains usable with initials if Discord is offline.
  }
  async function access(force=false) {
    const current = auth();
    if (!force && current === credential) return;
    credential = current;
    const generation = ++accessVersion;
    editableSections = [];
    canEdit = false;
    if (dialog.open) dialog.close();
    if (data) toolbar();
    if (!current) return;
    try {
      const result = await request({action:'access'});
      if (generation === accessVersion && auth() === current) {
        editableSections = Array.isArray(result.editableSections) ? result.editableSections : [];
        canEdit = editableSections.includes(key);
      }
    } catch { /* Leave the public directory readable when Discord is unavailable. */ }
    if (data) toolbar();
  }
  async function load() {
    if (loading) return;
    loading = true;
    root.setAttribute('aria-busy','true');
    if (!data) root.innerHTML = `<h1>${t('База данных','Project directory')}</h1>${status(t('Загружаем данные…','Loading…'))}`;
    else toolbar();
    try {
      const next = await request();
      if (!next.sections?.staff) throw new Error();
      data = next;
      refreshAvatars(next);
      render();
    } catch {
      const message = t('Не удалось обновить данные. Попробуйте ещё раз.','Unable to refresh data. Please try again.');
      if (data) root.querySelector('.pd-message').innerHTML = status(message,'pd-error');
      else root.innerHTML = `<h1>${t('База данных','Project directory')}</h1>${status(message,'pd-error')}<button data-action="refresh">${t('Повторить','Retry')}</button>`;
    } finally {
      loading = false;
      root.setAttribute('aria-busy','false');
      if (data) toolbar();
    }
  }
  function toolbar() {
    const bar = root.querySelector('.pd-actions');
    if (!bar) return;
    const refresh = t('Обновить','Refresh');
    bar.innerHTML = `<span class="pd-access">${icon(canEdit?'edit':'lock')}${canEdit?t('Можно редактировать','Editor'):t('Только просмотр','Read only')}</span>
      <button data-action="refresh" title="${refresh}" aria-label="${refresh}" ${loading?'disabled':''}>${icon('refresh')}</button>
      ${canEdit && key!=='rules'?`<button class="pd-primary" data-action="add">${icon('add')}${t('Добавить','Add')}</button>`:''}`;
  }
  function navigation(keys, current, counts) {
    return `<nav class="pd-tabs ${counts?'':'pd-sub'}" aria-label="${counts?t('Разделы','Sections'):titles.activity}">${keys.map(k=>
      `<a href="#${k}" ${k===current?'aria-current="page"':''}>${counts?icon(k):""}${titles[k]}${counts?`<span>${data.sections[k].rows.length}</span>`:''}</a>`).join('')}</nav>`;
  }
  function render() {
    canEdit = editableSections.includes(key);
    const isActivity = activity.includes(key);
    const choices = {staff:[3,'vehicles'],activity:[3,2],history:[3,4],blacklist:['state']}[key] || [];
    const scope = key === 'blacklist' ? t('Найти по имени, ID или причине','Search by name, ID or reason') : t('Найти по имени, ID или должности','Search by name, ID or position');
    const search = main.includes(key) ? scope : t('Найти в разделе','Search section');
    root.innerHTML = `<div class="pd-heading"><h1>${t('База данных','Project directory')}</h1><div class="pd-actions"></div></div>
      ${navigation(main,isActivity?'activity':key,true)}
      ${isActivity?navigation(activity,key,false):''}
      <div class="pd-message"></div>
      ${key==='rules'?'':`<div class="pd-tools"><label class="pd-search">${icon('search')}<input type="search" autocomplete="off" placeholder="${search}" aria-label="${search}" value="${esc(query)}"></label>
      ${choices.map(j=>j==='state'?select('state',t('Статус','Status'),Object.values(blockLabels),filters[j],t('Все статусы','All statuses')):j==='vehicles'?select(j,t('Транспорт','Vehicle'),columns.staff.slice(4,9),filters[j],t('Все допуски','All licences')):
        select(j,columns[key][j],section().options[j],filters[j],j===2||j===4||key==='staff'?t('Все должности','All positions'):key==='history'?t('Все события','All events'):t('Все статусы','All statuses'))).join('')}</div>`}
      <div class="pd-results"></div>`;
    toolbar();
    results();
  }

  function cell(row,j) {
    if (j === 'vehicles') {
      const names = columns.staff.slice(4,9).filter((_,i)=>row.values[i+4]==='Имеются/Have');
      return `<span class="pd-vehicles">${names.map(n=>`<span data-vehicle="${columns.staff.indexOf(n)}">${n}</span>`).join('') || '—'}</span>`;
    }
    const label = esc(display(row,j));
    if (main.includes(key) && j === lists[key][0]) {
      const sub = key==='activity'? row.values[1]:row.values[key==='blacklist'?1:2];
      return `<span class="pd-person">${avatar(row,display(row,j))}<b>${label}</b><small>${esc(sub)}</small></span>`;
    }
    if (j===3 && main.includes(key) && key!=='staff') {
      const color = key==='blacklist'?({active:'#ef6262',scheduled:'#f6ae45',archived:'#8593a9',expired:'#8593a9'})[row.state]:section().colors[j]?.[section().options[j]?.indexOf(row.values[j])];
      return `<span class="pd-badge" style="--state:${/^#[\da-f]{6}$/i.test(color)?color:'var(--pd-accent)'}">${label}</span>`;
    }
    return label;
  }

  function results() {
    let rows = section().rows.filter(r => (!query || clean(r.values.join(' ')+' '+(r.discordId || '')).includes(clean(query))) &&
      Object.entries(filters).every(([j,v])=>!v || (j==='state'?blockLabels[r.state]===v:j==='vehicles'?r.values[columns.staff.indexOf(v)]==='Имеются/Have':r.values[j]===v)));
    if (sort) {
      const cmp = r => display(r,sort.j).replace(/^(\d\d)\.(\d\d)\.(\d{4})$/, '$3$2$1');
      rows.sort((a,b)=>sort.direction*cmp(a).localeCompare(cmp(b), t('ru','en'),{numeric:true}));
    } else if (key==='history') rows.reverse();
    else if (key==='blacklist') {
      const rank={active:0,scheduled:1,expired:2,archived:3};
      rows.reverse().sort((a,b)=>rank[a.state]-rank[b.state]);
    }
    const total = rows.length;
    page = Math.max(0, Math.min(page, Math.ceil(total / size) - 1));
    const start = page * size;
    const end = Math.min(start + size,total);
    const ids = lists[key];
    let last = -1;
    const header = j => j==='vehicles'?t('Допуски','Licences'):columns[key][j];
    const count = total !== section().rows.length ? `<div class="pd-match"><span>${t('Найдено','Results')} · ${total}</span><button data-action="reset">${t('Сбросить','Reset')} ${icon('close')}</button></div>` : '';
    const grid = count + `<div class="pd-list pd-${key}">
      <div class="pd-head">${ids.map(j=>j==='vehicles'?`<span>${header(j)}</span>`:
        `<button data-sort="${j}">${header(j)}${sort?.j===j?(sort.direction===1?' ↑':' ↓'):icon('sort')}</button>`).join('')}</div>
      ${rows.slice(start,end).map(row=>{
        const group = key==='staff' && !sort && last!==row.level;
        last = row.level;
        return `${group?`<h2>${bands[last]} <span>${rows.filter(v=>v.level===last).length}</span></h2>`:''}
          <button class="pd-row" data-id="${esc(row.id)}">${ids.map(j=>`<span data-caption="${esc(header(j))}">${cell(row,j)}</span>`).join('')}${icon('next')}</button>`;
      }).join('')}</div>`;
    const pages = total > size ? `<div class="pd-pagination"><button data-action="prev" ${page?'':'disabled'}>${t('Назад','Back')}</button>
      <span>${start+1}–${end} ${t('из','of')} ${total}</span><button data-action="next" ${end<total?'':'disabled'}>${t('Далее','Next')}</button></div>` : '';
    root.querySelector('.pd-results').innerHTML = total ? grid+pages :
      status(t('Записей не найдено','No results')) + (query || Object.values(filters).some(Boolean)?`<button data-action="reset">${t('Сбросить фильтры','Clear filters')}</button>`:'');
    showAvatars(root);
  }

  function openRow(id, edit=false) {
    active = section().rows.find(r=>r.id===id);
    if (!active && !edit) return;
    if (edit && !canEdit) return;
    const defaults = columns[key].map((_,j)=>key==='staff' && (j===17 || j===18)? section().options[j]?.[0] ?? (j===17?'0/5':'0/3') :
      key==='staff' && j>=4 && j<=15?'Отсутствуют/Have not':key==='history' && j>=5 && j<=9?"Нет/Don't have":'');
    const row = active || {id:'', values:defaults};
    const block=key==='blacklist';
    if (block && !active) {
      row.values[3]='Активен/Active';
      row.values[4]=new Date(Date.now()+10800000).toISOString().slice(0,16);
    }
    const heading = active ? (main.includes(key)?row.values[lists[key][0]]:display(row,0)):t('Новая запись','New entry');
    const control = (label, name, value, j) => {
      const opt = section().options[j];
      const required = (block && j===6) || j===0 || (main.includes(key) && j<4) || name==='discordId';
      const long = key==='rules' || (key==='history' && j===11) || (key==='blacklist' && j===6) || (['pay','norms'].includes(key) && j>0);
      let field;
      if (!edit) {
        field = `<span>${esc(name==='discordId'?value:display(row,j))}</span>`;
        if (label===roblox && row.link) field = `<a href="${esc(row.link)}" target="_blank" rel="noopener noreferrer">${esc(value)} ${icon('link')}</a>`;
        if (['Имеются/Have','Есть/Have'].includes(value)) field = '<span class="pd-granted">'+esc(local(value))+'</span>';
      } else if (block && j===3) return '<input type="hidden" name="v3" value="Активен/Active">';
      else if (block && (j===4 || j===5)) {
        field = `<input type="datetime-local" required name="${name}" value="${esc(value)}">`;
        label += ' · '+t('МСК','MSK');
      } else if (opt) field = select(name,label,opt,value,'—',required);
      else if (long) field = `<textarea name="${name}" maxlength="${key==='rules'?12000:2000}" ${required?'required':''}>${esc(value)}</textarea>`;
      else {
        const attrs = label===userId?'inputmode="numeric" pattern="[0-9]{15,20}"': name==='link'?'type="url" placeholder="https://www.roblox.com/users/…/profile"':
          key==='activity' && j===12 ? 'placeholder="0:00:00" pattern="[0-9]{1,6}:[0-5][0-9]:[0-5][0-9]"' : '';
        field = `<input name="${name}" ${attrs} value="${esc(value)}" maxlength="2000" ${required?'required':''}>`;
      }
      return `<label class="${long || label===position || name==='link'?'pd-wide':''}"><small>${label}</small>${field}</label>`;
    };
    const close = t('Закрыть','Close');
    const editable = canEdit && !block;
    const canLift = canEdit && block && ['scheduled','active'].includes(active?.state);
    const group = j => {
      const title = key==='staff' ? ({4:t('Транспорт','Vehicles'),9:t('Должностные права','Permissions'),17:t('Дисциплина','Discipline')})[j] :
        key==='activity' && j===5 ? t('Показатели','Metrics') : key==='history' && j===5 ? t('Допуски','Licences') : '';
      return title ? '<h3 class="pd-wide">'+title+'</h3>' : '';
    };
    dialog.innerHTML = `<form><div class="pd-top"><div class="pd-identity">${active && main.includes(key)?avatar(row,heading):""}<div><small>${titles[key]}</small><h2 id="pd-dialog-title">${esc(heading)}</h2></div></div>
      <button type="button" data-action="close" aria-label="${close}">${icon('close')}</button></div>
      <div class="pd-fields ${edit?'pd-edit':''}">
      ${columns[key].map((label,j)=>group(j)+control(label,'v'+j,row.values[j],j)+
        (edit && block && j===5? `<label class="pd-wide pd-permanent"><input type="checkbox" name="permanent"> ${t('Бессрочно','Permanent')}</label>` :'')+
        (block && j===5 && row.liftedAt? `<label class="pd-wide"><small>${t('Снят досрочно. Первоначальный срок','Lifted early. Original end')}</small>${esc(row.values[j])}</label>` :'')+
        (key==='activity' && j===0?control(userId,'discordId',row.discordId || ''):'')+
        (edit && label===roblox?control(t('Ссылка на профиль Roblox','Roblox profile URL'),'link',row.link || ''):'')).join('')}</div>
      <div class="pd-feedback" role="alert"></div>
      <div class="pd-buttons">${edit?
        `${active && key!=='rules'?`<button type="button" class="pd-delete" data-action="delete">${t('Удалить','Delete')}</button>`:''}
         <button type="button" data-action="close">${t('Отмена','Cancel')}</button><button class="pd-primary" type="submit">${t('Сохранить','Save')}</button>`:
        `<button type="button" data-action="close">${close}</button>${canLift?`<button type="button" class="pd-primary" data-action="release">${t("Снять с ЧС","Lift restriction")}</button>`:""}${editable?`<button type="button" class="pd-primary" data-action="edit">${icon('edit')}${t('Изменить','Edit')}</button>`:''}`}
      </div></form>`;
    if (!dialog.open) dialog.showModal();
    showAvatars(dialog);
  }
  async function save(action) {
    if (saving || !canEdit || auth()!==credential) return;
    if (action==='release' && !await window.trpConfirm('release', t('Снять ограничение? Запись останется в архиве ЧС.', 'Lift the restriction? The record will remain in the archive.'))) return;
    if (action==='delete' && !await window.trpConfirm('delete', t('Удалить эту запись из базы проекта?','Delete this record from the directory?'))) return;
    const form = dialog.querySelector('form');
    const input = new FormData(form);
    const feedback = form.querySelector('.pd-feedback');
    const version = accessVersion;
    const buttons = form.querySelectorAll('button');
    saving = true;
    buttons.forEach(b=>b.disabled=true);
    feedback.textContent = t('Сохранение…','Saving…');
    try {
      const next = await request({action,section:key,id:active?.id || '',revision:data.revision,
        values:columns[key].map((_,i)=>i===5 && input.has('permanent')?'Бессрочно.':input.get('v'+i)),link:input.get('link'),discordId:input.get('discordId')});
      if (version!==accessVersion) return;
      data = next;
      refreshAvatars(next);
      dialog.close();
      page = 0;
      render();
      root.querySelector('.pd-message').innerHTML = status(action==='release'?t('Ограничение снято. Запись сохранена в архиве ЧС.','Restriction lifted and archived.'):action==='delete'?t('Запись удалена','Deleted'):t('Изменения сохранены','Saved'));
    } catch (error) {
      const messages = {
        FORBIDDEN:t('Нет прав на редактирование.','Editing access denied.'),
        PROJECT_BLACKLIST:t('Приём невозможен. Пользователь находится в ЧС проекта.','This user is on the project blacklist.'),
        DUPLICATE:t('Такой сотрудник уже есть в разделе.','This employee is already listed.'),
        INVALID_LINK:t('Укажите ссылку на профиль Roblox.','Enter a Roblox profile URL.'),
        STAFF_ORDER:t('Этот номер приказа уже занят.','Order number already used.'),
        STALE_DIRECTORY:t('База изменилась. Скопируйте свои правки и обновите страницу перед повторным сохранением.','Data has changed. Copy your edits and reload before saving again.'),
        INVALID_PERIOD:t('Проверьте срок ограничения по Москве.','Check the period in Moscow time.'),
        INVALID_INPUT:t('Проверьте заполненные поля.','Check the fields.')
      };
      if (error.code==='FORBIDDEN') { editableSections=[]; canEdit=false; toolbar(); }
      feedback.textContent = messages[error.code] || t('Не удалось подтвердить сохранение. Проверьте запись после обновления.','Save not confirmed. Refresh and check the record.');
    } finally {
      saving = false;
      buttons.forEach(b=>b.disabled=!canEdit && b.dataset.action!=='close');
    }
  }
  dialog.addEventListener('change',e=>{
    if (e.target.name==='permanent') {
      const field=dialog.querySelector('[name="v5"]');
      field.disabled=field.closest('label').hidden=e.target.checked;
    }
  });
  dialog.addEventListener('cancel',e=>{ if (saving) e.preventDefault(); });
  dialog.addEventListener('submit',e=>{ e.preventDefault(); save('save'); });
  dialog.addEventListener('click',e=>{
    const action = e.target.closest('button')?.dataset.action;
    if (action==='close') dialog.close();
    if (action==='edit') openRow(active.id,true);
    if (action==='delete') save('delete');
    if (action==='release') save('release');
  });
  function reset() { query=''; filters={}; sort=null; page=0; if (data) render(); }
  root.addEventListener('click',e=>{
    const b = e.target.closest('button');
    if (!b) return;
    const {id,action,sort:col} = b.dataset;
    if (id) return openRow(id);
    if (action==='add') return openRow('',true);
    if (action==='refresh') { load(); access(true); return; }
    if (action==='reset') return reset();
    if (col!==undefined) {
      const j = Number(col);
      sort = sort?.j!==j ? {j,direction:1} : sort.direction===1 ? {j,direction:-1} : null;
      page=0; results();
    }
    if (action==='prev' || action==='next') {
      page += action==='next'?1:-1; results();
      root.scrollIntoView({block:'start'});
    }
  });
  root.addEventListener('input',e=>{ if (e.target.type==='search') { query=e.target.value; page=0; results(); } });
  root.addEventListener('change',e=>{ if (e.target.matches('select')) { filters[e.target.name]=e.target.value; page=0; results(); } });
  window.addEventListener('hashchange',()=>{ if (tab()!==key) { dialog.close(); key=tab(); reset(); } });
  for (const name of ['trp-account-change','trp-account-ready']) document.addEventListener(name,()=>access());
  access();
  load();
})();
