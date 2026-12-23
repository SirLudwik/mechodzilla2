// ----------------------------------------------------------------------------
//  Stan gry i wszystkie systemy rozgrywki.
//  Logika odwzorowuje GDD v0.4, z dodatkiem sterowania dotykowego i zapisu rekordu.
// ----------------------------------------------------------------------------

import {
  WORLD, TITAN, LASER, WAVE, COMBO, POINTS, REWARDS, POWERUP, MAP, UNITS,
} from './config.js';
import { Sound } from './engine/audio.js';
import { buildCity, isOnWater } from './engine/world.js';
import { PALETTES } from './render.js';
import { rand, randInt, clamp, normAngle, circleRect } from './engine/mathUtils.js';

const SAVE_KEY = 'mega-godzilla-best';

export function createGame() {
  const state = {
    running: false,
    paused: false,
    touch: false,
    zoom: 1,
    score: 0,
    combo: 1,
    comboTimer: 0,
    wave: 1,
    mapNumber: 1,
    buildingsDestroyed: 0,
    unitsDestroyed: 0,
    buildingsSincePowerup: 0,
    nextBuildingPowerupThreshold: randomBuildingThreshold(),
    unitsSincePowerup: 0,
    nextUnitPowerupThreshold: randomUnitThreshold(),
    mapTransitionPending: false,
    mapBannerTimer: 0,
    shake: 0,
    time: 0,
    camera: { x: WORLD.W * 0.5, y: WORLD.H * 0.5 },
  };

  const godzilla = {
    x: WORLD.W * 0.5,
    y: WORLD.H * 0.5,
    angle: 0,
    vx: 0,
    vy: 0,
    radius: TITAN.radius,
    hp: TITAN.maxHp,
    maxHp: TITAN.maxHp,
    energy: TITAN.maxEnergy,
    maxEnergy: TITAN.maxEnergy,
    shield: 0,
    maxShield: TITAN.maxShield,
    firing: false,
    shockwaveCooldown: 0,
    shockwaveMaxCooldown: WAVE.cooldown,
    shockwaves: [],
    stepPhase: 0,
    invuln: 0,
  };

  const game = {
    state,
    godzilla,
    palette: PALETTES.green,
    paletteIndex: 0,
    rivers: [],
    bridges: [],
    buildings: [],
    vehicles: [],
    helicopters: [],
    projectiles: [],
    particles: [],
    popups: [],
    powerups: [],
    sound: new Sound(),
    events: {
      fireLaser: () => {}, explode: () => {}, roar: () => {},
      pickup: () => {}, nextMap: () => {}, shot: () => {},
      popup: () => {}, mapCleared: () => {}, gameOver: () => {},
    },
    spawnTimer: 0,
    heliTimer: 0,
  };

  // --- progi wypadania power-upów ---
  function randomBuildingThreshold() {
    return randInt(POWERUP.buildingMin, POWERUP.buildingMax);
  }
  function randomUnitThreshold() {
    return randInt(POWERUP.unitMin, POWERUP.unitMax);
  }

  // --- mapy ---

  function generateCity() {
    const city = buildCity(state.mapNumber, godzilla.x, godzilla.y);
    game.rivers = city.rivers;
    game.bridges = city.bridges;
    game.buildings = city.buildings;
    game.vehicles = [];
    game.helicopters = [];
    game.projectiles = [];
    game.particles = [];
    game.popups = [];
    game.powerups = [];
    game.paletteIndex = (state.mapNumber - 1) % 4;

    for (let i = 0; i < UNITS.vehicleCount; i++) spawnVehicle(i < UNITS.policeCount);
    const helis = 4 + Math.min(6, state.mapNumber - 1);
    for (let i = 0; i < helis; i++) spawnHelicopter();
  }

  function advanceToNextMap() {
    state.mapNumber++;
    game.paletteIndex = (state.mapNumber - 1) % 4;
    const bonus = REWARDS.mapBonusBase * state.mapNumber;
    state.score += bonus;
    godzilla.x = WORLD.W * 0.5;
    godzilla.y = WORLD.H * 0.5;
    godzilla.vx = 0;
    godzilla.vy = 0;
    godzilla.hp = Math.min(godzilla.maxHp, godzilla.hp + REWARDS.mapHealBonus);
    godzilla.energy = godzilla.maxEnergy;
    godzilla.shockwaves = [];
    generateCity();
    state.camera.x = godzilla.x;
    state.camera.y = godzilla.y;
    state.mapTransitionPending = false;
    game.sound.nextMap();
    game.events.nextMap(state.mapNumber, bonus);
    addPopup(godzilla.x, godzilla.y - 52, `MAPA #${state.mapNumber} (+${bonus})`, '#56ffbd');
  }

  function checkMapCleared() {
    if (state.mapTransitionPending || !state.running) return;
    const anyBuilding = game.buildings.some((b) => !b.destroyed);
    const anyBridge = game.bridges.some((b) => !b.destroyed);
    if (!anyBuilding && !anyBridge) {
      state.mapTransitionPending = true;
      game.events.mapCleared();
      setTimeout(() => {
        if (state.running) advanceToNextMap();
      }, MAP.clearDelay);
    }
  }

  // --- jednostki ---

  function spawnVehicle(isPolice = false) {
    const horizontal = Math.random() < 0.5;
    const lane = horizontal
      ? (Math.floor(Math.random() * 12) + 0.5) * (WORLD.H / 12)
      : (Math.floor(Math.random() * 12) + 0.5) * (WORLD.W / 12);
    const dir = Math.random() < 0.5 ? 1 : -1;
    const x = horizontal ? (dir > 0 ? -40 : WORLD.W + 40) : lane;
    const y = horizontal ? lane : (dir > 0 ? -40 : WORLD.H + 40);
    const civColors = ['#e63946', '#f4a261', '#e9c46a', '#a8dadc', '#f1faee', '#9b5de5'];
    const speed = isPolice ? UNITS.policeSpeed : UNITS.civilSpeed;

    game.vehicles.push({
      kind: 'vehicle',
      x,
      y,
      vx: horizontal ? dir * speed : 0,
      vy: horizontal ? 0 : dir * speed,
      angle: horizontal ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? Math.PI / 2 : -Math.PI / 2),
      isPolice,
      hp: isPolice ? UNITS.policeHp : UNITS.civilHp,
      maxHp: isPolice ? UNITS.policeHp : UNITS.civilHp,
      color: isPolice ? '#1d4ed8' : civColors[randInt(0, civColors.length - 1)],
      cooldown: rand(1, 3.5),
      sirenPhase: rand(0, Math.PI * 2),
      destroyed: false,
    });
  }

  function spawnHelicopter() {
    const edge = randInt(0, 3);
    let x = 0, y = 0;
    if (edge === 0) { x = rand(0, WORLD.W); y = -60; }
    if (edge === 1) { x = WORLD.W + 60; y = rand(0, WORLD.H); }
    if (edge === 2) { x = rand(0, WORLD.W); y = WORLD.H + 60; }
    if (edge === 3) { x = -60; y = rand(0, WORLD.H); }
    const hp = UNITS.heliHpBase + state.wave * UNITS.heliHpPerWave;

    game.helicopters.push({
      kind: 'heli',
      x, y, vx: 0, vy: 0, angle: 0, rotor: 0,
      hp, maxHp: hp,
      cooldown: rand(1.4, 2.8),
      orbitDir: Math.random() < 0.5 ? 1 : -1,
      destroyed: false,
    });
  }

  function spawnPowerup(x, y) {
    const types = ['shield', 'heal', 'mega'];
    const type = types[randInt(0, 2)];
    game.powerups.push({ x, y, type, pulse: rand(0, Math.PI * 2), life: POWERUP.lifetime });
    const label = type === 'shield' ? 'POWER-UP: TARCZA'
      : type === 'heal' ? 'POWER-UP: HP' : 'POWER-UP: MEGA ZNISZCZENIE';
    const color = type === 'shield' ? '#38bdf8' : type === 'heal' ? '#4ade80' : '#f59e0b';
    addPopup(x, y - 16, label, color);
  }

  function handleUnitPowerupDrop(x, y) {
    state.unitsSincePowerup++;
    if (state.unitsSincePowerup >= state.nextUnitPowerupThreshold) {
      state.unitsSincePowerup = 0;
      state.nextUnitPowerupThreshold = randomUnitThreshold();
      spawnPowerup(x, y);
    }
  }

  // --- efekty ---

  function addPopup(x, y, text, color = '#ffd166') {
    game.popups.push({ x, y, text, color, life: 1.15 });
  }

  function spawnExplosion(x, y, count = 16, speed = 220,
    colors = ['#ff7b00', '#ffd166', '#ff2a55', '#475569']) {
    const budget = state.touch ? Math.round(count * 0.6) : count;
    for (let i = 0; i < budget; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(0.25, 1.15) * speed;
      game.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: rand(3, 10),
        life: rand(0.4, 1.05),
        maxLife: 1.05,
        color: colors[randInt(0, colors.length - 1)],
      });
    }
    // twardy limit cząsteczek — chroni wydajność na telefonie
    const cap = state.touch ? 420 : 900;
    if (game.particles.length > cap) game.particles.splice(0, game.particles.length - cap);
  }

  function triggerShockwave(isMega = false) {
    if (!state.running || state.paused) return;
    if (!isMega) {
      if (godzilla.shockwaveCooldown > 0) return;
      godzilla.shockwaveCooldown = godzilla.shockwaveMaxCooldown;
    }
    godzilla.shockwaves.push({
      x: godzilla.x,
      y: godzilla.y,
      r: 30,
      maxR: isMega ? WAVE.megaRadius : WAVE.radius,
      dmg: isMega ? WAVE.megaDamage : WAVE.damage,
      mega: isMega,
      hitIds: new Set(),
    });
    state.shake = Math.max(state.shake, isMega ? 28 : 18);
    game.sound.roar(isMega);
    game.events.roar(isMega);
    addPopup(godzilla.x, godzilla.y - 46,
      isMega ? 'MEGA FALA ZNISZCZENIA!' : 'FALA UDERZENIOWA!',
      isMega ? '#f59e0b' : '#56ffbd');
  }

  // --- obrażenia i punktacja ---

  function damageEntity(type, obj, dmg) {
    if (obj.destroyed || obj.hp <= 0) return;
    obj.hp -= dmg;
    if (obj.hp > 0) return;

    obj.destroyed = true;
    state.combo = Math.min(COMBO.max, state.combo + COMBO.step);
    state.comboTimer = COMBO.window;

    if (type === 'building') {
      const pts = Math.round((POINTS.buildingBase + obj.floors * POINTS.buildingPerFloor) * state.combo);
      state.score += pts;
      state.buildingsDestroyed++;
      state.buildingsSincePowerup++;
      state.shake = Math.max(state.shake, 11);
      game.sound.boom(1.2);
      const cx = obj.x + obj.w * 0.5;
      const cy = obj.y + obj.h * 0.5;
      spawnExplosion(cx, cy, 28, 280);
      addPopup(cx, cy, `+${pts}`, '#56ffbd');
      if (state.buildingsSincePowerup >= state.nextBuildingPowerupThreshold) {
        state.buildingsSincePowerup = 0;
        state.nextBuildingPowerupThreshold = randomBuildingThreshold();
        spawnPowerup(cx, cy);
      }
      checkMapCleared();
    } else if (type === 'bridge') {
      const pts = Math.round(POINTS.bridge * state.combo);
      state.score += pts;
      state.buildingsDestroyed++;
      state.shake = Math.max(state.shake, 15);
      game.sound.boom(1.5);
      spawnExplosion(obj.x + obj.w * 0.5, obj.y + obj.h * 0.5, 36, 320,
        ['#ff7b00', '#38bdf8', '#ffd166', '#334155']);
      addPopup(obj.x + obj.w * 0.5, obj.y + obj.h * 0.5, `MOST ZNISZCZONY +${pts}`, '#38bdf8');
      checkMapCleared();
    } else if (type === 'vehicle') {
      const pts = Math.round((obj.isPolice ? POINTS.vehiclePolice : POINTS.vehicleCivil) * state.combo);
      state.score += pts;
      state.unitsDestroyed++;
      if (!obj.isPolice) godzilla.hp = Math.min(godzilla.maxHp, godzilla.hp + REWARDS.civilVehicleHeal);
      game.sound.boom(obj.isPolice ? 0.85 : 0.5);
      spawnExplosion(obj.x, obj.y, 14, 170);
      addPopup(obj.x, obj.y - 10, `+${pts}`, obj.isPolice ? '#60a5fa' : '#ffd166');
      handleUnitPowerupDrop(obj.x, obj.y);
    } else if (type === 'heli') {
      const pts = Math.round(POINTS.heli * state.combo);
      state.score += pts;
      state.unitsDestroyed++;
      godzilla.energy = Math.min(godzilla.maxEnergy, godzilla.energy + REWARDS.heliEnergy);
      state.shake = Math.max(state.shake, 10);
      game.sound.boom(1.25);
      spawnExplosion(obj.x, obj.y, 30, 280, ['#ff4d6d', '#ffd166', '#ff9f1c', '#1e293b']);
      addPopup(obj.x, obj.y - 14, `HELIKOPTER +${pts}`, '#ff758f');
      handleUnitPowerupDrop(obj.x, obj.y);
    }
  }

  function applyGodzillaDamage(dmg) {
    if (dmg <= 0 || godzilla.invuln > 0) return;
    if (godzilla.shield > 0) {
      const absorbed = Math.min(godzilla.shield, dmg);
      godzilla.shield -= absorbed;
      dmg -= absorbed;
    }
    if (dmg > 0) godzilla.hp = Math.max(0, godzilla.hp - dmg);
    state.shake = Math.max(state.shake, Math.min(14, dmg * 1.6));
    if (godzilla.hp <= 0) endGame();
  }

  // --- celowanie ---

  function getAimScreen() {
    return { x: game.aim.x, y: game.aim.y };
  }

  function getAimWorldPos() {
    const zoom = state.zoom;
    return {
      x: state.camera.x + (game.aim.x - game.screenW * 0.5) / zoom,
      y: state.camera.y + (game.aim.y - game.screenH * 0.5) / zoom,
    };
  }

  // --- aktualizacja ---

  function update(dt) {
    state.time += dt;
    if (!state.running || state.paused) return;

    if (state.mapBannerTimer > 0) state.mapBannerTimer -= dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1;
    }
    state.wave = 1 + Math.floor(state.score / 2500);

    // obrót w stronę celu
    const aim = getAimWorldPos();
    const aimAngle = Math.atan2(aim.y - godzilla.y, aim.x - godzilla.x);
    godzilla.angle += normAngle(aimAngle - godzilla.angle) * Math.min(1, dt * TITAN.turnRate);

    const firingWant = game.input.pointer.down && godzilla.energy > 2;
    godzilla.firing = firingWant;
    game.sound.setLaser(firingWant);

    // ruch
    const axis = game.input.axis();
    const moveSpeed = firingWant ? TITAN.speedFiring : TITAN.speedNormal;
    if (axis.x !== 0 || axis.y !== 0) {
      godzilla.vx += (axis.x * moveSpeed - godzilla.vx) * Math.min(1, dt * TITAN.accel);
      godzilla.vy += (axis.y * moveSpeed - godzilla.vy) * Math.min(1, dt * TITAN.accel);
      godzilla.stepPhase += dt * (firingWant ? 7 : 11);
    } else {
      godzilla.vx *= Math.pow(0.02, dt);
      godzilla.vy *= Math.pow(0.02, dt);
    }
    godzilla.x = clamp(godzilla.x + godzilla.vx * dt, 40, WORLD.W - 40);
    godzilla.y = clamp(godzilla.y + godzilla.vy * dt, 40, WORLD.H - 40);

    // kolizja z budynkami: blokada przy małej prędkości, obrażenia przy dużej
    const speed = Math.hypot(godzilla.vx, godzilla.vy);
    const ramming = speed > UNITS.rammingSpeed;
    for (const b of game.buildings) {
      if (b.destroyed) continue;
      if (!circleRect(godzilla.x, godzilla.y, godzilla.radius, b.x, b.y, b.w, b.h)) continue;

      const nx = clamp(godzilla.x, b.x, b.x + b.w);
      const ny = clamp(godzilla.y, b.y, b.y + b.h);
      const dx = godzilla.x - nx;
      const dy = godzilla.y - ny;
      const len = Math.hypot(dx, dy) || 1;
      godzilla.x = nx + (dx / len) * godzilla.radius;
      godzilla.y = ny + (dy / len) * godzilla.radius;
      godzilla.vx *= 0.35;
      godzilla.vy *= 0.35;

      if (ramming) damageEntity('building', b, 26 * dt * 10);
    }

    // woda rani, chyba że tytan stoi na moście
    if (isOnWater(game.rivers, game.bridges, godzilla.x, godzilla.y)) {
      applyGodzillaDamage(UNITS.titanBridgeDamage * 0.45 * dt);
    }

    // cooldown fali
    if (godzilla.shockwaveCooldown > 0) godzilla.shockwaveCooldown = Math.max(0, godzilla.shockwaveCooldown - dt);
    if (godzilla.invuln > 0) godzilla.invuln -= dt;

    // energia
    let drain = 0;
    if (firingWant) drain = TITAN.energyDrain * dt;
    else godzilla.energy = Math.min(godzilla.maxEnergy, godzilla.energy + TITAN.energyRegen * dt);
    godzilla.energy = clamp(godzilla.energy - drain, 0, godzilla.maxEnergy);

    if (firingWant) {
      game.events.fireLaser(godzilla.x, godzilla.y, godzilla.angle);
      applyLaserDamage(dt);
    }

    updateShockwaves(dt);
    updateVehicles(dt);
    updateHelicopters(dt);
    updateProjectiles(dt);
    updatePowerups(dt);

    // cząsteczki i wyskakujące napisy
    for (let i = game.particles.length - 1; i >= 0; i--) {
      const p = game.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.1, dt);
      p.vy *= Math.pow(0.1, dt);
      if (p.life <= 0) game.particles.splice(i, 1);
    }
    for (let i = game.popups.length - 1; i >= 0; i--) {
      const p = game.popups[i];
      p.life -= dt;
      p.y -= 34 * dt;
      if (p.life <= 0) game.popups.splice(i, 1);
    }

    // shake kamery
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 42);

    // kamera podąża za tytanem, z lekkim wyprzedzeniem
    state.camera.x += (godzilla.x - state.camera.x) * Math.min(1, dt * 6);
    state.camera.y += (godzilla.y - state.camera.y) * Math.min(1, dt * 6);
    state.camera.x = clamp(state.camera.x, 0, WORLD.W);
    state.camera.y = clamp(state.camera.y, 0, WORLD.H);

    // kontrola końca gry
    if (godzilla.hp <= 0) endGame();
  }

  /** Promień lasera: raymarching po siatce, trafia pierwszy obiekt na drodze. */
  function applyLaserDamage(dt) {
    const ox = godzilla.x;
    const oy = godzilla.y;
    const dirX = Math.cos(godzilla.angle);
    const dirY = Math.sin(godzilla.angle);
    let closest = null;
    let closestT = LASER.range;

    for (const b of game.buildings) {
      if (b.destroyed) continue;
      const t = rayRectT(ox, oy, dirX, dirY, b.x, b.y, b.w, b.h);
      if (t !== null && t < closestT) { closestT = t; closest = { type: 'building', obj: b }; }
    }
    for (const br of game.bridges) {
      if (br.destroyed) continue;
      const t = rayRectT(ox, oy, dirX, dirY, br.x, br.y, br.w, br.h);
      if (t !== null && t < closestT) { closestT = t; closest = { type: 'bridge', obj: br }; }
    }
    for (const v of game.vehicles) {
      if (v.destroyed) continue;
      const t = rayCircleT(ox, oy, dirX, dirY, v.x, v.y, 22);
      if (t !== null && t < closestT) { closestT = t; closest = { type: 'vehicle', obj: v }; }
    }
    for (const h of game.helicopters) {
      if (h.destroyed) continue;
      const t = rayCircleT(ox, oy, dirX, dirY, h.x, h.y, 30);
      if (t !== null && t < closestT) { closestT = t; closest = { type: 'heli', obj: h }; }
    }

    game.laserHit = closest ? { ...closest, t: closestT } : null;
    if (!closest) return;

    const dps = closest.type === 'building' ? LASER.dpsBuilding
      : closest.type === 'bridge' ? LASER.dpsBridge
        : closest.type === 'vehicle' ? LASER.dpsVehicle : LASER.dpsHeli;
    damageEntity(closest.type, closest.obj, dps * dt);
  }

  function rayRectT(ox, oy, dx, dy, rx, ry, rw, rh) {
    const invX = dx !== 0 ? 1 / dx : Infinity;
    const invY = dy !== 0 ? 1 / dy : Infinity;
    let t1 = (rx - ox) * invX;
    let t2 = (rx + rw - ox) * invX;
    let t3 = (ry - oy) * invY;
    let t4 = (ry + rh - oy) * invY;
    const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4));
    const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4));
    if (tmax < 0 || tmin > tmax || tmin < 0) return null;
    return tmin;
  }

  function rayCircleT(ox, oy, dx, dy, cx, cy, r) {
    const ex = cx - ox;
    const ey = cy - oy;
    const proj = ex * dx + ey * dy;
    if (proj < 0) return null;
    const d2 = ex * ex + ey * ey - proj * proj;
    if (d2 > r * r) return null;
    return proj - Math.sqrt(Math.max(0, r * r - d2));
  }

  function updateShockwaves(dt) {
    const speed = 900;
    for (let i = godzilla.shockwaves.length - 1; i >= 0; i--) {
      const w = godzilla.shockwaves[i];
      w.r += speed * dt * (w.mega ? 1.35 : 1);

      for (const b of game.buildings) {
        if (b.destroyed || w.hitIds.has(b)) continue;
        if (circleRect(w.x, w.y, w.r, b.x, b.y, b.w, b.h)) {
          w.hitIds.add(b);
          damageEntity('building', b, w.dmg);
        }
      }
      for (const br of game.bridges) {
        if (br.destroyed || w.hitIds.has(br)) continue;
        if (circleRect(w.x, w.y, w.r, br.x, br.y, br.w, br.h)) {
          w.hitIds.add(br);
          damageEntity('bridge', br, w.dmg * 0.85);
        }
      }
      for (const v of game.vehicles) {
        if (v.destroyed || w.hitIds.has(v)) continue;
        if (Math.hypot(v.x - w.x, v.y - w.y) < w.r + 22) {
          w.hitIds.add(v);
          damageEntity('vehicle', v, w.dmg);
        }
      }
      for (const h of game.helicopters) {
        if (h.destroyed || w.hitIds.has(h)) continue;
        const d = Math.hypot(h.x - w.x, h.y - w.y);
        if (d < w.r + WAVE.heliMargin) {
          w.hitIds.add(h);
          damageEntity('heli', h, w.dmg * 0.8);
          const a = Math.atan2(h.y - w.y, h.x - w.x);
          h.x += Math.cos(a) * 46;
          h.y += Math.sin(a) * 46;
        }
      }

      if (w.r >= w.maxR) godzilla.shockwaves.splice(i, 1);
    }
  }

  function updateVehicles(dt) {
    for (let i = game.vehicles.length - 1; i >= 0; i--) {
      const v = game.vehicles[i];
      if (v.destroyed) { game.vehicles.splice(i, 1); continue; }

      if (v.isPolice) {
        const d = Math.hypot(godzilla.x - v.x, godzilla.y - v.y);
        if (d < UNITS.policeRange) {
          const a = Math.atan2(godzilla.y - v.y, godzilla.x - v.x);
          v.vx = Math.cos(a) * UNITS.policeSpeed;
          v.vy = Math.sin(a) * UNITS.policeSpeed;
          v.angle = a;
          v.cooldown -= dt;
          if (v.cooldown <= 0) {
            v.cooldown = rand(1.1, 2.2);
            game.projectiles.push({
              x: v.x, y: v.y, angle: a,
              vx: Math.cos(a) * 520, vy: Math.sin(a) * 520,
              dmg: UNITS.policeDamage, enemy: true, life: 2, kind: 'bullet',
            });
            game.sound.shot();
            game.events.shot();
          }
        }
      }

      v.x += v.vx * dt;
      v.y += v.vy * dt;
      v.sirenPhase += dt * 3;

      const out = v.x < -160 || v.x > WORLD.W + 160 || v.y < -160 || v.y > WORLD.H + 160;
      if (out && !v.isPolice) { game.vehicles.splice(i, 1); continue; }
      if (out && v.isPolice) {
        // policja zawraca na mapę
        const a = Math.atan2(godzilla.y - v.y, godzilla.x - v.x);
        v.x = clamp(v.x, -60, WORLD.W + 60);
        v.y = clamp(v.y, -60, WORLD.H + 60);
        v.vx = Math.cos(a) * UNITS.policeSpeed;
        v.vy = Math.sin(a) * UNITS.policeSpeed;
      }
    }

    // uzupełnianie ruchu ulicznego
    game.spawnTimer -= dt;
    const civilian = game.vehicles.filter((v) => !v.isPolice).length;
    if (game.spawnTimer <= 0 && civilian < 26) {
      game.spawnTimer = rand(1.4, 3.2);
      spawnVehicle(Math.random() < 0.18);
    }
  }

  function updateHelicopters(dt) {
    game.heliTimer -= dt;
    const maxHelis = 4 + Math.min(8, state.mapNumber);
    if (game.heliTimer <= 0 && game.helicopters.length < maxHelis) {
      game.heliTimer = rand(6, 12);
      spawnHelicopter();
    }

    for (let i = game.helicopters.length - 1; i >= 0; i--) {
      const h = game.helicopters[i];
      if (h.destroyed) { game.helicopters.splice(i, 1); continue; }

      const dx = godzilla.x - h.x;
      const dy = godzilla.y - h.y;
      const d = Math.hypot(dx, dy) || 1;
      const orbit = 300;
      const target = Math.atan2(dy, dx) + h.orbitDir * 0.5 / (d / orbit + 0.4);
      const tx = godzilla.x - Math.cos(target) * orbit;
      const ty = godzilla.y - Math.sin(target) * orbit;

      h.vx += ((tx - h.x) * 1.6 - h.vx) * Math.min(1, dt * 2);
      h.vy += ((ty - h.y) * 1.6 - h.vy) * Math.min(1, dt * 2);
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.angle = Math.atan2(h.vy, h.vx);
      h.rotor += dt * 26;

      if (d < 720) {
        h.cooldown -= dt;
        if (h.cooldown <= 0) {
          h.cooldown = rand(1.3, 2.6);
          const a = Math.atan2(dy, dx);
          game.projectiles.push({
            x: h.x, y: h.y, angle: a,
            vx: Math.cos(a) * 460, vy: Math.sin(a) * 460,
            dmg: UNITS.heliDamage, enemy: true, life: 2.4, kind: 'bullet',
          });
          game.sound.shot();
          game.events.shot();
        }
      }
    }
  }

  function updateProjectiles(dt) {
    for (let i = game.projectiles.length - 1; i >= 0; i--) {
      const p = game.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;

      if (Math.hypot(p.x - godzilla.x, p.y - godzilla.y) < godzilla.radius + 6) {
        applyGodzillaDamage(p.dmg);
        game.projectiles.splice(i, 1);
        continue;
      }
      if (p.life <= 0) game.projectiles.splice(i, 1);
    }
  }

  function updatePowerups(dt) {
    for (let i = game.powerups.length - 1; i >= 0; i--) {
      const p = game.powerups[i];
      p.pulse += dt * 4;
      p.life -= dt;

      // magnes: power-up przyciąga się do tytana z bliska
      const d = Math.hypot(godzilla.x - p.x, godzilla.y - p.y);
      if (d < 150) {
        const a = Math.atan2(godzilla.y - p.y, godzilla.x - p.x);
        p.x += Math.cos(a) * 220 * dt;
        p.y += Math.sin(a) * 220 * dt;
      }

      if (d < godzilla.radius + 22) {
        applyPowerup(p.type);
        game.powerups.splice(i, 1);
        continue;
      }
      if (p.life <= 0) game.powerups.splice(i, 1);
    }
  }

  function applyPowerup(type) {
    if (type === 'shield') {
      godzilla.shield = godzilla.maxShield;
      addPopup(godzilla.x, godzilla.y - 40, 'TARCZA AKTYWNA!', '#38bdf8');
    } else if (type === 'heal') {
      godzilla.hp = Math.min(godzilla.maxHp, godzilla.hp + 35);
      addPopup(godzilla.x, godzilla.y - 40, '+35 HP', '#4ade80');
    } else {
      godzilla.energy = godzilla.maxEnergy;
      addPopup(godzilla.x, godzilla.y - 40, 'MEGA ZNISZCZENIE!', '#f59e0b');
      triggerShockwave(true);
    }
    game.sound.pickup();
    game.events.pickup(type);
  }

  // --- sterowanie cyklem gry ---

  function resetWorld() {
    state.score = 0;
    state.combo = 1;
    state.comboTimer = 0;
    state.wave = 1;
    state.mapNumber = 1;
    state.buildingsDestroyed = 0;
    state.unitsDestroyed = 0;
    state.buildingsSincePowerup = 0;
    state.nextBuildingPowerupThreshold = randomBuildingThreshold();
    state.unitsSincePowerup = 0;
    state.nextUnitPowerupThreshold = randomUnitThreshold();
    state.mapTransitionPending = false;
    state.mapBannerTimer = 0;
    state.shake = 0;

    godzilla.x = WORLD.W * 0.5;
    godzilla.y = WORLD.H * 0.5;
    godzilla.angle = 0;
    godzilla.vx = 0;
    godzilla.vy = 0;
    godzilla.hp = godzilla.maxHp;
    godzilla.energy = godzilla.maxEnergy;
    godzilla.shield = 0;
    godzilla.firing = false;
    godzilla.shockwaveCooldown = 0;
    godzilla.shockwaves = [];
    godzilla.invuln = 0;

    generateCity();
    state.camera.x = godzilla.x;
    state.camera.y = godzilla.y;
  }

  function start() {
    resetWorld();
    state.running = true;
    state.paused = false;
  }

  function endGame() {
    if (!state.running) return;
    state.running = false;
    game.sound.setLaser(false);
    saveBest();
    game.events.gameOver();
  }

  function togglePause() {
    if (!state.running) return;
    state.paused = !state.paused;
    if (state.paused) game.sound.setLaser(false);
  }

  function saveBest() {
    try {
      const best = Number(localStorage.getItem(SAVE_KEY) || 0);
      if (state.score > best) {
        localStorage.setItem(SAVE_KEY, String(Math.floor(state.score)));
        state.newRecord = true;
      } else {
        state.newRecord = false;
      }
      state.best = Math.max(best, Math.floor(state.score));
    } catch {
      state.newRecord = false;
      state.best = Math.floor(state.score);
    }
  }

  function readBest() {
    try { return Number(localStorage.getItem(SAVE_KEY) || 0); } catch { return 0; }
  }

  // --- widok dla renderera ---

  game.aim = { x: 0, y: 0 };
  game.screenW = 1280;
  game.screenH = 720;
  game.laserHit = null;
  game.update = update;
  game.start = start;
  game.togglePause = togglePause;
  game.triggerShockwave = triggerShockwave;
  game.resetWorld = resetWorld;
  game.readBest = readBest;

  return game;
}
