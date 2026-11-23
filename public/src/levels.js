import { TILE_SIZE, POWER, REALM } from './config.js';
import { Enemy, LordChronosBoss } from './enemies.js';
import { BombCrate } from './entities.js';

// Tile Legend:
// '#' = Biome Ground   'B' = Brick (destructible)   'C' = Cracked Heavy Stone (dash/pound/bomb)
// '?' = Coin ?-Block   'F' = Flame Power ?-Block    'V' = Volt Power ?-Block   'T' = Titan Power ?-Block
// 'S' = Sun Phase Block (solid in Sun)   'M' = Moon Phase Block (solid in Moon)
// '=' = One-way wooden bridge   'X' = Metal Pillar   '^' = Spikes
// '~' = Water (freezes to walkable ice in Moon!)   'L' = Lava
// 'o' = Coin   '*' = Star Relic (3 per stage)   'P' = Player Spawn   'G' = Goal Star-Gate
// 'K' = Checkpoint Lantern   'J' = Trampoline Spring   'D' = Bomb Crate   'I' = Glowing Torch
// 'g' = Shroomling   'k' = Shellback Beetle   'h' = Spring Hopper   'b' = Swoop Bat
// 't' = Pyro Turret  'w' = Moon Wisp          'u' = Sun Wisp

export const STAGE_META = [
  {
    id: 0,
    code: '1-1',
    biome: 'meadow',
    music: 'meadow',
    nameCn: '晨曦翠谷',
    nameEn: 'Sunlit Emerald Meadow',
    descCn: '经典跳跃手感、甲壳虫保龄球、摇曳草地、水波冻结与初遇双界切换！',
    descEn: 'Classic Mario feel, Shellback bowling, swaying grass, water-to-ice Moon shift!',
  },
  {
    id: 1,
    code: '1-2',
    biome: 'cavern',
    music: 'cavern',
    nameCn: '暮光晶窟',
    nameEn: 'Twilight Crystal Caverns',
    descCn: '实时2D动态光影、火把照亮暗窟、炸弹箱爆破密室与双界相位幽灵！',
    descEn: 'Real-time 2D dynamic lighting, bomb-blasted secret vaults & Phase Wisps!',
  },
  {
    id: 2,
    code: '1-3',
    biome: 'skyforge',
    music: 'skyforge',
    nameCn: '苍穹发条城',
    nameEn: 'Skyforge Clockwork Citadel',
    descCn: '雷羽二段跳、上升气流、移动齿轮平台、弹反炮弹与高空空中切界连跳！',
    descEn: 'Volt-Wing double jump, wind updrafts, moving gears & mid-air phase chains!',
  },
  {
    id: 3,
    code: '1-4',
    biome: 'eclipse',
    music: 'boss',
    nameCn: '日蚀圣殿 · 终战',
    nameEn: 'Eclipse Sanctum · Boss',
    descCn: '三形态任选补给、岩浆跃迁，迎战三阶段多关节像素机神「克洛诺斯」！',
    descEn: 'Choose any power-up before facing Lord Chronos in a 3-phase boss showdown!',
  },
];

function createEmptyGrid(cols, rows) {
  return Array.from({ length: rows }, () => Array(cols).fill('.'));
}

function fillRect(g, c0, r0, w, h, ch) {
  for (let r = r0; r < r0 + h; r++) {
    if (r < 0 || r >= g.length) continue;
    for (let c = c0; c < c0 + w; c++) {
      if (c < 0 || c >= g[0].length) continue;
      g[r][c] = ch;
    }
  }
}

function setCell(g, c, r, ch) {
  if (r >= 0 && r < g.length && c >= 0 && c < g[0].length) g[r][c] = ch;
}

function coinArc(g, startC, peakR, count = 5) {
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1) - 0.5;
    const dr = Math.round(t * t * 6);
    setCell(g, startC + i, peakR + dr, 'o');
  }
}

function buildStage1() {
  const cols = 128;
  const rows = 18;
  const g = createEmptyGrid(cols, rows);
  const signs = [];
  const platforms = [];
  const winds = [];

  // Base terrain with scenic water pools & safe gaps
  fillRect(g, 0, 14, 34, 4, '#');
  fillRect(g, 34, 15, 10, 3, '~'); // Interactive water pool #1 (swim or freeze in Moon-Realm!)
  fillRect(g, 44, 14, 24, 4, '#');
  fillRect(g, 68, 15, 12, 3, '~'); // Water pool #2 with Phase stepping stones!
  fillRect(g, 80, 14, 20, 4, '#');
  // Gap 100..108 bridged by Sun/Moon alternating phase blocks!
  fillRect(g, 108, 14, 20, 4, '#');

  // Left boundary wall
  fillRect(g, 0, 0, 1, 14, '#');

  // Spawn & Intro Sign
  setCell(g, 4, 13, 'P');
  signs.push({ x: 8 * TILE_SIZE, y: 13 * TILE_SIZE, cn: '按 Space 跳跃 · 顶撞 ? 方块变身！', en: 'Space to Jump · Bump ? Blocks!' });

  // Classic Mario opening ?-block & brick row
  setCell(g, 11, 10, '?');
  setCell(g, 13, 10, 'B');
  setCell(g, 14, 10, 'F'); // Flame Power-Up!
  setCell(g, 15, 10, 'B');
  setCell(g, 16, 10, '?');
  coinArc(g, 12, 7, 5);
  setCell(g, 17, 13, 'g');
  setCell(g, 21, 13, 'g');

  // Elevated terrace + Shellback bowling lane!
  fillRect(g, 23, 12, 10, 2, '#');
  setCell(g, 24, 11, 'k'); // Stomp & kick into the 3 Shroomlings ahead!
  setCell(g, 27, 11, 'g');
  setCell(g, 29, 11, 'g');
  setCell(g, 31, 11, 'g');
  setCell(g, 26, 8, 'B');
  setCell(g, 27, 8, '?');
  setCell(g, 28, 8, 'B');
  setCell(g, 27, 5, '*'); // Star Relic #1 high above!

  // Sign before Water Pool explaining Moon-Realm Ice Freezing!
  signs.push({ x: 32 * TILE_SIZE, y: 11 * TILE_SIZE, cn: '按 Shift 切换「月界 ☾」冻结水面直接奔跑！', en: 'Press Shift for MOON ☾ to freeze water!' });
  coinArc(g, 36, 12, 6);
  // Optional high Moon blocks over pool
  fillRect(g, 37, 10, 4, 1, 'M');
  setCell(g, 38, 9, 'o');
  setCell(g, 39, 9, 'o');

  // Mid-section: Mushroom Spring + Bomb Crate + Cracked Secret Vault!
  setCell(g, 46, 13, 'J'); // Trampoline Spring -> vaults to sky coin bridge!
  fillRect(g, 49, 7, 11, 1, '=');
  for (let c = 50; c <= 58; c++) setCell(g, c, 6, 'o');
  setCell(g, 54, 5, 'V'); // Volt-Wing Feather in sky!

  // Lower path: Bomb crate & cracked stone wall guarding Star Relic #2
  setCell(g, 50, 13, 'D');
  fillRect(g, 54, 11, 2, 3, 'C'); // Kick bomb or Dash/Pound through!
  fillRect(g, 56, 10, 6, 1, 'B');
  setCell(g, 58, 13, '*'); // Star Relic #2!
  setCell(g, 59, 13, 'o');
  setCell(g, 60, 13, 'o');
  setCell(g, 63, 13, 'h'); // Spring Hopper!

  // Checkpoint Lantern!
  setCell(g, 66, 13, 'K');
  signs.push({ x: 65 * TILE_SIZE, y: 13 * TILE_SIZE, cn: '空中切换 ☀/☾ 踩踏双界星块！', en: 'Shift ☀/☾ mid-air across Phase Blocks!' });

  // Water Pool #2 with Sun & Moon alternating blocks
  fillRect(g, 70, 12, 3, 1, 'S');
  fillRect(g, 75, 10, 3, 1, 'M');
  setCell(g, 71, 11, 'o');
  setCell(g, 76, 9, 'o');
  setCell(g, 76, 7, 'w'); // Moon Wisp

  // Scenic Ruin Hill & Shellback + Turret showcase
  fillRect(g, 83, 11, 6, 3, '#');
  setCell(g, 85, 10, 'I');
  setCell(g, 88, 10, 't'); // Pyro Turret (parry orb with Dash!)
  setCell(g, 92, 13, 'k');
  setCell(g, 95, 13, 'g');
  setCell(g, 97, 13, 'J');
  signs.push({ x: 96 * TILE_SIZE, y: 13 * TILE_SIZE, cn: '按 X 冲刺可弹反红球 & 飞跃断崖！', en: 'Press X Dash to parry orbs & cross gaps!' });

  // Grand Finale Sun/Moon Bridge to Goal
  fillRect(g, 101, 11, 3, 1, 'S');
  fillRect(g, 105, 9, 3, 1, 'M');
  setCell(g, 106, 7, '*'); // Star Relic #3!
  coinArc(g, 101, 7, 5);

  // Moving platform safety net below gap
  platforms.push({ x: 101 * TILE_SIZE, y: 14 * TILE_SIZE, w: 48, h: 8, startX: 100 * TILE_SIZE, endX: 105 * TILE_SIZE, speed: 38, dir: 1, dx: 0 });

  // Victory Staircase & Goal Star-Gate
  fillRect(g, 111, 13, 1, 1, 'X');
  fillRect(g, 112, 12, 1, 2, 'X');
  fillRect(g, 113, 11, 1, 3, 'X');
  fillRect(g, 114, 10, 2, 4, 'X');
  setCell(g, 118, 13, 'I');
  setCell(g, 121, 13, 'G');
  setCell(g, 124, 13, 'I');

  return { grid: g, cols, rows, signs, platforms, winds, boss: null };
}

function buildStage2() {
  const cols = 134;
  const rows = 18;
  const g = createEmptyGrid(cols, rows);
  const signs = [];
  const platforms = [];
  const winds = [];

  // Cavern ceiling for dramatic enclosed dynamic lighting!
  fillRect(g, 0, 0, cols, 2, '#');
  fillRect(g, 0, 0, 1, 18, '#');

  // Floor layout with glowing underground lakes & pits
  fillRect(g, 0, 14, 28, 4, '#');
  fillRect(g, 28, 15, 10, 3, '~');
  fillRect(g, 38, 14, 26, 4, '#');
  // Chasm 64..74
  fillRect(g, 74, 14, 24, 4, '#');
  fillRect(g, 98, 15, 11, 3, '~');
  fillRect(g, 109, 14, 25, 4, '#');

  // Spawn with glowing torches & Flame berry so player can illuminate the cavern!
  setCell(g, 4, 13, 'P');
  setCell(g, 3, 12, 'I');
  setCell(g, 9, 13, 'I');
  setCell(g, 11, 10, 'F'); // Flame Power-Up lights up dark caves!
  setCell(g, 12, 10, '?');
  signs.push({ x: 7 * TILE_SIZE, y: 13 * TILE_SIZE, cn: '烈阳火球可照亮暗窟，并在月界中看清隐藏晶桥！', en: 'Fireballs light dark caves! Watch Phase Wisps!' });

  // Crystal steps & Wisps
  fillRect(g, 15, 12, 5, 2, '#');
  setCell(g, 17, 11, 'I');
  setCell(g, 18, 9, 'w'); // Moon Wisp
  setCell(g, 23, 13, 'g');
  setCell(g, 25, 10, 'u'); // Sun Wisp
  coinArc(g, 15, 8, 5);

  // Underground crystal lake + Secret ceiling vault with Star Relic #1
  fillRect(g, 31, 11, 4, 1, 'M');
  setCell(g, 32, 9, 'o');
  setCell(g, 33, 9, 'o');
  fillRect(g, 32, 6, 4, 1, 'S');
  setCell(g, 33, 5, '*'); // Star Relic #1!

  // Cracked Stone Fortress & Bomb Crate puzzle!
  setCell(g, 40, 13, 'I');
  setCell(g, 42, 13, 'D'); // Bomb Crate #1
  setCell(g, 45, 13, 'k');
  fillRect(g, 48, 9, 2, 5, 'C'); // Blast open with Bomb or Dash/Pound!
  fillRect(g, 50, 8, 8, 1, '#');
  setCell(g, 52, 13, 'I');
  setCell(g, 53, 12, 'T'); // Titan-Core Gem!
  setCell(g, 55, 13, '*'); // Star Relic #2 inside vault!
  for (let c = 51; c <= 56; c++) setCell(g, c, 10, 'o');

  // Checkpoint before phase chasm
  setCell(g, 61, 13, 'K');
  setCell(g, 62, 13, 'I');
  signs.push({ x: 60 * TILE_SIZE, y: 13 * TILE_SIZE, cn: '交替切换 ☀/☾ 跨越暗窟深渊！', en: 'Alternate ☀/☾ to cross the Crystal Chasm!' });

  // Phase-Shift Rhythm Chasm (64..74)
  fillRect(g, 65, 12, 3, 1, 'S');
  fillRect(g, 69, 10, 3, 1, 'M');
  setCell(g, 66, 11, 'o');
  setCell(g, 70, 9, 'o');
  platforms.push({ x: 66 * TILE_SIZE, y: 14 * TILE_SIZE, w: 40, h: 8, startX: 65 * TILE_SIZE, endX: 71 * TILE_SIZE, speed: 42, dir: 1, dx: 0 });

  // Vertical Cavern Climb & Combat Gallery
  setCell(g, 77, 13, 'I');
  setCell(g, 79, 13, 'h');
  setCell(g, 82, 13, 'J');
  fillRect(g, 84, 9, 9, 1, '=');
  setCell(g, 86, 8, 'k');
  setCell(g, 89, 8, 'g');
  setCell(g, 91, 8, 'I');
  setCell(g, 94, 13, 't'); // Turret guarding cavern exit
  fillRect(g, 85, 5, 5, 1, 'B');
  setCell(g, 87, 4, '?');

  // Glowing Underground Waterfall Lake #2 (Freeze in Moon-Realm!)
  setCell(g, 100, 11, 'b'); // Swoop Bat
  setCell(g, 104, 10, 'w');
  coinArc(g, 100, 12, 6);
  fillRect(g, 103, 7, 3, 1, 'S');
  setCell(g, 104, 6, '*'); // Star Relic #3!

  // Final Torchlit Shrine to Goal
  setCell(g, 112, 13, 'I');
  setCell(g, 115, 13, 'h');
  setCell(g, 119, 13, 'I');
  setCell(g, 123, 13, 'G');
  setCell(g, 126, 13, 'I');

  return { grid: g, cols, rows, signs, platforms, winds, boss: null };
}

function buildStage3() {
  const cols = 140;
  const rows = 18;
  const g = createEmptyGrid(cols, rows);
  const signs = [];
  const platforms = [];
  const winds = [];

  fillRect(g, 0, 0, 1, 18, '#');

  // Sky islands & clockwork decks!
  fillRect(g, 0, 14, 20, 4, '#');
  fillRect(g, 24, 13, 12, 5, '#');
  fillRect(g, 44, 12, 14, 6, '#');
  fillRect(g, 68, 14, 18, 4, '#');
  fillRect(g, 96, 12, 14, 6, '#');
  fillRect(g, 120, 14, 20, 4, '#');

  setCell(g, 4, 13, 'P');
  setCell(g, 9, 10, 'V'); // Instant Volt-Wing Feather!
  setCell(g, 10, 10, '?');
  setCell(g, 11, 10, '?');
  signs.push({ x: 7 * TILE_SIZE, y: 13 * TILE_SIZE, cn: '雷羽形态：二段跳 + 金币磁吸 + 闪电冲刺！', en: 'Volt-Wing: Double Jump + Coin Magnet + Chain Dash!' });

  // First sky gap + Wind Updraft!
  winds.push({ x: 20 * TILE_SIZE, y: 5 * TILE_SIZE, w: 3 * TILE_SIZE, h: 12 * TILE_SIZE, realm: null });
  coinArc(g, 19, 8, 5);

  // Island 2: Clockwork turret + Swoop Bats + Spring
  setCell(g, 27, 12, 'k');
  setCell(g, 31, 12, 't');
  setCell(g, 34, 12, 'J');
  fillRect(g, 28, 7, 5, 1, 'S');
  setCell(g, 30, 6, '*'); // Star Relic #1 high above!

  // Moving Gear Airship Bridge (36..44)
  platforms.push({ x: 37 * TILE_SIZE, y: 11 * TILE_SIZE, w: 48, h: 8, startX: 36 * TILE_SIZE, endX: 41 * TILE_SIZE, speed: 46, dir: 1, dx: 0 });
  setCell(g, 40, 8, 'b');

  // Island 3: Phase Wall-Jump Tower & Bomb Crate
  fillRect(g, 46, 8, 1, 4, 'X');
  fillRect(g, 50, 6, 1, 6, 'X');
  setCell(g, 48, 11, 'o');
  setCell(g, 48, 9, 'o');
  setCell(g, 48, 7, 'o');
  fillRect(g, 51, 6, 6, 1, '=');
  setCell(g, 53, 5, 'F');
  setCell(g, 55, 11, 'h');

  // High-Speed Mid-Air Sun/Moon Phase Gauntlet (58..68)!
  fillRect(g, 59, 10, 3, 1, 'S');
  fillRect(g, 63, 8, 3, 1, 'M');
  setCell(g, 60, 9, 'o');
  setCell(g, 64, 7, 'o');
  winds.push({ x: 65 * TILE_SIZE, y: 6 * TILE_SIZE, w: 2 * TILE_SIZE, h: 11 * TILE_SIZE, realm: REALM.MOON });

  // Checkpoint Sky Dock
  setCell(g, 71, 13, 'K');
  setCell(g, 73, 13, 'I');
  signs.push({ x: 70 * TILE_SIZE, y: 13 * TILE_SIZE, cn: '月界气流将托你飞向苍穹星辉！', en: 'Moon-Realm updrafts lift you to the sky relic!' });
  setCell(g, 76, 13, 'D');
  fillRect(g, 79, 11, 2, 3, 'C');
  setCell(g, 82, 13, 'T'); // Titan-Core Gem
  setCell(g, 83, 10, 'b');

  // Twin Moving Gear Platforms + Star Relic #2
  platforms.push({ x: 87 * TILE_SIZE, y: 13 * TILE_SIZE, w: 40, h: 8, startX: 86 * TILE_SIZE, endX: 90 * TILE_SIZE, speed: 52, dir: 1, dx: 0 });
  platforms.push({ x: 92 * TILE_SIZE, y: 10 * TILE_SIZE, w: 40, h: 8, startX: 90 * TILE_SIZE, endX: 94 * TILE_SIZE, speed: 48, dir: -1, dx: 0 });
  setCell(g, 91, 6, '*'); // Star Relic #2!
  coinArc(g, 89, 7, 5);

  // Clockwork Citadel Deck 4
  setCell(g, 99, 11, 'k');
  setCell(g, 103, 11, 'g');
  setCell(g, 106, 11, 't');
  setCell(g, 108, 11, 'J');

  // Grand Sky Sprint Phase Chain (110..120)
  fillRect(g, 111, 9, 3, 1, 'M');
  fillRect(g, 115, 7, 3, 1, 'S');
  setCell(g, 116, 5, '*'); // Star Relic #3!
  winds.push({ x: 118 * TILE_SIZE, y: 5 * TILE_SIZE, w: 2 * TILE_SIZE, h: 12 * TILE_SIZE, realm: null });

  // Skyforge Summit Goal
  setCell(g, 123, 13, 'I');
  setCell(g, 126, 13, 'h');
  setCell(g, 130, 13, 'I');
  setCell(g, 133, 13, 'G');
  setCell(g, 136, 13, 'I');

  return { grid: g, cols, rows, signs, platforms, winds, boss: null };
}

function buildStage4() {
  const cols = 104;
  const rows = 18;
  const g = createEmptyGrid(cols, rows);
  const signs = [];
  const platforms = [];
  const winds = [];

  fillRect(g, 0, 0, 1, 18, '#');
  fillRect(g, cols - 1, 0, 1, 18, '#');

  // Sanctum Approach
  fillRect(g, 0, 14, 24, 4, '#');
  fillRect(g, 24, 15, 10, 3, 'L'); // Glowing Lava Pit!
  fillRect(g, 34, 14, 22, 4, '#');
  fillRect(g, 56, 15, 8, 3, 'L');
  // Grand Boss Arena (cols 64..102)
  fillRect(g, 64, 14, 39, 4, '#');

  setCell(g, 4, 13, 'P');
  setCell(g, 3, 13, 'I');
  signs.push({ x: 7 * TILE_SIZE, y: 13 * TILE_SIZE, cn: '三圣座任选形态，准备迎战日蚀机神！', en: 'Pick your favorite Power-Up for the Boss!' });

  // All 3 Power-Up Pedestals so player can enter the boss with any style!
  setCell(g, 10, 10, 'F');
  setCell(g, 13, 10, 'V');
  setCell(g, 16, 10, 'T');
  setCell(g, 19, 13, 'I');
  setCell(g, 21, 13, 'J');

  // Lava crossing #1 (Sun & Moon Phase Platforms + Star Relic #1)
  fillRect(g, 26, 11, 3, 1, 'S');
  fillRect(g, 30, 9, 3, 1, 'M');
  setCell(g, 31, 7, '*'); // Star Relic #1!
  coinArc(g, 26, 7, 5);

  // Mid Gauntlet & Relic #2
  setCell(g, 36, 13, 'I');
  setCell(g, 39, 13, 'k');
  setCell(g, 43, 13, 'h');
  setCell(g, 46, 13, 't');
  fillRect(g, 41, 9, 5, 1, 'B');
  setCell(g, 43, 8, '*'); // Star Relic #2!
  setCell(g, 51, 13, 'K'); // Checkpoint right before Boss!
  setCell(g, 53, 13, 'I');

  // Lava crossing #2
  platforms.push({ x: 57 * TILE_SIZE, y: 12 * TILE_SIZE, w: 44, h: 8, startX: 56 * TILE_SIZE, endX: 60 * TILE_SIZE, speed: 46, dir: 1, dx: 0 });
  setCell(g, 59, 9, '*'); // Star Relic #3!

  // Grand Eclipse Boss Arena (64..102)
  // Symmetrical Springs + Sun/Moon High Vantage Platforms for acrobatic crown stomps!
  setCell(g, 67, 13, 'I');
  setCell(g, 70, 13, 'J');
  fillRect(g, 72, 10, 4, 1, 'S');
  fillRect(g, 81, 8, 5, 1, '=');
  fillRect(g, 91, 10, 4, 1, 'M');
  setCell(g, 96, 13, 'J');
  setCell(g, 99, 13, 'I');

  signs.push({ x: 66 * TILE_SIZE, y: 13 * TILE_SIZE, cn: '踩踏头顶水晶冠 或 冲刺弹反红球击败机神！', en: 'Stomp Crystal Crown or Dash-Parry Orbs!' });

  const boss = new LordChronosBoss(66 * TILE_SIZE, 101 * TILE_SIZE, 14 * TILE_SIZE);

  return { grid: g, cols, rows, signs, platforms, winds, boss };
}

export function loadLevel(stageIndex) {
  const meta = STAGE_META[stageIndex] || STAGE_META[0];
  let built;
  if (stageIndex === 0) built = buildStage1();
  else if (stageIndex === 1) built = buildStage2();
  else if (stageIndex === 2) built = buildStage3();
  else built = buildStage4();

  const { grid, cols, rows, signs, platforms, winds, boss } = built;

  let spawn = { x: 4 * TILE_SIZE, y: 12 * TILE_SIZE };
  let goal = null;
  const coins = [];
  const relics = [];
  const enemies = [];
  const springs = [];
  const bombs = [];
  const checkpoints = [];
  const torches = [];
  const bumpOffsets = new Map(); // "c,r" -> vertical bump animation offset

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = grid[r][c];
      const wx = c * TILE_SIZE;
      const wy = r * TILE_SIZE;
      if (ch === 'P') {
        spawn = { x: wx + 2, y: wy };
        grid[r][c] = '.';
      } else if (ch === 'G') {
        goal = { x: wx, y: wy - 20, w: 20, h: 36, active: !boss };
        grid[r][c] = '.';
      } else if (ch === 'o') {
        coins.push({ x: wx + 4, y: wy + 4, w: 9, h: 9, collected: false, phase: c * 0.5 });
        grid[r][c] = '.';
      } else if (ch === '*') {
        relics.push({ x: wx + 1, y: wy + 1, w: 14, h: 14, collected: false, phase: c * 0.7 });
        grid[r][c] = '.';
      } else if (ch === 'J') {
        springs.push({ x: wx, y: wy + 5, w: 16, h: 11, animTimer: 0 });
        grid[r][c] = '.';
      } else if (ch === 'D') {
        bombs.push(new BombCrate(wx + 1, wy + 2));
        grid[r][c] = '.';
      } else if (ch === 'K') {
        checkpoints.push({ x: wx + 2, y: wy - 8, w: 12, h: 24, active: false });
        grid[r][c] = '.';
      } else if (ch === 'I') {
        torches.push({ x: wx + 8, y: wy + 6 });
        grid[r][c] = '.';
      } else if (ch === 'g') {
        enemies.push(new Enemy('shroom', wx + 1, wy + 2));
        grid[r][c] = '.';
      } else if (ch === 'k') {
        enemies.push(new Enemy('beetle', wx + 1, wy + 2));
        grid[r][c] = '.';
      } else if (ch === 'h') {
        enemies.push(new Enemy('hopper', wx + 1, wy + 2));
        grid[r][c] = '.';
      } else if (ch === 'b') {
        enemies.push(new Enemy('swoop', wx + 1, wy));
        grid[r][c] = '.';
      } else if (ch === 't') {
        enemies.push(new Enemy('turret', wx + 1, wy + 2));
        grid[r][c] = '.';
      } else if (ch === 'w') {
        enemies.push(new Enemy('wisp', wx + 2, wy, { realm: REALM.MOON }));
        grid[r][c] = '.';
      } else if (ch === 'u') {
        enemies.push(new Enemy('wisp', wx + 2, wy, { realm: REALM.SUN }));
        grid[r][c] = '.';
      }
    }
  }

  return {
    meta,
    biome: meta.biome,
    grid,
    cols,
    rows,
    spawn,
    goal,
    coins,
    relics,
    enemies,
    springs,
    bombs,
    checkpoints,
    torches,
    signs,
    platforms,
    winds,
    boss,
    bumpOffsets,
    powerups: [],
  };
}
