(function (root, factory) {
  const catalog = factory();
  if (typeof module === 'object' && module.exports) module.exports = catalog;
  if (root) {
    root.TrpVehicleCatalog = catalog;
    root.TRP_VEHICLE_LIVERIES = catalog.liveries;
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const slots = Object.freeze(Array.from({ length: 15 }, (_, index) => `Slot_${index + 1}`));
  const models = Object.freeze([
    'ZiU-682 (ZiU-9)',
    'ZiU-6205 (ZiU-10)',
    'ZiU-682 (ZiU-9) EMU',
    'ZiU-682 (ZiU-9) Service vehicle',
    '(TrP Classic port) Tatra T6B5 (T3M)',
    '(TrP Classic port) Tatra T6B5 (T3M) EMU',
    '(TrP Classic port) TrolZa-5265 Megapolis',
    'Boat',
    'VAZ-2109 Sputnik',
    'Monorail',
    '(NonRP) Tow Scooter',
    '(NonRP) Tow ScooterHeavy',
    '(EmptyBase) Monorail'
  ]);
  const liveries = Object.freeze({
    'ZiU-682 (ZiU-9)': Object.freeze([
      'AdLivery1', 'AdLivery3', 'AdLivery4', 'Athens', 'Bogota', 'Budapest', 'Cheboksary',
      'Chisinau', 'Green', 'Kharkiv', 'Minsk1', 'Minsk2', 'Moscow', 'Moscow oblast',
      'Mykolaiv', 'Odessa', 'OldStyle1', 'OldStyle2', 'Orange', 'Red and beige',
      'Saint Petersburg', 'White', 'White and blue', 'White and green', 'Yellow',
      'Zhytomyr1', 'Zhytomyr2', 'Zhytomyr3', 'Zhytomyr4', ...slots
    ]),
    'ZiU-6205 (ZiU-10)': Object.freeze([
      'AdLivery4', 'Athens', 'Bogota', 'Budapest', 'Cheboksary', 'Chisinau', 'Green',
      'Kharkiv', 'Minsk1', 'Minsk2', 'Moscow', 'Moscow oblast', 'Mykolaiv', 'Odessa',
      'OldStyle1', 'OldStyle2', 'Orange', 'Red and beige', 'Saint Petersburg', 'White',
      'White and blue', 'White and green', 'Yellow', 'Zhytomyr1', 'Zhytomyr2',
      'Zhytomyr3', 'Zhytomyr4', ...slots
    ]),
    'ZiU-682 (ZiU-9) EMU': Object.freeze([
      'AdLivery1', 'AdLivery3', 'AdLivery4', 'Athens', 'Bogota', 'Budapest', 'Cheboksary',
      'Chisinau', 'Green', 'Kazan', 'Kharkiv', 'Minsk1', 'Minsk2', 'Moscow',
      'Moscow oblast', 'Mykolaiv', 'Odessa', 'OldStyle1', 'OldStyle2', 'Orange',
      'Red and beige', 'Saint Petersburg', 'White', 'White and blue', 'White and green',
      'Yellow', 'Zhytomyr1', 'Zhytomyr2', 'Zhytomyr3', 'Zhytomyr4', ...slots
    ]),
    'ZiU-682 (ZiU-9) Service vehicle': Object.freeze([
      'Service1', 'Service2', 'Service3', ...slots
    ]),
    '(TrP Classic port) Tatra T6B5 (T3M)': slots,
    '(TrP Classic port) Tatra T6B5 (T3M) EMU': slots,
    '(TrP Classic port) TrolZa-5265 Megapolis': slots,
    'VAZ-2109 Sputnik': slots,
    Monorail: slots
  });
  const tatraVehicles = new Set(models.filter(model => model.startsWith('(TrP Classic port) Tatra ')));
  const classicVehiclesWithBoards = new Set([
    ...tatraVehicles,
    '(TrP Classic port) TrolZa-5265 Megapolis'
  ]);

  function supportsElectronicBoards(model) {
    return classicVehiclesWithBoards.has(model) || (models.includes(model) && model.startsWith('ZiU-'));
  }

  function supportsFlags(model) {
    return tatraVehicles.has(model) || (models.includes(model) && model.startsWith('ZiU-'));
  }

  function isTrolleybus(model) {
    return /троллейбус|trolleybus|зиу|ziu|тролза|trolza|мегаполис|megapolis|бтз|btz/i.test(String(model || ''));
  }

  function editorModel(model) {
    const value = String(model || '').toLocaleLowerCase('ru-RU').replace(/ё/g, 'е');
    if (/tatra|татра/.test(value)) {
      return /emu|сме/.test(value) ? '(TrP Classic port) Tatra T6B5 (T3M) EMU' : '(TrP Classic port) Tatra T6B5 (T3M)';
    }
    if (/trolza|тролза|5265|megapolis|мегаполис/.test(value)) return '(TrP Classic port) TrolZa-5265 Megapolis';
    if (/2109|sputnik|спутник/.test(value)) return 'VAZ-2109 Sputnik';
    if (/empty\s*base/.test(value)) return '(EmptyBase) Monorail';
    if (/monorail|монорельс/.test(value)) return 'Monorail';
    if (/service|техническ|техпомощ/.test(value)) return 'ZiU-682 (ZiU-9) Service vehicle';
    if (/emu|сме/.test(value)) return 'ZiU-682 (ZiU-9) EMU';
    if (/6205|ziu-?10|зиу-?10/.test(value)) return 'ZiU-6205 (ZiU-10)';
    if (/682|ziu-?9|зиу-?9/.test(value)) return 'ZiU-682 (ZiU-9)';
    return '';
  }

  function getLiveries(model) {
    const key = Object.prototype.hasOwnProperty.call(liveries, model) ? model : editorModel(model);
    return key ? [...(liveries[key] || [])] : [];
  }

  function getModels() {
    return [...models];
  }

  const previewAssets = Object.freeze({
    'ZiU-682 (ZiU-9)': 'ziu-9.webp',
    'ZiU-6205 (ZiU-10)': 'ziu-10.webp',
    'ZiU-682 (ZiU-9) EMU': 'ziu-9-emu.webp',
    'ZiU-682 (ZiU-9) Service vehicle': 'ziu-9-service.webp',
    '(TrP Classic port) Tatra T6B5 (T3M)': 'tatra-t6b5.webp',
    '(TrP Classic port) Tatra T6B5 (T3M) EMU': 'tatra-t6b5-emu.webp',
    '(TrP Classic port) TrolZa-5265 Megapolis': 'trolza-5265.webp',
    'Boat': 'boat.webp',
    'VAZ-2109 Sputnik': 'vaz-2109.webp',
    'Monorail': 'monorail.webp',
    '(EmptyBase) Monorail': 'monorail-empty-base.webp',
    '(NonRP) Tow Scooter': 'tow-scooter.webp',
    '(NonRP) Tow ScooterHeavy': 'tow-scooter.webp'
  });

  function getPreviewAsset(model) {
    const name = String(model || '');
    if (Object.hasOwn(previewAssets, name)) return previewAssets[name];
    if (/корабль|катер/i.test(name)) return previewAssets.Boat;
    if (/scooter|скутер/i.test(name)) return previewAssets['(NonRP) Tow Scooter'];
    return previewAssets[editorModel(name)] || '';
  }

  return Object.freeze({ models, liveries, editorModel, getLiveries, getModels, getPreviewAsset, isTrolleybus, supportsElectronicBoards, supportsFlags });
}));
