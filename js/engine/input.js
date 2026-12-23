// ----------------------------------------------------------------------------
//  Wejście: klawiatura + mysz (desktop) oraz wirtualne drążki i przyciski (dotyk)
//  Moduł wystawia jeden obiekt `input`, z którego czyta reszta gry.
// ----------------------------------------------------------------------------

import { clamp } from './mathUtils.js';

export const input = {
  keys: Object.create(null),
  pointer: { x: 0, y: 0, down: false },   // pozycja na ekranie (px CSS)
  move: { x: 0, y: 0 },                  // wektor ruchu z drążka (dotyk)
  isTouch: false,

  /** Czy gracz chce się ruszać w danym kierunku (klawiatura albo drążek). */
  axis() {
    let x = 0, y = 0;
    const k = this.keys;
    if (k['KeyA'] || k['ArrowLeft']) x -= 1;
    if (k['KeyD'] || k['ArrowRight']) x += 1;
    if (k['KeyW'] || k['ArrowUp']) y -= 1;
    if (k['KeyS'] || k['ArrowDown']) y += 1;
    x += this.move.x;
    y += this.move.y;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y };
  },

  /** Czy aktywne jest celowanie/strzał (LPM albo przycisk LASER). */
  get firing() {
    return this.pointer.down;
  },
};

/** Podpina zdarzenia klawiatury i myszy do elementów DOM. */
export function bindKeyboard(target, {
  onPause, onWave, onToggleSound,
} = {}) {
  const swallow = new Set([
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space',
  ]);

  window.addEventListener('keydown', (e) => {
    if (swallow.has(e.code)) e.preventDefault();
    if (e.repeat) { input.keys[e.code] = true; return; }

    if (e.code === 'KeyP' && onPause) onPause();
    if (e.code === 'KeyM' && onToggleSound) onToggleSound();
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyX') {
      if (onWave) onWave();
    }
    input.keys[e.code] = true;
  });

  window.addEventListener('keyup', (e) => { input.keys[e.code] = false; });
  window.addEventListener('blur', () => {
    for (const k in input.keys) input.keys[k] = false;
    input.pointer.down = false;
  });

  if (!target) return;
  target.addEventListener('mousemove', (e) => {
    const r = target.getBoundingClientRect();
    input.pointer.x = e.clientX - r.left;
    input.pointer.y = e.clientY - r.top;
  });
  target.addEventListener('mousedown', (e) => {
    if (e.button === 0) input.pointer.down = true;
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) input.pointer.down = false;
  });
  target.addEventListener('contextmenu', (e) => e.preventDefault());
}

// ----------------------------------------------------------------------------
//  Sterowanie dotykowe: lewy drążek = ruch, prawy obszar = celowanie i laser.
//  Przyciski w HUD (FALA, PAUZA) wołają akcje przekazane z main.js.
// ----------------------------------------------------------------------------

const STICK_RADIUS = 52;

export function bindTouch(root, { onWave, onPause, onFullscreen } = {}) {
  const stick = root.querySelector('#stick-left');
  const knob = root.querySelector('#stick-knob');
  const fireZone = root.querySelector('#touch-fire');

  // Warstwa dotykowa może nie istnieć (desktop) — wtedy nic nie podpinamy.
  if (!stick || !knob || !fireZone) return;
  const cx = () => stick.getBoundingClientRect().left + stick.clientWidth / 2;
  const cy = () => stick.getBoundingClientRect().top + stick.clientHeight / 2;

  let stickId = null;
  let fireId = null;

  const updateStick = (t) => {
    const dx = t.clientX - cx();
    const dy = t.clientY - cy();
    const len = Math.hypot(dx, dy) || 1;
    const cl = clamp(len, 0, STICK_RADIUS);
    const ux = (dx / len) * cl / STICK_RADIUS;
    const uy = (dy / len) * cl / STICK_RADIUS;
    input.move.x = ux;
    input.move.y = uy;
    knob.style.transform = `translate(${ux * STICK_RADIUS}px, ${uy * STICK_RADIUS}px)`;
  };

  const resetStick = () => {
    input.move.x = 0;
    input.move.y = 0;
    knob.style.transform = 'translate(0px, 0px)';
    stickId = null;
  };

  const aimAt = (t) => {
    const r = root.getBoundingClientRect();
    input.pointer.x = t.clientX - r.left;
    input.pointer.y = t.clientY - r.top;
  };

  stick.addEventListener('touchstart', (e) => {
    const t = e.changedTouches[0];
    stickId = t.identifier;
    input.isTouch = true;
    updateStick(t);
    e.preventDefault();
  }, { passive: false });

  stick.addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === stickId) { updateStick(t); e.preventDefault(); }
    }
  }, { passive: false });

  const endStick = (e) => {
    for (const t of e.changedTouches) if (t.identifier === stickId) resetStick();
  };
  stick.addEventListener('touchend', endStick);
  stick.addEventListener('touchcancel', endStick);

  fireZone.addEventListener('touchstart', (e) => {
    const t = e.changedTouches[0];
    fireId = t.identifier;
    input.isTouch = true;
    aimAt(t);
    input.pointer.down = true;
    e.preventDefault();
  }, { passive: false });

  fireZone.addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === fireId) { aimAt(t); e.preventDefault(); }
    }
  }, { passive: false });

  const endFire = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === fireId) { input.pointer.down = false; fireId = null; }
    }
  };
  fireZone.addEventListener('touchend', endFire);
  fireZone.addEventListener('touchcancel', endFire);
  window.addEventListener('touchend', () => {
    // bezpiecznik: gdy palec zniknie poza strefami
    if (fireId !== null) { input.pointer.down = false; fireId = null; }
  });

  const flash = (el) => {
    el.classList.add('active');
    setTimeout(() => el.classList.remove('active'), 130);
  };

  const wire = (selector, handler) => {
    const btn = root.querySelector(selector);
    if (!btn || !handler) return;
    btn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      flash(btn);
      handler();
    }, { passive: false });
  };

  wire('#btn-wave', onWave);
  wire('#btn-pause', onPause);
  wire('#btn-fullscreen', onFullscreen);
}
