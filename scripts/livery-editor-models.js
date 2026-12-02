(function (root, factory) {
  const editor = factory();
  if (typeof module === 'object' && module.exports) module.exports = editor;
  else root.TrpLiveryEditor = editor;
})(globalThis, function () {
  'use strict';

  const ziu = [
    'sideAd', 'rearBumperColor', 'rearLeftLowerLightFrameColor', 'rearLeftUpperLightFrameColor',
    'rearBoardNumberColor', 'rearBoardNumberY', 'rearRightLowerLightFrameColor', 'rearRightUpperLightFrameColor',
    'lowerStripeColor', 'mshuColor', 'doorColor', 'doorFrameColor', 'frontBumperColor', 'frontGrillColor',
    'frontLeftLowerLightFrameColor', 'frontLeftUpperLightFrameColor', 'frontBoardNumberColor', 'frontBoardNumberY',
    'frontRightLowerLightFrameColor', 'frontRightUpperLightFrameColor', 'windshieldHandleColor',
    'hasLowerStripe', 'hasMiddleStripe', 'hasZiuLogo', 'hookBaseColor', 'midStripeColor', 'mirrorColor',
    'roofColor', 'roofHatchColor', 'roofWireColor', 'sideBoardNumberColor', 'sideBoardNumberY',
    'ladderStepColor', 'ladderColor', 'rearTexture', 'frontTexture', 'leftTexture', 'leftTrailerTexture',
    'rightTexture', 'rightTrailerTexture', 'ziuLogoBaseColor', 'ziuLogoTextColor'
  ];

  function makeModel(id, label, keys, color = 'FF00FF') {
    const fields = keys.map((key, index) => {
      const position = index + 1;
      const type = key === 'AllowsSideAds' || key === 'sideAd' || key.startsWith('has') ? 'boolean'
        : /(?:Offset|NumberY)$/.test(key) || key === 'number' ? 'number'
        : /Texture/i.test(key) ? 'texture' : 'color';
      const unnamed = key === type;
      return {
        key: unnamed ? `${type}-${position}` : key, type, position, unnamed,
        initial: { boolean: true, number: 0, texture: '', color }[type]
      };
    });
    return { id, label, fields };
  }

  const models = [
    makeModel('ziu', 'ZiU', ziu, 'FFFFFF'),
    // The exported arrays also contain fields absent from the game screenshots.
    // Keep their original positions and carry their values through imports.
    makeModel('tatra', 'Tatra T6B5 (T3M)', [
      'AllowsSideAds', 'color', 'number', 'BodyEdgeColor', 'DoorFrameColor', 'color', 'number',
      'RoofBoxColor', 'RoofColor', 'RoofEndColor', 'color', 'number', 'SkirtColor',
      'TextureBack', 'TextureFront', 'TextureLeft', 'TextureLeft2', 'TextureRight', 'TextureRight2'
    ]),
    makeModel('vaz', 'VAZ-2109 Sputnik', ['TextureMain']),
    makeModel('monorail', 'Monorail', [
      'BackLSideLightFrame', 'BackNoseColor', 'BackRSideLightFrame',
      'FrontLSideLightFrame', 'FrontNoseColor', 'FrontRSideLightFrame',
      'NumberColor', 'NumberYOffset', 'TextureFrontCar', 'TextureMiddleCar'
    ]),
    makeModel('megapolis', 'TrolZa-5265 Megapolis', [
      'AllowsSideAds', 'BackFrameColor', 'color', 'number', 'CatcherColor', 'DoorFrameColor', 'DoorStepColor',
      'FrontLUpLightFrame', 'color', 'number', 'FrontRUpLightFrame', 'RoofColor', 'RoofCoverColor',
      'color', 'number', 'TextureBack', 'TextureFront', 'TextureLeft', 'TextureRight'
    ])
  ];

  function textureId(value) {
    const text = String(value ?? '').trim();
    if (/^\d{1,19}$/.test(text)) return text.replace(/^0+(?=\d)/, '');
    const asset = /^rbxassetid:\/\/(\d{1,19})$/i.exec(text);
    if (asset) return textureId(asset[1]);
    try {
      const url = new URL(text);
      if (url.protocol !== 'https:' || !['roblox.com', 'www.roblox.com', 'create.roblox.com', 'assetdelivery.roblox.com'].includes(url.hostname)) return '';
      const id = /^\/(?:library|catalog|store\/asset|dashboard\/creations\/store)\/(\d{1,19})(?:\/|$)/.exec(url.pathname)?.[1]
        || (['/asset/', '/asset', '/v1/asset/'].includes(url.pathname) && url.searchParams.get('id'));
      return /^\d{1,19}$/.test(id || '') ? textureId(id) : '';
    } catch {
      return '';
    }
  }

  function read(model, values) {
    if (!Array.isArray(values) || model.fields.length !== values.length) throw new RangeError('livery-length');
    return model.fields.map(({ key, type }, index) => {
      const value = values[index];
      if (type === 'boolean' && typeof value === 'boolean') return value;
      if (type === 'color' && typeof value === 'string') {
        const hex = value.replace(/^#/, '').toUpperCase();
        if (/^[0-9A-F]{6}$/.test(hex)) return hex;
      }
      if (type === 'number' && typeof value === 'number' && Number.isFinite(value)) return value;
      if (type === 'texture') {
        if (value === '') return '';
        const id = (typeof value === 'string' || (Number.isSafeInteger(value) && value >= 0)) && textureId(value);
        if (id) return id;
      }
      throw new TypeError(key);
    });
  }

  return { models, textureId, read };
});
