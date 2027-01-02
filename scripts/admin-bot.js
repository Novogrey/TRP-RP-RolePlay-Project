(() => {
  'use strict';
  let generation = 0;
  function reset() {
    generation++;
    document.getElementById('bot-settings')?.replaceChildren();
  }
  async function open(root, post, language) {
    const current = ++generation;
    const t = (ru, en) => language === 'en' ? en : ru;
    const {settings} = await post({action:'load'});
    if (generation !== current) return;
    let data = settings, area = 'managers', altAction = 'show';
    const altLabels = {
      show:t('Просмотр дела','View cases'), create:t('Создание дела','Create cases'),
      add:t('Добавление аккаунтов','Add accounts'), remove:t('Отвязка аккаунтов','Unlink accounts'),
      close:t('Закрытие дела','Close cases')
    };
    const servers={commands:settings.guilds[0].id,modules:settings.guilds[0].id,aiModeration:settings.guilds[0].id,autoModeration:settings.guilds[0].id};
    let binding = '', sheet = 'staff', command = '', group='ADMIN_ROLES_LEVEL_0', option='NEWS_CHANNEL_ID', busy = false;
    const filters = {commands:'', modules:''};
    const sections = {
      aiModeration:t('ИИ-модерация','AI moderation'),
      autoModeration:t('Автомодерация','Auto moderation'),
      main:t('Управление','Controls'), commands:t('Команды','Commands'), modules:t('Модули','Modules'),
      access:t('Доступ к сайту','Site access'), sheets:t('Листы базы','Database sheets'),
      groups:t('Роли сервисов','Service roles'), options:t('Каналы и сервисы','Channels and services'),
      ids:t('Идентификаторы','Identifiers'), presence:t('Профиль бота','Bot presence')
    };
    const titles = {
      managers:'Настройки бота', STAFF:'Приём сотрудников', STAFF_RESTORE:'Восстановление из УПС',
      STAFF_PROMOTE:'Повышение', STAFF_DEMOTE:'Понижение', STAFF_DISMISS:'Увольнение', STAFF_DISCIPLINE:'Предупреждения и выговоры', STAFF_RIGHTS:'Водительские допуски',
      NEWS:'Новости', SHIFTS:'Смены и РП-сессии', SHIFTS_CREATE:'Создание смен и РП-сессий',
      DTU_OWN:'ДТУ · своя смена', DTU_VIEW:'ДТУ · просмотр', DTU_ADMIN:'ДТУ · администраторы', DTU_DKS:'ДТУ · ДКС',
      SERVER_STATUS:'Статус сервера', SERVER_STATUS_LOCK:'Блокировка статуса', ANNOUNCEMENTS:'Уведомления',
      VEHICLES:'Автотранспорт', APPLICATIONS:'Все заявки', PRIVATE_EXAM:'Приватный экзамен', TRAINING:'Обучение',
      VACATION:'Отпуск', EARLY_RETURN:'Досрочный выход', RESIGNATION:'Увольнение', REINSTATEMENT:'Восстановление',
      PERSONNEL_TC:'Учебный центр', PERSONNEL_HR:'КОУП', PERSONNEL_DTC:'ДТУ', PERSONNEL_SAFETY:'ОБД', PERSONNEL_DFS:'ДКС',
      PERSONNEL_FINANCE:'ФАО', PERSONNEL_DEPUTY_HEAD:'Заместитель начальника', PERSONNEL_DEPOT_DIRECTOR:'Директор депо',
      DIAGNOSTICS:'Диагностика', REPAIR:'Ремонт', REPAINTING:'Перекраска',
      FIRST_CLASS_EXAM_STAGE_1:'1-й класс · этап 1', FIRST_CLASS_EXAM_STAGE_2:'1-й класс · этап 2',
      staff:'Основная база данных', activity:'Активность', history:'Список УПС', blacklist:'Чёрный список',
      pay:'Зарплаты', norms:'Нормативы', rules:'Правила выплат'
    };
    function title(key) {
      if (key==='ALTS') return t('Дела · Твинки','Cases · Alt accounts');
      if (language === 'en') return key.replaceAll('_',' ').toLowerCase();
      return key.startsWith('APPLICATIONS_') ? 'Заявки · '+(titles[key.slice(13)] || key) : titles[key] || key;
    }
    function el(tag, cls, ...children) {
      const node = document.createElement(tag);
      if (cls) node.className = cls;
      node.append(...children);
      return node;
    }
    const row = (...items) => el('div','bc-row',...items);
    const stack = (...items) => el('div','bc-stack',...items);
    const note = text => el('small','',text);
    const label = (name, control) => el('label','bc-field',name,control);
    const card = (name,...body) => el('div','bc-card',el('h3','',name),...body);
    function button(text, fn, cls='') {
      const b = el('button',cls,text);
      b.type='button';
      b.onclick=()=>{if(!busy) fn();};
      return b;
    }
    function input(value='',type='text',max=128) {
      const field=el('input');
      field.type=type;
      field.autocomplete='off';
      field.maxLength=max;
      field.value=value;
      return field;
    }
    function select(items, value, onChange) {
      const control=el('select');
      for(const [key,text] of Object.entries(items)) control.add(new Option(text,key));
      control.value=value;
      if(onChange) control.onchange=()=>onChange(control.value);
      return control;
    }
    const list=el('div','bc-sections'), message=el('div','bc-message');
    message.setAttribute('role','status');
    message.hidden=true;
    let messageTimer;
    function show(text='',error=false) {
      clearTimeout(messageTimer);
      message.textContent=text;
      message.hidden=!text;
      message.classList.toggle('bc-error',error);
    }
    async function request(payload,done) {
      if(busy) return;
      busy=true;
      list.inert=true;
      show(t('Выполняем…','Working…'));
      try {
        const response=await post(payload);
        if(current!==generation)return;
        show();
        done(response);
      } catch(error) {
        if(current===generation) show(error.message,true);
      } finally {
        busy=false;
        list.inert=false;
      }
    }
    function save(change,afterSave) {
      request({action:'save',revision:data.revision,...change},response=>{
        data=response.settings;
        if(!data.websiteEnabled) {
          finder.hidden=true;
          list.replaceChildren(card(t('Связь отключена','Disconnected'),
            note(t('Включить можно в личной панели бота в Discord.', 'Reconnect in the Discord control panel.'))));
          return;
        }
        const part={telegramJobSpam:'main',aiModeration:'aiModeration',switch:'main',limits:'main',service:'main',presence:'presence',option:'options',binding:'groups',group:'groups',
          command:'commands',public:'commands',module:'modules',sheet:'sheets',portal:'access',managers:'access',
          guild:change.key==='commandsEnabled'?'commands':'modules'}[change.kind];
        const publicOpen=part==='commands' && panes.get('commands').body.querySelector('details.bc-card')?.open;
        const limits=part==='main' && change.kind!=='limits' ? [...panes.get('main').body.querySelectorAll('input[type=number]')].map(field=>field.value) : [];
        if(part) renderPart(part);
        afterSave?.();
        if(['module','guild','telegramJobSpam'].includes(change.kind) || (change.kind==='option' && change.key.endsWith('SCAM_AD_CHANNEL_ID')))
          refreshAutoControls();
        if(publicOpen) panes.get('commands').body.querySelector('details.bc-card')?.setAttribute('open','');
        if(limits.length) panes.get('main').body.querySelectorAll('input[type=number]').forEach((field,i)=>{field.value=limits[i];});
        show(t('Изменения сохранены','Changes saved'));
        messageTimer=setTimeout(()=>show(),3000);
      });
    }
    function toggle(text,enabled,patch) {
      const b=button(enabled?t('Включено','On'):t('Выключено','Off'),()=>save({...patch,enabled:!enabled}),'bc-toggle');
      b.setAttribute('aria-label',text);
      b.setAttribute('aria-pressed',String(enabled));
      return row(el('span','',text),b);
    }
    function telegramFilter() {
      const spamModes={
        off:t('Выключено','Off'),
        review:t('Тестовый · спросить','Test · ask first'),
        delete:t('Удалить и спросить','Delete and ask'),
        auto:t('Автобан навсегда','Permanent auto-ban')
      };
      const spamButtons=el('div','bc-modes');
      for(const [mode,caption] of Object.entries(spamModes)) {
        const b=button(caption,async ()=>{
          if(mode===data.telegramJobSpam)return;
          if(mode==='delete' && !await window.trpConfirm('enable', t('Бот сможет удалять рекламу со скрытыми ссылками в основном чате Telegram. Включить?',
            'Allow the bot to delete job spam with hidden links in the main Telegram chat?')))return;
          if(mode==='auto' && !await window.trpConfirm('enableBans', t('Бессрочно банить за явные скам-рассылки по п. 4.2 без подтверждения? Сомнительные сообщения останутся на проверке.',
            'Permanently ban clear job scams under rule 4.2 without confirmation? Uncertain cases will still require review.')))return;
          save({kind:'telegramJobSpam',mode,confirm:mode==='delete'||mode==='auto'});
        });
        b.setAttribute('aria-pressed',String((data.telegramJobSpam||'off')===mode));
        spamButtons.append(b);
      }
      return card(t('Telegram · скам-рассылки · п. 4.2','Telegram · job scams · rule 4.2'),spamButtons);
    }
    function main(body) {
      const cooldown=input(data.projectAssistantLimits.cooldownSeconds,'number');
      const limit=input(data.projectAssistantLimits.dailyLimit,'number');
      cooldown.min=0; cooldown.max=86400; limit.min=1; limit.max=10000;
      cooldown.required=limit.required=true;
      const services={
        registration:t('Регистрация на смены через сайт','Website shift registration'),
        applications:t('Приём заявок на сайте','Website applications'),
        telegram:t('Входящие сообщения и команды Telegram','Incoming Telegram messages and commands'),
        newsDiscord:t('Отправка новостей в Discord','News delivery to Discord'),
        newsTelegram:t('Отправка новостей в Telegram','News delivery to Telegram'),
        vk:t('Уведомления ВКонтакте','VK notifications')
      };
      body.append(card(t('Сервисы','Services'),
        toggle(t('Ответы ИИ на сайте и в боте','AI assistant'),data.projectAssistantEnabled,{kind:'switch',key:'projectAssistantEnabled'}),
        toggle(t('ИИ-экзамен водителей','AI driver exam'),data.trolleyExamAiEnabled,{kind:'switch',key:'trolleyExamAiEnabled'}),
        toggle(t('Публичные команды','Public commands'),data.publicCommandsEnabled,{kind:'switch',key:'publicCommandsEnabled'})),
        card(t('Лимиты помощника','Assistant limits'),
          el('div','bc-fields',label(t('Пауза между вопросами, сек.','Cooldown, seconds'),cooldown),
            label(t('Вопросов в сутки','Daily limit'),limit)),
          button(t('Сохранить лимиты','Save limits'),()=>{
            if(cooldown.reportValidity() && limit.reportValidity())save({kind:'limits',cooldownSeconds:+cooldown.value,dailyLimit:+limit.value});
          },'bc-primary')),
        card(t('Сайт и интеграции','Website and integrations'),
          ...Object.keys(services).map(key=>toggle(services[key],data.services[key],{kind:'service',key}))),
        telegramFilter(),
        card(t('Аварийное отключение','Emergency disconnect'),
          button(t('Отключить сайт от бота','Disconnect website'),async ()=>{
            if(await window.trpConfirm('disconnect', t('Отключить сайт для всех пользователей?', 'Disconnect the website for everyone?')))save({kind:'disconnect',confirm:true});
          },'bc-danger')));
    }
    function permissions(guild,rule,patch,usersAllowed,embedded=false) {
      const chosen=new Set(rule.roles.filter(id=>!embedded || guild.roles.some(role=>role.id===id)));
      const direct=patch.kind==='command' && guild.restricted?.includes(patch.key.toLowerCase());
      const senior=patch.kind==='command' && guild.permanent?.includes(patch.key.toLowerCase());
      const permanent=new Set(rule.permanentRoles||[]);
      const permanentList=el('div','bc-roles');
      const filter=input('','search');
      filter.placeholder=t('Поиск по названию или ID','Search by name or ID');
      const list=el('div','bc-roles'), count=note('');
      const options=new Map(guild.roles.map(r=>[r.id,r.name]));
      for(const id of chosen) if(!options.has(id)) options.set(id,id);
      const update=()=>{
        count.textContent=t('Выбрано ролей — ','Selected roles — ')+chosen.size;
        if(!senior) return;
        permanentList.replaceChildren();
        for(const id of chosen) {
          const box=input('','checkbox');
          box.checked=permanent.has(id);
          box.onchange=()=>box.checked?permanent.add(id):permanent.delete(id);
          permanentList.append(el('label','bc-role',box,el('span','',options.get(id),note(id))));
        }
        if(!chosen.size) permanentList.append(note(t('Сначала выберите роли выше.','Select roles above first.')));
      };
      function render() {
        const q=filter.value.trim().toLowerCase();
        list.replaceChildren();
        const sorted=[...options].sort(([a],[b])=>Number(chosen.has(b))-Number(chosen.has(a)));
        for(const [id,name] of sorted) {
          if(patch.kind==='managers' && id===data.rootRole) continue;
          if(!id.includes(q) && !name.toLowerCase().includes(q))continue;
          const control=input('','checkbox');
          control.checked=chosen.has(id);
          control.onchange=()=>{if(control.checked)chosen.add(id);else {chosen.delete(id);permanent.delete(id);} update();};
          list.append(el('label','bc-role',control,el('span','',name,note(id))));
        }
        if(!list.children.length)list.append(note(t('Нет подходящих ролей','No roles found')));
      }
      filter.oninput=render;
      render(); update();
      const fields=stack(label(t('Роли Discord','Discord roles'),filter),list,count);
      if(senior) fields.append(el('strong','',t('Бессрочные наказания','Permanent sanctions')),
        permanentList);
      const selectedUsers=new Set(usersAllowed?rule.users||[]:[]);
      const entries=el('div','bc-roles'), users=el('textarea');
      users.rows=2;
      users.placeholder=t('Один или несколько Discord ID через запятую','One or more Discord IDs, separated by commas');
      const boxes=new Map();
      function addUser(id) {
        if(!boxes.has(id)) {
          const box=input('','checkbox');
          box.onchange=()=>box.checked?selectedUsers.add(id):selectedUsers.delete(id);
          boxes.set(id,box);
          entries.append(el('label','bc-role',box,el('span','',id)));
        }
        boxes.get(id).checked=true;
        selectedUsers.add(id);
      }
      function addTypedUsers() {
        const ids=users.value.split(/[,;\s]+/).filter(Boolean);
        if(ids.some(id=>!/^\d{15,20}$/.test(id))) {
          show(t('Проверьте Discord ID.','Check Discord IDs.'),true);
          users.focus();
          return false;
        }
        ids.forEach(addUser);
        users.value='';
        return true;
      }
      if(usersAllowed) {
        for(const id of selectedUsers) addUser(id);
        fields.append(label(t('Пользователи по Discord ID','Users by Discord ID'),users),
          row(button(t('Добавить в список','Add to list'),addTypedUsers)),entries);
      }
      if(embedded)return {
        fields,read:()=>addTypedUsers()?{roles:[...chosen],users:[...selectedUsers]}:null,
        addRoles(ids) {
          ids.filter(id=>options.has(id)).forEach(id=>chosen.add(id));
          filter.value='';
          render();
          update();
        }
      };
      const actions=el('div','bc-actions',button(t('Сохранить доступ','Save permissions'),async ()=>{
        if(!addTypedUsers())return;
        const ids=[...selectedUsers];
        if(patch.kind==='command'&&!direct&&!chosen.size&&!ids.length)return show(t('Выберите роли, укажите ID или верните обычный доступ.','Choose roles, add IDs or reset the rule.'),true);
        if(patch.kind==='managers'&&!await window.trpConfirm('grant', t('Выбранные роли и пользователи смогут управлять ботом и назначать других администраторов. Сохранить?','Selected roles and users can manage the bot and delegate access. Save?')))return;
        save({...patch,roles:[...chosen],...(senior?{permanentRoles:[...permanent]}:{}),...(usersAllowed?{users:ids}:{})});
      },'bc-primary'));
      if(patch.kind==='command'&&!direct)actions.append(button(t('Вернуть обычный доступ','Reset access'),()=>save({...patch,reset:true})));
      fields.append(actions);
      return fields;
    }
    function access(body,isSheet) {
      const options=isSheet?Object.keys(data.sheets):['managers',...Object.keys(data.portal)];
      const key=isSheet?sheet:area;
      const manager=key==='managers';
      const choose=select(Object.fromEntries(options.map(k=>[k,title(k)])),key,value=>{
        if(isSheet)sheet=value;else area=value;
        renderPart(isSheet?'sheets':'access');
      });
      const rule=isSheet?{roles:data.sheets[key],users:data.sheetUsers?.[key]}:
        manager?{roles:data.managers,users:data.managerUsers}:data.portal[key];
      const owner=manager?[note(t('Постоянный доступ · ','Permanent access · ')+data.rootRole)]:[];
      body.append(card(isSheet?t('Редактирование листа','Sheet editing'):t('Доступ к разделу','Section access'),
        choose,...owner,permissions(data.guilds[0],rule,{kind:isSheet?'sheet':manager?'managers':'portal',key},true)));
    }
    function groupLabel(key) {
      if (/ADMIN_ROLES_LEVEL_/.test(key)) return (key.startsWith('LINKED_')?t('Второй сервер','Second server'):t('Основной сервер','Main server'))+t(' · администраторы сервисов',' · service administrators');
      const other = {
        SHIFT_DTC_ROLE_IDS:t('Смены · диспетчеры','Shifts · dispatchers'),
        SHIFT_REGISTRATION_ROLE_IDS:t('Смены · регистрация','Shifts · registration'),
        SHIFT_FIRST_CLASS_ROLES:t('Смены · первый класс','Shifts · first class'),
        EXAM_OBSERVER_ROLES:t('Экзамен · наблюдатели','Exam · observers'),
        EXAM_INSTRUCTOR_ROLES:t('Экзамен · инструкторы','Exam · instructors')
      };
      if (other[key]) return other[key];
      if (key==='TRC_ROLES') return t('Экзамен · доступ к проверке','Exam · review access');
      if (key==='TRM_APPLICATION_REVIEW_ROLES') return t('Мастерская · все заявки','Workshop · all applications');
      return title('APPLICATIONS_'+key.replace(/^TRM_/,'').replace(/(_APPLICATION)?_REVIEW_ROLES$/,''));
    }
    function roleSelect(guild,id,allowRoot=false) {
      const roles=Object.fromEntries(guild.roles.filter(r=>r.id!==data.rootRole || allowRoot)
        .map(r=>[r.id,r.name+' · '+r.id]));
      if(!roles[id]) roles[id]=id+t(' · роль недоступна',' · unavailable');
      return select(roles,id);
    }
    function assignments(body) {
      const keys=Object.keys(data.bindings||{});
      if(!keys.length) return;
      if(!keys.includes(binding)) binding=keys[0];
      const linked=key=>key.startsWith('linked_');
      const name=key=>(linked(key)?t('Второй сервер · ','Second server · '):'')+
        (language==='en'?title(key):(data.bindingLabels?.[key]||key));
      const guild=data.guilds[linked(binding)?1:0];
      const id=data.bindings[binding];
      const field=roleSelect(guild,id,binding==='transport_head');
      const choose=select(Object.fromEntries(keys.map(k=>[k,name(k)])),binding,key=>{binding=key;renderPart('groups');});
      body.append(card(t('Назначения ролей','Role assignments'),
        label(t('Назначение','Purpose'),choose),note(name(binding)),label(guild.name,field),
        button(t('Сохранить назначение','Save assignment'),()=>{
          if(field.value===id) return show(t('Изменений нет.','No changes.'));
          if(Object.values(data.bindings).includes(field.value)) return show(t('Роль уже назначена для другой задачи.','That role already has another assignment.'),true);
          save({kind:'binding',key:binding,value:field.value});
        },'bc-primary')));
    }
    function groups(body) {
      const names=Object.keys(data.roleGroups || {});
      if (!names.length) return body.append(note(t('Обновите бота.','Update the bot.')));
      if (!names.includes(group)) group=names[0];
      const guild=data.guilds[group.startsWith('LINKED_')?1:0];
      const choose=select(Object.fromEntries(names.map(k=>[k,groupLabel(k)])),group,key=>{group=key;renderPart('groups');});
      const registration=group==='SHIFT_REGISTRATION_ROLE_IDS';
      body.append(card(t('Доступ к функциям бота','Service access'),choose,
        note(guild.name),
        permissions(guild,{roles:data.roleGroups[group],users:registration?data.registrationUsers:[]},{kind:'group',key:group},registration)));
      assignments(body);
    }
    const optionTitles={
      NOTIFICATION:'Уведомления о повышении уровня', NEWS_CHANNEL_ID:'Новости Discord', SERVER_STATUS_CHANNEL_ID:'Статус сервера',
      SHIFT_SERVER_STATUS_CHANNEL_ID:'Статус сервера смены', SHIFT_REMINDER_CHANNEL_ID:'Напоминания о сменах',
      PERSONNEL_APPLICATION_REVIEW_FORUM_ID:'Кадровые заявки · форум', PERSONNEL_APPLICATION_REVIEW_THREAD_ID:'Кадровые заявки · ветка',
      DISCORD_CHANNEL_ID_FOR_YOUTUBE:'Видео YouTube в Discord', DISCORD_CHANNEL_ID_FOR_TIKTOK:'Видео TikTok в Discord',
      DISCORD_CHANNEL_ID_FOR_VK:'Публикации ВКонтакте в Discord', ADMIN_LOG_CHANNEL_ID:'Журнал модерации',
      LOG_CHANNEL_ID:'Журнал сервера', SCAM_AD_CHANNEL_ID:'Антиспам · основной сервер', LINKED_SCAM_AD_CHANNEL_ID:'Антиспам · второй сервер',
      PRIVATE_VOICE_SOURCE_CHANNEL_ID:'Создание голосовых комнат', TELEGRAM_CHAT_ID:'Чат Telegram',TELEGRAM_CHANNEL_ID:'Канал Telegram',
      MUTE_ROLE:'Мут · основной сервер',LINKED_MUTE_ROLE:'Мут · второй сервер',VK_PING_ROLE_ID:'Роль для упоминаний ВКонтакте',
      YOUTUBE_CHANNEL_IDS:'Каналы YouTube', TIKTOK_USERNAMES:'Авторы TikTok', VK_GROUP_DOMAIN:'Короткое имя группы ВКонтакте',
      CLOUDFLARE_AI_MODEL:'Модель ИИ', YOUTUBE_NOTIFIER_ENABLED:'Уведомления YouTube',
      TIKTOK_NOTIFIER_ENABLED:'Уведомления TikTok',ROBLOX_OAUTH_ENABLED:'Верификация Roblox через OAuth'
    };
    function channelPicker(key, parent, initial, changed, custom) {
      const info=custom||data.channelOptions[key], guild=data.guilds[info.linked?1:0];
      const types=data.channelTypes[info.type], multi=info.type==='voices'||info.multi;
      const channels=(guild.channels||[]).filter(c=>types.includes(c.type)&&(!info.parent||c.parent===parent));
      const ids=new Set(initial.split(',').map(s=>s.trim()).filter(Boolean));
      const field=input('','search',100);
      field.placeholder=t('Название канала или ID','Channel name or ID');
      field.setAttribute('aria-label',field.placeholder);
      const selection=el('div','bc-picked'), results=el('div','bc-channels');
      const value=()=>[...ids].join(',');
      const title=c=>c?'# '+c.name:'';
      function choose(id) {
        if(multi&&ids.has(id))ids.delete(id);
        else {
          if(!multi)ids.clear();
          ids.add(id);
        }
        field.value='';
        render();
        changed?.(value());
      }
      function render() {
        selection.replaceChildren();
        for(const id of ids) {
          const c=guild.channels?.find(c=>c.id===id);
          const caption=el('span','',c?title(c):t('Канал по ID','Channel by ID'),note(id));
          const picked=row(caption);
          if(multi)picked.append(button(t('Убрать','Remove'),()=>choose(id)));
          selection.append(picked);
        }
        selection.hidden=!ids.size;
        const query=field.value.trim().toLowerCase().replace(/^<#([0-9]+)>$/,'$1').replace(/^#\s*/,'');
        const matches=channels.filter(c=>[c.name,c.id,c.category].join(' ').toLowerCase().includes(query));
        results.replaceChildren();
        for(const c of matches) {
          const b=button('',()=>choose(c.id),'bc-channel');
          b.setAttribute('aria-pressed',String(ids.has(c.id)));
          b.append(el('span','',title(c),note([c.category,c.id].filter(Boolean).join(' · '))));
          results.append(b);
        }
        if(/^[0-9]{15,20}$/.test(query) && !guild.channels?.some(c=>c.id===query))
          results.prepend(button(t('Выбрать ID ','Use ID ')+query,()=>choose(query),'bc-channel'));
        if(!results.children.length) results.append(note(t('Нет подходящих каналов. Можно вставить ID.','No matching channels. You can paste an ID.')));
        results.scrollTop=0;
      }
      field.oninput=render;
      field.onkeydown=e=>{
        if(e.key==='Enter'&&results.querySelectorAll('button').length===1) {
          e.preventDefault();
          results.querySelector('button').click();
        }
      };
      render();
      const heading=key===option?t('Выбранный канал','Selected channel'):t(info.ru,info.en);
      const node=stack(row(el('strong','',info.type==='voices'?t('Без опыта','XP exclusions'):heading),note(guild.name)),selection,field,results);
      node.dataset.channel=key;
      return {node,value,field};
    }
    const guildNames=()=>Object.fromEntries(data.guilds.map(g=>[g.id,g.name]));
    const fold=(title,...nodes)=>el('details','bc-card',el('summary','',title),stack(...nodes));
    function aiDestination() {
      const current=data.aiReview;
      const panel=fold(t('Общий канал проверки','Shared review channel'));
      const fields=panel.lastChild;
      const activeGuild=data.guilds.find(g=>g.id===current.guildId);
      const name=activeGuild?.channels.find(c=>c.id===current.channelId)?.name;
      panel.firstChild.append(note(current.channelId?
        activeGuild.name+' · '+(name?'#'+name:current.channelId)+' · '+t('ролей — ','roles — ')+current.reviewerRoles.length:
        t('Не настроено','Not configured')));
      panel.open=!current.channelId;
      const host=select(guildNames(),current.guildId,renderHost);
      function renderHost(id) {
        const guild=data.guilds.find(g=>g.id===id);
        const existing=id===current.guildId;
        const channel=channelPicker('aiReview',null,existing?current.channelId:'',null,
          {linked:guild!==data.guilds[0],type:'text',ru:'Канал проверки',en:'Review channel'});
        const reviewers=permissions(guild,{roles:existing?current.reviewerRoles:[]},{},false,true);
        fields.replaceChildren(
          label(t('Где принимать решения','Review server'),host),channel.node,
          fold(t('Кто подтверждает наказания','Who makes decisions'),
            reviewers.fields),
          button(t('Сохранить общий канал и роли','Save review channel and roles'),async ()=>{
            const review=reviewers.read();
            if(!review?.roles.length || !channel.value() || channel.field.value.trim())
              return show(t('Выберите канал и хотя бы одну роль проверяющих.','Select a channel and at least one reviewer role.'),true);
            if(guild.aiModeration.channels.includes(channel.value()))
              return show(t('Сначала уберите канал проверки из списка отслеживаемых.','First remove the review channel from monitored channels.'),true);
            if(current.channelId && current.channelId!==channel.value() && !await window.trpConfirm('save', t(
              'Новые проверки обоих серверов поступят в этот канал. Кнопки в прежнем канале перестанут работать. Продолжить?',
              'Both servers will send new reviews here. Old channel buttons will stop working. Continue?')))return;
            save({kind:'aiReview',guildId:id,channelId:channel.value(),reviewerRoles:review.roles},()=>panel.replaceWith(aiDestination()));
          },'bc-primary'));
      }
      renderHost(current.guildId);
      return panel;
    }
    function aiModeration(body) {
      if(!data.aiReview)return body.append(note(t('Обновите файлы бота на хостинге.','Update the bot on its host.')));
      const source=stack();
      body.append(aiDestination(),source);
      aiSource(source);
    }
    function aiSource(body) {
      const guild=data.guilds.find(g=>g.id===servers.aiModeration);
      const cfg=guild.aiModeration;
      if(!cfg)return body.append(note(t('Обновите файлы бота на хостинге.','Update the bot on its host.')));
      const server=select(guildNames(),guild.id,id=>{
        servers.aiModeration=id;
        body.replaceChildren();
        aiSource(body);
      });
      let mode=cfg.mode;
      const modes={off:t('Выключено','Off'),test:t('Тестовый','Test'),auto:t('Автоматический','Automatic')};
      const buttons=el('div','bc-modes');
      function choose(value) {
        mode=value;
        for(const b of buttons.children)b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
      }
      for(const [key,name] of Object.entries(modes)) {
        const b=button(name,()=>choose(key));
        b.dataset.mode=key;
        buttons.append(b);
      }
      choose(mode);
      const headline=card(t('Проверка сообщений','Message checks'),label(t('На каком сервере проверять','Source server'),server),
        buttons,note(t('Действует сейчас — ','Current mode — ')+modes[cfg.mode]));
      const paused=note(t('Модуль отключён','Module disabled'));
      paused.dataset.aiPaused='';
      paused.hidden=guild.modulesEnabled!==false && !guild.disabledModules?.includes('client/aimoderation');
      headline.append(paused);
      if(cfg.mode!=='off')headline.append(button(t('Отключить сейчас','Turn off now'),
        ()=>save({kind:'aiModeration',guildId:guild.id,disable:true}),'bc-danger'));
      const sources=channelPicker('aiSources',null,cfg.channels.join(','),null,
        {linked:guild!==data.guilds[0],type:'text',multi:true,ru:'Проверять только здесь',en:'Monitor only here'});
      const staff=permissions(guild,{roles:cfg.staffRoles,users:cfg.staffUsers},{},true,true);
      const words=el('textarea','bc-words');
      words.rows=5;
      words.value=cfg.keywords.join(', ');
      const saveBtn=button(t('Сохранить настройки','Save settings'),async ()=>{
        const admin=staff.read();
        if(!admin)return;
        const keywords=[...new Set(words.value.toLowerCase().split(/[,;\s]+/).filter(Boolean))];
        if(keywords.length>300 || keywords.some(w=>!/^[\p{L}\d]{2,40}\*?$/u.test(w)))
          return show(t('До 300 слов, по 2–40 букв или цифр. Звёздочка допустима в конце слова.',
            'Up to 300 words of 2–40 letters or digits each. Only a trailing wildcard is allowed.'),true);
        const channels=sources.value().split(',').filter(Boolean);
        if(mode!=='off' && (!data.aiReview.channelId || !data.aiReview.reviewerRoles.length || !keywords.length))
          return show(t('Сначала сохраните общий канал и роли проверяющих. Укажите ключевые слова.','Save the shared channel and reviewers first. Provide keywords.'),true);
        if(channels.includes(data.aiReview.channelId))return show(t('Уберите канал проверки из списка отслеживаемых.','Exclude the review channel from monitored channels.'),true);
        if(sources.field.value.trim())return show(t('Выберите канал из результатов поиска.','Select a channel in the search results.'),true);
        if(mode==='auto' && !await window.trpConfirm('save', t('Бот сможет выдавать реальные муты и баны по пункту 2.1.8, в том числе связанным аккаунтам. Сохранить?',
          'The bot can issue real mutes and bans under rule 2.1.8, including to linked accounts. Save?')))return;
        save({kind:'aiModeration',guildId:guild.id,mode,channels,staffRoles:admin.roles,staffUsers:admin.users,keywords});
      },'bc-primary');
      body.append(headline,
        fold(t('Кого считать администрацией','Who counts as staff'),
          button(t('Добавить найденные роли администрации','Add detected staff roles'),()=>staff.addRoles(cfg.suggested)),staff.fields),
        fold(t('Какие каналы проверять','Channels to monitor'),sources.node),
        fold(t('Ключевые слова','Keywords'),label(t('Слова через запятую','Comma-separated words'),words)),
        saveBtn);
    }
    function filterForm(guild,key) {
      const cfg=guild.autoModeration[key];
      const isSpam=key==='spam';
      const action=select({warn:t('Выдать предупреждение','Issue a warning'),
        delete:t('Только удалить сообщение','Only delete the message'),
        both:t('Удалить и предупредить','Delete and warn')},cfg.action);
      const fields=stack();
      const limit=input(cfg.limit,'number'), minutes=input(cfg.minutes,'number');
      const allowed=el('textarea','bc-words');
      if(isSpam) {
        limit.min=2; limit.max=100; minutes.min=1; minutes.max=60;
        limit.required=minutes.required=true;
        fields.append(el('div','bc-fields',
          label(t('Одинаковых сообщений (2–100)','Matching messages (2–100)'),limit),
          label(t('За сколько минут (1–60)','Within minutes (1–60)'),minutes)));
      } else {
        allowed.rows=2;
        allowed.value=cfg.allow.join(', ');
        allowed.placeholder='discord.gg/example';
        fields.append(label(t('Разрешённые приглашения','Allowed invites'),allowed));
      }
      const exceptions=permissions(guild,cfg,{kind:'filter'},true,true);
      const channels=channelPicker(key+'Exceptions',null,cfg.channels.join(','),null,
        {linked:guild!==data.guilds[0],type:'moderation',multi:true,ru:'Исключённые каналы',en:'Excluded channels'});
      fields.append(label(t('При срабатывании','On detection'),action),
        fold(t('Исключения по ролям и ID','Exempt roles and users'),
          exceptions.fields),
        fold(t('Исключения по каналам','Excluded channels'),channels.node),
        button(t('Сохранить фильтр','Save filter'),()=>{
          const exempt=exceptions.read();
          if(!exempt)return;
          if(channels.field.value.trim())return show(t('Выберите канал из результатов поиска.','Select a channel in the search results.'),true);
          const patch={kind:'autoModeration',guildId:guild.id,key,filterAction:action.value,...exempt,
            channels:channels.value().split(',').filter(Boolean)};
          if(isSpam) {
            if(!limit.reportValidity() || !minutes.reportValidity())return;
            patch.limit=Number(limit.value);
            patch.minutes=Number(minutes.value);
          } else {
            patch.allow=[...new Set(allowed.value.split(/[,;\s]+/).filter(Boolean).map(s=>s
              .replace(/^(?:https?:\/\/)?(?:www\.)?(?:discord\.(?:gg|io|me|li)|(?:discord|discordapp)\.com\/invite)\//i,'')
              .replace(/[?#].*$/,'').replace(/\/$/,'')))];
            if(patch.allow.length>100 || patch.allow.some(v=>!/^[\w-]{1,64}$/.test(v)))
              return show(t('Проверьте ссылки и коды приглашений. Максимум 100.','Check the invite codes and links. Maximum 100.'),true);
          }
          save(patch);
        },'bc-primary'));
      const editor=fold(t('Настройки фильтра','Filter settings'),fields);
      editor.dataset.filter=key;
      return editor;
    }
    function commandFilter(guild) {
      const cfg=guild.autoModeration.commands;
      const title=t('Команды в каналах','Command channels');
      if(!cfg || !data.channelTypes.commands || !data.modules.includes('client/commandautomoderator'))
        return card(title,note(t('Обновите файлы бота на хостинге.','Update the bot on its host.')));
      const action=select({
        off:t('Выключено','Off'),
        delete:t('Удалить ответ и подсказать канал в ЛС','Delete reply and suggest a channel by DM'),
        mute:t('Удалить ответ и выдать мут по п. 2.1.10','Delete reply and mute under rule 2.1.10')
      },cfg.action);
      const others=input('','checkbox');
      others.checked=cfg.otherBots;
      const selected=new Set(cfg.allow.filter(name=>guild.commands.includes(name)));
      const search=input('','search');
      search.placeholder=t('Поиск по командам','Search commands');
      search.setAttribute('aria-label',search.placeholder);
      const list=el('div','bc-roles');
      const names=fold('',search,list);
      const nameCount=()=>{names.firstChild.textContent=t('Исключения для команд TRP RP','TRP RP command exceptions')+' · '+selected.size;};
      function draw() {
        const q=search.value.trim().toLowerCase().replace(/^\//,'');
        list.replaceChildren();
        for(const name of [...guild.commands].sort((a,b)=>Number(selected.has(b))-Number(selected.has(a)))) {
          const ru=data.commandNamesRu?.[name];
          if(![name,ru].some(n=>n?.toLowerCase().includes(q)))continue;
          const box=input('','checkbox');
          box.checked=selected.has(name);
          box.onchange=()=>{if(box.checked)selected.add(name);else selected.delete(name);nameCount();};
          const caption=el('span','','/'+name);
          if(ru && ru!==name && language!=='en')caption.append(note('/'+ru));
          list.append(el('label','bc-role',box,caption));
        }
        if(!list.children.length)list.append(note(t('Нет совпадений','No matches')));
      }
      search.oninput=draw;
      draw();nameCount();
      const exceptions=permissions(guild,cfg,{kind:'filter'},true,true);
      const channelTitle=t('Каналы для любых команд','Channels allowing all commands');
      const channels=channelPicker('commandChannels',null,cfg.channels.join(','),value=>countChannels(value),
        {linked:guild!==data.guilds[0],type:'commands',multi:true,ru:'Разрешённые каналы и их ветки',en:'Allowed channels and their threads'});
      const places=fold('',channels.node);
      function countChannels(value){places.firstChild.textContent=channelTitle+' · '+value.split(',').filter(Boolean).length;}
      countChannels(channels.value());
      const apply=button(t('Сохранить настройки команд','Save command settings'),async ()=>{
        const exempt=exceptions.read();
        if(!exempt)return;
        const ids=channels.value().split(',').filter(Boolean);
        if(channels.field.value.trim() || (!ids.length && action.value!=='off') || ids.length>100) {
          places.open=true;
          channels.field.focus();
          return show(t('Выберите от 1 до 100 разрешённых каналов из списка.','Select 1–100 allowed channels from the list.'),true);
        }
        if(action.value==='mute' && !await window.trpConfirm('save', t('За публичную команду вне разрешённых каналов бот удалит ответ и выдаст мут на 1 час, при повторе — на 6 часов. Сохранить?',
          'Outside allowed channels the bot will delete public replies and mute the user for 1 hour, or 6 hours for repeat violations. Save?')))return;
        save({kind:'autoModeration',key:'commands',guildId:guild.id,filterAction:action.value,confirm:action.value==='mute',
          channels:ids,allow:[...selected],otherBots:others.checked,...exempt});
      },'bc-primary');
      const form=card(title,label(t('Публичная команда вне разрешённых каналов','Public command outside allowed channels'),action),
        el('label','bc-role',others,el('span','',t('Проверять также ответы других ботов','Include replies from other bots'))),
        places,fold(t('Исключения по ролям и ID','Exempt roles and users'),exceptions.fields),names,apply);
      form.dataset.filter='commands';
      return form;
    }
    function refreshAutoControls() {
      const {body}=panes.get('autoModeration');
      const guild=data.guilds.find(g=>g.id===servers.autoModeration);
      for(const row of body.querySelectorAll('[data-automod]')) {
        const key=row.dataset.automod;
        const b=row.querySelector('button');
        const enabled=!guild.disabledModules?.includes(key);
        b.textContent=enabled?t('Включено','On'):t('Выключено','Off');
        b.setAttribute('aria-pressed',String(enabled));
      }
      const notice=body.querySelector('[data-paused]');
      if(notice)notice.hidden=guild.modulesEnabled!==false;
      const telegram=body.querySelector('[data-telegram-filter]');
      if(telegram)telegram.replaceChildren(telegramFilter());
      const trap=body.querySelector('[data-trap]');
      if(trap && trap.dataset.current!==data.options[trap.dataset.trap]) {
        const key=trap.dataset.trap;
        trap.dataset.current=data.options[key]||'';
        trap.replaceChildren(channelForm(key,data.channelOptions[key]));
      }
      const warning=panes.get('aiModeration').body.querySelector('[data-ai-paused]');
      if(warning) {
        const source=data.guilds.find(g=>g.id===servers.aiModeration);
        warning.hidden=source.modulesEnabled!==false && !source.disabledModules?.includes('client/aimoderation');
      }
    }
    function autoModeration(body) {
      const guild=data.guilds.find(g=>g.id===servers.autoModeration);
      if(!guild.autoModeration)return body.append(note(t('Обновите файлы бота на хостинге.','Update the bot on its host.')));
      const server=select(guildNames(),guild.id,id=>{servers.autoModeration=id;renderPart('autoModeration');});
      const disabled=note(t('Модули сервера отключены','Server modules disabled'));
      disabled.dataset.paused='';
      const feature=(file,ru,en)=>{
        const key='client/'+file.toLowerCase(),caption=t(ru,en);
        const b=button('',async ()=>{
          const enabled=b.getAttribute('aria-pressed')!=='true';
          if(enabled && key.startsWith('client/scamad') && !await window.trpConfirm('enableBans', t('Этот модуль выдаёт бессрочные баны за публикацию в канале-ловушке. Включить?',
            'This module permanently bans users for posting in the trap channel. Enable it?')))return;
          save({kind:'module',guildId:guild.id,key,enabled});
        },'bc-toggle');
        b.setAttribute('aria-label',caption);
        b.disabled=!data.modules.includes(key);
        const wrap=row(el('span','',caption),b);
        wrap.dataset.automod=key;
        return wrap;
      };
      const key=guild===data.guilds[0]?'SCAM_AD_CHANNEL_ID':'LINKED_SCAM_AD_CHANNEL_ID';
      const trap=stack(channelForm(key,data.channelOptions[key]));
      trap.dataset.trap=key;
      trap.dataset.current=data.options[key]||'';
      const tg=stack();
      tg.dataset.telegramFilter='';
      const commands=commandFilter(guild);
      if(guild.disabledModules?.includes('client/commandautomoderator'))
        commands.append(feature('commandAutomoderator','Модуль проверки команд','Command filter module'));
      if(guild.disabledModules?.includes('client/commandautomoderatoredit'))
        commands.append(feature('commandAutomoderatorEdit','Отложенные ответы','Deferred replies'));
      body.append(card(t('Модули Discord','Discord modules'),label(t('Сервер','Server'),server),disabled),commands,
        card(t('Спам и приглашения','Spam and invites'),
          feature('spamAutomoderator','Повторяющиеся сообщения','Repeated messages'),filterForm(guild,'spam'),
          feature('inviteAutomoderator','Ссылки-приглашения Discord','Discord invite links'),filterForm(guild,'invites')),
        card(t('Канал-ловушка · бессрочный бан','Trap channel · permanent ban'),
          feature('scamAdvertisements','Сообщения в канале и ветках','Messages in channel and threads'),
          feature('scamAdvertisementThreads','Создание веток','New threads'),
          fold(t('Выбрать канал-ловушку','Choose trap channel'),trap)),
        card(t('Оскорбления и угрозы','Insults and threats'),
          feature('aiModeration','ИИ-модерация','AI moderation'),feature('aiModerationEdit','Проверять изменения сообщений','Check edited messages'),
          button(t('Открыть настройки ИИ-модерации','Open AI moderation settings'),()=>{
            servers.aiModeration=guild.id;
            finder.value='';matches();
            const p=panes.get('aiModeration').panel;
            p.open=true;renderPart('aiModeration');p.scrollIntoView({block:'start'});
          })),
        card(t('Защита чата','Chat protection'),
          feature('muteMsgDeletions','Удалять сообщения участников с мутом','Delete messages from muted members'),
          feature('workerIdentifierProtection','Защищать коды работников','Protect worker identifiers'),
          feature('workerIdentifierEditProtection','Искать коды после редактирования','Check edited messages for identifiers')),
        card(t('Обход наказаний','Sanction evasion'),
          feature('robloxPunishmentAudit','Учитывать ручные баны и муты Discord','Track manual Discord bans and mutes'),
          feature('robloxPunishmentRejoin','Проверять при повторном входе','Recheck on rejoining')),tg);
      refreshAutoControls();
    }
    function channelForm(key,info) {
      const children=Object.keys(data.channelOptions).filter(k=>data.channelOptions[k].parent===key);
      const related=stack();
      let threads={};
      const current=data.options[key]||'';
      const picker=channelPicker(key,data.options[info.parent],current,value=>{
        related.replaceChildren();
        threads={};
        if(value===current||!children.length)return;
        for(const child of children) {
          threads[child]=channelPicker(child,value,'');
          related.append(threads[child].node);
        }
      });
      const submit=button(t('Сохранить','Save'),async ()=>{
        const value=picker.value();
        if([picker,...Object.values(threads)].some(p=>p.field.value.trim()))
          return show(t('Выберите канал из результатов поиска.','Select a channel in the search results.'),true);
        if((!value&&info.type!=='voices')||Object.values(threads).some(p=>!p.value()))
          return show(t('Выберите канал и все необходимые ветки.','Select a channel and all required threads.'),true);
        if(key.endsWith('SCAM_AD_CHANNEL_ID') && value!==current && !await window.trpConfirm('save', t(
          'Выбранный канал станет ловушкой. При включённой защите сообщения и ветки в нём приводят к бессрочному бану. Сохранить?',
          'This channel will become a trap. With protection enabled, posting here triggers a permanent ban. Save?')))return;
        const change={kind:'option',key,value};
        if(Object.keys(threads).length)change.threads=Object.fromEntries(Object.entries(threads).map(([k,p])=>[k,p.value()]));
        save(change);
      },'bc-primary');
      return stack(picker.node,related,row(submit));
    }
    function options(body) {
      const entries=Object.entries(data.options || {});
      const names=entries.filter(([,v])=>typeof v!=='boolean').map(([key])=>key);
      if (!names.length) return body.append(note(t('Обновите бота.','Update the bot.')));
      const name=k=>{
        const route=data.channelOptions?.[k];
        return route?t(route.ru,route.en):k==='CLOUDFLARE_AI_MODEL'?t('Модель ИИ','AI model'):language==='en'?title(k):(optionTitles[k]||k);
      };
      if (!names.includes(option)) option=names[0];
      const info=data.channelOptions?.[option];
      const choose=select(Object.fromEntries(names.map(k=>[k,name(k)])),option,key=>{show();option=key;renderPart('options');});
      choose.className='bc-route';
      const roleGuild=['MUTE_ROLE','LINKED_MUTE_ROLE','VK_PING_ROLE_ID'].includes(option)
        ?data.guilds[option.startsWith('LINKED_')?1:0]:null;
      const field=roleGuild?roleSelect(roleGuild,data.options[option]):input(data.options[option],'text',800);
      const pending=(data.pendingRestart||[]).map(name);
      const hint=option.startsWith('TELEGRAM_')?t('Числовой ID с минусом','Negative numeric ID'):
        ['YOUTUBE_CHANNEL_IDS','TIKTOK_USERNAMES'].includes(option)?t('Несколько значений через запятую','Comma-separated values'):
        option==='CLOUDFLARE_AI_MODEL'?'@provider/author/model':option==='VK_GROUP_DOMAIN'?'vk.com/…':'Discord ID';
      const editor=info?channelForm(option,info):stack(
        ...(data.liveOptions?.includes(option)?[]:[note(t('После перезапуска','After restart'))]),
        label(roleGuild?.name||hint,field),
        button(t('Сохранить значение','Save value'),()=>{
          if(!field.value.trim())return show(t('Введите значение.','Enter a value.'),true);
          save({kind:'option',key:option,value:field.value.trim()});
        },'bc-primary'));
      body.append(card(t('Каналы и сервисы','Channels and services'),
        label(t('Назначение','Destination'),choose),editor,
        ...(pending.length?[note(t('Ожидают перезапуска — ','Pending restart — ')+pending.join(', '))]:[])),
        card(t('Подключения','Connections'),...entries.filter(([,v])=>typeof v==='boolean')
          .map(([key,v])=>toggle(name(key)+(data.liveOptions?.includes(key)?'':t(' · после перезапуска',' · after restart')),v,{kind:'option',key}))));
    }
    function features(body,isCommands) {
      const section=isCommands?'commands':'modules';
      const guildId=servers[section];
      const guild=data.guilds.find(g=>g.id===guildId);
      const key=isCommands?'commandsEnabled':'modulesEnabled';
      const chooser=select(Object.fromEntries(data.guilds.map(g=>[g.id,g.name])),guildId,id=>{
        servers[section]=id;if(isCommands)command='';renderPart(section);
      });
      const names=isCommands?guild.commands:data.modules;
      const disabled=isCommands?guild.disabledCommands:guild.disabledModules;
      const search=input(filters[section],'search');
      search.placeholder=t('Поиск по названию','Filter by name');
      const list=el('div','bc-list');
      const details=el('div','bc-details');
      function render() {
        filters[section]=search.value;
        const q=search.value.toLowerCase().trim().replace(/^\//,'');
        list.replaceChildren();
        for(const name of names.filter(n=>n.toLowerCase().includes(q))) {
          const key=name.toLowerCase();
          const item=toggle((isCommands?'/':'')+name,!disabled.includes(key),{kind:isCommands?'command':'module',key:name,guildId});
          if(isCommands) {
            const edit=button(t('Доступ','Access'),()=>{
              command=name;
              render();
              details.scrollIntoView({block:'nearest'});
            });
            if(key==='alts' && data.altActions) {
              const count=data.altActions.filter(op=>{
                const grant=guild.rules.alts?.actions?.[op];
                return grant?.roles.length || grant?.users.length;
              }).length;
              edit.textContent+=' · '+count+'/'+data.altActions.length;
            } else if(guild.rules[key]) {
              const rule=guild.rules[key];
              edit.textContent+=' · '+(rule.roles.length+rule.users.length);
            }
            edit.setAttribute('aria-pressed',String(command===name));
            item.append(edit);
          }
          list.append(item);
        }
        if(!list.children.length)list.append(note(t('Нет совпадений','No matches')));
        details.replaceChildren();
        if(isCommands && command && names.includes(command)) {
          if (command==='alts' && data.altActions) {
            const rules=guild.rules.alts?.actions || {};
            const choices=Object.fromEntries(data.altActions.map(op=>[op,altLabels[op]+'  ·  /alts '+op]));
            const choose=select(choices,altAction,value=>{altAction=value;render();});
            details.append(card('/alts',
              label(t('Действие','Action'),choose),
              permissions(guild,rules[altAction]||{roles:[],users:[]},
                {kind:'command',key:'alts',operation:altAction,guildId},true)));
            return;
          }
          const special=command==='db-backup' ? t('Резервные копии доступны только владельцу.','Backups are owner-only.') :
            command==='warns'?t('Свои предупреждения можно посмотреть без этой роли.','Everyone can see their own warnings.'):'';
          const override=guild.rules[command.toLowerCase()];
          details.append(card('/'+command,
            ...(special?[note(special)]:[]),
            permissions(guild,override||{roles:[]}, {kind:'command',key:command,guildId},true)));
        }
      }
      search.oninput=render;render();
      body.append(card(t('Сервер Discord','Discord server'),chooser,
        toggle(isCommands?t('Все команды сервера','Server commands'):t('Все модули сервера','Server modules'),guild[key],{kind:'guild',key,guildId}),
        search,list),details);
      if(isCommands && data.publicCommands.length) {
        const publicList=el('details','bc-card',el('summary','',t('Публичные команды на всех серверах','Public commands on all servers')));
        for(const name of data.publicCommands) publicList.append(toggle('/'+name,!data.disabledPublicCommands.includes(name),{kind:'public',key:name}));
        body.append(publicList);
      }
    }
    function identities(body) {
      const query=input('','password',48);
      query.placeholder=t('Discord ID или идентификатор работника','Discord ID or worker identifier');
      query.autocomplete='off';
      const result=stack();
      const form=el('form','bc-actions',query);
      const submit=el('button','bc-primary',t('Найти','Search'));
      form.append(submit);
      query.oninput=()=>result.replaceChildren();
      form.onsubmit=event=>{
        event.preventDefault();
        const value=query.value.trim();
        if(!value)return;
        query.value='';
        result.replaceChildren();
        request({action:'lookup',query:value},({identity:p})=>{
          const name=stack(el('strong','',p.discord),note('Discord ID '+p.id),note('Roblox · '+(p.roblox||'—')));
          const info=row(name);
          if(/^https:\/\/cdn\.discordapp\.com\//.test(p.avatar)) {
            const image=el('img');image.src=p.avatar;image.alt='';image.width=image.height=52;
            info.prepend(image);
          }
          async function send(rotate) {
            const prompt=rotate?t('Пересоздать код для '+p.discord+'? Старый код и сеансы перестанут работать.',
              'Rotate the code for '+p.discord+'? The old code and sessions will stop working.'):
              t('Отправить код в ЛС '+p.discord+'?', 'Send code to '+p.discord+' by DM?');
            if(!await window.trpConfirm(rotate ? 'rotate' : 'send', prompt))return;
            request({action:rotate?'rotate':'send',discordId:p.id,confirm:true},()=>{
              result.replaceChildren(info,note(t('Код отправлен в Discord.','Code sent via Discord.')));
            });
          }
          const date=p.rotated||p.created;
          result.append(info,note(p.hasIdentifier?t('Код выдан','Code issued')+(date?' · '+new Date(date).toLocaleDateString(language):''):t('Код ещё не выдан','No code yet')),
            el('div','bc-actions',button(p.hasIdentifier?t('Отправить в ЛС','Send DM'):t('Создать и отправить','Create and send'),()=>send(false),'bc-primary'),
              ...(p.hasIdentifier?[button(t('Пересоздать','Rotate'),()=>send(true),'bc-danger')]:[])));
        });
      };
      body.append(card(t('Идентификаторы работников','Worker identifiers'),
        form,result));
    }
    function presence(body) {
      const {status,customStatus:c,activity:a}=data.presence;
      const state=select({online:t('В сети','Online'),idle:t('Неактивен','Idle'),dnd:t('Не беспокоить','Do not disturb'),invisible:t('Невидимый','Invisible')},status);
      const mode=select({cycle:t('Смена статусов','Cycle'),custom:t('Свой текст','Custom'),disabled:t('Скрыть','Hide')},c.mode);
      const text=input(c.text),emoji=input(c.emoji,'text',32),name=input(a.name),url=input(a.url,'url',500);
      const type=select({off:t('Выключена','Off'),playing:t('Играет','Playing'),streaming:t('Транслирует','Streaming'),
        listening:t('Слушает','Listening'),watching:t('Смотрит','Watching'),competing:t('Соревнуется','Competing')},a.enabled?a.type:'off');
      const custom=el('div','bc-fields',label(t('Текст','Text'),text),label(t('Эмодзи','Emoji'),emoji));
      const activity=label(t('Название','Name'),name),link=label(t('Ссылка на трансляцию','Stream URL'),url);
      mode.onchange=type.onchange=()=>{custom.hidden=mode.value!=='custom'; activity.hidden=type.value==='off';link.hidden=type.value!=='streaming';};
      mode.onchange();
      body.append(card(t('Профиль Discord','Discord presence'),el('div','bc-fields',label(t('Статус','Status'),state),
        label(t('Подпись','Status message'),mode)),custom,label(t('Активность','Activity'),type),activity,link,
        button(t('Сохранить профиль','Save profile'),()=>save({kind:'presence',presence:{status:state.value,
          customStatus:{mode:mode.value,text:text.value,emoji:emoji.value},activity:{enabled:type.value!=='off',
            type:type.value==='off'?a.type:type.value,name:name.value,url:url.value}}}),'bc-primary')));
    }
    const views={
      main,aiModeration,autoModeration,commands:body=>features(body,true),modules:body=>features(body,false),
      groups,access:body=>access(body,false),sheets:body=>access(body,true),ids:identities,options,presence
    };
    const descriptions={
      aiModeration:t('Общий канал проверок, роли и правило 2.1.8','Shared review channel, roles and rule 2.1.8'),
      autoModeration:t('Команды в каналах, спам, приглашения и Telegram','Command channels, spam, invites and Telegram'),
      main:t('ИИ, лимиты, заявки, новости и связь с сайтом','AI, limits, applications, news and site connection'),
      commands:t('Включение команд и индивидуальные права','Command switches and individual permissions'),
      modules:t('Обработчики событий на серверах Discord','Event handlers on Discord servers'),
      groups:t('Права доступа и назначения ролей на двух серверах','Permissions and assignments on both servers'),
      access:t('Доступ к разделам администрации по ролям и ID','Admin sections by role and user ID'),
      sheets:t('Редакторы каждой таблицы','Editors for each sheet'),
      ids:t('Поиск, отправка и замена кода работника','Find, send or replace an employee ID'),
      options:t('Discord, Telegram, ВКонтакте, YouTube, TikTok и Roblox','Discord, Telegram, VK, YouTube, TikTok and Roblox'),
      presence:t('Статус и активность в Discord','Status and activity on Discord')
    };
    const icons={
      autoModeration:'M3 5h18l-7 8v6l-4 2v-8z',
      aiModeration:'M12 3l8 3v5c0 5-4 8-8 10-4-2-8-5-8-10V6zM8 11h.1M16 11h.1M10 15h4',
      main:'M4 6h6m4 0h6M4 12h10m4 0h2M4 18h2m4 0h10M10 4v4m4 2v4m-8 2v4',
      commands:'M5 6l6 6-6 6m8 0h6',
      modules:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
      groups:'M15 20v-1a5 5 0 0 0-5-5H8a5 5 0 0 0-5 5v1M9 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7M16 5a3 3 0 0 1 0 6m1 3a5 5 0 0 1 4 5',
      access:'M12 3l8 3v5c0 5-4 8-8 10-4-2-8-5-8-10V6zM8.5 12l2.4 2.4 4.7-5',
      sheets:'M3 4h18v16H3zM3 9h18M3 14h18M10 9v11',
      ids:'M3 5h18v14H3zM7 15l4-6M6 11h7M15 10h3m-3 4h2',
      options:'M9 3L6 21M18 3l-3 18M4 9h17M3 15h17',
      presence:'M12 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8M4 20a8 6 0 0 1 16 0'
    };
    const panes=new Map();
    function renderPart(key) {
      const {panel,body}=panes.get(key);
      body.replaceChildren();
      if(panel.open) views[key](body);
    }
    const finder=input('','search');
    finder.className='bc-find';
    finder.placeholder=t('Найти настройку','Find a setting');
    finder.setAttribute('aria-label',finder.placeholder);
    const empty=note(t('Разделов по этому запросу нет.','No matching sections.'));
    empty.hidden=true;
    function matches() {
      const query=finder.value.trim().toLowerCase().replace(/^\//,'');
      const keywords={
        autoModeration:['флуд','повторы','исключения','реклама','спам','антиспам','ловушка','приглашения','защита','мут','коды','обход','телеграм','discord','telegram','filters','invites','trap','spam','ban','mute','идентификатор'],
        aiModeration:['модерация','наказать','автоматический','тестовый','ключевые слова','проверяющие','оскорбления','punish','moderation','keywords','2.1.8'],
        access:Object.keys(data.portal).map(title),sheets:Object.keys(data.sheets).map(title),
        commands:data.guilds.flatMap(g=>g.commands).concat(data.publicCommands),modules:data.modules,
        groups:['назначения ролей','assignments',...Object.values(data.bindingLabels||{}),...Object.keys(data.roleGroups||{}).flatMap(k=>[k,groupLabel(k)])],
        options:[...Object.entries(optionTitles).flat(),...Object.entries(data.channelOptions||{}).flatMap(([k,c])=>[k,c.ru,c.en])],main:['помощник','экзамен','смены','регистрация','пауза','вопросов в сутки','публичные команды','телеграм','telegram','discord','вконтакте','vk','ai','exam','assistant','отключить','disconnect','daily limit'],
        ids:['идентификатор','пересоздать','worker','код'],presence:['статус','activity']
      };
      for(const [key,{panel}] of panes){
        if(key==='autoModeration')keywords[key].push('команды ботов','оффтоп','каналы','исключения команд','2.1.10','command channels','bots');
        if(key==='main'||key==='autoModeration')keywords[key].push('реклама заработка','спам','автоудаление','антиспам','скам-рассылки','автобан навсегда','тестовый','4.2','job spam','job scams','permanent auto-ban');
        const index=[sections[key],descriptions[key],...(keywords[key]||[])].join(' ').toLowerCase();
        panel.hidden=!query.split(/\s+/).every(word=>index.includes(word));
      }
      empty.hidden=[...panes.values()].some(entry=>!entry.panel.hidden);
    }
    finder.oninput=matches;
    finder.onkeydown=event=>{
      if(event.key!=='Enter')return;
      const match=[...panes.values()].filter(entry=>!entry.panel.hidden);
      if(match.length===1){
        event.preventDefault();
        if(match[0].panel.dataset.part==='options') {
          const words=finder.value.trim().toLowerCase().split(/\s+/);
          const found=Object.entries(data.channelOptions||{}).filter(([k,c])=>{
            const text=[k,c.ru,c.en].join(' ').toLowerCase();
            return words.every(w=>text.includes(w));
          });
          if(found.length===1) {option=found[0][0];renderPart('options');}
        }
        match[0].panel.open=true;
        match[0].panel.querySelector('summary').focus();
      }
    };
    for(const key of Object.keys(views)){
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','0 0 24 24');
      svg.setAttribute('aria-hidden','true');
      const path=document.createElementNS(svg.namespaceURI,'path');
      path.setAttribute('d',icons[key]);svg.append(path);
      const caption=el('summary','bc-heading',svg,el('span','',el('strong','',sections[key]),note(descriptions[key])));
      const body=el('div','bc-body');
      const panel=el('details','bc-section',caption,body);
      panel.dataset.part=key;
      panes.set(key,{panel,body});
      panel.ontoggle=()=>{
        if(panel.open && !body.childElementCount)renderPart(key);
        if(!panel.open && key==='ids')body.replaceChildren();
      };
      list.append(panel);
    }
    const refresh=button(t('Обновить','Refresh'),()=>request({action:'load'},response=>{
      data=response.settings;
      for(const key of panes.keys())renderPart(key);
      matches();
    }));
    root.replaceChildren(el('div','bc-wrap',row(el('h2','',t('Настройки бота','Bot settings')),refresh),
      finder,message,list,empty));
  }
  window.TrpBot={open,reset};
})();

