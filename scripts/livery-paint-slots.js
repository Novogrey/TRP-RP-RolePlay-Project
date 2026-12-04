(() => {
  'use strict';

  const paint = window.TrpLiveryPaint;
  const database = 'trp-livery-paint';
  const storeName = 'slots';
  const format = 'trp-livery-paint-slots';
  const pngPrefix = 'data:image/png;base64,';

  async function access(mode, run) {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open(database, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(storeName, { keyPath: 'id' });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, mode);
        transaction.onabort = () => reject(transaction.error);
        const request = run(transaction.objectStore(storeName));
        transaction.oncomplete = () => resolve(request?.result);
      });
    } finally {
      db.close();
    }
  }

  function encodeLayer(canvas) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not encode layer')), 'image/png');
    });
  }

  async function save({ id = crypto.randomUUID(), name, templateKey, state, activeId }) {
    const { width, height, layers } = state;
    const record = {
      id, name, templateKey, width, height, updatedAt: Date.now(),
      activeIndex: layers.findIndex(layer => layer.id === activeId),
      layers: []
    };
    for (const { name, visible, opacity, blend, image } of layers) {
      record.layers.push({ name, visible, opacity, blend, image: await encodeLayer(image) });
    }
    await access('readwrite', store => store.put(record));
    return id;
  }

  async function list() {
    const slots = await access('readonly', store => store.getAll());
    return slots.map(({ id, name, templateKey, updatedAt }) => ({ id, name, templateKey, updatedAt }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async function decodeLayer(blob, width, height) {
    const png = new DataView(await blob.slice(0, 24).arrayBuffer());
    if (png.byteLength !== 24 || png.getUint32(0) !== 0x89504e47 || png.getUint32(4) !== 0x0d0a1a0a
      || png.getUint32(12) !== 0x49484452 || png.getUint32(16) !== width || png.getUint32(20) !== height) {
      throw new Error('Invalid PNG layer');
    }
    const source = await paint.engine.decodeImportedImage(blob);
    if (source.width === width && source.height === height) return source;
    source.close?.();
    throw new Error('Invalid decoded layer dimensions');
  }

  async function load(id) {
    const slot = await access('readonly', store => store.get(id));
    if (!slot) throw new Error('Missing slot');
    const { width, height } = slot;
    for (const layer of slot.layers) {
      const source = await decodeLayer(layer.image, width, height);
      try {
        const canvas = paint.engine.bitmap(width, height);
        canvas.getContext('2d').drawImage(source, 0, 0);
        layer.image = canvas;
      } finally {
        source.close?.();
      }
    }
    return slot;
  }

  function toDataURL(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }

  async function exportFile() {
    const slots = await access('readonly', store => store.getAll());
    for (const slot of slots) {
      for (const layer of slot.layers) layer.image = await toDataURL(layer.image);
    }
    return new Blob([JSON.stringify({ format, version: 1, slots })], { type: 'application/json' });
  }

  async function readSlot(data) {
    const { name, templateKey, updatedAt, width, height, activeIndex, layers } = data ?? {};
    if (typeof name !== 'string' || !name.trim() || name.length > 100
      || !paint.ui.templates.some(template => template.key === templateKey)
      || !Number.isSafeInteger(updatedAt) || updatedAt < 0
      || !Array.isArray(layers) || !layers.length || layers.length > 24
      || !paint.engine.validSize(width, height, layers.length)
      || !Number.isInteger(activeIndex) || activeIndex < 0 || activeIndex >= layers.length) {
      throw new Error('Invalid livery slot');
    }
    const record = { id: crypto.randomUUID(), name, templateKey, updatedAt, width, height, activeIndex, layers: [] };
    for (const entry of layers) {
      const { name, visible, opacity, blend, image } = entry ?? {};
      if (typeof name !== 'string' || typeof visible !== 'boolean'
        || !Number.isFinite(opacity) || opacity < 0 || opacity > 1 || !paint.ui.blends.includes(blend)
        || typeof image !== 'string' || !image.startsWith(pngPrefix)) {
        throw new Error('Invalid livery layer');
      }
      const png = Uint8Array.from(atob(image.slice(pngPrefix.length)), char => char.charCodeAt(0));
      const blob = new Blob([png], { type: 'image/png' });
      const source = await decodeLayer(blob, width, height);
      source.close?.();
      record.layers.push({ name, visible, opacity, blend, image: blob });
    }
    return record;
  }

  async function importFile(file) {
    const backup = JSON.parse(await file.text());
    if (backup?.format !== format || backup.version !== 1 || !Array.isArray(backup.slots)) {
      throw new Error('Invalid livery slots backup');
    }
    const slots = [];
    for (const data of backup.slots) slots.push(await readSlot(data));
    await access('readwrite', store => {
      for (const slot of slots) store.add(slot);
    });
  }

  const remove = id => access('readwrite', store => store.delete(id));
  paint.slots = { save, list, load, exportFile, importFile, remove };
})();
