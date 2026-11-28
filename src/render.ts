import { EN } from './data';
import { joy } from './input';
import { circle, drawDrake, drawEnemy, drawKaalia, glow, liftH } from './sprites';
import { G, bargain, dormant, halfH, halfW, pas, skin, view } from './state';
import { TAU, clamp, rand } from './util';
import { flailR, haloBlades, mirrorClones } from './weapons';

let cvs: HTMLCanvasElement, ctx: CanvasRenderingContext2D;
let vignette: HTMLCanvasElement;
const TILE = 256, tiles: HTMLCanvasElement[] = [];
const motes: { x: number; y: number; v: number; r: number; ph: number }[] = [];

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const cellHash = (cx: number, cy: number) => (Math.imul(cx, 374761393) ^ Math.imul(cy, 668265263) ^ 0x5bd1e995) >>> 0;

function makeTile(seed: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = TILE;
  const g = c.getContext('2d')!, r = rng(seed);
  for (let i = 0; i < 7; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.22)' : 'rgba(70,26,28,.3)';
    g.beginPath(); g.ellipse(30 + r() * 196, 30 + r() * 196, 8 + r() * 26, 5 + r() * 16, r() * 3, 0, TAU); g.fill();
  }
  if (r() < 0.65) {
    const pts: number[] = [];
    let x = 30 + r() * 80, y = 30 + r() * 196;
    for (let i = 0; i < 5; i++) { pts.push(x, y); x += 22 + r() * 30; y += (r() - 0.5) * 70; y = clamp(y, 16, TILE - 16); }
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [w, col] of [[9, 'rgba(255,70,20,.10)'], [4, 'rgba(255,100,30,.32)'], [1.3, '#ffae5a']] as [number, string][]) {
      g.strokeStyle = col; g.lineWidth = w;
      g.beginPath(); g.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
      g.stroke();
    }
  }
  if (r() < 0.3) {
    const x = 40 + r() * 170, y = 40 + r() * 170;
    g.fillStyle = 'rgba(214,200,170,.5)';
    g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill();
    g.fillStyle = '#1a0a0c'; g.fillRect(x - 3.5, y - 2, 2.4, 2.6); g.fillRect(x + 1, y - 2, 2.4, 2.6);
    g.strokeStyle = 'rgba(214,200,170,.4)'; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(x + 12, y + 8); g.lineTo(x + 28, y + 2); g.moveTo(x - 14, y + 10); g.lineTo(x - 4, y + 18); g.stroke();
  }
  return c;
}

export function initRender(c: HTMLCanvasElement): void {
  cvs = c; ctx = c.getContext('2d')!;
  for (let i = 0; i < 8; i++) tiles.push(makeTile(1337 + i * 97));
  for (let i = 0; i < 46; i++) motes.push({ x: Math.random(), y: Math.random(), v: rand(0.02, 0.07), r: rand(1, 2.6), ph: rand(0, TAU) });
  addEventListener('resize', resize);
  resize();
}

export function resize(): void {
  view.DPR = Math.min(2, window.devicePixelRatio || 1);
  view.W = window.innerWidth; view.H = window.innerHeight;
  cvs.width = Math.round(view.W * view.DPR); cvs.height = Math.round(view.H * view.DPR);
  view.S = clamp(Math.min(view.W, view.H) / 680, 0.62, 1.3);
  vignette = document.createElement('canvas');
  vignette.width = 256; vignette.height = 256;
  const g = vignette.getContext('2d')!, gr = g.createRadialGradient(128, 128, 60, 128, 128, 182);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(6,0,2,.82)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
}

function drawGround(): void {
  const p = G.p, hw = halfW(), hh = halfH();
  const x0 = Math.floor((p.x - hw - 30) / TILE), x1 = Math.floor((p.x + hw + 30) / TILE);
  const y0 = Math.floor((p.y - hh - 30) / TILE), y1 = Math.floor((p.y + hh + 30) / TILE);
  for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
    ctx.drawImage(tiles[cellHash(cx, cy) % tiles.length], cx * TILE, cy * TILE);
  }
  const asc = G.ascended;
  glow(ctx, p.x, p.y, 380, asc === 'seraph' ? '#ffd27a' : asc === 'fallen' ? '#7a2cff' : '#ff3c1e', asc ? 0.2 : 0.11);
}

function drawZones(t: number): void {
  for (const z of G.zones) {
    const k = clamp(z.life / z.max, 0, 1);
    switch (z.type) {
      case 'ground':
        glow(ctx, z.x, z.y, z.r * 1.5, '#ff5a1e', 0.5 * Math.min(1, z.life * 2));
        ctx.globalAlpha = 0.25 * Math.min(1, z.life * 2); ctx.fillStyle = '#ff8a2a';
        circle(ctx, z.x, z.y, z.r * (0.9 + Math.sin(t * 9 + z.x) * 0.06)); ctx.globalAlpha = 1;
        break;
      case 'pillar':
        if (!z.burst) {
          ctx.strokeStyle = '#ff7a2a'; ctx.lineWidth = 2; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 30);
          ctx.beginPath(); ctx.arc(z.x, z.y, z.r * (1 - clamp(z.delay / 0.42, 0, 1) * 0.5), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
        } else {
          const h = 190, w = z.r * 0.42 * (0.4 + k * 0.6), gr = ctx.createLinearGradient(0, z.y - h, 0, z.y);
          gr.addColorStop(0, 'rgba(255,120,30,0)'); gr.addColorStop(0.5, `rgba(255,150,50,${0.75 * k})`); gr.addColorStop(1, `rgba(255,240,180,${k})`);
          ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr; ctx.fillRect(z.x - w, z.y - h, w * 2, h);
          ctx.globalCompositeOperation = 'source-over';
          glow(ctx, z.x, z.y, z.r * 2, '#ff7a1e', k);
        }
        break;
      case 'strike':
        if (!z.burst) {
          ctx.strokeStyle = '#fff1b0'; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.7;
          ctx.beginPath(); ctx.arc(z.x, z.y, z.r * 0.5, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
          const fall = clamp(z.delay / 0.4, 0, 1);
          ctx.strokeStyle = '#fff6d0'; ctx.lineWidth = 4; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(z.x + fall * 60, z.y - fall * 420 - 40); ctx.lineTo(z.x + fall * 60, z.y - fall * 420); ctx.stroke();
        } else {
          ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,244,200,${k * 0.8})`;
          ctx.fillRect(z.x - 7, z.y - 500, 14, 500); ctx.globalCompositeOperation = 'source-over';
          glow(ctx, z.x, z.y, z.r * 1.6, '#ffe9a8', k);
        }
        break;
      case 'hole': {
        const grow = Math.min(1, (z.max - z.life) * 4), r = z.r * 0.42 * grow;
        glow(ctx, z.x, z.y, z.r * 1.7, '#7a4cff', 0.7 * grow);
        ctx.strokeStyle = 'rgba(190,160,255,.35)'; ctx.lineWidth = 1.2;
        for (let i = 0; i < 4; i++) {
          const a = t * 2.4 + (i * TAU) / 4;
          ctx.beginPath(); ctx.arc(z.x, z.y, z.r * (0.55 + i * 0.13), a, a + 2.2); ctx.stroke();
        }
        ctx.fillStyle = '#04010a'; circle(ctx, z.x, z.y, r);
        ctx.strokeStyle = '#d6c4ff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(z.x, z.y, r * 1.7, r * 0.5, t * 1.5, 0, TAU); ctx.stroke();
        break;
      }
      case 'egg':
        if (!z.burst) {
          const k2 = 1 - clamp(z.delay / 2, 0, 1);
          ctx.strokeStyle = '#ff9a2e'; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.25 + k2 * 0.5;
          ctx.beginPath(); ctx.arc(z.x, z.y, z.r * k2, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
          glow(ctx, z.x, z.y, 18 + k2 * 18, '#ff7a1e', 0.5 + k2 * 0.5);
          ctx.save(); ctx.translate(z.x, z.y); ctx.rotate(Math.sin(t * (8 + k2 * 30)) * 0.12 * (0.3 + k2));
          ctx.fillStyle = '#e8c090'; ctx.beginPath(); ctx.ellipse(0, -4, 8, 11, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = '#c2591c'; circle(ctx, -3, -7, 1.6); circle(ctx, 3, -1, 2);
          ctx.restore();
        } else glow(ctx, z.x, z.y, z.r * 1.6, '#ff9a2e', k);
        break;
      case 'stasis': {
        const a = Math.min(1, z.life * 2) * 0.8;
        ctx.strokeStyle = `rgba(159,232,255,${a})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU); ctx.stroke();
        ctx.fillStyle = `rgba(120,200,255,${a * 0.07})`; circle(ctx, z.x, z.y, z.r);
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 12; i++) {
          const an = (i * TAU) / 12, r0 = z.r * (i % 3 ? 0.95 : 0.9);
          ctx.beginPath(); ctx.moveTo(z.x + Math.cos(an) * r0, z.y + Math.sin(an) * r0); ctx.lineTo(z.x + Math.cos(an) * z.r, z.y + Math.sin(an) * z.r); ctx.stroke();
        }
        const hand = -Math.PI / 2 + (1 - k) * TAU;
        ctx.beginPath(); ctx.moveTo(z.x, z.y); ctx.lineTo(z.x + Math.cos(hand) * z.r * 0.8, z.y + Math.sin(hand) * z.r * 0.8); ctx.stroke();
        break;
      }
    }
  }
  for (const h of G.ehz) {
    if (h.type === 'pool') {
      const a = Math.min(1, h.life) * (h.delay > 0 ? 0.35 : 1);
      glow(ctx, h.x, h.y, h.len * 1.5, '#7fd03a', 0.45 * a);
      ctx.globalAlpha = 0.4 * a; ctx.fillStyle = '#5a9a1a'; circle(ctx, h.x, h.y, h.len * (0.94 + Math.sin(t * 6 + h.x) * 0.04));
      ctx.globalAlpha = 0.8 * a; ctx.fillStyle = '#c8f08a';
      for (let i = 0; i < 4; i++) { const ba = i * 1.7 + h.x, br = (t * 0.5 + i * 0.27) % 1; circle(ctx, h.x + Math.cos(ba) * h.len * 0.6 * br, h.y + Math.sin(ba) * h.len * 0.6 * br, 3 * (1 - br)); }
      ctx.globalAlpha = 1;
      continue;
    }
    ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.ang);
    if (h.type === 'cone') {
      ctx.fillStyle = `rgba(255,90,30,${0.1 + 0.12 * Math.abs(Math.sin(t * 14))})`;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, h.len, -h.w, h.w); ctx.closePath(); ctx.fill();
    } else if (h.delay > 0) {
      ctx.fillStyle = `rgba(255,70,60,${0.12 + 0.2 * (1 - h.delay / 0.85)})`;
      ctx.fillRect(0, -h.w, h.len, h.w * 2);
      ctx.fillStyle = 'rgba(255,200,180,.7)'; ctx.fillRect(0, -1, h.len, 2);
    } else {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,230,170,.85)'; ctx.fillRect(0, -h.w, h.len, h.w * 2);
      ctx.fillStyle = '#fff'; ctx.fillRect(0, -h.w * 0.4, h.len, h.w * 0.8);
    }
    ctx.restore();
  }
}

const GEM_COL = (v: number) => (v < 3 ? '#6fe0ff' : v < 15 ? '#8dff8a' : '#ff6ad0');
function drawItems(t: number): void {
  for (const it of G.items) {
    const bob = Math.sin(it.ph * 4) * 2, x = it.x, y = it.y + bob;
    switch (it.type) {
      case 'gem': {
        const col = GEM_COL(it.v), s = it.v < 3 ? 4 : it.v < 15 ? 5.5 : 7;
        glow(ctx, x, y, s * 2.6, col, 0.8);
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(x, y - s * 1.3); ctx.quadraticCurveTo(x + s, y, x, y + s * 0.8); ctx.quadraticCurveTo(x - s, y, x, y - s * 1.3); ctx.fill();
        break;
      }
      case 'ember':
        glow(ctx, x, y, 12, '#ff9a2e', 0.9);
        ctx.fillStyle = '#ffb84a'; circle(ctx, x, y, 4.2); ctx.fillStyle = '#fff0b0'; circle(ctx, x, y, 1.8);
        break;
      case 'heart':
        glow(ctx, x, y, 18, '#ff4a4a', 0.8);
        ctx.fillStyle = '#ff5a5a';
        ctx.beginPath(); ctx.moveTo(x, y + 7); ctx.bezierCurveTo(x - 12, y - 1, x - 5, y - 10, x, y - 3); ctx.bezierCurveTo(x + 5, y - 10, x + 12, y - 1, x, y + 7); ctx.fill();
        break;
      case 'magnet':
        glow(ctx, x, y, 20, '#6fe0ff', 0.9);
        ctx.strokeStyle = '#bff2ff'; ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x, y, 4 + i * 3, t * 5 + i, t * 5 + i + 3.6); ctx.stroke(); }
        break;
      case 'bomb':
        glow(ctx, x, y, 24, '#fff1b0', 1);
        ctx.fillStyle = '#fff6d0'; ctx.fillRect(x - 2, y - 10, 4, 20); ctx.fillRect(x - 7, y - 5, 14, 4);
        break;
      case 'chest':
        glow(ctx, x, y, 34, '#f6c65b', 0.7 + Math.sin(t * 5) * 0.2);
        ctx.fillStyle = '#5a2a14'; ctx.beginPath(); ctx.roundRect(x - 13, y - 9, 26, 18, 3); ctx.fill();
        ctx.fillStyle = '#f6c65b'; ctx.fillRect(x - 13, y - 2, 26, 3); ctx.fillRect(x - 2.5, y - 5, 5, 9);
        ctx.strokeStyle = '#f6c65b'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(x - 13, y - 9, 26, 18, 3); ctx.stroke();
        break;
      case 'feather':
        glow(ctx, x, y, 60, '#fff7e0', 0.9);
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,246,208,.25)'; ctx.fillRect(x - 5, y - 300, 10, 300); ctx.globalCompositeOperation = 'source-over';
        ctx.save(); ctx.translate(x, y); ctx.rotate(-0.6 + Math.sin(t * 2) * 0.15);
        ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.ellipse(0, 0, 5.5, 15, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#d8c48a'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, 20); ctx.stroke();
        ctx.restore();
        break;
    }
  }
}

function drawEnemies(t: number): void {
  for (const e of G.enemies) {
    if (e.dead) continue;
    if (e.boss && e.act === 'charge' && e.actT < 0.75) {
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.actA);
      ctx.fillStyle = `rgba(255,60,40,${0.15 + e.actT * 0.3})`; ctx.fillRect(0, -e.r * 0.8, 420, e.r * 1.6);
      ctx.restore();
    }
    if (e.curse > 0) glow(ctx, e.x, e.y, e.r * 2, '#8a3cff', 0.55);
    if (e.type === 'hierophant') { ctx.strokeStyle = 'rgba(255,233,168,.16)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(e.x, e.y, 150, 0, TAU); ctx.stroke(); }
    if (e.lift > 0) { ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 0.7, e.r * 0.8, e.r * 0.3, 0, 0, TAU); ctx.fill(); }
    if (e.charm > 0) glow(ctx, e.x, e.y, e.r * 2.4, '#ff6ad0', 0.75);
    drawEnemy(ctx, e, t);
    if (e.charm > 0) {
      const hy = e.y - e.r - 10 + Math.sin(t * 5 + e.seed) * 2;
      ctx.strokeStyle = '#ffd0f6'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.ellipse(e.x, hy, e.r * 0.6, e.r * 0.2, 0, 0, TAU); ctx.stroke();
      continue;
    }
    if (dormant(e)) continue;
    if (e.ward > 0 && e.type !== 'hierophant') { ctx.strokeStyle = 'rgba(255,233,168,.75)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 4, -2.4, -0.7); ctx.stroke(); }
    const ly = e.lift > 0 ? liftH(e) : 0;
    if (ly) { ctx.save(); ctx.translate(0, -ly); }
    if (e.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,255,255,.55)'; circle(ctx, e.x, e.y, e.r); ctx.globalCompositeOperation = 'source-over'; }
    if (e.frozen > 0 || e.slow > 0) {
      ctx.fillStyle = 'rgba(140,220,255,.35)'; circle(ctx, e.x, e.y, e.r * 1.05);
      ctx.strokeStyle = 'rgba(200,245,255,.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 1.05, 0, TAU); ctx.stroke();
    }
    if (e.burn > 0) for (let i = 0; i < Math.min(3, e.burn); i++) glow(ctx, e.x + Math.sin(t * 9 + e.seed + i * 2) * e.r * 0.6, e.y - e.r * 0.5 - Math.abs(Math.sin(t * 7 + i)) * 6, 7 + e.burn, '#ff7a1e', 0.9);
    if (e.holy > 0) {
      ctx.strokeStyle = '#fff1b0'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 3, t * 4, t * 4 + (e.holy / 5) * TAU); ctx.stroke();
    }
    if (e.curse > 0) {
      ctx.save(); ctx.translate(e.x, e.y - e.r - 9); ctx.rotate(t * 2);
      ctx.strokeStyle = '#c79bff'; ctx.lineWidth = 1.4; ctx.strokeRect(-3.5, -3.5, 7, 7);
      ctx.restore();
    }
    if (e.elite && !e.boss) {
      const w = e.r * 2;
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(e.x - w / 2, e.y + e.r + 6, w, 4);
      ctx.fillStyle = '#e0452a'; ctx.fillRect(e.x - w / 2, e.y + e.r + 6, w * clamp(e.hp / e.maxHp, 0, 1), 4);
    }
    if (ly) ctx.restore();
  }
}

const SHADOW = { hair: '#1a1030', armor: '#241a44', trim: '#8a6cff', cloth: '#1a1030', skin: '#3a2a5a', wing: '#1a1030' };

function drawPlayer(t: number): void {
  const p = G.p;
  if (p.inv > 0 && p.dashT <= 0 && Math.floor(t * 20) % 2 === 0 && !G.over) ctx.globalAlpha = 0.45;
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 30 * skin().size, 13 * skin().size, 4.5 * skin().size, 0, 0, TAU); ctx.fill();
  const sz = 1.25 * skin().size;
  if (pas('vow') && G.still > 0.1) {
    const k = Math.min(1, G.still / 1.2);
    ctx.strokeStyle = `rgba(159,232,255,${0.2 + k * 0.5})`; ctx.lineWidth = 1 + k * 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, 20 + k * 22, 0, TAU); ctx.stroke();
  }
  for (const c of mirrorClones()) {
    glow(ctx, c.x, c.y, 46, '#6a4cff', 0.6);
    ctx.save(); ctx.translate(c.x, c.y); ctx.scale(-sz, sz); ctx.globalAlpha = 0.6;
    drawKaalia(ctx, { t: t + 1, pal: SHADOW, asc: null, wingK: 0, face: p.face, moving: p.moving, dash: false, shield: 0 });
    ctx.restore(); ctx.globalAlpha = 1;
  }
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(sz, sz);
  if (p.dashT > 0) ctx.rotate(p.ddx * 0.35);
  drawKaalia(ctx, { t, pal: skin().pal, asc: G.ascended, wingK: G.ascended ? clamp(G.ascAnim / 1.4, 0.05, 1) : 0, face: p.face, moving: p.moving, dash: p.dashT > 0, shield: p.shield });
  ctx.restore();
  ctx.globalAlpha = 1;
  if (G.weapons.flail) {
    const f = G.flail, evo = !!G.evo.flail, ck = f.crack > 0, R = flailR(), col = ck ? '#fff6d0' : evo ? '#ffd27a' : '#ff5a3c';
    // The arc it has just swept: longer and brighter the faster it turns.
    ctx.strokeStyle = col; ctx.lineWidth = R * 1.3; ctx.lineCap = 'butt';
    for (let i = 0; i < 4; i++) {
      const a1 = f.ang - f.w * 0.035 * i, a0 = a1 - f.w * 0.035;
      ctx.globalAlpha = (ck ? 0.5 : 0.08 + 0.26 * f.m) * (1 - i / 4);
      ctx.beginPath(); ctx.arc(f.cx, f.cy, f.len, a0, a1); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#8b8791'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(p.x, p.y - 4); ctx.lineTo(f.x, f.y); ctx.stroke(); ctx.setLineDash([]);
    glow(ctx, f.x, f.y, R * 2.4, col, ck ? 1 : 0.25 + 0.6 * f.m);
    ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(t * 6);
    ctx.fillStyle = evo || ck ? '#fff0c8' : '#b8b4c0'; circle(ctx, 0, 0, R * 0.8);
    ctx.strokeStyle = evo ? '#ffd27a' : '#e6e9f2'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; ctx.beginPath(); ctx.moveTo(Math.cos(a) * R * 0.8, Math.sin(a) * R * 0.8); ctx.lineTo(Math.cos(a) * R * 1.25, Math.sin(a) * R * 1.25); ctx.stroke(); }
    ctx.restore();
  }
  for (const d of G.drakes) { ctx.save(); ctx.translate(d.x, d.y); drawDrake(ctx, t + d.ph, d.face, !!G.evo.wyrm); ctx.restore(); }
  for (const b of haloBlades()) {
    glow(ctx, b.x, b.y, b.r * 2.2, '#ffe9a8', 0.8);
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a + Math.PI / 2 + t * 8);
    ctx.strokeStyle = '#fff6d0'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, b.r * 0.8, 0.3, Math.PI - 0.3); ctx.stroke();
    ctx.restore();
  }
}

function drawAttacks(): void {
  for (const z of G.zones) {
    if (z.type !== 'slash') continue;
    const k = clamp(z.life / z.max, 0, 1), a0 = z.ang - z.arc / 2, sweep = z.arc * (1 - k * 0.6);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.strokeStyle = z.evo ? `rgba(200,60,255,${k * 0.8})` : `rgba(255,80,50,${k * 0.8})`; ctx.lineWidth = z.r * 0.42;
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r * 0.76, a0, a0 + sweep); ctx.stroke();
    ctx.strokeStyle = `rgba(255,240,230,${k})`; ctx.lineWidth = z.r * 0.1;
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r * 0.94, a0, a0 + sweep); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
  }
  for (const s of G.shots) {
    if (s.type === 'lance') {
      glow(ctx, s.x, s.y, s.r * 3, '#ffe9a8', 0.9);
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.ang);
      ctx.fillStyle = '#fffbe8';
      ctx.beginPath(); ctx.moveTo(s.r * 2.2, 0); ctx.lineTo(-s.r * 1.6, -s.r * 0.36); ctx.lineTo(-s.r * 1.6, s.r * 0.36); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (s.type === 'coin') {
      glow(ctx, s.x, s.y, s.r * 2.6, '#ffd84a', 0.9);
      ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r, s.r * Math.abs(Math.sin(s.life * 18)) + 1, 0, 0, TAU); ctx.fill();
    } else if (s.type === 'blood') {
      glow(ctx, s.x, s.y, s.r * 3, '#e0283c', 1);
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.ang);
      ctx.fillStyle = '#ff5a6a';
      ctx.beginPath(); ctx.moveTo(s.r * 2.6, 0); ctx.lineTo(-s.r * 2.2, -s.r * 0.5); ctx.lineTo(-s.r * 1.4, 0); ctx.lineTo(-s.r * 2.2, s.r * 0.5); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (s.type === 'whelp') {
      glow(ctx, s.x, s.y, 20, '#ff7a1e', 0.8);
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.ang); drawDrake(ctx, s.life * 2, 1, false); ctx.restore();
    } else {
      glow(ctx, s.x, s.y, s.r * 3, '#ff7a1e', 1);
      ctx.fillStyle = '#ffd27a'; circle(ctx, s.x, s.y, s.r * 0.6);
    }
  }
  for (const b of G.eshots) {
    glow(ctx, b.x, b.y, b.r * 2.6, b.frozen > 0 ? '#9fe8ff' : b.col, 0.9);
    ctx.fillStyle = b.frozen > 0 ? '#e8faff' : '#fff'; circle(ctx, b.x, b.y, b.r * 0.5);
    ctx.strokeStyle = b.frozen > 0 ? '#9fe8ff' : b.col; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.stroke();
  }
}

function drawFx(): void {
  for (const f of G.fx) {
    const k = clamp(f.life / f.max, 0, 1);
    switch (f.k) {
      case 'dot': ctx.globalAlpha = k; ctx.fillStyle = f.col; circle(ctx, f.x, f.y, f.r); break;
      case 'spark': glow(ctx, f.x, f.y, f.r * 3 * k + 2, f.col.length === 7 ? f.col : '#ffffff', k); break;
      case 'flame': glow(ctx, f.x, f.y, f.r * (1 + (1 - k) * 1.6), f.col, k * 0.8); break;
      case 'smoke': ctx.globalAlpha = k * 0.45; ctx.fillStyle = f.col; circle(ctx, f.x, f.y, f.r * (1 + (1 - k) * 0.8)); break;
      case 'ring': {
        const r = f.r * (1 - k * k);
        ctx.globalAlpha = k; ctx.strokeStyle = f.col; ctx.lineWidth = 2 + 5 * k;
        ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, TAU); ctx.stroke();
        ctx.globalAlpha = k * 0.12; ctx.fillStyle = f.col; circle(ctx, f.x, f.y, r);
        break;
      }
      case 'feather':
        ctx.globalAlpha = Math.min(1, k * 2); ctx.fillStyle = f.col;
        ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot);
        ctx.beginPath(); ctx.ellipse(0, 0, f.r * 0.35, f.r, 0, 0, TAU); ctx.fill(); ctx.restore();
        break;
      case 'bolt': {
        // x,y → vx,vy with a little jitter along the way
        const dx = f.vx - f.x, dy = f.vy - f.y, len = Math.hypot(dx, dy) || 1, n = Math.max(2, Math.floor(len / 26));
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k; ctx.lineCap = 'round';
        for (const [w, col] of [[6, f.col], [2, '#ffffff']] as [number, string][]) {
          ctx.strokeStyle = col; ctx.lineWidth = w * k + 0.5;
          ctx.beginPath(); ctx.moveTo(f.x, f.y);
          for (let i = 1; i < n; i++) { const j = Math.sin(i * 12.9898 + f.x + f.life * 40) * 9; ctx.lineTo(f.x + (dx * i) / n - (dy / len) * j, f.y + (dy * i) / n + (dx / len) * j); }
          ctx.lineTo(f.vx, f.vy); ctx.stroke();
        }
        ctx.globalCompositeOperation = 'source-over';
        break;
      }
      case 'shard':
        ctx.globalAlpha = k; ctx.fillStyle = f.col;
        ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot + f.life * 6);
        ctx.beginPath(); ctx.moveTo(0, -f.r * 2); ctx.lineTo(f.r, f.r); ctx.lineTo(-f.r, f.r * 0.6); ctx.closePath(); ctx.fill(); ctx.restore();
        break;
    }
    ctx.globalAlpha = 1;
  }
  ctx.textAlign = 'center';
  for (const tx of G.texts) {
    ctx.globalAlpha = Math.min(1, tx.life * 3);
    ctx.font = `700 ${tx.big ? 17 : 12}px Cinzel, Georgia, serif`;
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,2,4,.85)'; ctx.strokeText(tx.txt, tx.x, tx.y);
    ctx.fillStyle = tx.col; ctx.fillText(tx.txt, tx.x, tx.y);
  }
  ctx.globalAlpha = 1;
}

/** Edge-of-screen arrows for things worth walking to. */
function drawPointers(): void {
  const p = G.p, hw = halfW() - 26, hh = halfH() - 26;
  const point = (x: number, y: number, col: string) => {
    const dx = x - p.x, dy = y - p.y;
    if (Math.abs(dx) < hw && Math.abs(dy) < hh) return;
    const k = Math.min(hw / Math.abs(dx || 1), hh / Math.abs(dy || 1));
    ctx.save(); ctx.translate(p.x + dx * k, p.y + dy * k); ctx.rotate(Math.atan2(dy, dx));
    glow(ctx, 0, 0, 22, col, 0.8);
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-7, -8); ctx.lineTo(-3, 0); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill();
    ctx.restore();
  };
  for (const it of G.items) if (it.type === 'chest') point(it.x, it.y, '#f6c65b'); else if (it.type === 'feather') point(it.x, it.y, '#fff7e0');
  for (const e of G.enemies) if (dormant(e)) point(e.x, e.y, '#f6c65b');
  if (G.boss && !G.boss.dead) point(G.boss.x, G.boss.y, EN[G.boss.type].col);
}

export function render(t: number, dt: number, playing: boolean): void {
  const { W, H, S, DPR } = view, p = G.p;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#170709'; ctx.fillRect(0, 0, W, H);
  const sx = G.shake ? rand(-1, 1) * G.shake * 0.5 : 0, sy = G.shake ? rand(-1, 1) * G.shake * 0.5 : 0;
  ctx.setTransform(DPR * S, 0, 0, DPR * S, DPR * (W / 2 - p.x * S + sx), DPR * (H / 2 - p.y * S + sy));

  drawGround();
  drawZones(t);
  drawItems(t);
  drawEnemies(t);
  drawPlayer(t);
  drawAttacks();
  drawFx();
  if (playing) drawPointers();

  // screen space
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  for (const m of motes) {
    m.y -= m.v * dt; m.ph += dt;
    if (m.y < -0.03) { m.y = 1.03; m.x = Math.random(); }
    glow(ctx, (m.x + Math.sin(m.ph) * 0.01) * W, m.y * H, m.r * 3, G.ascended === 'seraph' ? '#ffe9a8' : '#ff7a2a', 0.55);
  }
  if (G.zones.some(z => z.type === 'stasis')) { ctx.fillStyle = 'rgba(80,160,255,.09)'; ctx.fillRect(0, 0, W, H); }
  if (bargain('dark') && playing) {
    const R = 300 * S, x = W / 2 - R, y = H / 2 - R;
    ctx.fillStyle = 'rgba(6,0,2,.82)';
    ctx.fillRect(0, 0, W, y); ctx.fillRect(0, y + R * 2, W, H); ctx.fillRect(0, y, x, R * 2); ctx.fillRect(x + R * 2, y, W, R * 2);
    ctx.drawImage(vignette, x, y, R * 2, R * 2); ctx.drawImage(vignette, x, y, R * 2, R * 2);
  }
  ctx.drawImage(vignette, 0, 0, W, H);
  const low = 1 - p.hp / p.maxHp;
  if (low > 0.65 && !G.over) {
    ctx.globalAlpha = (low - 0.65) * 1.6 * (0.6 + 0.4 * Math.sin(t * 6));
    ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(vignette, 0, 0, W, H);
    ctx.fillStyle = 'rgba(160,0,10,.25)'; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
  if (G.flash > 0) { ctx.globalAlpha = Math.min(0.85, G.flash * 0.7); ctx.fillStyle = G.flashCol; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  if (joy.active && playing) {
    ctx.strokeStyle = 'rgba(243,230,208,.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 48, 0, TAU); ctx.stroke();
    const jx = joy.x - joy.ox, jy = joy.y - joy.oy, jl = Math.hypot(jx, jy) || 1, m = Math.min(48, jl);
    ctx.fillStyle = 'rgba(243,230,208,.4)'; circle(ctx, joy.ox + (jx / jl) * m, joy.oy + (jy / jl) * m, 20);
  }
}
