(function () {
  'use strict';

  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const controls = [
    {
      group: '.nav-menu',
      option: '.nav-item > .dropdown-toggle',
      selected: ['.nav-item.open > .dropdown-toggle', '.nav-link.active, .dropdown-toggle:has(+ .dropdown-menu .active)']
    },
    { group: '.admin-tabs', option: '.admin-tab', selected: ['.admin-tab.is-active'] },
    { group: '.segmented-options', option: '.segment-option', selected: ['input:checked + span'] },
    { group: '#settings-scheme-groups', option: '.settings-scheme', selected: ['input:checked + .settings-scheme__card'] },
    {
      group: '.paint-library-models, .paint-panel-head',
      option: 'button',
      selected: ['button[aria-pressed="true"]']
    }
  ];
  const pending = new WeakMap();
  const scheduled = new WeakSet();
  const running = new Map();

  function motionEnabled() {
    return root.hasAttribute('data-trp-liquid-glass') && root.dataset.trpInterface !== 'classic' &&
      !root.classList.contains('trp-motion-disabled') && !reducedMotion.matches;
  }

  function findControl(target) {
    for (const { group, option, selected } of controls) {
      const container = target.closest(option)?.closest(group);
      if (container) return { container, selected };
    }
    return null;
  }

  function selection(container, selectors) {
    for (const selector of selectors) {
      const element = container.querySelector(selector);
      if (element) return element;
    }
    return null;
  }

  function remember(event) {
    if (!motionEnabled() || !(event.target instanceof Element)) return;
    const control = findControl(event.target);
    if (!control) return;
    const { container, selected } = control;
    const current = selection(container, selected);
    const activeDroplet = running.get(container)?.droplet;
    pending.set(container, { current, rect: (activeDroplet || current)?.getBoundingClientRect(), interrupted: Boolean(activeDroplet) });
  }

  function clear(container) {
    const previous = running.get(container);
    if (!previous) return;
    running.delete(container);
    previous.animation.cancel();
    previous.droplet.remove();
    previous.target.classList.remove('trp-glass-selecting');
  }

  function animateSelection(container, target, from) {
    const to = target.getBoundingClientRect();
    if (!to.width || !to.height) return;
    clear(container);

    const x = from ? from.x + (from.width - to.width) / 2 - to.x : 0;
    const y = from ? from.y + (from.height - to.height) / 2 - to.y : 0;
    const horizontal = Math.abs(x) >= Math.abs(y);
    const stretch = Math.min(Math.hypot(x, y) / 450, .24);
    const droplet = document.createElement('span');
    droplet.className = 'trp-glass-droplet';
    droplet.setAttribute('aria-hidden', 'true');
    target.classList.add('trp-glass-selecting');
    target.append(droplet);

    const animation = droplet.animate([
      { transform: `translate(${x}px, ${y}px) scale(${from ? from.width / to.width : .8}, ${from ? from.height / to.height : .8})`, opacity: from ? 1 : .45 },
      { transform: `translate(${x * .35}px, ${y * .35}px) scale(${horizontal ? 1 + stretch : .92}, ${horizontal ? .92 : 1 + stretch})`, opacity: 1, offset: .47 },
      { transform: `translate(${-x * .03}px, ${-y * .03}px) scale(1.02)`, opacity: 1, offset: .8 },
      { transform: 'none', opacity: 1 }
    ], { duration: 370, easing: 'cubic-bezier(.24,.74,.28,1)', fill: 'both' });
    running.set(container, { animation, droplet, target });
    animation.onfinish = () => {
      if (running.get(container)?.animation === animation) clear(container);
    };
  }

  function afterSelection(event) {
    if (!motionEnabled() || !(event.target instanceof Element)) return;
    const control = findControl(event.target);
    if (!control || scheduled.has(control.container)) return;
    const { container, selected } = control;
    const before = pending.get(container) || { current: selection(container, selected) };
    pending.delete(container);
    scheduled.add(container);
    window.requestAnimationFrame(() => {
      scheduled.delete(container);
      const target = selection(container, selected);
      if (!motionEnabled() || !target || target === before.current) return;
      // Expanding a section can move the entire mobile menu before the next paint.
      const origin = container.matches('.nav-menu') && !before.interrupted && before.current?.isConnected
        ? before.current.getBoundingClientRect()
        : before.rect;
      animateSelection(container, target, origin);
    });
  }

  if (!Element.prototype.animate) return;
  window.addEventListener('pointerdown', remember, true);
  window.addEventListener('keydown', event => {
    if (['Enter', ' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) remember(event);
  }, true);
  window.addEventListener('click', afterSelection, true);
  window.addEventListener('change', afterSelection, true);
  const clearIfDisabled = () => {
    if (!motionEnabled()) for (const container of running.keys()) clear(container);
  };
  reducedMotion.addEventListener('change', clearIfDisabled);
  window.addEventListener('trp-site-settings-change', clearIfDisabled);
})();
