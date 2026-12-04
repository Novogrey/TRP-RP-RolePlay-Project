(() => {
  "use strict";

  const paint = window.TrpLiveryPaint;
  const directory = new URL('../fonts/livery/', document.currentScript.src);
  const system = [
    { id: 'arial-default', name: 'Arial', category: 'sans', css: 'Arial, sans-serif', cyrillic: true },
    { id: 'georgia-default', name: 'Georgia', category: 'serif', css: 'Georgia, serif', cyrillic: true },
    { id: 'consolas-default', name: 'Consolas', category: 'mono', css: 'Consolas, monospace', cyrillic: true }
  ];
  const pending = new Map();
  paint.fontAssets = Object.create(null);

  function loadAsset(id, property) {
    if (pending.has(id)) return pending.get(id);
    const task = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL(`${id}.js?v=20261204c`, directory);
      script.onload = () => {
        const value = property();
        script.remove();
        if (value) resolve(value);
        else reject(new Error('Missing font asset'));
      };
      script.onerror = () => {
        script.remove();
        reject(new Error('Font asset could not be opened'));
      };
      document.head.append(script);
    }).catch(error => {
      pending.delete(id);
      throw error;
    });
    pending.set(id, task);
    return task;
  }

  async function catalog() {
    const bundled = await loadAsset('catalog', () => paint.fontCatalog);
    return [...system, ...bundled.map(font => ({
      ...font,
      css: `"TRP ${font.id}", ${{ sans: 'sans-serif', serif: 'serif', mono: 'monospace', display: 'sans-serif' }[font.category]}`,
      bundled: true
    }))];
  }

  const registered = new Map();

  async function prepare(font, sample) {
    if (!font.bundled) return;
    if (!registered.has(font.id)) {
      const task = loadAsset(font.id, () => paint.fontAssets[font.id]).then(subsets => {
        const faces = subsets.map(([range, data]) => new FontFace(`TRP ${font.id}`, `url(data:font/woff2;base64,${data})`, { unicodeRange: range }));
        for (const face of faces) document.fonts.add(face);
      }).catch(error => {
        registered.delete(font.id);
        throw error;
      });
      registered.set(font.id, task);
    }
    await registered.get(font.id);
    await document.fonts.load(`400 24px "TRP ${font.id}"`, sample);
  }

  function picker(card, t, selected, currentText, onSelect) {
    const categories = ['allFonts', 'sans', 'serif', 'mono', 'display'];
    const labels = categories.map(key => `<option value="${key}">${t(key)}</option>`).join('');
    card.innerHTML = `
      <div class="paint-font-head"><h3 id="paint-popup-title">${t('chooseFont')}</h3>
        <button type="button" class="paint-icon" data-action="popupClose" aria-label="${t('close')}">×</button></div>
      <div class="paint-font-filters">
        <label>${t('fontSearch')} <input type="search" data-font-search placeholder="${t('fontName')}"></label>
        <label>${t('fontCategory')} <select data-font-category>${labels}</select></label>
        <label class="paint-check"><input type="checkbox" data-font-cyrillic> ${t('onlyCyrillic')}</label>
      </div>
      <label class="paint-font-preview-input">${t('fontPreviewText')}
        <input type="text" data-font-preview maxlength="72" placeholder="${t('fontExample')}"></label>
      <div class="paint-font-grid" role="group" aria-label="${t('chooseFont')}" data-font-list></div>
      <p class="paint-font-status" role="status" data-font-status></p>`;
    const find = name => card.querySelector(`[data-font-${name}]`);
    const search = find('search');
    const category = find('category');
    const cyrillic = find('cyrillic');
    const preview = find('preview');
    const list = find('list');
    const status = find('status');
    preview.value = currentText.slice(0, 72);
    let fonts = system;
    let observer;
    let disposed = false;
    let selecting = false;
    let hasCatalog = false;
    let generation = 0;
    const sampleFor = font => {
      const text = preview.value.trim();
      if (text && (font.cyrillic || !/\p{Script=Cyrillic}/u.test(text))) return text;
      return t(font.cyrillic ? 'fontExample' : 'fontExampleLatin');
    };

    function render() {
      observer?.disconnect();
      const turn = ++generation;
      const query = search.value.trim().toLowerCase();
      const matches = fonts.filter(font =>
        (!query || font.name.toLowerCase().includes(query))
        && (category.value === 'allFonts' || category.value === font.category)
        && (!cyrillic.checked || font.cyrillic)
      );
      const previews = new Map();
      function showPreview(node) {
        const { font, text } = previews.get(node);
        prepare(font, text.textContent).then(() => {
          if (!disposed && turn === generation) {
            text.style.fontFamily = font.css;
            text.classList.add('paint-font-ready');
          }
        }).catch(() => {});
      }
      if ('IntersectionObserver' in window) observer = new IntersectionObserver((entries, watch) => {
        for (const entry of entries) if (entry.isIntersecting) {
          watch.unobserve(entry.target);
          showPreview(entry.target);
        }
      }, { root: list, rootMargin: '72px' });
      else observer = null;
      const buttons = matches.map(font => {
        const node = document.createElement('button');
        node.type = 'button';
        node.className = 'paint-font-example';
        node.dataset.fontId = font.id;
        node.setAttribute('aria-pressed', String(font.id === selected.id));
        node.setAttribute('aria-label', font.name);
        const name = document.createElement('span');
        name.className = 'paint-font-name';
        name.textContent = font.name;
        const text = document.createElement('span');
        text.className = 'paint-font-sample';
        text.textContent = sampleFor(font);
        const writing = document.createElement('span');
        writing.className = 'paint-font-script';
        writing.textContent = t(font.cyrillic ? 'fontCyrillic' : 'fontLatin');
        node.append(name, writing, text);
        previews.set(node, { font, text });
        node.addEventListener('click', async () => {
          if (selecting) return;
          selecting = true;
          try {
            await prepare(font, sampleFor(font));
            if (!disposed) onSelect(font);
          } catch {
            status.textContent = t('fontError');
          } finally {
            selecting = false;
          }
        });
        return node;
      });
      list.replaceChildren(...buttons);
      list.scrollTop = 0;
      for (const node of buttons) {
        if (observer) observer.observe(node);
        else showPreview(node);
      }
      if (hasCatalog) status.textContent = matches.length ? `${matches.length} / ${fonts.length}` : t('noFonts');
    }
    for (const input of [search, category, cyrillic, preview]) input.addEventListener('input', render);
    status.textContent = t('fontLoading');
    render();
    catalog().then(items => {
      if (disposed) return;
      fonts = items;
      hasCatalog = true;
      render();
    }).catch(() => { if (!disposed) status.textContent = t('fontError'); });
    search.focus();
    return () => {
      disposed = true;
      observer?.disconnect();
    };
  }

  paint.fonts = { defaultFont: system[0], picker, prepare };
})();
