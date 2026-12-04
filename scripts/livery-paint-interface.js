(() => {
  "use strict";

  const paint = window.TrpLiveryPaint;
  const packs = new Map();
  const templateDirectory = new URL('../images/livery-templates/', document.currentScript.src);
  paint.assets = Object.create(null);

  const models = [
    ['ziu', 'ZiU'], ['tatra', 'Tatra'], ['vaz', 'VAZ-2109 Sputnik'],
    ['monorail', 'Monorail'], ['megapolis', 'TrolZa-5265 Megapolis']
  ];

  const groups = [
    ['ziu', 'ZiU-682 (ZiU-9) / EMU', 'ZiU9_', [
      ['Left_guide', 'left'], ['Front_guide', 'front'], ['Front_ModernFront_guide', 'modern'], ['Back_guide', 'back']
    ]],
    ['ziu', 'ZiU-682 (ZiU-9) Service vehicle', 'ZiU9Service_', [
      ['Left_guide', 'left'], ['Right_guide', 'right'], ['Front', 'front'], ['Back_guide', 'back']
    ]],
    ['ziu', 'ZiU-6205 (ZiU-10)', 'ZiU10_', [
      ['FrontCar_Left_guide', 'carLeft'], ['FrontCar_Right_guide', 'carRight'],
      ['Trailer_Left_guide', 'trailerLeft'], ['Trailer_Right_guide', 'trailerRight']
    ]],
    ['tatra', 'Tatra', 'Tatra_', [
      ['Left_guide', 'left'], ['Right_guide', 'right'], ['Front_guide', 'front'], ['Back_guide', 'back']
    ]],
    ['vaz', 'VAZ-2109 Sputnik', 'VAZ_', [['Main_guide', 'body']]],
    ['monorail', 'Monorail', 'Monorail_', [['FrontCar_guide', 'frontCar'], ['MiddleCar_guide', 'middleCar']]],
    ['megapolis', 'TrolZa-5265 Megapolis', 'Megapolis_', [
      ['Left_guide', 'left'], ['Right_guide', 'right'], ['Front_guide', 'front'], ['Back_guide', 'back']
    ]]
  ];

  const templates = groups.flatMap(([model, group, prefix, images]) =>
    images.map(([name, label]) => ({ model, group, key: prefix + name, label }))
  );

  function loadTemplates(model) {
    if (!models.some(([key]) => key === model)) return Promise.reject(new Error('Invalid template group'));
    if (packs.has(model)) return packs.get(model);
    const task = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL(`${model}.js?v=20261204b`, templateDirectory);
      script.onload = () => {
        const assets = paint.assets[model];
        if (assets && templates.filter(item => item.model === model).every(({ key }) => assets[key]?.startsWith('data:image/png;base64,'))) {
          resolve(assets);
        } else {
          script.remove();
          reject(new Error(`Incomplete template group ${model}`));
        }
      };
      script.onerror = () => {
        script.remove();
        reject(new Error(`Could not load template group ${model}`));
      };
      document.head.append(script);
    }).catch(error => {
      packs.delete(model);
      throw error;
    });
    packs.set(model, task);
    return task;
  }

  const tools = [
    ['pan', '✥', 'H'], ['rect-select', '⬚', 'M'], ['ellipse-select', '◌', ''],
    ['lasso', '♧', 'Q'], ['wand', '✧', 'W'], ['move', '↝', 'V'],
    ['brush', '●', 'B'], ['pencil', '✎', 'P'], ['eraser', '▱', 'E'],
    ['fill', '◩', 'F'], ['gradient', '▨', 'G'], ['picker', '⌖', 'I'],
    ['clone', '♙', 'K'], ['recolor', '◐', 'R'], ['line', '╱', 'L'], ['rectangle', '□', ''],
    ['ellipse', '○', 'O'], ['text', 'T', 'T']
  ];

  const blends = [
    'source-over', 'multiply', 'screen', 'overlay', 'darken', 'lighten',
    'color-dodge', 'color-burn', 'hard-light', 'soft-light', 'difference',
    'exclusion', 'hue', 'saturation', 'color', 'luminosity'
  ];

  const effects = {
    brightness: [-100, 100, 20], contrast: [-100, 100, 20], saturate: [-100, 200, 30], hue: [-180, 180, 45],
    invert: null, grayscale: null, sepia: null, blur: [1, 24, 4], sharpen: [1, 100, 25],
    noise: [1, 100, 25], posterize: [2, 16, 5], pixelate: [2, 64, 12], gamma: [20, 300, 120]
  };

  const words = {
    open: ['Редактировать изображение', 'Edit image'],
    workspace: ['Графический редактор', 'Image editor'],
    file: ['Файл', 'File'], edit: ['Правка', 'Edit'],
    templates: ['Шаблоны', 'Templates'], choose: ['Выберите шаблон окраски', 'Choose a livery template'],
    close: ['Закрыть', 'Close'], fullscreen: ['На весь экран', 'Full screen'],
    exitFullscreen: ['Свернуть', 'Exit full screen'], png: ['Скачать PNG', 'Download PNG'],
    backToWork: ['Вернуться к изображению', 'Return to image'],
    undo: ['Отменить', 'Undo'], redo: ['Повторить', 'Redo'], image: ['Изображение', 'Image'],
    importImage: ['Вставить картинку', 'Insert image'],
    importHint: ['Перетащите картинку. Enter вставляет её в выбранный слой.', 'Drag the image. Press Enter to place it on the active layer.'],
    importUnsupported: ['Откройте PNG, JPG, WebP, GIF, BMP или AVIF.', 'Choose a PNG, JPG, WebP, GIF, BMP or AVIF image.'],
    importLarge: ['Максимальный размер файла — 40 МБ.', 'Maximum file size is 40 MB.'],
    importLoading: ['Открываем картинку…', 'Opening image…'],
    importApplied: ['Картинка вставлена в выбранный слой.', 'Image inserted on the active layer.'],
    importApply: ['Вставить', 'Place'],
    importCancel: ['Отмена', 'Cancel'],
    selection: ['Выделение', 'Selection'], adjustments: ['Эффекты и цвет', 'Effects & color'],
    tools: ['Инструменты', 'Tools'], layers: ['Слои', 'Layers'], history: ['История', 'History'],
    layerPanels: ['Панели документа', 'Document panels'],
    fit: ['Вписать', 'Fit'], actual: ['Масштаб 100%', 'Actual size'], zoomOut: ['Уменьшить', 'Zoom out'],
    zoomIn: ['Увеличить', 'Zoom in'], help: ['Горячие клавиши', 'Keyboard shortcuts'],
    remove: ['Удалить слой', 'Delete layer'], add: ['Новый слой', 'New layer'],
    duplicate: ['Дублировать слой', 'Duplicate layer'], up: ['Поднять слой', 'Move layer up'],
    down: ['Опустить слой', 'Move layer down'], title: ['Имя слоя', 'Layer name'],
    opacity: ['Непрозрачность', 'Opacity'], blend: ['Наложение', 'Blend mode'],
    show: ['Показать слой', 'Show layer'], hide: ['Скрыть слой', 'Hide layer'],
    base: ['Шаблон', 'Template'], paint: ['Окраска', 'Paint'], layer: ['Слой', 'Layer'], merged: ['Объединённое изображение', 'Merged image'],
    copySuffix: ['копия', 'copy'], start: ['Открыт шаблон', 'Template opened'], dimensions: ['Размер, px', 'Dimensions, px'],
    loading: ['Загружаем шаблон…', 'Loading template…'], imageError: ['Шаблон не загрузился. Повторите попытку.', 'Could not load template. Try again.'],
    packError: ['Шаблоны не загрузились. Нажмите на модель, чтобы повторить.', 'Could not load templates. Select the model to try again.'],
    replace: ['Открыть другой шаблон? Несохранённые правки будут потеряны.', 'Open another template? Unsaved edits will be lost.'],
    slots: ['Слоты', 'Slots'],
    slotsTitle: ['Слоты окрасок', 'Livery slots'],
    slotName: ['Название слота', 'Slot name'],
    slotSaveNew: ['Сохранить в новый слот', 'Save to a new slot'],
    slotOpen: ['Открыть', 'Open'],
    slotUpdate: ['Перезаписать', 'Overwrite'],
    slotSaveChanges: ['Сохранить изменения', 'Save changes'],
    slotDelete: ['Удалить', 'Delete'],
    slotsEmpty: ['Сохранённых окрасок пока нет.', 'There are no saved liveries yet.'],
    slotsLocal: ['Слоты хранятся в этом браузере. Для переноса скачайте JSON со всеми слотами.', 'Slots are stored in this browser. Download the JSON file to transfer all slots.'],
    slotsExport: ['Экспорт JSON', 'Export JSON'],
    slotsImport: ['Импорт JSON', 'Import JSON'],
    slotSaved: ['Окраска сохранена в слот.', 'Livery saved to the slot.'],
    slotLoaded: ['Слот открыт', 'Slot opened'],
    slotBusy: ['Подождите…', 'Please wait…'],
    slotRemoved: ['Слот удалён.', 'Slot deleted.'],
    slotsExported: ['Файл со всеми слотами готов к скачиванию.', 'The file with all slots is ready to download.'],
    slotsImported: ['Слоты из файла добавлены.', 'Slots from the file were added.'],
    slotsError: ['Не удалось выполнить операцию. Проверьте доступность хранилища браузера и формат файла.', 'Could not complete the operation. Check that browser storage is available and the file format is correct.'],
    slotDeleteConfirm: ['Удалить этот слот?', 'Delete this slot?'],
    slotReplaceConfirm: ['Заменить содержимое этого слота текущей окраской?', 'Replace this slot with the current livery?'],
    slotOpenConfirm: ['Открыть выбранный слот? Несохранённые правки будут потеряны.', 'Open this slot? Unsaved edits will be lost.'],
    exported: ['PNG подготовлен к скачиванию.', 'PNG is ready to download.'],
    pngError: ['Не удалось создать PNG.', 'Could not create PNG.'],
    tooLarge: ['Достигнут лимит размера изображения или количества слоёв.', 'The image size or layer limit has been reached.'],
    hiddenLayer: ['Включите видимость выбранного слоя, чтобы видеть правки.', 'Show the active layer to see your edits.'],
    pan: ['Рука', 'Hand'], 'rect-select': ['Прямоугольное выделение', 'Rectangle select'],
    'ellipse-select': ['Овальное выделение', 'Ellipse select'], lasso: ['Лассо', 'Lasso'],
    wand: ['Волшебная палочка', 'Magic wand'], move: ['Перемещение', 'Move pixels'],
    rectTool: ['Рамка', 'Rectangle select'], ellipseTool: ['Ов. выделение', 'Ellipse select'],
    moveTool: ['Сдвиг', 'Move pixels'], rectangleTool: ['Прямоуг.', 'Rectangle'],
    brush: ['Кисть', 'Brush'], pencil: ['Карандаш', 'Pencil'], eraser: ['Ластик', 'Eraser'],
    fill: ['Заливка', 'Fill'], gradient: ['Градиент', 'Gradient'], picker: ['Пипетка', 'Eyedropper'],
    clone: ['Штамп', 'Clone stamp'], recolor: ['Замена цвета', 'Recolor'], line: ['Линия', 'Line'], rectangle: ['Прямоугольник', 'Rectangle'],
    ellipse: ['Овал', 'Ellipse'], text: ['Текст', 'Text'], color: ['Цвет', 'Color'],
    second: ['Второй цвет', 'Secondary color'], oldColor: ['Заменяемый цвет', 'Color to replace'], swap: ['Поменять цвета', 'Swap colors'],
    size: ['Размер, px', 'Size, px'], strength: ['Непрозр., %', 'Opacity, %'], tolerance: ['Допуск, %', 'Tolerance, %'],
    contiguous: ['Смежные', 'Contiguous'], sampleMerged: ['Со всех слоёв', 'Sample all layers'],
    solid: ['Заливка фигуры', 'Fill shape'], transparent: ['В прозрачность', 'Fade to transparent'],
    radial: ['Круговой', 'Radial'], font: ['Шрифт', 'Font'], bold: ['Жирный', 'Bold'],
    italic: ['Курсив', 'Italic'], textPlaceholder: ['Введите надпись', 'Type your text'],
    chooseFont: ['Выбрать шрифт', 'Choose a font'],
    fontSearch: ['Поиск', 'Search'], fontName: ['Название шрифта', 'Font name'],
    fontCategory: ['Тип шрифта', 'Font type'], allFonts: ['Все', 'All'],
    sans: ['Без засечек', 'Sans serif'], serif: ['С засечками', 'Serif'],
    mono: ['Моноширинные', 'Monospace'], display: ['Акцидентные', 'Display'],
    onlyCyrillic: ['С кириллицей', 'Supports Cyrillic'], fontPreviewText: ['Текст для примера', 'Preview text'],
    fontExample: ['Маршрут 12', 'Route 12'], fontExampleLatin: ['Route 12', 'Route 12'],
    fontCyrillic: ['Кириллица', 'Cyrillic'], fontLatin: ['Латиница', 'Latin'],
    fontLoading: ['Загружаем шрифты…', 'Loading fonts…'], fontError: ['Шрифт не загрузился. Повторите попытку.', 'Could not load the font. Try again.'],
    noFonts: ['Подходящих шрифтов нет.', 'No matching fonts.'],
    cloneHint: ['Alt или «Источник», затем нажмите на участок для копирования.', 'Click a source with Alt or the Source button.'],
    cloneSource: ['Источник', 'Source'], cloneReady: ['Источник штампа выбран.', 'Clone source set.'],
    chooseSource: ['Нажмите на изображение, чтобы указать источник.', 'Click the image to set the source.'],
    selectAll: ['Выделить всё', 'Select all'], deselect: ['Снять выделение', 'Deselect'],
    invertSelection: ['Инвертировать выделение', 'Invert selection'],
    cut: ['Вырезать', 'Cut'], copy: ['Копировать', 'Copy'], paste: ['Вставить', 'Paste'],
    clear: ['Удалить пиксели', 'Delete pixels'], crop: ['Обрезать по выделению', 'Crop to selection'],
    resize: ['Масштабировать изображение', 'Resize image'], canvasSize: ['Изменить размер холста', 'Resize canvas'],
    width: ['Ширина', 'Width'], height: ['Высота', 'Height'], ratio: ['Сохранить пропорции', 'Keep aspect ratio'],
    rotateRight: ['Повернуть на 90° вправо', 'Rotate 90° right'], rotateLeft: ['Повернуть на 90° влево', 'Rotate 90° left'],
    flipH: ['Отразить по горизонтали', 'Flip horizontally'], flipV: ['Отразить по вертикали', 'Flip vertically'],
    flatten: ['Объединить видимые слои', 'Flatten visible layers'],
    apply: ['Применить', 'Apply'], cancel: ['Отмена', 'Cancel'], preview: ['Предпросмотр', 'Preview'],
    brightness: ['Яркость', 'Brightness'], contrast: ['Контраст', 'Contrast'], saturate: ['Насыщенность', 'Saturation'],
    hue: ['Цветовой тон', 'Hue'], invert: ['Инверсия цветов', 'Invert colors'], grayscale: ['Чёрно-белое', 'Black and white'],
    sepia: ['Сепия', 'Sepia'], blur: ['Размытие', 'Blur'], sharpen: ['Резкость', 'Sharpen'],
    noise: ['Шум', 'Noise'], posterize: ['Постеризация', 'Posterization'], pixelate: ['Пикселизация', 'Pixelate'],
    gamma: ['Гамма', 'Gamma'], effectValue: ['Значение', 'Value'],
    left: ['Левый борт', 'Left side'], right: ['Правый борт', 'Right side'],
    front: ['Передняя часть', 'Front'], back: ['Задняя часть', 'Rear'], modern: ['Современная морда', 'Modern front'],
    carLeft: ['Головная секция · левый борт', 'Front section · left'],
    carRight: ['Головная секция · правый борт', 'Front section · right'],
    trailerLeft: ['Прицеп · левый борт', 'Trailer · left'], trailerRight: ['Прицеп · правый борт', 'Trailer · right'],
    body: ['Кузов', 'Body'], frontCar: ['Головной вагон', 'End car'], middleCar: ['Средний вагон', 'Middle car'],
    'source-over': ['Обычное', 'Normal'], multiply: ['Умножение', 'Multiply'], screen: ['Экран', 'Screen'],
    overlay: ['Перекрытие', 'Overlay'], darken: ['Затемнение', 'Darken'], lighten: ['Осветление', 'Lighten'],
    'color-dodge': ['Осветление основы', 'Color dodge'], 'color-burn': ['Затемнение основы', 'Color burn'],
    'hard-light': ['Жёсткий свет', 'Hard light'], 'soft-light': ['Мягкий свет', 'Soft light'],
    difference: ['Разница', 'Difference'], exclusion: ['Исключение', 'Exclusion'],
    saturation: ['Насыщенность', 'Saturation'], luminosity: ['Светимость', 'Luminosity'],
    space: ['Пробел + перетаскивание', 'Space + drag'], wheel: ['Колесо над холстом', 'Wheel over canvas'],
    bufferHint: ['Копирование и вставка работают внутри редактора.', 'Copy and paste work within this editor.'],
    sourceCredit: ['Шаблоны от', 'Templates by']
  };

  function translate(language, key) {
    return words[key]?.[language === 'en' ? 1 : 0] ?? key;
  }

  function interfaceMarkup(t) {
    const action = (name, symbol, label = name, classes = '', key = '') =>
      `<button type="button" class="${classes}" data-action="${name}" title="${t(label)}${key ? ` (${key})` : ''}" aria-label="${t(label)}">`
      + (symbol ? `<span aria-hidden="true">${symbol}</span>` : `<span>${t(label)}</span>`) + '</button>';
    const menu = (name, items) => `<details class="paint-menu"><summary>${t(name)}</summary><div>${items.map(item => action(item)).join('')}</div></details>`;
    const toolLabels = { 'rect-select': 'rectTool', 'ellipse-select': 'ellipseTool', move: 'moveTool', rectangle: 'rectangleTool' };
    return `
      <header class="paint-header">
        <h2 id="paint-title" class="paint-heading" data-ref="heading">${t('workspace')}</h2>
        <nav class="paint-command-buttons" data-ref="commandButtons" aria-label="${t('workspace')}" hidden>
          ${menu('file', ['templates', 'importImage'])}
          ${menu('edit', ['undo', 'redo', 'cut', 'copy', 'paste'])}
          ${menu('image', ['crop', 'resize', 'canvasSize', 'rotateRight', 'rotateLeft', 'flipH', 'flipV', 'flatten'])}
          ${menu('selection', ['selectAll', 'deselect', 'invertSelection', 'clear'])}
          ${menu('adjustments', Object.keys(effects))}
        </nav>
        <div class="paint-header-actions">
          ${action('slots')}
          ${action('png', '', 'png', 'paint-primary')}
          ${action('fullscreen', '⛶', 'fullscreen', 'paint-icon')} ${action('close', '×', 'close', 'paint-icon')}
        </div>
      </header>
      <div class="paint-work" data-ref="work">
        <div class="paint-document">
          <div class="paint-document-caption">
            <span data-ref="modelName"></span><span data-ref="subtitle"></span>
          </div>
          <div class="paint-document-actions" data-ref="documentActions">
            ${action('importImage', '', 'importImage', 'paint-insert-image')}
            ${action('panels', '', 'layers', 'paint-mobile-panel')}
            ${action('help', '?', 'help', 'paint-icon')}
          </div>
        </div>
        <div class="paint-options" data-ref="options"></div>
        <div class="paint-stage">
          <div class="paint-tools" role="group" aria-label="${t('tools')}" data-ref="tools">
            ${tools.map(([name, symbol, key]) => `<button type="button" data-tool="${name}" aria-pressed="false" title="${t(name)}${key ? ` (${key})` : ''}" aria-label="${t(name)}"><b aria-hidden="true">${symbol}</b><span>${t(toolLabels[name] || name)}</span></button>`).join('')}
          </div>
          <div class="paint-canvas-area">
            <div class="paint-ruler" aria-hidden="true"><div data-ref="rulerTrack"></div></div>
            <div class="paint-viewport" data-ref="viewport" tabindex="0" aria-label="${t('image')}">
              <div class="paint-sheet" data-ref="sheet">
                <canvas data-ref="art"></canvas><canvas data-ref="overlay" aria-hidden="true"></canvas>
              </div>
            </div>
          </div>
          <aside class="paint-panels" data-ref="panels">
            <div class="paint-panel-head" role="group" aria-label="${t('layerPanels')}">
              <button type="button" data-action="showLayers" aria-pressed="true" aria-controls="paint-layer-pane">${t('layers')}</button>
              <button type="button" data-action="showHistory" aria-pressed="false" aria-controls="paint-history-pane">${t('history')}</button>
              ${action('panels', '×', 'close', 'paint-mobile-panel paint-icon')}
            </div>
            <div id="paint-layer-pane" data-ref="layerPane" class="paint-panel-content">
              <div class="paint-layer-actions" role="group" aria-label="${t('layers')}">
                ${action('add', '+')} ${action('duplicate', '⧉')} ${action('up', '↑')} ${action('down', '↓')} ${action('remove', '−')}
              </div>
              <div class="paint-layers" data-ref="layers"></div>
              <div class="paint-layer-settings" data-ref="layerSettings">
                <label>${t('title')} <input data-property="name" type="text" maxlength="60"></label>
                <label>${t('opacity')} <input data-property="opacity" type="range" min="0" max="100"> <output data-ref="opacity"></output></label>
                <label>${t('blend')} <select data-property="blend">${blends.map(blend => `<option value="${blend}">${t(blend)}</option>`).join('')}</select></label>
              </div>
            </div>
            <div id="paint-history-pane" data-ref="historyPane" class="paint-panel-content" hidden>
              <ol class="paint-history" data-ref="history"></ol>
            </div>
          </aside>
        </div>
        <footer class="paint-footer">
          <span data-ref="size"></span>
          <span data-ref="status" role="status"></span>
          <span data-ref="coords"></span>
          <div class="paint-zoom">
            ${action('zoomOut', '−', 'zoomOut', 'paint-icon', '−')} ${action('actual', '100%', 'actual')}
            ${action('zoomIn', '+', 'zoomIn', 'paint-icon', '+')} ${action('fit', '', 'fit', '', '0')}
          </div>
        </footer>
      <input data-ref="importFile" type="file" accept=".png,.jpg,.jpeg,.webp,.gif,.bmp,.avif,image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif" hidden>
      </div>
      <div class="paint-library" data-ref="library" hidden>
        <div class="paint-library-head"><h3>${t('choose')}</h3>${action('backToWork')}</div>
        <div class="paint-library-models" role="group" aria-label="${t('templates')}" data-ref="models"></div>
        <div data-ref="gallery"></div>
        <p class="paint-library-status" data-ref="libraryStatus" role="status"></p>
        <p class="paint-credit">${t('sourceCredit')} <a href="https://discord.com/users/337341003377803264" target="_blank" rel="noopener noreferrer">oneskyved</a></p>
      </div>
      <div class="paint-panel-overlay" data-ref="popup" hidden><div class="paint-card" data-ref="card" role="dialog" aria-modal="true" aria-labelledby="paint-popup-title"></div></div>
    `;
  }

  paint.ui = { blends, effects, interfaceMarkup, loadTemplates, models, templates, tools, translate };
})();
