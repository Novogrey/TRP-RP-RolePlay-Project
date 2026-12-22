(function () {
  'use strict';

  // Use one delegated picker. The select remains the source of truth even when
  // an editor replaces a row, changes its options or resets the entire form.
  let current;
  const nativeMode = window.matchMedia('(forced-colors: active)');
  const isField = el => el instanceof HTMLSelectElement && !el.multiple && el.size <= 1
    && !el.matches(':disabled') && !nativeMode.matches;
  const create = (tag, cls) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    return el;
  };
  const normalize = value => value.toLocaleLowerCase().replace(/ё/g, 'е').trim();

  function open(field, initial = '') {
    if (current?.field === field) return;
    current?.close(false);
    const english = document.documentElement.lang.startsWith('en');
    const searchLabel = english ? 'Search options' : 'Поиск по списку';
    const menu = create('div');
    menu.id = 'trp-select-menu';
    const list = create('div');
    list.id = 'trp-select-items';
    list.setAttribute('role', 'listbox');
    list.tabIndex = -1;
    list.setAttribute('aria-label', field.getAttribute('aria-label') ||
      field.labels?.[0]?.firstChild?.textContent?.trim().slice(0, 100) || (english ? 'Options' : 'Варианты'));
    const empty = create('div', 'trp-choice-empty');
    empty.setAttribute('role', 'status');
    const search = create('input');
    search.type = 'text';
    search.autocomplete = 'off';
    search.spellcheck = false;
    search.placeholder = searchLabel;
    search.setAttribute('aria-label', searchLabel);
    search.setAttribute('role', 'combobox');
    search.setAttribute('aria-autocomplete', 'list');
    search.setAttribute('aria-expanded', 'true');
    search.setAttribute('aria-controls', list.id);
    const find = create('div', 'trp-choice-find');
    find.innerHTML = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="8.5" cy="8.5" r="6"/><path d="m13 13 4.5 4.5"/></svg>';
    find.append(search);
    menu.append(find, list, empty);
    const scope = field.closest('dialog[open]') || document.fullscreenElement || document.body;
    if (menu.showPopover) menu.popover = 'manual';
    scope.append(menu);
    menu.showPopover?.();
    const events = new AbortController();
    const on = (el, type, fn, options) => el?.addEventListener(type, fn, { ...options, signal: events.signal });
    const previousExpanded = field.getAttribute('aria-expanded');
    field.dataset.trpOpen = '';
    field.setAttribute('aria-expanded', 'true');
    let rows = [], visible = [], active, groups = [], frame = 0;
    const observer = new MutationObserver(changes => {
      if (!field.isConnected || !menu.isConnected || field.matches(':disabled')) return close(false);
      if (changes.some(change => field.contains(change.target))) {
        build();
        filter();
      }
    });

    function close(restore = true) {
      if (current?.field !== field) return;
      current = null;
      observer.disconnect();
      events.abort();
      cancelAnimationFrame(frame);
      menu.remove();
      delete field.dataset.trpOpen;
      if (previousExpanded === null) field.removeAttribute('aria-expanded');
      else field.setAttribute('aria-expanded', previousExpanded);
      if (restore && field.isConnected) field.focus({ preventScroll: true });
    }

    function choose(row) {
      if (!row || row.node.hidden || row.option.matches(':disabled') || !isField(field)
          || !field.contains(row.option)) return;
      const changed = field.selectedIndex !== row.option.index;
      field.selectedIndex = row.option.index;
      close();
      if (changed) {
        field.dispatchEvent(new Event('input', { bubbles: true }));
        field.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }

    function build() {
      rows = [];
      groups = [];
      const content = document.createDocumentFragment();
      let group;
      for (const option of field.options) {
        const parent = option.parentElement;
        if (option.hidden || parent.hidden || option.style.display === 'none') continue;
        if (parent instanceof HTMLOptGroupElement) {
          if (group?.parent !== parent) {
            const title = create('div', 'trp-choice-caption');
            title.textContent = parent.label;
            content.append(title);
            group = { parent, title, key: normalize(parent.label) };
            groups.push(group);
          }
        } else group = null;
        const node = create('div');
        node.id = 'trp-choice-' + rows.length;
        node.dataset.row = String(rows.length);
        node.setAttribute('role', 'option');
        node.setAttribute('aria-selected', String(option.selected));
        if (option.matches(':disabled')) node.setAttribute('aria-disabled', 'true');
        const label = create('span');
        label.textContent = option.label || '—';
        // The dispatch journal supplies full captions with per-option colours.
        const chip = option.style.getPropertyValue('--chip');
        if (chip) {
          node.dataset.chip = '';
          node.style.setProperty('--chip', chip);
          node.style.setProperty('--ink', option.style.getPropertyValue('--ink'));
        }
        node.append(label);
        content.append(node);
        rows.push({ node, option, group, key: normalize(option.label) });
      }
      list.replaceChildren(content);
      find.hidden = rows.length < 10;
      if (find.hidden) search.value = '';
    }

    function position() {
      const rect = field.getBoundingClientRect();
      const vv = window.visualViewport;
      const left = (vv?.offsetLeft || 0) + 8, top = (vv?.offsetTop || 0) + 8;
      const width = Math.max(0, (vv?.width || innerWidth) - 16);
      const height = Math.max(0, (vv?.height || innerHeight) - 16);
      const bottom = top + height;
      if (!rect.width || !rect.height || rect.bottom < 0 || rect.top > innerHeight ||
          rect.right < 0 || rect.left > innerWidth) return close(false);
      const below = bottom - rect.bottom - 6, above = rect.top - top - 6;
      const minWidth = Math.min(width, Math.max(rect.width, find.hidden ? 172 : 245));
      Object.assign(menu.style, {
        minWidth: minWidth + 'px', maxWidth: Math.min(width, Math.max(minWidth, 460)) + 'px',
        maxHeight: Math.min(390, height, Math.max(165, below, above)) + 'px'
      });
      const up = below < menu.offsetHeight && above > below;
      const y = up ? rect.top - menu.offsetHeight - 6 : rect.bottom + 6;
      menu.style.left = Math.max(left, Math.min(rect.left, left + width - menu.offsetWidth)) + 'px';
      menu.style.top = Math.max(top, Math.min(y, bottom - menu.offsetHeight)) + 'px';
      menu.style.transformOrigin = up ? 'bottom' : 'top';
    }
    function schedulePosition(event) {
      if (frame || (event.target instanceof Node && menu.contains(event.target))) return;
      frame = requestAnimationFrame(() => { frame = 0; position(); });
    }

    function highlight(row, scroll = true) {
      active?.node.removeAttribute('data-active');
      active = row;
      if (row) row.node.dataset.active = '';
      for (const el of [list, search]) {
        if (row) el.setAttribute('aria-activedescendant', row.node.id);
        else el.removeAttribute('aria-activedescendant');
      }
      if (!row || !scroll) return;
      const top = row.node.offsetTop - list.offsetTop;
      if (top < list.scrollTop) list.scrollTop = top;
      else if (top + row.node.offsetHeight > list.scrollTop + list.clientHeight) {
        list.scrollTop = top + row.node.offsetHeight - list.clientHeight;
      }
    }
    function filter() {
      const query = normalize(search.value);
      for (const group of groups) group.title.hidden = true;
      visible = [];
      let count = 0;
      for (const row of rows) {
        row.node.hidden = !row.key.includes(query) && !row.group?.key.includes(query);
        if (row.node.hidden) continue;
        count++;
        if (row.group) row.group.title.hidden = false;
        if (!row.option.matches(':disabled')) visible.push(row);
      }
      empty.hidden = count > 0;
      empty.textContent = count ? '' : (english ? 'No options found' : 'Ничего не найдено');
      position();
      highlight(visible.find(row => row.option.selected) || visible[0]);
    }

    current = { field, close };
    build();
    if (!find.hidden) search.value = initial;
    filter();
    if (!current) return;
    if (!document.documentElement.classList.contains('trp-motion-disabled')
        && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      menu.animate?.([{ opacity: 0, transform: 'scale(.98)' }, { opacity: 1, transform: 'none' }],
        { duration: 130, easing: 'ease-out' });
    }
    const keyboardSearch = !find.hidden && (initial || matchMedia('(pointer: fine)').matches);
    (keyboardSearch ? search : list).focus({ preventScroll: true });
    on(search, 'input', event => { event.stopPropagation(); filter(); });
    on(search, 'change', event => event.stopPropagation());
    const rowAt = event => rows[event.target.closest('[data-row]')?.dataset.row];
    on(menu, 'pointermove', event => {
      if (event.pointerType === 'touch') return;
      const row = rowAt(event);
      if (row && active !== row && !row.option.matches(':disabled')) highlight(row, false);
    });
    on(menu, 'mousedown', event => { if (event.target !== search) event.preventDefault(); });
    on(menu, 'click', event => { event.stopPropagation(); choose(rowAt(event)); });
    let keys = '', lastKey = 0;
    on(menu, 'keydown', event => {
      event.stopPropagation();
      if (event.isComposing) return;
      const key = event.key, i = visible.indexOf(active);
      if (key === 'Tab') return close();
      if (key === 'Escape') { event.preventDefault(); return close(); }
      if (key === 'Enter' || (key === ' ' && event.target !== search)) {
        event.preventDefault();
        return choose(active);
      }
      const steps = { ArrowDown: i + 1, ArrowUp: i - 1, PageUp: i - 7, PageDown: i + 7 };
      if (event.target !== search || !search.value) {
        steps.Home = 0;
        steps.End = visible.length - 1;
      }
      if (Object.hasOwn(steps, key)) {
        event.preventDefault();
        highlight(visible[Math.max(0, Math.min(visible.length - 1, steps[key]))]);
      } else if (key.length === 1 && event.target !== search && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        if (!find.hidden) {
          search.focus({ preventScroll: true });
          search.value = key;
          filter();
        } else {
          keys = (Date.now() - lastKey < 600 ? keys : '') + normalize(key);
          lastKey = Date.now();
          highlight(visible.find(row => row.key.startsWith(keys)) || active);
        }
      }
    });
    const outside = event => {
      if (!menu.contains(event.target) && event.target !== field) close(false);
    };
    on(document, 'pointerdown', outside, { capture: true });
    on(document, 'focusin', outside, { capture: true });
    on(document, 'fullscreenchange', () => close(false));
    on(scope, 'close', () => close(false));
    on(field, 'change', () => close(false));
    on(field.form, 'reset', () => close(false));
    on(window, 'pagehide', () => close(false));
    on(window, 'scroll', schedulePosition, { capture: true, passive: true });
    on(window, 'resize', schedulePosition);
    on(window.visualViewport, 'resize', schedulePosition);
    on(window.visualViewport, 'scroll', schedulePosition);
    observer.observe(document.body, { childList: true, subtree: true });
    observer.observe(field, { childList: true, subtree: true, characterData: true, attributes: true,
      attributeFilter: ['disabled', 'hidden', 'selected', 'label'] });
  }

  function install() {
    if (document.documentElement.hasAttribute('data-trp-controls')) return;
    document.documentElement.dataset.trpControls = '';
    let mouseField;
    document.addEventListener('mousedown', event => {
      mouseField = null;
      if (event.button !== 0 || !isField(event.target) || event.defaultPrevented) return;
      mouseField = event.target;
      event.preventDefault();
      if (current?.field === event.target) current.close();
      else open(event.target);
    }, true);
    document.addEventListener('click', event => {
      if (!isField(event.target)) return;
      event.preventDefault();
      // Label activation, touch browsers and assistive technology may send only click.
      if (mouseField !== event.target) {
        if (current?.field === event.target) current.close();
        else open(event.target);
      }
      mouseField = null;
    }, true);
    document.addEventListener('keydown', event => {
      if (!isField(event.target) || event.defaultPrevented || event.ctrlKey || event.metaKey) return;
      const field = event.target;
      const startSearch = field.options.length >= 10 && event.key.length === 1 && event.key !== ' ' && !event.altKey;
      if (!startSearch && !['Enter', ' ', 'ArrowDown', 'ArrowUp', 'F4'].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      open(field, startSearch ? event.key : '');
    }, true);
  }
  window.TrpSiteControls = { install };
})();
