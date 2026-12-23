// ----------------------------------------------------------------------------
//  Render: kamera, tło, woda, budynki, jednostki, efekty, minimapa.
// ----------------------------------------------------------------------------

import { WORLD } from './config.js';
import {
  titanFrames, vehicleSprite, heliSprite, rotorSprite,
  powerupSprite, groundTile, waterTile, damageOverlay,
} from './engine/sprites.js';

export const PALETTES = {
  green: { key: 'green', light: '#4d7c4a', mid: '#3a5f3a', dark: '#22381f', spike: '#c9d67a', claw: '#e8e2c8' },
  blue: { key: 'blue', light: '#3f6b8f', mid: '#2f5470', dark: '#1c3446', spike: '#9fd4ea', claw: '#dfe9f2' },
  red: { key: 'red', light: '#8f4a3f', mid: '#703a2f', dark: '#46221c', spike: '#eaa19f', claw: '#f2e2df' },
  violet: { key: 'violet', light: '#6b4a8f', mid: '#543a70', dark: '#342146', spike: '#d4a1ea', claw: '#ece2f2' },
};

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let W = 1280, H = 720, dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.max(1, Math.floor(W * dpr));
    canvas.height = Math.max(1, Math.floor(H * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw(game) {
    const { state, godzilla, rivers, bridges, buildings, vehicles, helicopters,
      projectiles, particles, popups, powerups } = game;

    const shake = state.shake;
    const sx = shake > 0 ? (Math.random() - 0.5) * shake : 0;
    const sy = shake > 0 ? (Math.random() - 0.5) * shake : 0;

    // skala — na telefonie świat jest nieco oddalony, żeby więcej było widać
    const zoom = game.zoom;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#070b14');
    sky.addColorStop(1, '#0d1526');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    const camX = (state.camera.x - godzilla.x) * 0.06;
    const camY = (state.camera.y - godzilla.y) * 0.06;
    ctx.translate(W / 2 + sx + camX, H / 2 + sy + camY);
    ctx.scale(zoom, zoom);
    ctx.translate(-state.camera.x, -state.camera.y);

    const view = {
      x: state.camera.x - W / (2 * zoom) - 120,
      y: state.camera.y - H / (2 * zoom) - 120,
      w: W / zoom + 240,
      h: H / zoom + 240,
    };

    drawGround(ctx, view, state.mapNumber);
    drawWater(ctx, rivers, state.mapNumber);
    drawBridges(ctx, bridges, view);
    drawBuildings(ctx, buildings, view);
    drawPowerups(ctx, powerups);
    drawVehicles(ctx, vehicles, view);
    drawHelicopters(ctx, helicopters);
    drawProjectiles(ctx, projectiles);
    drawTitan(ctx, godzilla, game);
    drawShockwaves(ctx, godzilla.shockwaves);
    drawParticles(ctx, particles);
    drawPopups(ctx, popups);

    ctx.restore();

    drawMinimap(ctx, game, W, H);
  }

  // --- tło i woda ---

  function drawGround(c, view, mapNumber) {
    const tile = groundTile(mapNumber);
    const pat = c.createPattern(tile, 'repeat');
    c.fillStyle = pat;
    c.fillRect(view.x, view.y, view.w, view.h);

    // delikatna winieta na krawędziach świata
    c.strokeStyle = 'rgba(255,255,255,0.06)';
    c.lineWidth = 6;
    c.strokeRect(0, 0, WORLD.W, WORLD.H);
  }

  function drawWater(c, rivers, mapNumber) {
    if (rivers.length < 2) return;
    const tile = waterTile(mapNumber);
    const pat = c.createPattern(tile, 'repeat');
    for (const r of rivers) {
      c.save();
      c.fillStyle = pat;
      if (r.axis === 'h') {
        c.fillRect(0, r.pos - r.width / 2, WORLD.W, r.width);
        c.fillStyle = 'rgba(125, 211, 252, 0.12)';
        c.fillRect(0, r.pos - r.width / 2, WORLD.W, 3);
        c.fillRect(0, r.pos + r.width / 2 - 3, WORLD.W, 3);
      } else {
        c.fillRect(r.pos - r.width / 2, 0, r.width, WORLD.H);
        c.fillStyle = 'rgba(125, 211, 252, 0.12)';
        c.fillRect(r.pos - r.width / 2, 0, 3, WORLD.H);
        c.fillRect(r.pos + r.width / 2 - 3, 0, 3, WORLD.H);
      }
      c.restore();
    }
  }

  function drawBridges(c, bridges, view) {
    for (const b of bridges) {
      if (b.destroyed) {
        // gruz
        c.fillStyle = 'rgba(60, 66, 80, 0.7)';
        c.fillRect(b.x, b.y, b.w, b.h);
        c.fillStyle = 'rgba(20, 24, 32, 0.6)';
        for (let i = 0; i < 8; i++) {
          c.fillRect(b.x + Math.random() * b.w * 0.9, b.y + Math.random() * b.h * 0.9, 12, 8);
        }
        continue;
      }
      if (b.x > view.x + view.w || b.x + b.w < view.x) continue;
      if (b.y > view.y + view.h || b.y + b.h < view.y) continue;

      const g = c.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      g.addColorStop(0, '#59616f');
      g.addColorStop(1, '#3b4250');
      c.fillStyle = g;
      c.fillRect(b.x, b.y, b.w, b.h);

      c.strokeStyle = 'rgba(226,232,240,0.35)';
      c.lineWidth = 3;
      c.setLineDash([14, 12]);
      c.beginPath();
      if (b.orientation === 'v') {
        c.moveTo(b.x + b.w / 2, b.y); c.lineTo(b.x + b.w / 2, b.y + b.h);
      } else {
        c.moveTo(b.x, b.y + b.h / 2); c.lineTo(b.x + b.w, b.y + b.h / 2);
      }
      c.stroke();
      c.setLineDash([]);

      // pasek HP mostu
      const frac = b.hp / b.maxHp;
      if (frac < 1) {
        c.fillStyle = 'rgba(0,0,0,0.6)';
        c.fillRect(b.x, b.y - 12, b.w, 5);
        c.fillStyle = frac > 0.5 ? '#56ffbd' : '#ffd166';
        c.fillRect(b.x, b.y - 12, b.w * frac, 5);
      }
    }
  }

  function drawBuildings(c, buildings, view) {
    for (const b of buildings) {
      if (b.destroyed) continue;
      if (b.x > view.x + view.w || b.x + b.w < view.x) continue;
      if (b.y > view.y + view.h || b.y + b.h < view.y) continue;

      const hgt = 8 + b.floors * 2.4;
      const cx = b.x + b.w / 2;

      // bryła 3D: przód + dach przesunięty ku górze
      c.fillStyle = 'rgba(0,0,0,0.45)';
      c.beginPath();
      c.moveTo(b.x, b.y + b.h);
      c.lineTo(b.x + b.w, b.y + b.h);
      c.lineTo(b.x + b.w, b.y + b.h + 10);
      c.lineTo(b.x, b.y + b.h + 10);
      c.closePath();
      c.fill();

      const wall = c.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
      wall.addColorStop(0, b.color);
      wall.addColorStop(1, 'rgba(0,0,0,0.55)');
      c.fillStyle = wall;
      c.fillRect(b.x, b.y, b.w, b.h);

      // dach
      c.fillStyle = 'rgba(255,255,255,0.16)';
      c.beginPath();
      c.moveTo(b.x, b.y);
      c.lineTo(b.x + b.w, b.y);
      c.lineTo(b.x + b.w - hgt, b.y - hgt);
      c.lineTo(b.x + hgt, b.y - hgt);
      c.closePath();
      c.fill();

      // okna — świecą losowo, migają gdy budynek oberwie
      const dmgFrac = 1 - b.hp / b.maxHp;
      const cols = Math.max(2, Math.floor(b.w / 22));
      const rows = Math.max(2, Math.floor(b.h / 22));
      const pad = 6;
      const cw = (b.w - pad * 2) / cols;
      const ch = (b.h - pad * 2) / rows;
      for (let ix = 0; ix < cols; ix++) {
        for (let iy = 0; iy < rows; iy++) {
          const lit = ((ix * 7 + iy * 13 + b.seed) | 0) % 3 !== 0;
          if (!lit) continue;
          c.fillStyle = dmgFrac > 0.6
            ? `rgba(255, 190, 120, ${0.5 + Math.random() * 0.4})`
            : 'rgba(255, 224, 150, 0.85)';
          c.fillRect(b.x + pad + ix * cw + 2, b.y + pad + iy * ch + 2, cw - 5, ch - 5);
        }
      }

      // narastające zniszczenia
      if (dmgFrac > 0.25) {
        const ov = damageOverlay(b.seed);
        c.save();
        c.globalAlpha = Math.min(0.85, dmgFrac);
        c.drawImage(ov, b.x, b.y, b.w, b.h);
        c.restore();
      }

      // pasek HP nad mocno uszkodzonymi
      if (dmgFrac > 0.15) {
        c.fillStyle = 'rgba(0,0,0,0.6)';
        c.fillRect(b.x, b.y - hgt - 8, b.w, 4);
        c.fillStyle = dmgFrac > 0.6 ? '#ff8a3d' : '#ffd166';
        c.fillRect(b.x, b.y - hgt - 8, b.w * (1 - dmgFrac), 4);
      }
    }
  }

  function drawPowerups(c, powerups) {
    for (const p of powerups) {
      const spr = powerupSprite(p.type);
      const pulse = 1 + Math.sin(p.pulse) * 0.12;
      c.save();
      c.translate(p.x, p.y);
      c.scale(pulse, pulse);
      c.rotate(Math.sin(p.pulse * 0.7) * 0.15);
      c.drawImage(spr, -21, -21);
      c.restore();
    }
  }

  function drawVehicles(c, vehicles, view) {
    for (const v of vehicles) {
      if (v.x > view.x + view.w || v.x < view.x - 60) continue;
      if (v.y > view.y + view.h || v.y < view.y - 60) continue;
      const spr = vehicleSprite(v.isPolice ? 'police' : 'civil', v.color);
      c.save();
      c.translate(v.x, v.y);
      c.rotate(v.angle);
      c.drawImage(spr, -23, -13);
      if (v.isPolice) {
        const blink = Math.sin(v.sirenPhase * 9) > 0;
        c.fillStyle = blink ? 'rgba(239,68,68,0.55)' : 'rgba(59,130,246,0.55)';
        c.beginPath();
        c.arc(0, 0, 30, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
  }

  function drawHelicopters(c, helicopters) {
    for (const h of helicopters) {
      const body = heliSprite();
      const rotor = rotorSprite();
      c.save();
      c.translate(h.x, h.y);
      c.rotate(h.angle);
      c.drawImage(body, -38, -38);
      c.save();
      c.translate(8, 0);
      c.rotate(h.rotor);
      c.globalAlpha = 0.9;
      c.drawImage(rotor, -38, -38);
      c.restore();
      c.restore();
    }
  }

  function drawProjectiles(c, projectiles) {
    for (const p of projectiles) {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.angle);
      c.fillStyle = p.enemy ? '#ff6b6b' : '#ffd166';
      c.beginPath();
      c.roundRect(-7, -3, 14, 6, 3);
      c.fill();
      c.fillStyle = 'rgba(255, 120, 60, 0.45)';
      c.beginPath();
      c.roundRect(-16, -2, 12, 4, 2);
      c.fill();
      c.restore();
    }
  }

  function drawTitan(c, g, game) {
    const frames = titanFrames(game.palette);
    const idx = Math.floor(g.stepPhase) % frames.length;
    const spr = frames[idx];

    c.save();
    c.translate(g.x, g.y);

    // tarcza
    if (g.shield > 0) {
      c.strokeStyle = `rgba(129, 200, 255, ${0.35 + (g.shield / g.maxShield) * 0.4})`;
      c.lineWidth = 4;
      c.beginPath();
      c.arc(0, 0, g.radius + 16, 0, Math.PI * 2);
      c.stroke();
    }

    c.rotate(g.angle);
    const scale = g.radius / 34 * 1.35;
    c.scale(scale, scale);
    c.drawImage(spr, -66, -66);
    c.restore();

    // ładowanie fali — pierścień wokół nóg
    if (g.shockwaveCooldown > 0.05) {
      const t = 1 - g.shockwaveCooldown / g.shockwaveMaxCooldown;
      c.strokeStyle = `rgba(86, 255, 189, ${0.25 + t * 0.35})`;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(g.x, g.y, g.radius + 24, -Math.PI / 2, -Math.PI / 2 + t * Math.PI * 2);
      c.stroke();
    }
  }

  function drawShockwaves(c, waves) {
    for (const w of waves) {
      const t = w.r / w.maxR;
      c.strokeStyle = w.mega
        ? `rgba(245, 158, 11, ${0.85 * (1 - t)})`
        : `rgba(86, 255, 189, ${0.8 * (1 - t)})`;
      c.lineWidth = w.mega ? 22 : 13;
      c.beginPath();
      c.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      c.stroke();

      c.strokeStyle = `rgba(255, 255, 255, ${0.35 * (1 - t)})`;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(w.x, w.y, w.r * 0.82, 0, Math.PI * 2);
      c.stroke();
    }
  }

  function drawParticles(c, particles) {
    for (const p of particles) {
      const a = Math.max(0, p.life / p.maxLife);
      c.globalAlpha = a;
      c.fillStyle = p.color;
      c.beginPath();
      c.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  function drawPopups(c, popups) {
    c.textAlign = 'center';
    for (const p of popups) {
      const a = Math.max(0, p.life / 1.15);
      c.globalAlpha = a;
      c.font = 'bold 20px system-ui, sans-serif';
      c.lineWidth = 4;
      c.strokeStyle = 'rgba(0,0,0,0.75)';
      c.strokeText(p.text, p.x, p.y);
      c.fillStyle = p.color;
      c.fillText(p.text, p.x, p.y);
    }
    c.globalAlpha = 1;
  }

  // --- minimapa ---

  const MM = { w: 180, h: 124, pad: 16 };

  function drawMinimap(c, game, vw, vh) {
    if (game.state.touch && vw < 900) return; // na małym ekranie nie zasłaniamy pola gry
    const { buildings, bridges, vehicles, helicopters, godzilla, rivers } = game;
    const scale = Math.min(MM.w / WORLD.W, MM.h / WORLD.H);
    const w = WORLD.W * scale;
    const h = WORLD.H * scale;
    const ox = vw - w - MM.pad;
    const oy = vh - h - MM.pad;

    c.save();
    c.globalAlpha = 0.92;
    c.fillStyle = 'rgba(8, 12, 20, 0.8)';
    c.strokeStyle = 'rgba(110, 225, 255, 0.3)';
    c.lineWidth = 1;
    c.beginPath();
    c.roundRect(ox - 4, oy - 4, w + 8, h + 8, 8);
    c.fill();
    c.stroke();

    c.save();
    c.translate(ox, oy);
    c.scale(scale, scale);

    c.fillStyle = 'rgba(30, 90, 140, 0.6)';
    for (const r of rivers) {
      if (r.axis === 'h') c.fillRect(0, r.pos - r.width / 2, WORLD.W, r.width);
      else c.fillRect(r.pos - r.width / 2, 0, r.width, WORLD.H);
    }

    c.fillStyle = 'rgba(150, 170, 200, 0.55)';
    for (const b of buildings) {
      if (!b.destroyed) c.fillRect(b.x, b.y, b.w, b.h);
    }
    c.fillStyle = 'rgba(226, 232, 240, 0.8)';
    for (const b of bridges) {
      if (!b.destroyed) c.fillRect(b.x, b.y, b.w, b.h);
    }
    c.fillStyle = 'rgba(255, 209, 102, 0.9)';
    for (const v of vehicles) c.fillRect(v.x - 20, v.y - 20, 40, 40);
    c.fillStyle = 'rgba(255, 117, 143, 0.95)';
    for (const h2 of helicopters) c.fillRect(h2.x - 26, h2.y - 26, 52, 52);

    // tytan
    c.fillStyle = '#56ffbd';
    c.beginPath();
    c.arc(godzilla.x, godzilla.y, 90, 0, Math.PI * 2);
    c.fill();

    c.restore();

    // ramka widoku
    const zoom = game.zoom;
    c.strokeStyle = 'rgba(255,255,255,0.35)';
    c.lineWidth = 1;
    c.strokeRect(
      ox + (game.state.camera.x - vw / (2 * zoom)) * scale,
      oy + (game.state.camera.y - vh / (2 * zoom)) * scale,
      (vw / zoom) * scale,
      (vh / zoom) * scale,
    );
    c.restore();
  }

  return { resize, draw, get W() { return W; }, get H() { return H; } };
}
