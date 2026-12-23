// Podstawowe funkcje matematyczne i losowość używane w całym projekcie.

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export const lerp = (a, b, t) => a + (b - a) * t;

export const rand = (a, b) => a + Math.random() * (b - a);

export const randInt = (a, b) => Math.floor(rand(a, b + 1));

export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

/** Normalizuje kąt do zakresu (-PI, PI]. */
export function normAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a <= -Math.PI) a += Math.PI * 2;
  return a;
}

export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

/** Nakładanie się koła z prostokątem — używane przy kolizjach. */
export function circleRect(cx, cy, r, rx, ry, rw, rh) {
  const nx = clamp(cx, rx, rx + rw);
  const ny = clamp(cy, ry, ry + rh);
  return (cx - nx) ** 2 + (cy - ny) ** 2 <= r * r;
}

export const pointInRect = (px, py, rx, ry, rw, rh) =>
  px >= rx && px <= rx + rw && py >= ry && py <= ry + rh;
