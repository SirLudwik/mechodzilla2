// ----------------------------------------------------------------------------
//  Generator mapy: dwie losowe rzeki, mosty, bloki budynków.
//  Ta sama logika co w wersji oryginalnej, ale wydzielona i oparta na config.js
// ----------------------------------------------------------------------------

import { WORLD, MAP } from '../config.js';
import { rand, randInt, pick } from './mathUtils.js';

const PALETTES = [
  ['#2b3b55', '#344966', '#253347', '#3f5675', '#2d415c'],
  ['#3b334f', '#4a3f63', '#2e2740', '#584878', '#3c3052'],
  ['#2a4449', '#315259', '#21363a', '#3d636b', '#284045'],
  ['#4a3b32', '#59473c', '#3b2e27', '#695346', '#45362e'],
  ['#3a2f2f', '#4d3b3b', '#2c2426', '#5c4646', '#3f3033'],
];

/**
 * Tworzy świeży zestaw obiektów mapy dla podanego numeru mapy.
 * Zwraca obiekt z tablicami — gra przypisuje je do swojego stanu.
 */
export function buildCity(mapNumber, spawnX, spawnY) {
  const rivers = [
    { axis: 'h', pos: WORLD.H * rand(0.24, 0.76), width: rand(150, 195) },
    { axis: 'v', pos: WORLD.W * rand(0.24, 0.76), width: rand(140, 185) },
  ];
  const riverH = rivers[0];
  const riverV = rivers[1];

  const bridges = [];

  // Mosty przecinające rzekę poziomą (omijamy skrzyżowanie rzek).
  for (const bx of [480, 1120, 1840, 2560]) {
    if (Math.abs(bx - riverV.pos) < 180) continue;
    bridges.push({
      kind: 'bridge',
      x: bx - 70,
      y: riverH.pos - riverH.width * 0.5 - 24,
      w: 140,
      h: riverH.width + 48,
      hp: 260,
      maxHp: 260,
      destroyed: false,
      orientation: 'v',
    });
  }

  // Mosty przecinające rzekę pionową.
  for (const by of [360, 1080, 1740]) {
    if (Math.abs(by - riverH.pos) < 180) continue;
    bridges.push({
      kind: 'bridge',
      x: riverV.pos - riverV.width * 0.5 - 24,
      y: by - 65,
      w: riverV.width + 48,
      h: 130,
      hp: 260,
      maxHp: 260,
      destroyed: false,
      orientation: 'h',
    });
  }

  const colors = PALETTES[(mapNumber - 1) % PALETTES.length];
  const buildings = [];
  const spawnChance = rand(0.72, 0.88);
  const step = MAP.blockStep;

  for (let gx = 160; gx < WORLD.W - 180; gx += step) {
    for (let gy = 160; gy < WORLD.H - 180; gy += step) {
      const inRiverH = Math.abs(gy - riverH.pos) < riverH.width * 0.5 + 55;
      const inRiverV = Math.abs(gx - riverV.pos) < riverV.width * 0.5 + 55;
      if (inRiverH || inRiverV) continue;
      if (Math.hypot(gx - spawnX, gy - spawnY) < 230) continue;
      if (Math.random() > spawnChance) continue;

      const w = rand(MAP.buildingMin, MAP.buildingMax);
      const h = rand(MAP.buildingMin, MAP.buildingMax);
      const floors = randInt(MAP.floorsMin, MAP.floorsMax);
      const maxHp = MAP.hpBase + floors * MAP.hpPerFloor;

      buildings.push({
        kind: 'building',
        x: gx - w * 0.5 + rand(-17, 17),
        y: gy - h * 0.5 + rand(-17, 17),
        w,
        h,
        floors,
        hp: maxHp,
        maxHp,
        color: pick(colors),
        seed: rand(0, 1000),
        destroyed: false,
      });
    }
  }

  return { rivers, bridges, buildings };
}

/** Czy punkt leży na wodzie (i nie stoi na całym moście). */
export function isOnWater(rivers, bridges, x, y) {
  if (rivers.length < 2) return false;
  const [h, v] = rivers;
  const onH = Math.abs(y - h.pos) < h.width * 0.48;
  const onV = Math.abs(x - v.pos) < v.width * 0.48;
  if (!onH && !onV) return false;
  for (const b of bridges) {
    if (!b.destroyed && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return false;
  }
  return true;
}
