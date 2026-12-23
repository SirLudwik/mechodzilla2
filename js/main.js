// ----------------------------------------------------------------------------
//  Punkt wejścia: spina stan gry, renderer, wejście i interfejs HUD.
// ----------------------------------------------------------------------------

import { createGame } from './game.js';
import { createRenderer, PALETTES } from './render.js';
import { input, bindKeyboard, bindTouch } from './engine/input.js';
import {
  isTouchDevice, enableTouchUI, requestLandscape, toggleFullscreen,
} from './touch.js';
import { warmUp } from './engine/sprites.js';

const canvas = document.getElementById('game');
const game = createGame();
const renderer = createRenderer(canvas);

const PALETTE_ORDER = ['green', 'blue', 'violet', 'red'];

// --- elementy HUD ---
const $ = (id) => document.getElementById(id);

const el = {
  hpFill: document.getElementById('hp-fill'),
  energyFill: document.getElementById('energy-fill'),
  waveCdFill: document.getElementById('wave-cd-fill'),
  waveCdText: document.getElementById('wave-cd-text'),
  shieldRow: document.getElementById('shield-row'),
  shieldFill: document.getElementById('shield-fill'),
  score: document.getElementById('score-val'),
  combo: document.getElementById('combo-val'),
  map: document.getElementById('map-val'),
  wave: document.getElementById('wave-val'),
  banner: document.getElementById('map-banner'),
  audioBtn: document.getElementById('audio-btn'),
  overlay: document.getElementById('overlay'),
  startCard: document.getElementById('start-card'),
  gameoverCard: document.getElementById('gameover-card'),
  finalScore: document.getElementById('final-score'),
  finalMaps: document.getElementById('final-maps'),
  finalBuildings: document.getElementById('final-buildings'),
  finalUnits: document.getElementById('final-units'),
  finalBest: document.getElementById('final-best'),
  startBtn: document.getElementById('start-btn'),
  restartBtn: document.getElementById('restart-btn'),
  bestLine: document.getElementById('best-line'),
  fps: document.getElementById('fps-val'),
};

// --- rozmiar i skala ---
function applyViewport() {
  renderer.resize();
  game.screenW = renderer.W;
  game.screenH = renderer.H;

  if (!input.isTouch) {
    game.state.zoom = 1;
  } else {
    const portrait = renderer.H > renderer.W;
    game.state.zoom = portrait ? 0.78 : 0.72;
    document.body.classList.toggle('portrait', portrait);
  }
  // środek ekranu jako domyślny cel, dopóki gracz nie dotknie
  if (!game.aim.x) {
    game.aim.x = renderer.W * 0.5;
    game.aim.y = renderer.H * 0.5;
  }
}

// --- sterowanie ---
bindKeyboard(canvas, {
  onPause: () => game.togglePause(),
  onWave: () => game.triggerShockwave(false),
  onToggleSound: () => toggleSound(),
});

const touch = isTouchDevice();
input.isTouch = touch;
game.state.touch = touch;
if (touch) enableTouchUI();

bindTouch(document.body, {
  onWave: () => game.triggerShockwave(false),
  onPause: () => game.togglePause(),
  onFullscreen: () => toggleFullscreen(),
});

function toggleSound() {
  const on = game.sound.toggle();
  el.audioBtn.textContent = on ? '🔊 Dźwięk: WŁ' : '🔇 Dźwięk: WYŁ';
}
el.audioBtn.addEventListener('click', toggleSound);

// --- zdarzenia z gry do HUD ---
game.events.nextMap = (mapNumber, bonus) => {
  game.palette = PALETTES[PALETTE_ORDER[(mapNumber - 1) % 4]];
  warmUp(mapNumber, game.palette);
  showBanner(`MIASTO ZNISZCZONE! NOWA MAPA #${mapNumber} (+${bonus} PKT)`);
};
game.events.mapCleared = () => {
  game.palette = PALETTES[PALETTE_ORDER[(game.state.mapNumber) % 4]];
};

function showBanner(text) {
  el.banner.textContent = text;
  el.banner.classList.add('show');
  game.state.mapBannerTimer = 2.6;
}

// --- start i koniec ---
function startGame() {
  game.palette = PALETTES.green;
  warmUp(1, game.palette);
  game.start();
  el.startCard.classList.add('hidden');
  el.gameoverCard.classList.add('hidden');
  el.overlay.classList.add('hidden');
  game.sound.ensure();
  if (touch) {
    requestLandscape();
    if (!document.fullscreenElement) toggleFullscreen();
  }
}

function endGame() {
  const s = game.state;
  el.finalScore.textContent = Math.floor(s.score).toLocaleString('pl-PL');
  el.finalMaps.textContent = s.mapNumber;
  el.finalBuildings.textContent = s.buildingsDestroyed;
  el.finalUnits.textContent = s.unitsDestroyed;
  el.finalBest.textContent = s.best.toLocaleString('pl-PL');
  el.finalBest.parentElement.classList.toggle('record', !!s.newRecord);
  el.startCard.classList.add('hidden');
  el.gameoverCard.classList.remove('hidden');
  el.overlay.classList.remove('hidden');
}
game.events.gameOver = endGame;

el.startBtn.addEventListener('click', startGame);
el.restartBtn.addEventListener('click', startGame);

// --- HUD ---
function updateHud() {
  const s = game.state;
  const g = game.godzilla;

  el.hpFill.style.width = `${(g.hp / g.maxHp) * 100}%`;
  el.energyFill.style.width = `${(g.energy / g.maxEnergy) * 100}%`;

  const cdFrac = 1 - g.shockwaveCooldown / g.shockwaveMaxCooldown;
  el.waveCdFill.style.width = `${cdFrac * 100}%`;
  el.waveCdText.textContent = g.shockwaveCooldown > 0.05
    ? `${g.shockwaveCooldown.toFixed(1)}s` : 'GOTOWA';

  if (g.shield > 0) {
    el.shieldRow.style.display = 'flex';
    el.shieldFill.style.width = `${(g.shield / g.maxShield) * 100}%`;
  } else {
    el.shieldRow.style.display = 'none';
  }

  el.score.textContent = Math.floor(s.score).toLocaleString('pl-PL');
  el.combo.textContent = `x${s.combo.toFixed(2).replace(/\.00$/, '')}`;
  el.map.textContent = s.mapNumber;
  el.wave.textContent = s.wave;

  if (s.mapBannerTimer <= 0 && el.banner.classList.contains('show')) {
    el.banner.classList.remove('show');
  }

  const paused = s.paused;
  el.overlay.classList.toggle('paused', paused && s.running);
  if (paused && s.running && el.startCard.classList.contains('hidden')) {
    el.overlay.classList.remove('hidden');
    document.getElementById('pause-card').classList.remove('hidden');
  } else {
    const pc = document.getElementById('pause-card');
    if (pc && !s.paused) {
      pc.classList.add('hidden');
      if (s.running) el.overlay.classList.add('hidden');
    }
  }
}

// --- pętla ---
let last = performance.now();
let fpsAcc = 0, fpsCount = 0, fpsTimer = 0;

function loop(now) {
  let dt = (now - last) / 1000;
  last = now;
  // klatka po powrocie z tła nie może teleportować świata
  dt = Math.min(dt, 0.05);

  game.aim.x = input.pointer.x;
  game.aim.y = input.pointer.y;

  game.update(dt);
  renderer.draw(game);
  updateHud();

  fpsAcc += dt; fpsCount++; fpsTimer += dt;
  if (fpsTimer > 0.5) {
    el.fps.textContent = Math.round(fpsCount / fpsAcc);
    fpsAcc = 0; fpsCount = 0; fpsTimer = 0;
  }

  requestAnimationFrame(loop);
}

// --- start aplikacji ---
applyViewport();
window.addEventListener('resize', applyViewport);

game.palette = PALETTES.green;
warmUp(1, game.palette);

// Świat generujemy już teraz, żeby scena była widoczna pod menu startowym.
// Bez tego pod kartą startową widać było tylko pustą planszę.
game.resetWorld();

const best = game.readBest();
if (best > 0) {
  el.bestLine.textContent = `Najlepszy wynik: ${best.toLocaleString('pl-PL')}`;
  el.bestLine.hidden = false;
}

// pauza gdy karta traci widoczność
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.state.running && !game.state.paused) game.togglePause();
});

// --------------------------------------------------------------------------
//  Rejestracja service workera — gra działa offline i da się ją zainstalować
//  na ekranie głównym. Wymaga HTTPS albo localhost, dlatego błędy są ciche:
//  przy otwarciu z file:// rejestracja po prostu się nie uda i gra i tak działa.
// --------------------------------------------------------------------------
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(new URL('sw.js', document.baseURI), { scope: './' })
      .catch((err) => console.warn('Service worker nie wystartował:', err.message));
  });
}

requestAnimationFrame(loop);
