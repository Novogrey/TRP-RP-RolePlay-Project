(() => {
  'use strict';
  let active;
  const esc = text => String(text ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const date = key => key.split('-').reverse().join('.');
  const now = () => new Date(Date.now() + 10800000).toISOString().slice(11, 16);
  const routeId = value => String(value || '').trim().replace(/^№\s*/,'').replace(/^10[aа]$/i,'10А').replace(/^14[kк]$/i,'14К');
  const options = (list, value) => list.map(([k, v]) =>
    `<option value="${esc(k)}" ${String(value) === String(k) ? 'selected' : ''}>${esc(v)}</option>`).join('');
  const btn = (key, label, style = 'secondary') =>
    `<button type="button" class="admin-${style}-button" data-do="${key}">${label}</button>`;

  async function open(root, post, language) {
    reset();
    const session = { root };
    active = session;
    const t = (ru, en) => language === 'en' ? en : ru;
    const labels = {
      name: t('Ник Roblox','Roblox name'), category: t('Категория','Category'), vehicle: t('Борт №','Fleet no.'),
      route: t('Маршрут','Route'), change: t('Смена маршрута','New route'), place: t('Отстойник','Terminus'),
      laps: t('Круги','Laps'), changeLaps: t('Круги после смены','New route laps'),
      arrival: t('Приход','Arrival'), departure: t('Уход','Departure'), reason: t('Причина ухода','Reason for leaving'),
      model: t('Модель','Model'), stationRole: t('Должность ДКС на смене','Shift position'),
      driver: t('Ник Roblox','Roblox name'), note: t('Замечания','Remarks'), author:t('Проверил','Dispatcher'),
      status: t('Статус троллейбуса','Trolleybus status'), position: t('Отдел','Team'), trainee: t('Стажёр','Trainee'), absent: t('Неявка','Absent')
    };
    const get = selector => root.querySelector(selector);
    let shifts = [], doc, dirty = false, saving = null, version = 0, review = '', busy = false;
    const mine = () => active === session;
    root.innerHTML = `<div class="dtu-top"><h2>${t('Сменный журнал ДТУ','DTC shift log')}</h2>
      <div class="dtu-actions"><select aria-label="${t('Дата смены','Shift date')}" id="dtu-picker"></select>
      <button type="button" class="admin-secondary-button" data-do="sandbox" hidden>${t('Тестовая таблица','Test journal')}</button>
      ${btn('refresh', t('Обновить','Refresh'))}</div></div>
      <div role="status" id="dtu-alert"></div><fieldset id="dtu-content"></fieldset>
      <dialog id="dtu-modal"></dialog>`;
    const panel = get('#dtu-content'), picker = get('#dtu-picker'), modal = get('#dtu-modal');
    function notice(message = '', error = false) {
      get('#dtu-alert').textContent = message;
      get('#dtu-alert').classList.toggle('is-error', error);
    }
    function lastSaved(message) {
      const field = get('#dtu-saved');
      if (field) field.textContent = message;
    }
    const editable = () => doc && (doc.canEdit || doc.stationToken);
    const canInspect = i => doc.canEdit || (doc.stationToken && doc.stationIndex === i);
    const stationName = station => station.name;
    function changed() {
      if (doc.sandbox || !editable()) return;
      dirty = session.dirty = true;
      review = '';
      version++;
      lastSaved(t('Есть изменения','Unsaved changes'));
      clearTimeout(session.timer);
      session.timer = setTimeout(() => save().catch(e => notice(e.message, true)), 2000);
    }
    function data() {
      if (doc.stationToken) {
        const row = doc.staff[doc.stationIndex];
        return {stationToken:doc.stationToken,checks:(row.checks || []).filter(c=>!c.place || c.place===row.place)};
      }
      return {
        drivers: doc.drivers, staff: doc.staff, dispatcherRole: doc.dispatcherRole,
        revision: doc.revision, seen: doc.seen, checkVersions:doc.checkVersions
      };
    }
    function mergeUpdates(result, snapshot) {
      if (result.stationToken) doc.stationToken = result.stationToken;
      if (result.checkVersions) doc.checkVersions = result.checkVersions;
      if (!result.merged?.length) return;
      for (const {index,checks} of result.merged) {
        const row = snapshot[index];
        if (row && doc.staff.includes(row)) row.checks = checks;
      }
      redrawTable('staff');
    }
    async function save() {
      clearTimeout(session.timer);
      if (saving) await saving;
      if (!dirty || !editable() || doc.sandbox || !mine()) return;
      const snapshot = version;
      const staff = doc.staff.slice();
      lastSaved(t('Сохранение…','Saving…'));
      saving = post({ action:'save', id:doc.shift.id, ...data() }).then(result => {
        if (!mine()) return;
        doc.revision = result.revision;
        mergeUpdates(result,staff);
        if (version === snapshot) {
          dirty = session.dirty = false;
          lastSaved(t('Черновик сохранён','Draft saved'));
        }
      }).catch(async e => {
        lastSaved(t('Не сохранено','Not saved'));
        if (mine() && e.code === 'INVALID_VEHICLE') {
          // Keep the unsaved draft while replacing stale fleet choices.
          const result = await post({action:'load',id:doc.shift.id}).catch(() => null);
          if (result && mine()) {
            doc.fleet = result.fleet;
            doc.fleetModels = result.fleetModels;
            if (doc.canEdit) redrawTable('drivers');
            if (modal.open && modal.querySelector('.dtu-inspect')) modal.close();
          }
        }
        throw e;
      }).finally(() => { saving = null; });
      await saving;
    }
    function input(row, key, title = labels[key], type = 'text', attrs = '') {
      return `<input type="${type}" data-key="${key}" aria-label="${title}" value="${esc(row[key])}" ${attrs}>`;
    }
    function modelFor(vehicle) {
      return Object.hasOwn(doc.fleetModels || {},vehicle) ? doc.fleetModels[vehicle] : '';
    }
    function chipStyle(color, ink) {
      if (!/^[\da-f]{6}$/i.test(color)) return '';
      const [r,g,b] = color.match(/../g).map(v=>parseInt(v,16));
      const text = ink || (r*.299+g*.587+b*.114 > 119 ? '111827' : 'ffffff');
      return `--chip:#${color};--ink:#${text}`;
    }
    function shortLabel(menu,key,label) {
      if (menu === 'driver') return t(key+' категория','Class '+key);
      if (menu === 'status') return key==='active' ? t('Эксплуатируется','Working') : t('Не работает','Not working');
      if (menu === 'depots') return key===doc.rules.menus.depots[0][0] ? t('Главный парк','Main depot') : t('Парк Хардбасс','Hardbass depot');
      if (menu === 'places' && label.endsWith('(HMC)')) return 'HMC';
      if (['ДКС','ДТУ','ДТД','ОБД','stationRole'].includes(menu)) {
        const lang = /English/.test(label) ? 'EN' : 'RU';
        if (/стаж[её]р|trainee/i.test(label)) return lang+' · '+t('Стажёр','Trainee');
        if (/запасной|reverse|reserve/i.test(label)) return lang+' · '+t('Запасной','Reserve');
        if (/основной|main/i.test(label)) return lang+' · '+t('Основной','Main');
        if (menu==='ОБД') return lang+' · '+(/диспетчер|dispatcher/i.test(label) ? t('Диспетчер','Dispatcher') : t('Сотрудник','Officer'));
      }
      return label;
    }
    // A native select keeps arrow-key navigation, type-ahead and the mobile picker.
    // The closed chip uses a short caption. The list always shows the full names.
    function pick(row, key, menu, {title=labels[key], blank='—', check=false, disabled=()=>false}={}) {
      const current = ['routes','checkRoutes'].includes(menu) ? routeId(row[key]) : String(row[key] || '');
      const choices = [...doc.rules.menus[menu]];
      if (blank != null) choices.unshift(['',blank]);
      // Keep old manually-entered values visible until explicitly replaced.
      if (current && !choices.some(([k])=>k===current)) choices.push([current,current]);
      const items = choices.map(([k,label,color,ink])=>{
        const style = chipStyle(color,ink);
        const short = k ? shortLabel(menu,k,label) : label;
        return `<option value="${esc(k)}" data-caption="${esc(short)}" style="${style}"
          ${current===k?'selected':''} ${disabled(k)?'disabled':''}><span>${esc(label)}</span></option>`;
      }).join('');
      return `<span class="dtu-choice"><select ${check?'name':'data-key'}="${key}" aria-label="${esc(title)}"
        data-menu="${menu}">${items}</select><span aria-hidden="true" class="dtu-chip"></span></span>`;
    }
    function showChoice(el) {
      const item = el.selectedOptions[0];
      const chip = el.nextElementSibling;
      chip.textContent = item?.dataset.caption || '—';
      chip.style.cssText = item?.style.cssText || '';
      el.title = item?.textContent || '';
    }
    function paintChoices(scope) {
      scope.querySelectorAll('select[data-menu]').forEach(showChoice);
    }
    function modelChip(vehicle) {
      const name = modelFor(vehicle);
      const item = doc.rules.menus.models.find(([key])=>key===name);
      return `<span class="dtu-model" style="${chipStyle(item?.[2])}" title="${esc(name)}">${esc(name)}</span>`;
    }
    function tick(row, key) {
      return `<label class="dtu-check"><input type="checkbox" data-key="${key}" ${row[key] ? 'checked' : ''}>${labels[key]}</label>`;
    }
    function time(row, key) {
      return `<div class="dtu-time">${input(row,key,labels[key],'time')}
        <button type="button" data-time="${key}">${t('Сейчас','Now')}</button></div>`;
    }
    function removeButton() {
      return `<button type="button" data-do="delete" aria-label="${t('Убрать строку из журнала','Delete log entry')}">×</button>`;
    }
    function fleetSelect(vehicle, check = false) {
      const current = String(vehicle || '');
      const missing = current && !doc.fleet.includes(current);
      const registered = check ? new Set(doc.drivers.filter(d=>!d.absent).map(d=>String(d.vehicle))) : new Set();
      const choices = numbers => options(numbers.map(n=>[n,n]),current);
      const group = (title, items) => items.length ? `<optgroup label="${title}">${choices(items)}</optgroup>` : '';
      return `<select ${check ? 'name="vehicle" required' : 'data-key="vehicle"'} aria-label="${labels.vehicle}"
        ${missing ? 'aria-invalid="true"' : ''}>
        <option value="">${doc.fleet.length ? t('Выбрать','Select') : t('Нет машин','No vehicles')}</option>
        ${missing ? `<option value="${esc(current)}" selected disabled>${esc(current)} · ${t('Недоступен','Unavailable')}</option>` : ''}
        ${registered.size ? group(t('На смене','On shift'), doc.fleet.filter(n=>registered.has(n))) +
          group(t('Остальные','Others'), doc.fleet.filter(n=>!registered.has(n))) : choices(doc.fleet)}</select>`;
    }
    function driver(row) {
      return [
        input(row,'name',labels.name,'text','maxlength="20" autocomplete="off"') + tick(row,'absent'),
        pick(row,'category','driver') + tick(row,'trainee'),
        fleetSelect(row.vehicle) + modelChip(row.vehicle),
        pick(row,'status','status',{blank:null}) + pick(row,'place','places'),
        pick(row,'route','routes') + pick(row,'change','routes',{blank:t('Замена','New route')}),
        input(row,'laps',labels.laps,'number','min="0" max="999" placeholder="0"') +
        input(row,'changeLaps',labels.changeLaps,'number','min="0" max="999" placeholder="0"'),
        time(row,'arrival'),time(row,'departure'),input(row,'reason',labels.reason,'text','maxlength="240"'),removeButton()
      ];
    }
    function grid(title, heads, rows, type) {
      return `<div class="dtu-scroll" tabindex="0"><table class="dtu-${type}" aria-label="${title}">
        <thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>
        ${rows.map(({i, cells, absent}) => `<tr ${i == null ? '' : `data-row="${i}" data-type="${type}"`} class="${absent ? 'absent' : ''}">
          ${cells.map((content,k) => `<td data-label="${heads[k]}">${content}</td>`).join('')}</tr>`).join('')}
        </tbody></table></div>`;
    }
    function team(position, title) {
      const heads = [t('Ник Discord','Discord name')];
      const category = position === 'ОБД' ? t('Должность','Position') : labels.category;
      if (position !== 'Контролёр') heads.push(category);
      if (position === 'ДТУ') heads.push(t('Дата','Date'));
      if (position === 'ДТД') heads.push(t('Депо','Depot'));
      if (position === 'ДКС') heads.push(labels.stationRole,labels.place);
      const timed = ['ДКС','ОБД','Контролёр'].includes(position);
      if (timed) heads.push(labels.arrival,labels.departure);
      if (position === 'ДКС') heads.push(t('Проверки','Inspections'));
      heads.push('');
      const rows = [];
      if (position === 'ДТУ') rows.push({ cells: [`<b>${esc(doc.dispatcher)}</b>`,
        pick(doc,'dispatcherRole','ДТУ',{title:t('Должность ДТУ','Dispatcher role')}), date(doc.shift.date),''] });
      doc.staff.forEach((row,i) => {
        if (row.position !== position) return;
        const dks = position === 'ДКС';
        const cells = [input(row,'name','Discord','text',dks ? `placeholder="${t('Ник или ID','Name or ID')}"` : '') +
          (dks ? tick(row,'absent') : '')];
        if (position !== 'Контролёр') cells.push(pick(row,'category',position,{title:category}) + (dks ? tick(row,'trainee') : ''));
        if (position === 'ДТУ') cells.push(date(doc.shift.date));
        if (position === 'ДТД') cells.push(pick(row,'place','depots',{title:t('Депо','Depot')}));
        if (dks) cells.push(pick(row,'stationRole','stationRole'),pick(row,'place','posts',{blank:t('Назначить','Assign')}));
        if (timed) cells.push(time(row,'arrival'),time(row,'departure'));
        if (dks) {
          const n = row.checks?.length || 0;
          const count = `${n} / ${doc.rules.dksTarget}`;
          const label = t('Проверки ДКС','Inspections') + ' · ' + (row.name || '') + ' · ' + count;
          cells.push(`<button type="button" class="admin-secondary-button" data-do="checks" aria-label="${esc(label)}">
            ${count} ${n >= doc.rules.dksTarget ? '✓' : '+'}</button>`);
        }
        cells.push(removeButton());
        rows.push({i, cells, absent:row.absent});
      });
      return `<section class="dtu-team" data-team="${position}">
        <div class="dtu-sub"><h3>${title} <small>${rows.length}</small></h3>
        ${btn('add-staff',t('+ Добавить','+ Add'))}</div>
        ${position === 'ДКС' && rows.length ? `<small class="dtu-hint">${t(
          'Нажмите на счётчик, чтобы записать проверку. За ' + doc.rules.dksTarget + ' проверок и час работы в одной части смены положена премия +' + doc.rules.bonus + '.',
          'Select the counter to log a vehicle. Complete ' + doc.rules.dksTarget + ' inspections and work one hour in either part to earn a +' + doc.rules.bonus + ' bonus.')}</small>` : ''}
        ${rows.length ? grid(title,heads,rows,'staff') : `<p class="dtu-empty">${t('Нет сотрудников','No staff')}</p>`}
        </section>`;
    }
    function table(type) {
      if (type === 'staff') {
        return `<div class="dtu-teams">${team('ДТУ',t('ДТУ','DTC'))}${team('ДТД',t('ДТД','TDD'))}
          ${team('ДКС',t('ДКС','DFS'))}<section id="dtu-stations">${stationTables()}</section>
          ${team('ОБД',t('ОБД','TSD'))}${team('Контролёр',t('Контролёры','Inspectors'))}</div>`;
      }
      const heads = [labels.name,labels.category,labels.vehicle,t('Статус / отстойник','Status / terminus'),labels.route,
        labels.laps,labels.arrival,labels.departure,labels.reason,''];
      const title = t('Водители','Drivers');
      const rows = doc.drivers.map((row,i) => ({i, cells:driver(row), absent:row.absent}));
      return `<div class="dtu-sub"><h3>${title} <small>${rows.length}</small></h3>
        ${btn('add-driver',t('+ Водитель','+ Driver'))}</div>
        ${rows.length ? grid(title,heads,rows,type) : `<p class="dtu-empty">${doc.canEdit ? t('Водителей пока нет. Добавьте строку вручную.','No drivers yet. Add one manually.') : t('Нет водителей','No drivers')}</p>`}`;
    }
    function stationTables() {
      const stations = doc.rules.stations || [];
      const fields = ['driver','model','category','vehicle','route','arrival','departure','note','author'];
      const own = doc.staff[doc.stationIndex];
      const members = doc.staff.map((row,i)=>({row,i})).filter(m=>m.row.position==='ДКС');
      const station = s => {
        const people = members.filter(m=>m.row.place===s.name);
        const entries = members.flatMap(({row})=>(row.checks || []).filter(c=>(c.place || row.place)===s.name)
          .map(c=>({...c,author:row.name})));
        const routeList = nums => nums.map(r=>'№'+r).join(' · ');
        const lines = [routeList(s.routes), s.via && t('через станцию ','via ') + routeList(s.via)].filter(Boolean).join(' / ');
        const mine = own && own.place===s.name;
        const buttons = people.filter(m=>canInspect(m.i) && !m.row.absent).map(({row,i})=>
          `<button type="button" class="admin-secondary-button" data-do="checks" data-index="${i}">${t('+ Записать проверку','+ Record inspection')}${people.length>1 ? ' · '+esc(row.name) : ''}</button>`).join('');
        const report = doc.stationOnly ? (own.stationRole ? esc(own.stationRole)+' · ' : '') + t('За смену','This shift') + ' · ' + (entries.length + (doc.previousCount || 0)) + ' / ' + doc.rules.dksTarget :
          people.length ? people.map(({row})=>esc(row.name)).join(', ') : t('ДКС не назначен','No dispatcher assigned');
        const title = esc(stationName(s));
        return `<details class="dtu-station" data-station="${esc(s.name)}" ${mine || entries.length ? 'open' : ''}>
          <summary><b>${title}</b><small>${esc(lines)}</small><span>${t('Проверок','Checks')} · ${entries.length}</span></summary>
          <div class="dtu-station-bar"><span>${report}</span>${buttons}</div>
          <div class="dtu-scroll"><table class="dtu-inspections" aria-label="${title}">
          <thead><tr>${fields.map(k=>`<th>${labels[k]}</th>`).join('')}</tr></thead>
          <tbody>${entries.length ? entries.reverse().map(c=>`<tr>${fields.map(k=>
            `<td data-label="${labels[k]}">${esc((k==='arrival'?c.time:c[k]) || '—')}</td>`).join('')}</tr>`).join('') :
          `<tr><td colspan="${fields.length}">${t('Пока нет проверок','No inspections yet')}</td></tr>`}</tbody></table></div></details>`;
      };
      if (doc.stationOnly) return stations.filter(s=>s.name===own.place).map(station).join('');
      return `<h4>${t('Конечные станции','Terminals')}</h4>${stations.map(station).join('')}`;
    }
    function refreshStations() {
      const section = get('#dtu-stations');
      if (!section) return;
      const opened = new Set([...section.querySelectorAll('details[open]')].map(el=>el.dataset.station));
      section.innerHTML = stationTables();
      section.querySelectorAll('details').forEach(el=>{ if (opened.has(el.dataset.station)) el.open = true; });
    }
    function redrawTable(type) {
      if (doc.stationOnly) return refreshStations();
      get('#dtu-' + type).innerHTML = table(type);
      paintChoices(get('#dtu-' + type));
    }
    function viewerMode() {
      panel.querySelectorAll('input,select').forEach(el => { el.disabled = true; });
      panel.querySelectorAll('button:not([data-do=checks]),.dtu-bottom,.dtu-hint').forEach(el => el.remove());
    }
    function inspections(index) {
      const row = doc.staff[index];
      const checks = row.checks || [];
      const station = doc.rules.stations?.find(s=>s.name===row.place);
      const numbers = station ? [...station.routes,...(station.via || [])] : [];
      const offStation = key => !doc.canEdit && /^\d/.test(key) && !numbers.includes(key);
      dialog(t('Проверки ДКС','Inspections') + ' · ' + (checks.length + (doc.previousCount || 0)) + ' / ' + doc.rules.dksTarget, `
        <p>${esc(row.name)} · ${esc(station ? stationName(station) : row.place)}</p>
        <p>${t('Записывайте каждую проверку отдельно. Одну машину можно проверить несколько раз.',
          'Record each inspection separately. A vehicle may be inspected more than once.')}</p>
        <form class="dtu-inspect">
          <label>${labels.vehicle}${fleetSelect('',true)}</label>
          <label>${labels.model}${pick({},'model','models',{check:true})}</label>
          <label>${labels.route}${pick({},'route','checkRoutes',{check:true,disabled:offStation})}</label>
          <label>${labels.driver}<input name="driver" maxlength="20" autocomplete="off" pattern="[A-Za-z0-9_]{1,20}"></label>
          <label>${labels.category}${pick({},'category','driver',{check:true})}</label>
          <label>${labels.arrival}, ${t('МСК','MSK')}<input name="time" type="time" value="${now()}" required></label>
          <label>${labels.departure}, ${t('МСК','MSK')}<input name="departure" type="time"></label>
          <label class="dtu-note">${labels.note}<input name="note" maxlength="160" placeholder="${t('Необязательно','Optional')}"></label>
          <button type="submit" class="admin-primary-button">${t('Записать','Record')}</button>
        </form>
        <ol class="dtu-history">${checks.map((c,i) => `<li><span>№${esc(c.vehicle)}${c.model?' · '+esc(c.model):''}${c.route ? ' · '+labels.route+' '+esc(c.route) : ''}
          ${c.driver || c.category ? '<small>'+esc([c.driver,c.category && labels.category+' '+c.category].filter(Boolean).join(' · '))+'</small>' : ''}
          ${c.place && c.place !== row.place ? '<small>'+esc(c.place)+'</small>' : ''}${c.note ? '<small>'+esc(c.note)+'</small>' : ''}</span>
          <time>${esc(c.time)}${c.departure?'–'+esc(c.departure):''}</time>${!doc.canEdit && c.place && c.place !== row.place ? '' :
          `<button type="button" class="admin-secondary-button" data-undo="${i}">${t('Убрать','Remove')}</button>`}</li>`).reverse().join('')}</ol>`);
      const form = modal.querySelector('form');
      if (!canInspect(index) || row.absent || !station && doc.rules.stations) {
        form.previousElementSibling.remove();
        form.remove();
        modal.querySelectorAll('[data-undo]').forEach(button=>button.remove());
        return;
      }
      const vehicle = form.elements.vehicle;
      paintChoices(form);
      form.oninput = event => {
        if (event.target.dataset.menu) showChoice(event.target);
      };
      function update() {
        changed();
        if (doc.canEdit) redrawTable('staff');
        else if (doc.stationOnly) refreshStations();
        else {
          redrawTable('staff');
          viewerMode();
          addStationSave();
        }
        inspections(index);
      }
      vehicle.onchange = () => {
        const matches = doc.drivers.filter(d=>vehicle.value && !d.absent && String(d.vehicle)===vehicle.value);
        const driver = matches.length===1 ? matches[0] : null;
        const route = routeId(driver?.change || driver?.route);
        const fields = form.elements;
        fields.route.value = !offStation(route) && doc.rules.menus.checkRoutes.some(([key])=>key===route) ? route : '';
        fields.driver.value = driver?.name || '';
        fields.category.value = driver?.category || '';
        const model = modelFor(vehicle.value);
        fields.model.querySelector('[data-extra]')?.remove();
        if (model && !doc.rules.menus.models.some(([key])=>key===model)) {
          const extra = new Option(model,model);
          extra.dataset.extra = '';
          fields.model.add(extra);
        }
        fields.model.value = model;
        paintChoices(form);
      };
      form.onsubmit = e => {
        e.preventDefault();
        if (!doc.fleet.includes(vehicle.value)) {
          vehicle.setCustomValidity(t('Выберите действующий борт.','Choose an in-service vehicle.'));
          return vehicle.reportValidity();
        }
        const check = Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]).filter(([,v])=>v));
        (row.checks ||= []).push(check);
        update();
      };
      vehicle.oninput = () => vehicle.setCustomValidity('');
      modal.querySelector('.dtu-history').onclick = e => {
        const remove = e.target.closest('[data-undo]');
        if (!remove) return;
        checks.splice(Number(remove.dataset.undo),1);
        update();
      };
      vehicle.focus();
    }
    function addStationSave() {
      panel.insertAdjacentHTML('beforeend',`<div class="dtu-bottom"><span id="dtu-saved">${dirty ? t('Есть изменения','Unsaved changes') : ''}</span>
        ${btn('save',t('Сохранить проверки','Save inspections'),'primary')}</div>`);
    }
    function render() {
      if (!doc) {
        panel.innerHTML = `<p class="dtu-empty">${shifts.length ? t('Выберите дату смены.','Select a shift date.') :
          t('У вас нет назначенных смен или РП-сессий.','You have no assigned shifts or RP sessions.')}</p>`;
        return;
      }
      const s = doc.shift;
      if (s.status === 'pending' && doc.canEdit) {
        panel.innerHTML = `<p class="dtu-empty">${t('Отчёт зафиксирован. Можно продолжить отправку и начисление поинтов.',
          'Report saved. Resume delivery and payments.')}</p>${btn('retry',t('Продолжить завершение','Resume'),'primary')}`;
        return;
      }
      const status = doc.sandbox ? t('Тестовая таблица','Test journal') :
        s.status === 'pending' ? t('Завершение','Closing') :
        s.status === 'ongoing' ? t('Идёт смена','In progress') : t('Назначена','Scheduled');
      const reg = s.eventType !== 'rp_session';
      const emptyFleet = doc.fleet?.length === 0 && (doc.canEdit || doc.stationOnly || doc.stationToken)
        ? `<p class="dtu-who" role="status">${t('В базе нет машин со статусом «Эксплуатируется». После смены статуса обновите журнал, чтобы выбрать бортовой номер.',
          'No vehicles are in service. After changing a vehicle’s status, refresh the log to select its fleet number.')}</p>` : '';
      if (doc.stationOnly) {
        panel.innerHTML = `<div class="dtu-head"><b>${t('Моя конечная','My terminal')} · ${esc(doc.staff[0].name)}</b>
          <span>${esc(s.start)}–${esc(s.end)} ${t('МСК','MSK')}</span></div>
          <div class="dtu-who">${t('ДТУ','DTC')} · ${esc(doc.dispatcher)}<small>${t('Проверки сохраняются автоматически.','Inspections are saved automatically.')}</small></div>
          ${emptyFleet}<section id="dtu-stations">${stationTables()}</section>`;
        addStationSave();
        return;
      }
      panel.innerHTML = `<div class="dtu-head">
        <div><span class="dtu-badge">${status}</span> <b>${esc(s.start)}–${esc(s.end)} ${t('МСК','MSK')}</b>
          ${s.breakStart ? `<small>${t('Перерыв','Break')} ${esc(s.breakStart)}–${esc(s.breakEnd)}</small>` : ''}
          ${s.threadUrl ? `<a href="${esc(s.threadUrl)}" target="_blank" rel="noopener">${esc(s.code)} ↗</a>` : ''}</div>
        ${doc.canEdit ? `<div class="dtu-actions dtu-commands">
          ${s.status === 'assigned' || doc.sandbox ? btn('start',t('Начать смену','Start shift'),'primary') : ''}
          ${btn('edit-time',t('Время и перерыв','Time and break'))}
          ${doc.participants?.length ? btn('participants',t('Снять с регистрации','Remove participants')) : ''}
          ${doc.canTransfer ? btn('owner',t('Передать смену','Transfer shift')) : ''}
          ${btn('cancel',t('Отменить смену','Cancel shift'),'danger')}
          ${s.status === 'ongoing' ? btn('review',t('Завершить смену','End shift'),'primary') : ''}
        </div>` : ''}
        </div>
        <div class="dtu-who"><span>${t('Диспетчер','Dispatcher')} <b>${esc(doc.dispatcher)}</b></span>
          <small>${doc.sandbox ? t('Учебный режим. Изменения не сохраняются, отправка и выплаты выключены.','Test mode. Saving, sending and payments are off.') :
          doc.stationToken ? t('Можно менять проверки своей станции','Edit your own inspections') :
          !doc.canEdit ? t('Только просмотр','Read only') :
          reg ? t('Данные из регистраций можно исправить вручную.','Registration details can be edited.') :
          t('РП-сессия · заполните журнал вручную.','RP session · fill in the log manually.')}</small></div>
        ${emptyFleet}<section id="dtu-drivers">${table('drivers')}</section>
        <section id="dtu-staff">${table('staff')}</section>
        <div class="dtu-bottom"><div><b>${t('Завершение смены','End shift')}</b>
          <small>${t('Сначала проверьте выплаты. После подтверждения бот отправит Excel в ветку смены.','Check payments before confirming. The bot will post the Excel file in the shift thread.')}</small></div>
          <div class="dtu-actions"><span id="dtu-saved"></span>${btn('save',t('Сохранить','Save'))}
          ${btn('review',t('Отправить и закончить смену','Send and end shift'),'primary')}</div></div>`;
      paintChoices(panel);
      if (!doc.canEdit) {
        viewerMode();
        if (doc.stationToken) addStationSave();
      } else if (doc.sandbox) {
        panel.querySelectorAll('.dtu-head button,.dtu-bottom button').forEach(el => { el.disabled = true; });
        panel.querySelector('.dtu-bottom small').textContent = t('Это тестовая таблица. При выходе правки исчезнут.','Test data is discarded when you leave.');
      }
    }

    function dialog(title, body) {
      modal.innerHTML = `<div class="dtu-sub"><h3>${title}</h3>${btn('close',t('Назад','Back'))}</div>${body}`;
      if (!modal.open) modal.showModal();
    }
    function controls(action) {
      if (action === 'participants') {
        return dialog(t('Снять с регистрации','Remove participants'),
          `<p>${t('Отметьте до 25 участников. Бот уведомит их в Discord.','Select up to 25 participants. The bot will notify them on Discord.')}</p>
          <div class="dtu-roster">${doc.participants.map(r=>`<label><input type="checkbox" name="participant" value="${esc(r.id)}">
          <span>${esc(r.name || r.id)}</span><small>${r.vehicle ? '№' + esc(r.vehicle) : ''}</small></label>`).join('')}</div>
          ${btn('remove', t('Снять выбранных','Remove selected'),'danger')}`);
      }
      if (action === 'owner') {
        if (!doc.canTransfer) return;
        return dialog(t('Передать смену','Transfer shift'), `<p>${t('Сейчас сменой управляет','Current organizer')} — ${esc(doc.dispatcher)}</p>
          <div class="dtu-actions"><label>Discord ID <input name="owner" inputmode="numeric" maxlength="20" required pattern="[0-9]{16,20}"></label>
          ${btn('transfer',t('Передать','Transfer'),'primary')}</div>`);
      }
      const s = doc.shift;
      const fields = [['start',t('Начало','Start')], ['end',t('Окончание','End')],
        ['breakStart',t('Начало перерыва','Break start')],['breakEnd',t('Конец перерыва','Break end')]];
      dialog(t('Время и перерыв','Time and break'), `<p>${t('Московское время. Для смены от 4 часов нужен перерыв.','Moscow time. Shifts of 4 hours or more require a break.')}</p>
        <div class="dtu-schedule">${fields.map(([k,label]) => `<label>${label}<input type="datetime-local" name="${k}At"
          ${k.startsWith('break') ? '' : 'required'} value="${s[k] ? esc((s[k+'Date'] || s.date)+'T'+s[k]) : ''}"></label>`).join('')}</div>
        ${btn('schedule',t('Сохранить расписание','Save schedule'),'primary')}`);
    }
    function showReview(result) {
      review = result.review;
      dialog(t('Проверка начислений','Review payments'),`<p>${esc(doc.shift.code)} · ${esc(doc.dispatcher)}</p>
        <div class="dtu-scroll"><table class="dtu-pay"><thead><tr>
        ${[t('Участник','Participant'),t('Мин.','Min.'),t('Зарплата','Pay'),t('Премия','Bonus'),t('Основание','Reason')].map(h=>`<th>${h}</th>`).join('')}
        </tr></thead><tbody>${result.payments.map(d=>`<tr><td>${d.position === 'ДКС' ? t('ДКС · ','DFS · ') : ''}${esc(d.name)}</td><td>${d.minutes}</td><td>${d.salary}</td>
        <td>${d.bonus || '—'}</td><td>${esc(d.note)}</td></tr>`).join('')}</tbody></table></div>
        <h4>${t('Получателей','Recipients')} — ${result.paid} · ${t('Поинтов','Points')} — ${result.salary + result.bonus}</h4>
        <p>${t('После отправки журнал закроется, а поинты поступят на баланс водителей и ДКС.','The log will close and drivers and terminal dispatchers will receive their points.')}</p>
        ${btn('finish',t('Подтвердить и отправить','Confirm and send'),'primary')}`);
    }
    async function refresh(id, preload = true) {
      const result = await post({ action:'list' });
      if (!mine()) return;
      if (!Array.isArray(result.shifts)) throw Object.assign(new Error(t('Сервер не вернул список смен.','Missing shift list.')), {code:'INVALID_BOT_RESPONSE'});
      shifts = result.shifts;
      get('[data-do=sandbox]').hidden = !result.canTest;
      const choices = shifts.map(s=>[s.id,`${date(s.date)} · ${s.start} · ${s.eventType === 'rp_session' ? t('РП','RP') : t('Смена','Shift')} · ${s.code} · ${s.dispatcher}${s.canEdit ? '' : s.station ? ' · '+s.station : t(' · Просмотр',' · Read only')}`]);
      const choice = shifts.find(s=>s.id===id) || shifts.find(s=>s.status==='pending') || shifts.find(s=>s.status==='ongoing');
      picker.innerHTML = options(choices,choice?.id);
      picker.disabled = !shifts.length;
      if (preload && picker.value) await load(picker.value);
      else {
        doc = null;
        if (shifts.length) picker.insertAdjacentHTML('afterbegin',`<option selected value="">${t('Выберите дату','Select date')}</option>`);
        render();
      }
    }
    async function load(id) {
      const result = await post(id === 'sandbox' ? {action:'sandbox'} : {action:'load',id});
      if (!mine()) return;
      if (!result.rules?.menus) throw Object.assign(new Error(t('Обновите модуль журнала ДТУ на сервере бота.','Update the shift log on the bot server.')), {code:'DTU_UPDATE_REQUIRED'});
      picker.querySelector('option[value="sandbox"]')?.remove();
      if (result.sandbox) picker.insertAdjacentHTML('afterbegin',`<option value="sandbox" selected>${t('Тестовая таблица','Test journal')}</option>`);
      picker.value = id;
      doc = result;
      dirty = session.dirty = false;
      review = '';
      render();
    }

    async function run(action, target) {
      if (busy || !mine()) return;
      const current = doc?.shift.id;
      if (action === 'close') return modal.close();
      if (action === 'checks') return inspections(Number(target.dataset.index ?? target.closest('tr').dataset.row));
      const navigation = ['select','refresh','sandbox'].includes(action);
      if (!navigation && !doc?.canEdit && !(action==='save' && doc?.stationToken)) return;
      if (doc?.sandbox && !navigation && !['add-driver','add-staff','delete'].includes(action)) return;
      if (['edit-time','participants','owner'].includes(action)) return controls(action);
      if (['add-driver','add-staff','delete'].includes(action)) {
        const tr = target.closest('tr');
        const type = tr?.dataset.type || (action === 'add-driver' ? 'drivers' : 'staff');
        if (tr) {
          if (!confirm(t('Убрать строку только из журнала? Регистрация сохранится.','Remove this row from the log only? Registration will remain.'))) return;
          doc[type].splice(Number(tr.dataset.row),1);
        } else {
          const row = type === 'drivers' ? {status:'active'} : {position:target.closest('[data-team]').dataset.team};
          row.rowId = crypto.randomUUID?.();
          doc[type].push(row);
        }
        redrawTable(type);
        changed();
        if (!tr) get(`#dtu-${type} tr[data-row="${doc[type].length-1}"] input`)?.focus();
        return;
      }
      const extra = {};
      if (action === 'schedule') {
        for (const field of modal.querySelectorAll('input')) if (!field.reportValidity()) return;
        extra.schedule = Object.fromEntries([...modal.querySelectorAll('input[type=datetime-local]')].map(el=>[el.name,el.value]));
      }
      if (action === 'remove') {
        extra.userIds = [...modal.querySelectorAll('[name=participant]:checked')].map(el=>el.value);
        if (!extra.userIds.length || extra.userIds.length > 25) return alert(t('Выберите от 1 до 25 участников.','Select 1–25 participants.'));
        if (!confirm(t('Снять с регистрации выбранных участников?','Remove selected participants?')+' ('+extra.userIds.length+')')) return;
      }
      if (action === 'transfer') {
        const owner = get('[name=owner]');
        if (!owner.reportValidity()) return;
        extra.userId = owner.value;
        if (!confirm(t('Передать смену участнику с ID ','Transfer shift to user ID ')+extra.userId+'?')) return;
      }
      if (action === 'start' && !confirm(t('Начать смену в Discord?','Start this shift in Discord?'))) return;
      if (action === 'cancel' && !confirm(t('Отменить смену без выплат и архивировать ветку?','Cancel without payment and archive the thread?'))) return;
      if (modal.open) modal.close();
      const selected = picker.value;
      busy = true;
      panel.disabled = picker.disabled = true;
      notice(t('Обработка…','Working…'));
      try {
        await save();
        if (!mine()) return;
        if (action === 'sandbox') await load('sandbox');
        else if (action === 'refresh') await refresh(current);
        else if (action === 'select') await load(selected);
        else if (action === 'save') {
          lastSaved(t('Черновик сохранён','Draft saved'));
        } else {
          const request = { id:current, action, ...extra };
          if (action === 'retry') request.action = 'finish';
          if (action === 'review' || action === 'finish') Object.assign(request,data(),{review});
          const result = await post(request);
          if (!mine()) return;
          if (result.closed) {
            doc = null;
            panel.replaceChildren();
            await refresh(null, false);
            if (!mine()) return;
            notice(result.url ? t('Журнал отправлен. Начислено поинтов — ','Report sent. Points credited — ') + (result.salary+result.bonus)
              : t('Изменения сохранены.','Changes saved.'));
            if (result.url) {
              const link = document.createElement('a');
              link.href = result.url;
              link.target = '_blank';
              link.rel = 'noopener';
              link.textContent = t('Открыть отчёт','View report');
              get('#dtu-alert').append(' ',link);
            }
            return;
          }
          if (action === 'review') {
            mergeUpdates(result,doc.staff);
            showReview(result);
          }
          else {
            doc = {...result, fleet:doc.fleet, fleetModels:doc.fleetModels};
            const option = picker.selectedOptions[0];
            if (action === 'schedule' && option) option.textContent = date(doc.shift.date)+' · '+doc.shift.start+' · '+(doc.shift.eventType === 'rp_session' ? t('РП','RP') : t('Смена','Shift'))+' · '+doc.shift.code+' · '+doc.dispatcher;
            render();
          }
        }
        notice();
      } catch (e) {
        if (!mine()) return;
        if (current) picker.value = current;
        if (e.code === 'STALE_DRAFT' && confirm(t('Черновик изменён в другой вкладке. Загрузить его вместо ваших правок?',
          'The draft changed in another tab. Replace your changes with the saved version?'))) {
          await load(current);
          notice();
          return;
        }
        if (!dirty && (action === 'finish' || action === 'retry')) {
          try { await load(current); } catch (loadError) {
            if (loadError.code === 'NO_ACCESS') await refresh(null, false).catch(() => {});
          }
        }
        notice(e.message, true);
        get('#dtu-alert').scrollIntoView({block:'center'});
      } finally {
        busy = panel.disabled = false;
        picker.disabled = !shifts.length;
      }
    }
    panel.oninput = event => {
      const el = event.target;
      const tr = el.closest('tr[data-row]');
      const key = el.dataset.key;
      if (!key || !doc?.canEdit) return;
      if (el.dataset.menu) showChoice(el);
      if (key === 'vehicle') {
        el.removeAttribute('aria-invalid');
        el.nextElementSibling.outerHTML = modelChip(el.value);
      }
      const row = tr ? doc[tr.dataset.type][tr.dataset.row] : doc;
      if (row.position === 'ДКС' && key === 'place' && row.place) {
        for (const check of row.checks || []) check.place ||= row.place;
      }
      row[key] = el.type === 'checkbox' ? el.checked : el.value;
      if (row.position === 'ДКС' && ['place','name','absent'].includes(key)) refreshStations();
      if (key === 'absent') tr.classList.toggle('absent',el.checked);
      changed();
    };
    picker.onchange = () => { if (picker.value) run('select'); };
    root.onclick = e => {
      const target = e.target.closest('button');
      if (!target || busy) return;
      if (target.dataset.time) {
        const el = target.parentElement.querySelector('input');
        el.value = now();
        el.dispatchEvent(new Event('input',{bubbles:true}));
      } else if (target.dataset.do) run(target.dataset.do,target);
    };
    try {
      await refresh();
    } catch (error) {
      if (!mine()) return;
      // The list is already authorized. If one shift failed to load, leave the
      // other dates accessible and retry only the selected journal.
      if (!picker.value || !['ADMIN_PROXY_UNAVAILABLE','NETWORK_ERROR','BOT_UNAVAILABLE','INVALID_BOT_RESPONSE',
        'FLEET_UNAVAILABLE','DTU_FAILED'].includes(error.code)) throw error;
      notice(error.message,true);
      panel.innerHTML = btn('select',t('Загрузить выбранную смену','Load selected shift'));
    }
  }
  function reset() {
    if (!active) return;
    clearTimeout(active.timer);
    active.root.onclick = null;
    active.root.replaceChildren();
    active = null;
  }
  window.addEventListener('beforeunload',event=>{
    if (active?.dirty) { event.preventDefault(); event.returnValue = ''; }
  });
  window.TrpDtu = { open, reset };
})();
