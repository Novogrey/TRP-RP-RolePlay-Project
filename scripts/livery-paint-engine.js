(() => {
  "use strict";

  function bitmap(width, height) {
    const image = document.createElement('canvas');
    image.width = width;
    image.height = height;
    return image;
  }

  function copyBitmap(source) {
    const image = bitmap(source.width, source.height);
    image.getContext('2d').drawImage(source, 0, 0);
    return image;
  }

  async function decodeImportedImage(file) {
    if (file.size > 40 * 1024 * 1024) throw new Error('importLarge');
    const header = new Uint8Array(await file.slice(0, 40).arrayBuffer());
    const signature = (offset, value) => [...value].every((letter, index) => header[offset + index] === letter.charCodeAt(0));
    const supported = signature(0, '\x89PNG\r\n\x1a\n') || signature(0, '\xff\xd8\xff')
      || signature(0, 'GIF87a') || signature(0, 'GIF89a') || signature(0, 'BM')
      || (signature(0, 'RIFF') && signature(8, 'WEBP'))
      || (signature(4, 'ftyp') && (signature(8, 'avif') || signature(8, 'avis')));
    if (!supported) throw new Error('importUnsupported');
    try {
      return await createImageBitmap(file);
    } catch {
      const url = URL.createObjectURL(file);
      try {
        const image = new Image();
        image.src = url;
        await image.decode();
        return image;
      } catch {
        throw new Error('importUnsupported');
      } finally {
        URL.revokeObjectURL(url);
      }
    }
  }

  function imageBounds(width, height, x, y, right, bottom) {
    x = Math.max(0, Math.floor(x));
    y = Math.max(0, Math.floor(y));
    right = Math.min(width, Math.ceil(right));
    bottom = Math.min(height, Math.ceil(bottom));
    return right > x && bottom > y ? { x, y, right, bottom } : null;
  }

  function unionBounds(first, second) {
    if (!first || !second) return first || second;
    return {
      x: Math.min(first.x, second.x), y: Math.min(first.y, second.y),
      right: Math.max(first.right, second.right), bottom: Math.max(first.bottom, second.bottom)
    };
  }

  function intersectBounds(first, second) {
    if (!first || !second) return null;
    const x = Math.max(first.x, second.x);
    const y = Math.max(first.y, second.y);
    const right = Math.min(first.right, second.right);
    const bottom = Math.min(first.bottom, second.bottom);
    return right > x && bottom > y ? { x, y, right, bottom } : null;
  }

  function drawArea(context, source, area, x = area.x, y = area.y) {
    const width = area.right - area.x;
    const height = area.bottom - area.y;
    context.drawImage(source, area.x, area.y, width, height, x, y, width, height);
  }

  function clearArea(context, area) {
    context.clearRect(area.x, area.y, area.right - area.x, area.bottom - area.y);
  }

  function composite(target, layers, area) {
    const context = target.getContext('2d');
    if (area) clearArea(context, area);
    else context.clearRect(0, 0, target.width, target.height);
    context.save();
    for (const layer of layers) {
      if (!layer.visible) continue;
      context.globalAlpha = layer.opacity;
      context.globalCompositeOperation = layer.blend;
      if (area) drawArea(context, layer.image, area);
      else context.drawImage(layer.image, 0, 0);
    }
    context.restore();
  }

  // Each gesture owns one working image. Rebuild only the region touched since the last frame.
  class LayerPreview {
    constructor(original, selection) {
      this.original = original;
      this.image = copyBitmap(original);
      this.selection = selection;
    }

    draw(area, draw) {
      if (this.selection) area = intersectBounds(area, this.selection.bounds);
      if (!area) return null;
      const context = this.image.getContext('2d');
      clearArea(context, area);
      drawArea(context, this.original, area);
      context.save();
      context.beginPath();
      context.rect(area.x, area.y, area.right - area.x, area.bottom - area.y);
      context.clip();
      draw(context, area);
      context.restore();
      if (this.selection) this.applyMask(context, area);
      return area;
    }

    applyMask(context, area) {
      const width = area.right - area.x;
      const height = area.bottom - area.y;
      this.mask ??= selectionMask(this.image.width, this.image.height, this.selection);
      if (!this.fragment || this.fragment.width < width || this.fragment.height < height) {
        this.fragment = bitmap(Math.max(width, this.fragment?.width || 0), Math.max(height, this.fragment?.height || 0));
      }
      const fragment = this.fragment.getContext('2d');
      fragment.clearRect(0, 0, width, height);
      drawArea(fragment, this.image, area, 0, 0);
      fragment.globalCompositeOperation = 'destination-in';
      drawArea(fragment, this.mask, area, 0, 0);
      fragment.globalCompositeOperation = 'source-over';
      clearArea(context, area);
      drawArea(context, this.original, area);
      context.globalCompositeOperation = 'destination-out';
      drawArea(context, this.mask, area);
      context.globalCompositeOperation = 'lighter';
      context.drawImage(this.fragment, 0, 0, width, height, area.x, area.y, width, height);
      context.globalCompositeOperation = 'source-over';
    }
  }

  const MAX_DIMENSION = 4096;
  const MAX_LAYER_PIXELS = 32_000_000;
  const HISTORY_BYTES = 112 * 1024 * 1024;
  const HISTORY_LIMIT = 40;
  const selectionMasks = new WeakMap();
  let nextLayerId = 0;

  function validSize(width, height, layers = 1) {
    return Number.isInteger(width) && Number.isInteger(height)
      && width > 0 && height > 0 && width <= MAX_DIMENSION && height <= MAX_DIMENSION
      && width * height <= 8_000_000 && width * height * layers <= MAX_LAYER_PIXELS;
  }

  function layer(name, image) {
    return { id: ++nextLayerId, name, image, visible: true, opacity: 1, blend: 'source-over' };
  }

  class PaintDocument {
    static fromTemplate(source, sourceName, paintName, label) {
      const width = source.naturalWidth;
      const height = source.naturalHeight;
      const background = bitmap(width, height);
      background.getContext('2d').drawImage(source, 0, 0);
      const paint = layer(paintName, bitmap(width, height));
      return new PaintDocument({
        label, width, height, layers: [layer(sourceName, background), paint], activeId: paint.id
      });
    }

    static fromSlot({ width, height, layers, activeIndex }) {
      const restored = layers.map(({ name, image, visible, opacity, blend }) => ({
        ...layer(name, image), visible, opacity, blend
      }));
      return new PaintDocument({ label: 'slotLoaded', width, height, layers: restored, activeId: restored[activeIndex].id });
    }

    constructor(state) {
      this.history = [state];
      this.index = 0;
      this.saved = state;
      this.activeId = state.activeId;
    }

    get state() { return this.history[this.index]; }
    get dirty() { return this.state !== this.saved; }
    get active() { return this.state.layers.find(item => item.id === this.activeId); }

    commit(label, changes, activeId = this.activeId) {
      const state = { ...this.state, ...changes, label, activeId };
      this.history.splice(this.index + 1, this.history.length, state);
      this.index = this.history.length - 1;
      this.activeId = activeId;
      this.trimHistory();
    }

    trimHistory() {
      const bitmaps = new Set();
      let bytes = 0;
      let first = this.index;
      for (let index = this.index; index >= 0; index--) {
        for (const { image } of this.history[index].layers) {
          if (bitmaps.has(image)) continue;
          bytes += image.width * image.height * 4;
          bitmaps.add(image);
        }
        if (bytes > HISTORY_BYTES || this.index - index >= HISTORY_LIMIT) break;
        first = index;
      }
      this.history.splice(0, first);
      this.index -= first;
      if (!this.history.includes(this.saved)) this.saved = null;
    }

    go(index) {
      if (index < 0 || index >= this.history.length || index === this.index) return false;
      this.index = index;
      this.activeId = this.state.activeId;
      return true;
    }

    update(label, changes) {
      const layers = this.state.layers.map(item => item.id === this.activeId ? { ...item, ...changes } : item);
      this.commit(label, { layers });
    }

    insert(label, name, duplicate) {
      const { width, height, layers } = this.state;
      if (!validSize(width, height, layers.length + 1) || layers.length >= 24) return false;
      const added = layer(name, duplicate ? this.active.image : bitmap(width, height));
      if (duplicate) Object.assign(added, { opacity: this.active.opacity, blend: this.active.blend, visible: this.active.visible });
      const next = layers.slice();
      next.splice(layers.indexOf(this.active) + 1, 0, added);
      this.commit(label, { layers: next }, added.id);
      return true;
    }

    remove(label) {
      const { layers } = this.state;
      if (layers.length === 1) return false;
      const index = layers.indexOf(this.active);
      const remaining = layers.filter(item => item.id !== this.activeId);
      this.commit(label, { layers: remaining }, remaining[Math.max(0, index - 1)].id);
      return true;
    }

    reorder(label, delta) {
      const layers = this.state.layers.slice();
      const index = layers.indexOf(this.active);
      const other = index + delta;
      if (!layers[other]) return false;
      [layers[index], layers[other]] = [layers[other], layers[index]];
      this.commit(label, { layers });
      return true;
    }

    transform(label, width, height, draw) {
      if (!validSize(width, height, this.state.layers.length)) return false;
      const layers = this.state.layers.map(item => {
        const image = bitmap(width, height);
        draw(image.getContext('2d'), item.image);
        return { ...item, image };
      });
      this.commit(label, { layers, width, height });
      return true;
    }

    flatten(label, name) {
      const { width, height, layers } = this.state;
      const image = bitmap(width, height);
      composite(image, layers);
      const merged = layer(name, image);
      this.commit(label, { layers: [merged] }, merged.id);
    }
  }

  function shapeSelection(width, height, kind, from, to, points = []) {
    const path = new Path2D();
    const x = Math.max(0, Math.min(from.x, to.x));
    const y = Math.max(0, Math.min(from.y, to.y));
    const w = Math.min(width, Math.max(from.x, to.x)) - x;
    const h = Math.min(height, Math.max(from.y, to.y)) - y;
    if (kind === 'lasso') {
      if (points.length < 3) return null;
      path.moveTo(points[0].x, points[0].y);
      for (const point of points.slice(1)) path.lineTo(point.x, point.y);
      path.closePath();
      const bounds = points.reduce(({ left, top, right, bottom }, point) => ({
        left: Math.min(left, point.x), top: Math.min(top, point.y),
        right: Math.max(right, point.x), bottom: Math.max(bottom, point.y)
      }), { left: width, top: height, right: 0, bottom: 0 });
      return { path, bounds: {
        x: Math.max(0, Math.floor(bounds.left)), y: Math.max(0, Math.floor(bounds.top)),
        right: Math.min(width, Math.ceil(bounds.right)), bottom: Math.min(height, Math.ceil(bounds.bottom))
      } };
    }
    if (w < 1 || h < 1) return null;
    if (kind === 'ellipse-select') path.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 2 * Math.PI);
    else path.rect(x, y, w, h);
    return { path, bounds: { x: Math.floor(x), y: Math.floor(y), right: Math.ceil(x + w), bottom: Math.ceil(y + h) } };
  }

  function selectionMask(width, height, selection) {
    if (selection.mask) return selection.mask;
    const cached = selectionMasks.get(selection);
    if (cached?.width === width && cached?.height === height) return cached;
    const image = bitmap(width, height);
    image.getContext('2d').fill(selection.path);
    selectionMasks.set(selection, image);
    return image;
  }

  function scopePaint(candidate, original, selection) {
    if (!selection) return candidate;
    const { width, height } = original;
    const mask = selectionMask(width, height, selection);
    const selected = candidate.getContext('2d');
    selected.save();
    selected.globalAlpha = 1;
    selected.globalCompositeOperation = 'destination-in';
    selected.drawImage(mask, 0, 0);
    selected.restore();
    const result = copyBitmap(original);
    const context = result.getContext('2d');
    context.globalCompositeOperation = 'destination-out';
    context.drawImage(mask, 0, 0);
    context.globalCompositeOperation = 'lighter';
    context.drawImage(candidate, 0, 0);
    context.globalCompositeOperation = 'source-over';
    return result;
  }

  function extractSelection(image, selection) {
    if (!selection) return { image: copyBitmap(image), x: 0, y: 0 };
    const { x, y, right, bottom } = selection.bounds;
    const width = right - x;
    const height = bottom - y;
    if (width < 1 || height < 1) return null;
    const cut = bitmap(width, height);
    const context = cut.getContext('2d');
    context.drawImage(image, -x, -y);
    context.globalCompositeOperation = 'destination-in';
    context.drawImage(selectionMask(image.width, image.height, selection), -x, -y);
    context.globalCompositeOperation = 'source-over';
    return { image: cut, x, y };
  }

  function matchedPixels({ data, width, height }, x, y, tolerance, contiguous = true) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || x >= width || y < 0 || y >= height) return null;
    const start = y * width + x;
    const [red, green, blue, alpha] = data.subarray(start * 4, start * 4 + 4);
    const limit = tolerance * 2.55;
    const pixels = new Uint8Array(width * height);
    const matches = index => {
      const offset = index * 4;
      if (Math.abs(data[offset + 3] - alpha) > limit) return false;
      if (alpha === 0 && data[offset + 3] === 0) return true;
      return Math.max(Math.abs(data[offset] - red), Math.abs(data[offset + 1] - green),
        Math.abs(data[offset + 2] - blue)) <= limit;
    };
    if (!contiguous) {
      for (let index = 0; index < pixels.length; index++) pixels[index] = Number(matches(index));
      return pixels;
    }
    const queue = new Int32Array(pixels.length);
    let end = 0;
    function visit(index) {
      if (pixels[index]) return;
      if (!matches(index)) {
        pixels[index] = 2;
        return;
      }
      pixels[index] = 1;
      queue[end++] = index;
    }
    visit(start);
    for (let position = 0; position < end; position++) {
      const index = queue[position];
      if (index % width > 0) visit(index - 1);
      if (index % width < width - 1) visit(index + 1);
      if (index >= width) visit(index - width);
      if (index < pixels.length - width) visit(index + width);
    }
    return pixels;
  }

  function pixelSelection(width, height, pixels) {
    const image = bitmap(width, height);
    const context = image.getContext('2d');
    const mask = context.createImageData(width, height);
    const path = new Path2D();
    let edges = 0;
    let x = width, y = height, right = 0, bottom = 0;
    for (let row = 0; row < height; row++) {
      for (let column = 0; column < width; column++) {
        const index = row * width + column;
        if (pixels[index] !== 1) continue;
        mask.data[index * 4 + 3] = 255;
        x = Math.min(x, column);
        y = Math.min(y, row);
        right = Math.max(right, column + 1);
        bottom = Math.max(bottom, row + 1);
        if (edges > 30000) continue;
        if (pixels[index - width] !== 1) { path.moveTo(column, row); path.lineTo(column + 1, row); edges++; }
        if (pixels[index + width] !== 1) { path.moveTo(column, row + 1); path.lineTo(column + 1, row + 1); edges++; }
        if (column === 0 || pixels[index - 1] !== 1) { path.moveTo(column, row); path.lineTo(column, row + 1); edges++; }
        if (column === width - 1 || pixels[index + 1] !== 1) { path.moveTo(column + 1, row); path.lineTo(column + 1, row + 1); edges++; }
      }
    }
    if (x >= right || y >= bottom) return null;
    context.putImageData(mask, 0, 0);
    const outline = edges > 30000 ? new Path2D() : path;
    if (edges > 30000) outline.rect(x, y, right - x, bottom - y);
    return { mask: image, path: outline, bounds: { x, y, right, bottom } };
  }

  function invertSelection(width, height, selection) {
    const context = selectionMask(width, height, selection).getContext('2d');
    const pixels = context.getImageData(0, 0, width, height).data;
    const inverted = new Uint8Array(width * height);
    for (let index = 0; index < inverted.length; index++) {
      inverted[index] = pixels[index * 4 + 3] < 128 ? 1 : 0;
    }
    return pixelSelection(width, height, inverted);
  }

  function bucket(image, point, color, tolerance, contiguous, reference) {
    const context = image.getContext('2d');
    const { width, height } = image;
    const data = context.getImageData(0, 0, width, height);
    const sample = reference ? reference.getContext('2d').getImageData(0, 0, width, height) : data;
    const pixels = matchedPixels(sample, point.x, point.y, tolerance, contiguous);
    if (!pixels) return false;
    const fill = context.createImageData(width, height);
    const [r, g, b, a] = color;
    for (let index = 0; index < pixels.length; index++) {
      if (pixels[index] !== 1) continue;
      const offset = index * 4;
      fill.data[offset] = r;
      fill.data[offset + 1] = g;
      fill.data[offset + 2] = b;
      fill.data[offset + 3] = a;
    }
    const overlay = bitmap(width, height);
    overlay.getContext('2d').putImageData(fill, 0, 0);
    context.drawImage(overlay, 0, 0);
    return true;
  }

  function adjust(image, type, value) {
    const { width, height } = image;
    const output = bitmap(width, height);
    const context = output.getContext('2d');
    if (type === 'pixelate') {
      const reduced = bitmap(Math.ceil(width / value), Math.ceil(height / value));
      reduced.getContext('2d').drawImage(image, 0, 0, reduced.width, reduced.height);
      context.imageSmoothingEnabled = false;
      context.drawImage(reduced, 0, 0, width, height);
      return output;
    }
    const filters = {
      brightness: `brightness(${100 + value}%)`, contrast: `contrast(${100 + value}%)`,
      saturate: `saturate(${100 + value}%)`, hue: `hue-rotate(${value}deg)`,
      grayscale: 'grayscale(100%)', sepia: 'sepia(100%)',
      blur: `blur(${Math.max(0, value)}px)`
    };
    if (filters[type]) {
      context.filter = filters[type];
      context.drawImage(image, 0, 0);
      context.filter = 'none';
      return output;
    }
    const input = image.getContext('2d').getImageData(0, 0, width, height);
    const result = context.createImageData(width, height);
    result.data.set(input.data);
    const gamma = type === 'gamma' ? new Uint8ClampedArray(Array.from({ length: 256 }, (_, i) => 255 * (i / 255) ** (100 / value))) : null;
    for (let pixel = 0; pixel < width * height; pixel++) {
      const offset = pixel * 4;
      const noise = type === 'noise' ? (Math.random() * 2 - 1) * value : 0;
      for (let channel = 0; channel < 3; channel++) {
        const index = offset + channel;
        const center = input.data[index];
        if (type === 'invert') result.data[index] = 255 - center;
        if (gamma) result.data[index] = gamma[center];
        if (type === 'noise') result.data[index] += noise;
        if (type === 'posterize') result.data[index] = Math.round(center * (value - 1) / 255) * 255 / (value - 1);
        if (type === 'sharpen') {
          const left = pixel % width ? input.data[index - 4] : center;
          const right = pixel % width < width - 1 ? input.data[index + 4] : center;
          const up = pixel >= width ? input.data[index - width * 4] : center;
          const down = pixel < width * (height - 1) ? input.data[index + width * 4] : center;
          result.data[index] = center + (center * 4 - left - right - up - down) * value / 100;
        }
      }
    }
    context.putImageData(result, 0, 0);
    return output;
  }

  function recolorInk(ink, sample, target, tolerance, area) {
    const context = ink.getContext('2d');
    const { x, y, right, bottom } = area;
    const width = right - x;
    const height = bottom - y;
    const painted = context.getImageData(x, y, width, height);
    const reference = sample.getContext('2d').getImageData(x, y, width, height).data;
    const limit = tolerance * 255 / 100;
    const [red, green, blue] = target;
    for (let i = 0; i < painted.data.length; i += 4) {
      if (!painted.data[i + 3]) continue;
      if (!reference[i + 3] || Math.max(Math.abs(reference[i] - red), Math.abs(reference[i + 1] - green),
        Math.abs(reference[i + 2] - blue)) > limit) painted.data[i + 3] = 0;
    }
    const result = bitmap(width, height);
    result.getContext('2d').putImageData(painted, 0, 0);
    return result;
  }

  window.TrpLiveryPaint.engine = {
    MAX_DIMENSION, LayerPreview, PaintDocument, adjust, bitmap, bucket, composite, copyBitmap, decodeImportedImage, drawArea,
    extractSelection, imageBounds, invertSelection, matchedPixels, pixelSelection, recolorInk, scopePaint, shapeSelection,
    unionBounds, validSize
  };
})();
