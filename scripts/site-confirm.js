(() => {
  // Use explicit verbs, especially when confirming a cancellation or a deletion.
  const actions = {
    enable: ['Включить', 'Enable'],
    enableBans: ['Включить автобан', 'Enable auto-ban', true],
    disconnect: ['Отключить', 'Disconnect', true],
    grant: ['Предоставить доступ', 'Grant access'],
    save: ['Сохранить', 'Save'],
    rotate: ['Пересоздать', 'Rotate', true],
    send: ['Отправить', 'Send'],
    remove: ['Убрать', 'Remove', true],
    unregister: ['Снять с регистрации', 'Unregister', true],
    transfer: ['Передать смену', 'Transfer shift'],
    start: ['Начать смену', 'Start shift'],
    cancelShift: ['Отменить смену', 'Cancel shift', true],
    load: ['Загрузить', 'Load'],
    change: ['Изменить', 'Change'],
    delete: ['Удалить', 'Delete', true],
    import: ['Импортировать', 'Import'],
    order: ['Опубликовать приказ', 'Publish order'],
    replace: ['Заменить', 'Replace', true],
    open: ['Открыть', 'Open'],
    retry: ['Повторить отправку', 'Retry delivery'],
    discard: ['Закрыть без сохранения', 'Discard changes', true],
    publish: ['Опубликовать', 'Publish'],
    schedule: ['Запланировать', 'Schedule'],
    unpublish: ['В черновики', 'Move to drafts'],
    release: ['Снять ограничение', 'Lift restriction']
  };

  window.trpConfirm = async (action, message) => {
    if (document.getElementById('trp-confirm') || !Object.hasOwn(actions, action)) return false;
    const [ru, en, danger] = actions[action];
    const english = document.documentElement.lang.startsWith('en');
    const dialog = document.createElement('dialog');
    dialog.id = 'trp-confirm';
    dialog.setAttribute('aria-labelledby', 'trp-confirm-title');
    dialog.setAttribute('aria-describedby', 'trp-confirm-message');
    if (danger) dialog.classList.add('is-danger');
    dialog.innerHTML = `
      <div class="trp-confirm-panel">
        <div class="trp-confirm-heading">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
               stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9.5"/><path d="M12 7.5v5.5m0 3.5v.1"/>
          </svg>
          <span id="trp-confirm-title"></span>
        </div>
        <div id="trp-confirm-message"></div>
        <div class="trp-confirm-actions">
          <button type="button" autofocus></button>
          <button type="button" class="trp-confirm-accept"></button>
        </div>
      </div>`;
    dialog.querySelector('#trp-confirm-title').textContent = english ? 'Confirm action' : 'Подтвердите действие';
    dialog.querySelector('#trp-confirm-message').textContent = message;
    const [cancel, accept] = dialog.querySelectorAll('button');
    cancel.textContent = action === 'cancelShift' ? (english ? 'Go back' : 'Назад') : (english ? 'Cancel' : 'Отмена');
    accept.textContent = english ? en : ru;

    const dismiss = () => dialog.close();
    cancel.onclick = dismiss;
    accept.onclick = () => dialog.close('accepted');
    // Keep shortcuts in the editor underneath from reacting to this dialog.
    dialog.onkeydown = event => {
      event.stopPropagation();
      if (event.key === 'Escape') {
        event.preventDefault();
        dismiss();
      }
    };
    let backdrop = false;
    dialog.onpointerdown = event => { backdrop = event.target === dialog; };
    dialog.onclick = event => {
      event.stopPropagation();
      if (backdrop && event.target === dialog) dismiss();
    };

    document.body.append(dialog);
    window.addEventListener('hashchange', dismiss);
    window.addEventListener('pagehide', dismiss);
    try {
      const closed = new Promise(resolve => dialog.addEventListener('close', resolve, { once: true }));
      dialog.showModal();
      await closed;
      return dialog.returnValue === 'accepted';
    } finally {
      window.removeEventListener('hashchange', dismiss);
      window.removeEventListener('pagehide', dismiss);
      dialog.remove();
    }
  };
})();
