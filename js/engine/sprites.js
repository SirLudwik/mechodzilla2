// ----------------------------------------------------------------------------
//  Proceduralne sprite'y i tła.
//  Nic nie jest pobierane z sieci: każda grafika powstaje raz, na starcie,
//  na pomocniczym <canvas>, i jest rysowana jako obraz.
// ----------------------------------------------------------------------------

const cache = new Map();

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  return { canvas: c, ctx };
}

/** Zapamiętuje sprite, żeby ten sam obiekt nie był rysowany dwa razy. */
function memo(key, build) {
  if (!cache.has(key)) cache.set(key, build());
  return cache.get(key);
}

// --- TYTAN ------------------------------------------------------------------

/** Kadr animacji tytana — kolczasty grzbiet, łuski, nogi, ogon. */
function buildTitan(frame, frames, palette) {
  const S = 132;
  const { canvas, ctx } = makeCanvas(S, S);
  const cx = S / 2, cy = S / 2;
  const phase = (frame / frames) * Math.PI * 2;
  const bob = Math.sin(phase) * 3;

  // cień pod postacią
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 34, 34, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy + bob);

  const legSwing = Math.sin(phase) * 7;
  for (const side of [-1, 1]) {
    const off = side * legSwing;
    ctx.fillStyle = palette.dark;
    ctx.beginPath();
    ctx.roundRect(-30 + side * 22, 8 + off, 20, 30, 7);
    ctx.fill();
    ctx.fillStyle = palette.claw;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(-27 + side * 22 + i * 7, 38 + off, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ogon
  ctx.strokeStyle = palette.dark;
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, 14);
  ctx.quadraticCurveTo(-34, 30 + Math.sin(phase) * 5, -56, 22 + Math.sin(phase) * 9);
  ctx.stroke();

  // tułów
  const grad = ctx.createLinearGradient(0, -40, 0, 40);
  grad.addColorStop(0, palette.light);
  grad.addColorStop(1, palette.dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 2, 30, 36, 0, 0, Math.PI * 2);
  ctx.fill();

  // brzuszne pasy
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(-18, i * 11 + 4);
    ctx.lineTo(18, i * 11 + 4);
    ctx.stroke();
  }

  // grzbietowe kolce
  ctx.fillStyle = palette.spike;
  for (let i = 0; i < 7; i++) {
    const y = -30 + i * 11;
    const hgt = 16 - Math.abs(i - 3) * 2.4;
    ctx.beginPath();
    ctx.moveTo(-19, y);
    ctx.lineTo(-31, y - hgt * 0.55);
    ctx.lineTo(-19, y - hgt * 0.15);
    ctx.closePath();
    ctx.fill();
  }

  // głowa
  ctx.fillStyle = palette.light;
  ctx.beginPath();
  ctx.ellipse(10, -30, 20, 15, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // pysk
  ctx.fillStyle = palette.dark;
  ctx.beginPath();
  ctx.ellipse(27, -32, 11, 8, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // oczy
  for (const side of [0, 1]) {
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.ellipse(14 + side * 9, -38 + side * 3, 4.2, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1008';
    ctx.beginPath();
    ctx.ellipse(15.5 + side * 9, -37.4 + side * 3, 1.7, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // zęby
  ctx.fillStyle = '#f8f5ea';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(22 + i * 4.4, -27);
    ctx.lineTo(23.6 + i * 4.4, -21);
    ctx.lineTo(25.2 + i * 4.4, -27);
    ctx.closePath();
    ctx.fill();
  }

  // ramiona
  ctx.fillStyle = palette.mid;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(6 + side * 20, -6 + side * 3, 8, 13, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  return canvas;
}

export function titanFrames(palette) {
  const frames = 6;
  return memo(`titan:${palette.key}`, () =>
    Array.from({ length: frames }, (_, i) => buildTitan(i, frames, palette)));
}

// --- POJAZDY ----------------------------------------------------------------

/** Samochód cywilny lub radiowóz, rysowany z góry, skierowany w prawo. */
function buildVehicle(kind, color) {
  const W = 46, H = 26;
  const { canvas, ctx } = makeCanvas(W, H);
  const isPolice = kind === 'police';
  const body = isPolice ? '#1d4ed8' : color;

  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(W / 2, H / 2 + 2, W * 0.42, H * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();

  // opony
  ctx.fillStyle = '#111827';
  for (const x of [10, W - 12]) {
    ctx.beginPath();
    ctx.roundRect(x, 1, 8, 7, 2);
    ctx.roundRect(x, H - 8, 8, 7, 2);
    ctx.fill();
  }

  // nadwozie
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.roundRect(2, 4, W - 4, H - 8, 6);
  ctx.fill();

  // szyby
  ctx.fillStyle = 'rgba(180, 230, 255, 0.85)';
  ctx.beginPath();
  ctx.roundRect(W * 0.45, 7, 11, H - 14, 3);
  ctx.roundRect(W * 0.2, 7, 9, H - 14, 3);
  ctx.fill();

  if (isPolice) {
    // pas biały + belka świetlna
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(W * 0.28, 4, 9, H - 8, 3);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.roundRect(W * 0.6, 8, 7, 4, 2);
    ctx.roundRect(W * 0.6, H - 12, 7, 4, 2);
    ctx.fill();
    ctx.fillStyle = '#3b82f6';
    ctx.beginPath();
    ctx.roundRect(W * 0.6, 4, 7, 4, 2);
    ctx.roundRect(W * 0.6, H - 8, 7, 4, 2);
    ctx.fill();
  } else {
    // reflektory
    ctx.fillStyle = '#fff7cc';
    ctx.beginPath();
    ctx.roundRect(W - 6, 7, 4, 5, 2);
    ctx.roundRect(W - 6, H - 12, 4, 5, 2);
    ctx.fill();
  }

  return canvas;
}

export function vehicleSprite(kind, color) {
  return memo(`veh:${kind}:${color}`, () => buildVehicle(kind, color));
}

// --- HELIKOPTER -------------------------------------------------------------

export function heliSprite() {
  return memo('heli', () => {
    const S = 76;
    const { canvas, ctx } = makeCanvas(S, S);
    const c = S / 2;

    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(c, c + 4, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // belka ogonowa
    ctx.fillStyle = '#374151';
    ctx.beginPath();
    ctx.roundRect(c - 30, c - 4, 26, 8, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(c - 30, c - 13);
    ctx.lineTo(c - 30, c + 13);
    ctx.lineTo(c - 20, c);
    ctx.closePath();
    ctx.fill();

    // kadłub
    ctx.fillStyle = '#4b5563';
    ctx.beginPath();
    ctx.ellipse(c + 4, c, 17, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(170, 225, 255, 0.9)';
    ctx.beginPath();
    ctx.ellipse(c + 10, c, 8, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // płozy
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(c - 10, c + 12); ctx.lineTo(c + 16, c + 12);
    ctx.moveTo(c - 10, c - 12); ctx.lineTo(c + 16, c - 12);
    ctx.stroke();

    // wirnik ogonowy
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c - 33, c - 10);
    ctx.lineTo(c - 33, c + 10);
    ctx.stroke();

    return canvas;
  });
}

/** Wirnik główny rysowany jako osobna klatka — obracany w kodzie gry. */
export function rotorSprite() {
  return memo('rotor', () => {
    const S = 76;
    const { canvas, ctx } = makeCanvas(S, S);
    const c = S / 2;
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.75)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate(i * Math.PI * 0.5);
      ctx.beginPath();
      ctx.moveTo(-32, 0);
      ctx.lineTo(32, 0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(c, c, 4, 0, Math.PI * 2);
    ctx.fill();
    return canvas;
  });
}

// --- POWER-UPY --------------------------------------------------------------

const POWERUP_STYLE = {
  shield: { a: '#38bdf8', b: '#818cf8', glyph: 'S' },
  heal: { a: '#4ade80', b: '#bbf7d0', glyph: '+' },
  mega: { a: '#f59e0b', b: '#fde68a', glyph: 'M' },
};

export function powerupSprite(type) {
  return memo(`pw:${type}`, () => {
    const S = 42;
    const { canvas, ctx } = makeCanvas(S, S);
    const c = S / 2;
    const st = POWERUP_STYLE[type] || POWERUP_STYLE.heal;

    const glow = ctx.createRadialGradient(c, c, 2, c, c, S / 2);
    glow.addColorStop(0, st.b);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, S, S);

    ctx.fillStyle = st.a;
    ctx.beginPath();
    ctx.roundRect(6, 6, S - 12, S - 12, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = 'rgba(9,13,22,0.85)';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(st.glyph, c, c + 1);

    return canvas;
  });
}

export const POWERUP_COLORS = {
  shield: '#38bdf8',
  heal: '#4ade80',
  mega: '#f59e0b',
};

// --- TŁO MIASTA -------------------------------------------------------------

const SKY = {
  1: ['#0b1220', '#16233a', '#1e3350'],
  2: ['#140f24', '#231a3a', '#332452'],
  3: ['#0a1a1c', '#123033', '#17454a'],
  4: ['#1c1512', '#2e211a', '#402d22'],
};

/** Statyczne, powtarzalne tło terenu: asfalt, kwartały, drobny szum. */
export function groundTile(mapNumber) {
  return memo(`ground:${mapNumber}`, () => {
    const S = 512;
    const { canvas, ctx } = makeCanvas(S, S);
    const pal = SKY[((mapNumber - 1) % 4) + 1];

    ctx.fillStyle = '#101826';
    ctx.fillRect(0, 0, S, S);

    // kwartały
    ctx.fillStyle = pal[1];
    for (let x = 0; x < S; x += 128) {
      for (let y = 0; y < S; y += 128) {
        ctx.fillRect(x + 8, y + 8, 112, 112);
      }
    }

    // ulice
    ctx.fillStyle = '#0c1420';
    for (let i = 0; i < S; i += 128) {
      ctx.fillRect(i, 0, 16, S);
      ctx.fillRect(0, i, S, 16);
    }

    // pasy jezdni
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.12)';
    ctx.lineWidth = 2;
    ctx.setLineDash([16, 20]);
    for (let i = 0; i < S; i += 128) {
      ctx.beginPath(); ctx.moveTo(i + 8, 0); ctx.lineTo(i + 8, S); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i + 8); ctx.lineTo(S, i + 8); ctx.stroke();
    }
    ctx.setLineDash([]);

    // ziarno
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.035})`;
      ctx.fillRect(Math.random() * S, Math.random() * S, 2, 2);
    }

    return canvas;
  });
}

/** Woda: rysowana raz i powtarzana, z lekkim falowaniem w kodzie gry. */
export function waterTile(mapNumber) {
  return memo(`water:${mapNumber}`, () => {
    const S = 256;
    const { canvas, ctx } = makeCanvas(S, S);
    const g = ctx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0, '#0b2a45');
    g.addColorStop(1, '#123c5e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);

    ctx.strokeStyle = 'rgba(125, 211, 252, 0.14)';
    ctx.lineWidth = 2;
    for (let y = 12; y < S; y += 26) {
      ctx.beginPath();
      for (let x = 0; x <= S; x += 16) {
        const yy = y + Math.sin((x / S) * Math.PI * 4 + y) * 4;
        x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    return canvas;
  });
}

// --- OBRAŻENIA BUDYNKÓW -----------------------------------------------------

/**
 * Maska zniszczeń nakładana na budynek w miarę spadku HP.
 * Rysowana jako czarne wgłębienia i pęknięcia.
 */
export function damageOverlay(seed) {
  return memo(`dmg:${Math.floor(seed)}`, () => {
    const S = 128;
    const { canvas, ctx } = makeCanvas(S, S);
    ctx.fillStyle = 'rgba(8, 6, 4, 0.85)';
    for (let i = 0; i < 12; i++) {
      const x = Math.random() * S;
      const y = Math.random() * S;
      const r = 6 + Math.random() * 22;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 5) {
        const rr = r * (0.5 + Math.random() * 0.7);
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      let x = Math.random() * S, y = Math.random() * S;
      ctx.moveTo(x, y);
      for (let s = 0; s < 4; s++) {
        x += (Math.random() - 0.5) * 60;
        y += (Math.random() - 0.5) * 60;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    return canvas;
  });
}

/** Wygeneruj wszystkie sprite'y dla danej palety i numeru mapy. */
export function warmUp(mapNumber, palette) {
  titanFrames(palette);
  heliSprite();
  rotorSprite();
  groundTile(mapNumber);
  waterTile(mapNumber);
  for (const t of ['shield', 'heal', 'mega']) powerupSprite(t);
  for (const c of ['#e63946', '#f4a261', '#e9c46a', '#a8dadc', '#f1faee', '#9b5de5']) {
    vehicleSprite('civil', c);
  }
  vehicleSprite('police', '#1d4ed8');
}
