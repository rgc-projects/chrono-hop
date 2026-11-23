// Procedural Pixel-Art Sprite Atlas Compiler
// Renders crisp hand-crafted pixel matrices into cached offscreen canvases with palette swapping.

function compileSprite(rows, palette, flipX = false) {
  const h = rows.length;
  const w = rows[0].length;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const col = palette[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(flipX ? w - 1 - x : x, y, 1, 1);
    }
  }
  return c;
}

// Hero 16x18 pixel art ("Pip" the Star-Keeper — star-crested explorer hood, bright eyes, tunic & boots)
const HERO_IDLE_0 = [
  '.....OOOOOO.....',
  '....OHHHHHHO....',
  '...OHHGGGHHHO...',
  '..OOHHHHHHHHOO..',
  '..OOSOOOOOOSOO..',
  '...OSSSSSSSSO...',
  '...OSWOSOSWSO...',
  '...OSBOSOSBSO...',
  '...OSSSSSSSSO...',
  '....OCCCCCCOO...',
  '...OCCTTTTCCO...',
  '...OTTTTTTTTO...',
  '...OTTGGGGTTTO..',
  '...OTTTTTTTTO...',
  '....OOBOOBOO....',
  '....OOBOOBOO....',
  '...OOOBOOOBOO...',
  '....OO....OO....',
];

const HERO_IDLE_1 = [
  '................',
  '.....OOOOOO.....',
  '....OHHHHHHO....',
  '...OHHGGGHHHO...',
  '..OOHHHHHHHHOO..',
  '..OOSOOOOOOSOO..',
  '...OSSSSSSSSO...',
  '...OSWOSOSWSO...',
  '...OSBOSOSBSO...',
  '...OSSSSSSSSO...',
  '...OOCCCCCCOO...',
  '...OCCTTTTCCO...',
  '...OTTTTTTTTO...',
  '...OTTGGGGTTTO..',
  '....OOBOOBOO....',
  '....OOBOOBOO....',
  '...OOOBOOOBOO...',
  '....OO....OO....',
];

const HERO_RUN_0 = [
  '.....OOOOOO.....',
  '....OHHHHHHO....',
  '...OHHGGGHHHO...',
  '..OOHHHHHHHHOO..',
  '...OOSOOOOOSO...',
  '...OSSSSSSSSO...',
  '....OSWOSOSWO...',
  '....OSBOSOSBO...',
  '...OSSSSSSSSO...',
  '...OOCCCCCCOO...',
  '..OOCCTTTTCCOO..',
  '..OOTTTTTTTTOO..',
  '...OTTGGGGTTTO..',
  '...OTTTTTTTTO...',
  '..OOBO....OBOO..',
  '.OOOBO.....OBOO.',
  '..OOO.......OO..',
  '................',
];

const HERO_RUN_1 = [
  '................',
  '.....OOOOOO.....',
  '....OHHHHHHO....',
  '...OHHGGGHHHO...',
  '..OOHHHHHHHHOO..',
  '...OOSOOOOOSO...',
  '...OSSSSSSSSO...',
  '....OSWOSOSWO...',
  '....OSBOSOSBO...',
  '...OSSSSSSSSO...',
  '....OCCCCCCOO...',
  '...OCCTTTTCCO...',
  '...OTTTTTTTTO...',
  '...OTTGGGGTTTO..',
  '.....OOBOOBO....',
  '....OOOBOOBO....',
  '.....OOOOOO.....',
  '................',
];

const HERO_RUN_2 = [
  '.....OOOOOO.....',
  '....OHHHHHHO....',
  '...OHHGGGHHHO...',
  '..OOHHHHHHHHOO..',
  '...OOSOOOOOSO...',
  '...OSSSSSSSSO...',
  '....OSWOSOSWO...',
  '....OSBOSOSBO...',
  '...OSSSSSSSSO...',
  '...OOCCCCCCOO...',
  '...OCCTTTTCCO...',
  '...OTTTTTTTTO...',
  '...OTTGGGGTTTO..',
  '....OOBOOBOO....',
  '...OOBO..OOBOO..',
  '...OOO....OBOO..',
  '...........OO...',
  '................',
];

const HERO_JUMP = [
  '.....OOOOOO.....',
  '....OHHHHHHO....',
  '...OHHGGGHHHO...',
  '..OOHHHHHHHHOO..',
  '...OOSOOOOOSO...',
  '...OSSSSSSSSO...',
  '....OSWOSOSWO...',
  '....OSBOSOSBO...',
  '...OSSSSSSSSO...',
  '..O.OCCCCCCOO.O.',
  '.OOOCCTTTTCCOOO.',
  '..O.OTTTTTTTO.O.',
  '....OTGGGGTO....',
  '....OTTTTTTO....',
  '...OOBO..OOBO...',
  '...OOO....OOO...',
  '................',
  '................',
];

const HERO_FALL = [
  '..O..OOOOOO..O..',
  '.OO.OHHHHHHO.OO.',
  '..OOHHGGGHHHOO..',
  '..OOHHHHHHHHOO..',
  '...OOSOOOOOSO...',
  '...OSSSSSSSSO...',
  '....OSWOSOSWO...',
  '....OSBOSOSBO...',
  '...OSSSSSSSSO...',
  '...OOCCCCCCOO...',
  '...OCCTTTTCCO...',
  '...OTTTTTTTTO...',
  '...OTTGGGGTTTO..',
  '....OOBOOBOO....',
  '...OOBO..OOBO...',
  '...OO......OO...',
  '................',
  '................',
];

const HERO_POUND = [
  '....OOOOOOOO....',
  '...OHHHHHHHHO...',
  '..OHHHGGGGHHHO..',
  '..OOHHHHHHHHOO..',
  '...OSSSSSSSSO...',
  '...OSWOSOSWSO...',
  '...OSBOSOSBSO...',
  '..OOCCCCCCCCOO..',
  '.OOCCTTTTTTCCOO.',
  '.OOTTTGGGGTTTOO.',
  '..OOTTTTTTTTOO..',
  '...OOBBOOBBOO...',
  '...OOBBOOBBOO...',
  '....OOOOOOOO....',
  '................',
  '................',
  '................',
  '................',
];

const HERO_PALETTES = {
  base: {
    O: '#151026',
    H: '#e63956',
    G: '#ffcf56',
    S: '#ffd7b8',
    W: '#ffffff',
    B: '#262140',
    C: '#3cd7ff',
    T: '#2f65d9',
  },
  flame: {
    O: '#1d0d1c',
    H: '#ff6e27',
    G: '#fff08a',
    S: '#ffe0c2',
    W: '#ffffff',
    B: '#5c1414',
    C: '#ffcf56',
    T: '#d92b3a',
  },
  volt: {
    O: '#0d162e',
    H: '#27c5ff',
    G: '#fff582',
    S: '#ffe4cc',
    W: '#ffffff',
    B: '#123d7a',
    C: '#fff275',
    T: '#1e69d9',
  },
  titan: {
    O: '#141124',
    H: '#9b6bff',
    G: '#67ffd2',
    S: '#ffdfc4',
    W: '#ffffff',
    B: '#2a194d',
    C: '#67ffd2',
    T: '#57468c',
  },
};

// Enemies
const SHROOM_0 = [
  '....OOOOOOOO....',
  '..OORRRRRRRROO..',
  '.ORRWWRRRRWRRRO.',
  '.ORRWWRRRRWWRRO.',
  'ORRRRRRRRRRRRRRO',
  'ORRWWWRRRRRWWROO',
  'OORRRRRRRRRRRROO',
  '..OOOOOOOOOOOO..',
  '...OSSSSSSSSO...',
  '...OSKOSOSKSO...',
  '...OSKOSOSKSO...',
  '...OSSSSSSSSO...',
  '...OOSSSSSSOO...',
  '..OOBBO..OBBOO..',
  '..OOBBO..OBBOO..',
  '...OOO....OOO...',
];

const SHROOM_1 = [
  '....OOOOOOOO....',
  '..OORRRRRRRROO..',
  '.ORRWWRRRRWRRRO.',
  '.ORRWWRRRRWWRRO.',
  'ORRRRRRRRRRRRRRO',
  'ORRWWWRRRRRWWROO',
  'OORRRRRRRRRRRROO',
  '..OOOOOOOOOOOO..',
  '...OSSSSSSSSO...',
  '...OSKOSOSKSO...',
  '...OSKOSOSKSO...',
  '...OSSSSSSSSO...',
  '...OOSSSSSSOO...',
  '....OBBOOBBO....',
  '...OOBBOOBBOO...',
  '....OOO..OOO....',
];

const SHROOM_FLAT = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '..OOOOOOOOOOOO..',
  '.ORRWWRRRRWRRRO.',
  'ORRRRRRRRRRRRRRO',
  'OOSKSOSSSSOSKSOO',
  '.OOOOOOOOOOOOOO.',
  '................',
  '................',
  '................',
];

const BEETLE_0 = [
  '.....OOOOOO.....',
  '...OOGGGGGGOO...',
  '..OGGLLGGLLGGO..',
  '.OGGLLGGGGLLGGO.',
  '.OGGGGGGGGGGGGO.',
  'OGGGGGGGGGGGGGGO',
  'OOYYYYYYYYYYYYOO',
  'OOSWOSOSSOOOOOOO',
  'OOSKOSOSSOGGGGO.',
  '.OSSSSSSSSOOOO..',
  '..OOYYYYYYYYOO..',
  '..OOBBO..OOBBO..',
  '.OOOBBO...OBBOO.',
  '..OOOO.....OOO..',
];

const BEETLE_1 = [
  '.....OOOOOO.....',
  '...OOGGGGGGOO...',
  '..OGGLLGGLLGGO..',
  '.OGGLLGGGGLLGGO.',
  '.OGGGGGGGGGGGGO.',
  'OGGGGGGGGGGGGGGO',
  'OOYYYYYYYYYYYYOO',
  'OOSWOSOSSOOOOOOO',
  'OOSKOSOSSOGGGGO.',
  '.OSSSSSSSSOOOO..',
  '..OOYYYYYYYYOO..',
  '...OOBBOOBBO....',
  '...OOOBBOOBOO...',
  '....OOO..OOO....',
];

const SHELL_0 = [
  '....OOOOOOOO....',
  '..OOGGGGGGGGOO..',
  '.OGGLLGGGGLLGGO.',
  'OGGGLLGGGGLLGGGO',
  'OGGGGGGGGGGGGGGO',
  'OGGLLLLLLLLLLGGO',
  'OOYYYYYYYYYYYYOO',
  '.OYYYYYYYYYYYYO.',
  '..OOOOOOOOOOOO..',
];

const WISP_0 = [
  '.....OOOOOO.....',
  '...OOCBBBBCOO...',
  '..OCBBBBBBBBCO..',
  '.OCBBWWBBWWBBCO.',
  '.OCBBWKBBWKBBCO.',
  '.OCBBBBBBBBBBCO.',
  '..OCBBKKKKBBCO..',
  '..OOCBBBBBBCOO..',
  '...OCBBCCBBCO...',
  '..OCBCO..OCBCO..',
  '..OCO......OCO..',
  '...O........O...',
];

const HOPPER_0 = [
  '....OOOOOOOO....',
  '..OOPPPPPPPPOO..',
  '.OPPWWPPPPWWPPO.',
  '.OPPWKPPPPWKPPO.',
  'OPPPPPPPPPPPPPPO',
  'OPPPYYPPPPYYPPPO',
  '.OPPPPPPPPPPPPO.',
  '..OOYYYYYYYYOO..',
  '.OOPPO....OPPOO.',
  'OOPPPO....OPPPOO',
  'OOOOO......OOOOO',
];

const HOPPER_JUMP = [
  '....OOOOOOOO....',
  '..OOPPPPPPPPOO..',
  '.OPPWWPPPPWWPPO.',
  '.OPPWKPPPPWKPPO.',
  'OPPPPPPPPPPPPPPO',
  'OPPPYYPPPPYYPPPO',
  '.OPPPPPPPPPPPPO.',
  '..OOYYYYYYYYOO..',
  '...OPPO..OPPO...',
  '..OPPO....OPPO..',
  '..OOO......OOO..',
  '...O........O...',
];

const SWOOP_0 = [
  'OO............OO',
  'OOVO........OVOO',
  'OOVVOO....OOVVOO',
  '.OOVVVOOOOVVVOO.',
  '..OOVVVVVVVVOO..',
  '...OVVYVVYVVO...',
  '...OVVKVVKVVO...',
  '....OVVVVVVO....',
  '.....OOOVOO.....',
  '.......OO.......',
];

const SWOOP_1 = [
  '................',
  '.....OOOOOO.....',
  '...OOVVVVVVOO...',
  '..OVVVYVVYVVVO..',
  '.OOVVVKVVKVVVOO.',
  'OOVVVVVVVVVVVVOO',
  'OVVOOOVVVVOOOVVO',
  'OO....OOOO....OO',
  '................',
  '................',
];

const TURRET_SPR = [
  '....OOOOOOOO....',
  '..OOMMMMMMMMOO..',
  '.OMMGGGGGGGGMMO.',
  'OMMGKKKKKKKKGMMO',
  'OMMGKRRRRRRKGMMO',
  'OMMGKRRWWRRKGMMO',
  'OMMGKRRRRRRKGMMO',
  'OMMGKKKKKKKKGMMO',
  '.OMMGGGGGGGGMMO.',
  '..OOMMMMMMMMOO..',
  '.OOMMMMMMMMMMOO.',
  'OMMMGGMMMMGGMMMO',
  'OMMMMMMMMMMMMMMO',
  'OOOOOOOOOOOOOOOO',
];

// Pickups & Props
const COIN_0 = [
  '...OOOO..',
  '..OYYYYO.',
  '.OYWWYYYO',
  '.OYWYYYYO',
  '.OYWYYYYO',
  '.OYWYYYYO',
  '.OYWWYYYO',
  '..OYYYYO.',
  '...OOOO..',
];

const COIN_1 = [
  '....OO...',
  '...OYYO..',
  '..OYWYYO.',
  '..OYWYYO.',
  '..OYWYYO.',
  '..OYWYYO.',
  '..OYWYYO.',
  '...OYYO..',
  '....OO...',
];

const COIN_2 = [
  '....OO...',
  '....OYO..',
  '....OWO..',
  '....OWO..',
  '....OWO..',
  '....OWO..',
  '....OWO..',
  '....OYO..',
  '....OO...',
];

const RELIC_SPR = [
  '......OO......',
  '.....OYYO.....',
  '....OYWWYO....',
  '....OYWWYO....',
  '.OOOOYWWYOOOO.',
  'OYYYYWWWWYYYYO',
  '.OYYWWCCWWYYO.',
  '..OYWWCCWWYO..',
  '...OYWWWWYO...',
  '..OYWWYYWWYO..',
  '..OYYO..OYYO..',
  '.OYYO....OYYO.',
  '..OO......OO..',
];

const POWER_FLAME = [
  '......OO......',
  '.....OYYO.....',
  '....OYWWYO....',
  '...OORWWROO...',
  '..ORRYYYYRRO..',
  '.ORRYWWWWYRRO.',
  '.ORRYWWWWYRRO.',
  '.ORRYYYYYYRRO.',
  '..ORRRRRRRRO..',
  '...OORRRROO...',
  '....OOOOOO....',
];

const POWER_VOLT = [
  '......OOO.....',
  '.....OCCC0....',
  '....OCWWCO....',
  '...OCWWCO.....',
  '..OCWWCCCOOO..',
  '.OCWWWWWWWCCO.',
  '..OOOOCWWCCO..',
  '.....OCWWCO...',
  '....OCWWCO....',
  '...OCWCCO.....',
  '...OOOOO......',
];

const POWER_TITAN = [
  '....OOOOOO....',
  '..OOPPPPPPOO..',
  '.OPPCCCCCCPPO.',
  'OPPCWWWWWWCPPO',
  'OPPCWPPPPWCPPO',
  'OPPCWWPPWWCPPO',
  '.OPPCWWWWCPPO.',
  '.OPPCCCCCCPPO.',
  '..OOPPPPPPOO..',
  '...OOPPPPOO...',
  '.....OOOO.....',
];

const BOMB_SPR = [
  '.......OO.....',
  '......OYYO....',
  '.....OOROO....',
  '....OOOOOO....',
  '..OODDDDDDOO..',
  '.ODDWDDDDDDDO.',
  'ODDWDDDDDDDDDO',
  'ODDDDDDRRDDDDO',
  'ODDDDDRWWRDDDO',
  'ODDDDDDRRDDDDO',
  '.ODDDDDDDDDDO.',
  '..OODDDDDDOO..',
  '....OOOOOO....',
];

const SPRING_IDLE = [
  '..OOOOOOOOOOOO..',
  '.ORRWWRRRRWWRRO.',
  'ORRRRRRRRRRRRRRO',
  'OOOOOOOOOOOOOOOO',
  '....OYYYYYYO....',
  '...OYYOOOOYYO...',
  '....OYYYYYYO....',
  '...OYYOOOOYYO...',
  '..OOMMMMMMMMOO..',
  '.OMMMMMMMMMMMMO.',
  'OOOOOOOOOOOOOOOO',
];

const SPRING_EXT = [
  '..OOOOOOOOOOOO..',
  '.ORRWWRRRRWWRRO.',
  'ORRRRRRRRRRRRRRO',
  'OOOOOOOOOOOOOOOO',
  '....OYYYYYYO....',
  '.....OYYYYO.....',
  '....OYYYYYYO....',
  '.....OYYYYO.....',
  '....OYYYYYYO....',
  '..OOMMMMMMMMOO..',
  '.OMMMMMMMMMMMMO.',
  'OOOOOOOOOOOOOOOO',
];

const HEART_FULL = [
  '.OO...OO.',
  'ORRO.ORRO',
  'ORWRORRRR',
  'ORRRRRRRR',
  '.ORRRRRRO',
  '..ORRRRO.',
  '...ORRO..',
  '....OO...',
];

const HEART_EMPTY = [
  '.OO...OO.',
  'ODDO.ODDO',
  'ODDDODDDD',
  'ODDDDDDDD',
  '.ODDDDDDO',
  '..ODDDDO.',
  '...ODDO..',
  '....OO...',
];

export class SpriteAtlas {
  constructor() {
    this.hero = {};
    for (const [form, pal] of Object.entries(HERO_PALETTES)) {
      this.hero[form] = {
        idle: [
          [compileSprite(HERO_IDLE_0, pal, false), compileSprite(HERO_IDLE_1, pal, false)],
          [compileSprite(HERO_IDLE_0, pal, true), compileSprite(HERO_IDLE_1, pal, true)],
        ],
        run: [
          [compileSprite(HERO_RUN_0, pal, false), compileSprite(HERO_RUN_1, pal, false), compileSprite(HERO_RUN_2, pal, false), compileSprite(HERO_RUN_1, pal, false)],
          [compileSprite(HERO_RUN_0, pal, true), compileSprite(HERO_RUN_1, pal, true), compileSprite(HERO_RUN_2, pal, true), compileSprite(HERO_RUN_1, pal, true)],
        ],
        jump: [compileSprite(HERO_JUMP, pal, false), compileSprite(HERO_JUMP, pal, true)],
        fall: [compileSprite(HERO_FALL, pal, false), compileSprite(HERO_FALL, pal, true)],
        pound: [compileSprite(HERO_POUND, pal, false), compileSprite(HERO_POUND, pal, true)],
      };
    }

    const shroomPal = { O: '#181024', R: '#d9414e', W: '#fff2d6', S: '#f2cfa0', K: '#1d142b', B: '#5e352d' };
    this.shroom = [compileSprite(SHROOM_0, shroomPal), compileSprite(SHROOM_1, shroomPal)];
    this.shroomFlat = compileSprite(SHROOM_FLAT, shroomPal);

    const beetlePal = { O: '#121826', G: '#24a86b', L: '#7bf29d', Y: '#ffd566', S: '#ffe3b8', W: '#ffffff', K: '#151226', B: '#d9693b' };
    this.beetle = [
      [compileSprite(BEETLE_0, beetlePal, false), compileSprite(BEETLE_1, beetlePal, false)],
      [compileSprite(BEETLE_0, beetlePal, true), compileSprite(BEETLE_1, beetlePal, true)],
    ];
    this.shell = compileSprite(SHELL_0, beetlePal);

    const wispSunPal = { O: '#2b130c', C: '#ff7b3b', B: '#ffcf56', W: '#ffffff', K: '#2b130c' };
    const wispMoonPal = { O: '#0e1733', C: '#48b8ff', B: '#8cf5ff', W: '#ffffff', K: '#0e1733' };
    this.wispSun = compileSprite(WISP_0, wispSunPal);
    this.wispMoon = compileSprite(WISP_0, wispMoonPal);

    const hopPal = { O: '#191029', P: '#9c4dff', W: '#ffffff', K: '#191029', Y: '#ffdf6b' };
    this.hopper = [compileSprite(HOPPER_0, hopPal), compileSprite(HOPPER_JUMP, hopPal)];

    const swoopPal = { O: '#140f24', V: '#6a38b8', Y: '#ffcf56', K: '#140f24' };
    this.swoop = [compileSprite(SWOOP_0, swoopPal), compileSprite(SWOOP_1, swoopPal)];

    const turretPal = { O: '#141524', M: '#5c6685', G: '#9aa7c7', K: '#1e1b2e', R: '#ff475e', W: '#fff4c2' };
    this.turret = compileSprite(TURRET_SPR, turretPal);

    const coinPal = { O: '#3d2208', Y: '#ffcf40', W: '#fff9c4' };
    this.coin = [
      compileSprite(COIN_0, coinPal),
      compileSprite(COIN_1, coinPal),
      compileSprite(COIN_2, coinPal),
      compileSprite(COIN_1, coinPal),
    ];

    this.relic = compileSprite(RELIC_SPR, { O: '#261845', Y: '#ffcf56', W: '#ffffff', C: '#5ce8ff' });
    this.powerFlame = compileSprite(POWER_FLAME, { O: '#2b0d14', R: '#ff4838', Y: '#ffcb47', W: '#fffbe0' });
    this.powerVolt = compileSprite(POWER_VOLT, { O: '#0b1c36', C: '#3de0ff', W: '#ffffff', '0': '#0b1c36' });
    this.powerTitan = compileSprite(POWER_TITAN, { O: '#1b1130', P: '#9f6eff', C: '#62ffd4', W: '#ffffff' });
    this.bomb = compileSprite(BOMB_SPR, { O: '#12101f', D: '#383d54', W: '#9aa4c2', R: '#ff4c4c', Y: '#ffcf56' });
    this.springIdle = compileSprite(SPRING_IDLE, { O: '#1b1124', R: '#ff4f66', W: '#ffdce0', Y: '#ffcf56', M: '#6e7999' });
    this.springExt = compileSprite(SPRING_EXT, { O: '#1b1124', R: '#ff4f66', W: '#ffdce0', Y: '#ffcf56', M: '#6e7999' });

    this.heartFull = compileSprite(HEART_FULL, { O: '#2b0c1c', R: '#ff4268', W: '#ffd1dc' });
    this.heartEmpty = compileSprite(HEART_EMPTY, { O: '#1b182e', D: '#3a355c' });

    this.tiles = this._buildTiles();
  }

  _makeTile(fn) {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    const ctx = c.getContext('2d');
    fn(ctx);
    return c;
  }

  _buildTiles() {
    const biomes = {
      meadow: { top: '#4ad97c', topHi: '#8fffa8', topSh: '#259e58', soil: '#8f593b', soilDk: '#663c27', soilHi: '#b3754d' },
      cavern: { top: '#6d5ce8', topHi: '#a79cff', topSh: '#4435a8', soil: '#39325c', soilDk: '#241e3d', soilHi: '#524980' },
      skyforge: { top: '#e3a64b', topHi: '#ffdf8c', topSh: '#ad6d28', soil: '#525c7a', soilDk: '#343c54', soilHi: '#7482a8' },
      eclipse: { top: '#c9385a', topHi: '#ff7a98', topSh: '#7d1c38', soil: '#2c223d', soilDk: '#1a1326', soilHi: '#46385e' },
    };

    const tiles = { biomes: {} };
    for (const [key, b] of Object.entries(biomes)) {
      tiles.biomes[key] = {
        groundTop: this._makeTile((ctx) => {
          ctx.fillStyle = b.soil;
          ctx.fillRect(0, 0, 16, 16);
          // Pebbles / texture
          ctx.fillStyle = b.soilDk;
          ctx.fillRect(2, 8, 3, 2);
          ctx.fillRect(10, 11, 4, 2);
          ctx.fillRect(6, 13, 2, 2);
          ctx.fillStyle = b.soilHi;
          ctx.fillRect(3, 7, 2, 1);
          ctx.fillRect(11, 10, 2, 1);
          // Lush top cap
          ctx.fillStyle = b.topSh;
          ctx.fillRect(0, 0, 16, 5);
          ctx.fillRect(1, 5, 3, 2);
          ctx.fillRect(6, 5, 4, 1);
          ctx.fillRect(12, 5, 3, 2);
          ctx.fillStyle = b.top;
          ctx.fillRect(0, 0, 16, 4);
          ctx.fillRect(2, 4, 2, 1);
          ctx.fillRect(12, 4, 2, 1);
          ctx.fillStyle = b.topHi;
          ctx.fillRect(0, 0, 16, 1);
          ctx.fillRect(2, 1, 4, 1);
          ctx.fillRect(10, 1, 3, 1);
        }),
        groundDeep: this._makeTile((ctx) => {
          ctx.fillStyle = b.soil;
          ctx.fillRect(0, 0, 16, 16);
          ctx.fillStyle = b.soilDk;
          ctx.fillRect(1, 2, 5, 3);
          ctx.fillRect(9, 6, 5, 4);
          ctx.fillRect(2, 11, 6, 3);
          ctx.fillStyle = b.soilHi;
          ctx.fillRect(2, 2, 3, 1);
          ctx.fillRect(10, 6, 3, 1);
          ctx.fillRect(3, 11, 4, 1);
        }),
      };
    }

    // Brick block
    tiles.brick = this._makeTile((ctx) => {
      ctx.fillStyle = '#331c24';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#bd5b3c';
      ctx.fillRect(1, 1, 6, 6);
      ctx.fillRect(8, 1, 7, 6);
      ctx.fillRect(1, 8, 3, 7);
      ctx.fillRect(5, 8, 7, 7);
      ctx.fillRect(13, 8, 2, 7);
      ctx.fillStyle = '#e08558';
      ctx.fillRect(1, 1, 6, 1);
      ctx.fillRect(8, 1, 7, 1);
      ctx.fillRect(5, 8, 7, 1);
      ctx.fillStyle = '#873827';
      ctx.fillRect(1, 6, 6, 1);
      ctx.fillRect(8, 6, 7, 1);
      ctx.fillRect(5, 14, 7, 1);
    });

    // Cracked destructible heavy stone
    tiles.cracked = this._makeTile((ctx) => {
      ctx.fillStyle = '#242336';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#626885';
      ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = '#8d96b8';
      ctx.fillRect(1, 1, 14, 2);
      ctx.fillRect(1, 1, 2, 14);
      // Deep glowing crack lines
      ctx.fillStyle = '#1b1729';
      ctx.fillRect(7, 2, 2, 5);
      ctx.fillRect(5, 6, 3, 2);
      ctx.fillRect(8, 7, 3, 2);
      ctx.fillRect(9, 9, 2, 5);
      ctx.fillStyle = '#ffcf56';
      ctx.fillRect(7, 4, 1, 2);
      ctx.fillRect(9, 9, 1, 2);
    });

    // ? Block (2 animated frames) & Used block
    const drawQ = (glow) =>
      this._makeTile((ctx) => {
        ctx.fillStyle = '#40200b';
        ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = glow ? '#ffdb59' : '#f2ad2e';
        ctx.fillRect(1, 1, 14, 14);
        ctx.fillStyle = '#fff5b8';
        ctx.fillRect(1, 1, 14, 2);
        ctx.fillRect(1, 1, 2, 14);
        ctx.fillStyle = '#ba6b16';
        ctx.fillRect(1, 13, 14, 2);
        ctx.fillRect(13, 1, 2, 14);
        // Corner rivets
        ctx.fillStyle = '#69340e';
        ctx.fillRect(2, 2, 1, 1);
        ctx.fillRect(13, 2, 1, 1);
        ctx.fillRect(2, 13, 1, 1);
        ctx.fillRect(13, 13, 1, 1);
        // '?' symbol
        ctx.fillStyle = '#5c2808';
        ctx.fillRect(6, 4, 5, 2);
        ctx.fillRect(9, 6, 2, 2);
        ctx.fillRect(7, 8, 2, 2);
        ctx.fillRect(7, 11, 2, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(5, 3, 5, 2);
        ctx.fillRect(8, 5, 2, 2);
        ctx.fillRect(6, 7, 2, 2);
        ctx.fillRect(6, 10, 2, 2);
      });
    tiles.qBlock = [drawQ(false), drawQ(true)];

    tiles.usedBlock = this._makeTile((ctx) => {
      ctx.fillStyle = '#1e1a2b';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#69627d';
      ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = '#8b84a3';
      ctx.fillRect(1, 1, 14, 1);
      ctx.fillStyle = '#474159';
      ctx.fillRect(1, 14, 14, 1);
      ctx.fillRect(2, 2, 1, 1);
      ctx.fillRect(13, 2, 1, 1);
      ctx.fillRect(2, 13, 1, 1);
      ctx.fillRect(13, 13, 1, 1);
    });

    // Sun Phase Block (Solid & Ghost)
    tiles.sunSolid = this._makeTile((ctx) => {
      ctx.fillStyle = '#471e08';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#ff9d2e';
      ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = '#ffe27a';
      ctx.fillRect(1, 1, 14, 2);
      ctx.fillRect(1, 1, 2, 14);
      ctx.fillStyle = '#d15a15';
      ctx.fillRect(1, 13, 14, 2);
      ctx.fillRect(13, 1, 2, 14);
      // Sun emblem
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(6, 6, 4, 4);
      ctx.fillRect(7, 4, 2, 1);
      ctx.fillRect(7, 11, 2, 1);
      ctx.fillRect(4, 7, 1, 2);
      ctx.fillRect(11, 7, 1, 2);
    });

    tiles.sunGhost = this._makeTile((ctx) => {
      ctx.fillStyle = 'rgba(255, 180, 64, 0.14)';
      ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = 'rgba(255, 200, 90, 0.55)';
      for (let i = 0; i < 16; i += 3) {
        ctx.fillRect(i, 0, 2, 1);
        ctx.fillRect(i, 15, 2, 1);
        ctx.fillRect(0, i, 1, 2);
        ctx.fillRect(15, i, 1, 2);
      }
      ctx.fillRect(7, 7, 2, 2);
    });

    // Moon Phase Block (Solid & Ghost)
    tiles.moonSolid = this._makeTile((ctx) => {
      ctx.fillStyle = '#0d2247';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#38b6ff';
      ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = '#aef4ff';
      ctx.fillRect(1, 1, 14, 2);
      ctx.fillRect(1, 1, 2, 14);
      ctx.fillStyle = '#1b6dc4';
      ctx.fillRect(1, 13, 14, 2);
      ctx.fillRect(13, 1, 2, 14);
      // Crescent emblem
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(6, 4, 4, 2);
      ctx.fillRect(5, 6, 3, 4);
      ctx.fillRect(6, 10, 4, 2);
      ctx.fillRect(10, 5, 1, 1);
      ctx.fillRect(10, 10, 1, 1);
    });

    tiles.moonGhost = this._makeTile((ctx) => {
      ctx.fillStyle = 'rgba(75, 215, 255, 0.14)';
      ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = 'rgba(110, 232, 255, 0.55)';
      for (let i = 0; i < 16; i += 3) {
        ctx.fillRect(i, 0, 2, 1);
        ctx.fillRect(i, 15, 2, 1);
        ctx.fillRect(0, i, 1, 2);
        ctx.fillRect(15, i, 1, 2);
      }
      ctx.fillRect(7, 7, 2, 2);
    });

    // One-way wooden bridge
    tiles.bridge = this._makeTile((ctx) => {
      ctx.fillStyle = '#381e12';
      ctx.fillRect(0, 0, 16, 6);
      ctx.fillStyle = '#b5733c';
      ctx.fillRect(0, 1, 16, 4);
      ctx.fillStyle = '#e0a263';
      ctx.fillRect(0, 1, 16, 1);
      ctx.fillStyle = '#6e3f1c';
      ctx.fillRect(4, 1, 1, 4);
      ctx.fillRect(11, 1, 1, 4);
    });

    // Metal / Spire solid
    tiles.metal = this._makeTile((ctx) => {
      ctx.fillStyle = '#191d2e';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#536080';
      ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = '#8596bd';
      ctx.fillRect(1, 1, 14, 2);
      ctx.fillRect(1, 1, 2, 14);
      ctx.fillStyle = '#333b54';
      ctx.fillRect(1, 13, 14, 2);
      ctx.fillRect(13, 1, 2, 14);
      ctx.fillStyle = '#ffcf56';
      ctx.fillRect(3, 3, 2, 2);
      ctx.fillRect(11, 3, 2, 2);
      ctx.fillRect(3, 11, 2, 2);
      ctx.fillRect(11, 11, 2, 2);
    });

    // Spikes
    tiles.spikes = this._makeTile((ctx) => {
      for (let i = 0; i < 2; i++) {
        const ox = i * 8;
        ctx.fillStyle = '#1b1526';
        ctx.fillRect(ox + 3, 4, 2, 12);
        ctx.fillRect(ox + 2, 7, 4, 9);
        ctx.fillRect(ox + 1, 10, 6, 6);
        ctx.fillRect(ox, 13, 8, 3);
        ctx.fillStyle = '#d4d8eb';
        ctx.fillRect(ox + 3, 6, 2, 9);
        ctx.fillRect(ox + 2, 10, 4, 5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ox + 3, 6, 1, 8);
      }
    });

    return tiles;
  }
}
