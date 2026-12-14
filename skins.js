(function () {
  window.SS3D = window.SS3D || {};

  const ROCKET_SKINS = [
    {
      id: 'nova',
      name: 'NOVA MK-I',
      unlockLevel: 1,
      cost: 0,
      tagline: 'Standard Cobalt Titanium Interceptor',
      hullColor: 0xd4e2ee,
      wingColor: 0x16293a,
      accentColor: 0x26d8ff,
      flameColor: 0x3ad7ff,
      canopyColor: 0x45d6ff,
      style: 'standard',
    },
    {
      id: 'viper',
      name: 'CRIMSON VIPER',
      unlockLevel: 2,
      cost: 450,
      tagline: 'Stealth Carbon Hull · Twin Forward Canards',
      hullColor: 0x242834,
      wingColor: 0x151720,
      accentColor: 0xff2b55,
      flameColor: 0xff4971,
      canopyColor: 0xff5468,
      style: 'canard',
    },
    {
      id: 'solaris',
      name: 'SOLARIS PRIME',
      unlockLevel: 3,
      cost: 900,
      tagline: 'Royal Gold Armor · Solar Blade Wings',
      hullColor: 0xf4c45c,
      wingColor: 0x3b2a14,
      accentColor: 0xffe485,
      flameColor: 0xffa62b,
      canopyColor: 0xffe373,
      style: 'solar',
    },
    {
      id: 'venom',
      name: 'PHANTOM VENOM',
      unlockLevel: 4,
      cost: 1400,
      tagline: 'Obsidian Bio-Stealth · Quad Matrix Pods',
      hullColor: 0x192826,
      wingColor: 0x0b1615,
      accentColor: 0x2aff8f,
      flameColor: 0x3effa8,
      canopyColor: 0x56ffb0,
      style: 'quad',
    },
    {
      id: 'nebula',
      name: 'NEBULA APEX',
      unlockLevel: 5,
      cost: 2000,
      tagline: 'Cosmic Violet Alloy · Antimatter Halo Ring',
      hullColor: 0x8b67d8,
      wingColor: 0x1c1438,
      accentColor: 0xe66bff,
      flameColor: 0xd94dff,
      canopyColor: 0xc875ff,
      style: 'halo',
    },
    {
      id: 'omega',
      name: 'SUPERNOVA OMEGA',
      unlockLevel: 6,
      cost: 2800,
      tagline: 'Flagship Ceramic Dreadnought · Dual Heavy Cannons',
      hullColor: 0xf4f9ff,
      wingColor: 0x19314a,
      accentColor: 0x00f5ff,
      flameColor: 0x70f8ff,
      canopyColor: 0xffd36e,
      style: 'omega',
    },
  ];

  const SECTORS = [
    { level: 1, name: 'SAPPHIRE FRONTIER', target: 12, speedMult: 1.0, fogColor: 0x040b18, rimColor: 0x228dff, boss: false },
    { level: 2, name: 'CRIMSON SHATTER BELT', target: 16, speedMult: 1.14, fogColor: 0x140610, rimColor: 0xff3b68, boss: false },
    { level: 3, name: 'SOLAR GOLD EXPANSE', target: 20, speedMult: 1.28, fogColor: 0x120c04, rimColor: 0xffae34, boss: true },
    { level: 4, name: 'EMERALD ION NEBULA', target: 24, speedMult: 1.4, fogColor: 0x041410, rimColor: 0x28e88a, boss: false },
    { level: 5, name: 'VIOLET VOID RIFT', target: 28, speedMult: 1.52, fogColor: 0x0e061a, rimColor: 0xc255ff, boss: true },
    { level: 6, name: 'QUANTUM OMEGA ABYSS', target: 34, speedMult: 1.65, fogColor: 0x04111c, rimColor: 0x38f2ff, boss: true },
  ];

  function getSectorConfig(level) {
    if (level <= SECTORS.length) return SECTORS[level - 1];
    const base = SECTORS[(level - 1) % SECTORS.length];
    return {
      level,
      name: `${base.name} MK-${level - SECTORS.length + 1}`,
      target: 34 + (level - 6) * 6,
      speedMult: 1.65 + (level - 6) * 0.12,
      fogColor: base.fogColor,
      rimColor: base.rimColor,
      boss: level % 2 === 0,
    };
  }

  const POWERUP_TYPES = [
    { id: 'double', label: '2X FIRE', title: 'DOUBLE FIRE', color: 0x29e7ff, css: '#29e7ff', duration: 11 },
    { id: 'infinity', label: '∞ DMG', title: 'INFINITY DAMAGE', color: 0xffc83d, css: '#ffc83d', duration: 9 },
    { id: 'shield', label: 'SHIELD+', title: 'PLASMA SHIELD', color: 0x45ff98, css: '#45ff98', duration: 10 },
    { id: 'rapid', label: 'RAPID+', title: 'HYPER RAPID + MAGNET', color: 0xd06bff, css: '#d06bff', duration: 10 },
    { id: 'nova', label: 'NOVA', title: 'NOVA SHOCKWAVE', color: 0xff5a3d, css: '#ff5a3d', duration: 0 },
  ];

  window.SS3D.skins = {
    ROCKET_SKINS,
    SECTORS,
    getSectorConfig,
    POWERUP_TYPES,
  };
})();
