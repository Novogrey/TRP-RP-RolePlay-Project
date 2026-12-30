(() => {
  'use strict';
  let generation = 0;
  function reset() {
    generation++;
    document.getElementById('alts')?.replaceChildren();
  }
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  async function open(root, post, language) {
    const current = ++generation;
    const t = (ru, en) => language === 'en' ? en : ru;
    const date = value => new Date(value).toLocaleString(language === 'en' ? 'en-GB' : 'ru-RU',
      { dateStyle:'medium', timeStyle:'short' });
    const labels = {
      create:t('Создать дело','Create case'), add:t('Добавить аккаунты','Add accounts'),
      remove:t('Отвязать аккаунты','Unlink accounts'), close:t('Закрыть дело','Close case')
    };
    const first = await post({action:'list'});
    if (current !== generation) return;
    const wrap = el('div','ac-wrap');
    const notice = el('div','ac-notice');
    notice.setAttribute('role','status');
    const view = el('div','ac-view');
    wrap.append(notice,view);
    root.replaceChildren(wrap);
    let busy = false, page = 0;
    const clear = () => { notice.textContent = ''; notice.classList.remove('ac-error'); };
    async function run(task) {
      if (busy || generation !== current) return;
      clear();
      busy = true;
      view.inert = true;
      view.setAttribute('aria-busy','true');
      notice.textContent = t('Загрузка…','Loading…');
      try {
        const render = await task();
        if (generation === current) {
          clear();
          render();
        }
      } catch (error) {
        if (generation !== current) return;
        notice.classList.add('ac-error');
        notice.textContent = error.message;
        if (['INVALID_WORKER_IDENTIFIER','NO_ACCESS','NOT_MEMBER','SITE_DISCONNECTED'].includes(error.code)) {
          view.replaceChildren();
          root.closest('.admin-workspace')?.querySelector('[data-tab="alts"]')?.setAttribute('hidden','');
        }
      } finally {
        busy = false;
        view.inert = false;
        view.removeAttribute('aria-busy');
      }
    }
    function button(text, fn, style='secondary') {
      const btn = el('button','admin-'+style+'-button',text);
      btn.type = 'button';
      btn.onclick = fn;
      return btn;
    }
    function row(...children) {
      const box = el('div','ac-actions');
      box.append(...children);
      return box;
    }
    function title(text, ...actions) {
      const box = el('div','ac-top');
      box.append(el('h2','',text),row(...actions));
      return box;
    }
    function input(label,maxLength,value='',multiline=false) {
      const field = el('label','ac-field',label);
      const control = el(multiline ? 'textarea' : 'input');
      control.maxLength = maxLength;
      control.value = value;
      control.autocomplete = 'off';
      control.spellcheck = false;
      field.append(control);
      return {field,control};
    }
    function tags(item) {
      const box = el('span','ac-tags');
      const methods = item.evidence.length ? item.evidence.map(kind => kind==='telegram' ? 'Telegram' : 'Roblox')
        : [t('Вручную','Manual')];
      if (item.pending) methods.push(t('Синхронизация','Syncing'));
      for (const name of methods) box.append(el('span','ac-tag',name));
      return box;
    }
    const load = (number=page) => run(async()=>{
      const reply = await post({action:'list',page:number});
      return () => { page = number; list(reply); };
    });
    const show = ref => run(async()=>{
      const {item,actions=[]} = await post({action:'show',ref});
      return () => detail({...item,actions});
    });
    function list({items,more,actions=[]}) {
      view.replaceChildren(title(t('Связанные аккаунты','Linked accounts'),
        button(t('Обновить','Refresh'),()=>load()),...(actions.includes('create')?[button('+ '+labels.create,()=>edit('create'),'primary')]:[])));
      const search = el('form','ac-search');
      const query = el('input');
      query.type = 'search';
      query.placeholder = t('№ дела, Discord ID или Roblox ID','Case number, Discord ID or Roblox ID');
      query.setAttribute('aria-label',query.placeholder);
      query.maxLength = 30;
      query.autocomplete = 'off';
      const go = button(t('Найти','Find'));
      go.type = 'submit';
      search.append(query,go);
      search.onsubmit = event => {
        event.preventDefault();
        if (query.value.trim()) show(query.value.trim()); else load(0);
      };
      const cases = el('div','ac-cases');
      for (const item of items) {
        const link = el('button','ac-case');
        link.type = 'button';
        const info = el('span','ac-info');
        info.append(el('strong','','№'+item.id),tags(item));
        const count = el('span','ac-count','Discord · '+item.discord.length+'     Roblox · '+item.roblox.length);
        const reason = el('span','ac-reason',item.reason);
        info.append(reason);
        const arrow = el('span','ac-arrow','›');
        arrow.setAttribute('aria-hidden','true');
        link.append(info,count,el('span','ac-time',date(item.updatedAt)),arrow);
        link.onclick = () => show(item.id);
        cases.append(link);
      }
      if (!items.length) cases.append(el('p','ac-empty',t('Пока нет открытых дел.','No open cases yet.')));
      view.append(search,cases);
      if (page || more) {
        const prev = button(t('Назад','Previous'),()=>load(page-1));
        const next = button(t('Далее','Next'),()=>load(page+1));
        prev.disabled = !page;
        next.disabled = !more;
        view.append(row(prev,el('span','',String(page+1)),next));
      }
    }
    function accounts(item) {
      const grid = el('div','ac-grid');
      for (const [platform,ids] of [['Discord',item.discord],['Roblox',item.roblox]]) {
        const column = el('div','ac-column');
        column.append(el('h3','',platform+' · '+ids.length));
        for (const id of ids) column.append(el('code','',id));
        grid.append(column);
      }
      return grid;
    }
    function card(item) {
      const panel = el('div','ac-card');
      panel.append(tags(item),el('p','',item.reason),accounts(item));
      const sanctions = el('div','ac-sanctions');
      sanctions.append(el('h3','',t('Действующие наказания','Active sanctions')),
        el('span','ac-note',t('Предупреждения · ','Warnings · ')+item.warnings));
      for (const entry of item.sanctions) {
        const type = entry.type==='ban' ? t('Бан','Ban') : t('Мут','Mute');
        const end = entry.until ? t('до ','until ')+date(entry.until) : t('бессрочно','permanent');
        sanctions.append(el('div','',type+' · '+entry.userID+' · '+end+' · '+t('сервер ','server ')+entry.guildID));
      }
      if (!item.sanctions.length) sanctions.append(el('span','ac-note',t('Банов и мутов нет','No bans or mutes')));
      panel.append(sanctions);
      return panel;
    }
    function detail(item) {
      view.replaceChildren(title(t('Дело №','Case #')+item.id,
        button(t('← Все дела','← All cases'),()=>load()),button(t('Обновить','Refresh'),()=>show(item.id))),
        card(item),el('div','ac-note',t('Создал ','Created by ')+item.createdBy+' · '+date(item.createdAt)));
      if (item.pending) return;
      const controls = [];
      if (item.actions.includes('add')) controls.push(button(labels.add,()=>edit('add',item),'primary'));
      if (item.actions.includes('remove')) controls.push(button(labels.remove,()=>edit('remove',item)));
      if (item.actions.includes('close')) controls.push(button(labels.close,()=>preview('close',item,{}),'danger'));
      if (controls.length) view.append(row(...controls));
    }
    function edit(operation,item,values={}) {
      clear();
      const form = el('form','ac-card');
      const fields = el('div','ac-grid');
      const discord = input('Discord ID',720,values.discord);
      const roblox = input('Roblox ID',480,values.roblox);
      const reason = input(t('Основание для связи','Reason for linking'),300,values.reason,true);
      fields.append(discord.field,roblox.field);
      if (item) form.append(accounts(item));
      form.append(el('p','ac-note',operation==='remove'
        ? t('Укажите ID для отвязки. Подтверждённая пара Discord и Roblox отвяжется вместе.','Enter IDs to unlink. Verified Discord and Roblox pairs will be removed together.')
        : t('Укажите ID через запятую. Подтверждённые привязки добавятся автоматически.','Separate IDs with commas. Verified links are included automatically.')),fields);
      if (!item) {
        reason.control.required = true;
        form.append(reason.field);
      }
      const check = button(t('Проверить изменения','Review changes'),null,'primary');
      check.type = 'submit';
      form.append(row(check,button(t('Отмена','Cancel'),()=>{ clear(); if (item) detail(item); else load(); })));
      form.onsubmit = event => {
        event.preventDefault();
        preview(operation,item,{discord:discord.control.value,roblox:roblox.control.value,reason:reason.control.value});
      };
      view.replaceChildren(title(labels[operation]+(item?' · №'+item.id:'')),form);
      discord.control.focus();
    }
    function preview(operation,item,values) {
      run(async()=>{
        const reply = await post({action:'preview',operation,ref:item?.id,...values});
        return () => {
          const unlink = operation==='remove' || operation==='close';
          view.replaceChildren(title(labels[operation]+' · №'+reply.item.id));
          if (unlink) view.append(el('h3','',t('Отвязать','Unlink')),accounts(reply.removed));
          if (operation!=='close') view.append(el('h3','',t('Состав после изменения','After the change')),card(reply.item));
          view.append(el('p','ac-alert',unlink
            ? t('Снимутся только унаследованные наказания по удалённым связям. Собственные останутся.','Only sanctions inherited through the removed links will be lifted.')
            : t('Баны, муты и предупреждения сразу распространятся на все связанные аккаунты. Сроки сохранятся.','Bans, mutes and warnings will apply to all linked accounts immediately, with the original expiry.')));
          const confirm = button(t('Подтвердить','Confirm'),()=>run(async()=>{
            const saved = await post({action:'confirm',token:reply.token});
            return () => {
              view.replaceChildren(title(t('Дело №','Case #')+saved.id),
                el('p','',saved.pending ? t('Сохранено. Синхронизация продолжается.','Saved. Sync is still in progress.')
                  : saved.closed ? t('Дело закрыто.','Case closed.') : t('Изменения сохранены.','Changes saved.')),
                row(button(t('Все дела','All cases'),()=>load(0)),...(!saved.closed?[button(t('Открыть дело','View case'),()=>show(saved.id),'primary')]:[])));
            };
          }),unlink?'danger':'primary');
          view.append(row(confirm,button(t('Назад','Back'),()=>{
            clear();
            if (operation==='close') detail(item); else edit(operation,item,values);
          }),el('span','ac-note',t('На подтверждение есть 2 минуты.','Confirm within 2 minutes.'))));
        };
      });
    }
    list(first);
  }
  window.TrpAlts = {open,reset};
})();
