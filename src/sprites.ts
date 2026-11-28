// All art is drawn in code. Every function draws around the origin; callers translate first.
import { EN, Palette } from './data';
import { Enemy, Form } from './state';
import { TAU } from './util';

type Ctx = CanvasRenderingContext2D;

const glowCache: Record<string, HTMLCanvasElement> = {};
function glowSprite(col: string): HTMLCanvasElement {
  if (glowCache[col]) return glowCache[col];
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!, gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, col); gr.addColorStop(0.4, col + '66'); gr.addColorStop(1, col + '00');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return (glowCache[col] = c);
}
/** Soft additive light. col must be a 6-digit hex. */
export function glow(g: Ctx, x: number, y: number, r: number, col: string, a = 1): void {
  const pa = g.globalAlpha, pc = g.globalCompositeOperation;
  g.globalAlpha = pa * a; g.globalCompositeOperation = 'lighter';
  g.drawImage(glowSprite(col), x - r, y - r, r * 2, r * 2);
  g.globalAlpha = pa; g.globalCompositeOperation = pc;
}
export function circle(g: Ctx, x: number, y: number, r: number): void {
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
function tri(g: Ctx, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number): void {
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.closePath(); g.fill();
}

/** One feathered wing reaching toward +x. Mirror with scale(-1, 1) for the other side. */
export function featherWing(g: Ctx, span: number, flap: number, col: string, tip: string, n = 7): void {
  g.save(); g.rotate(-0.55 + flap);
  for (let i = n - 1; i >= 0; i--) {
    const k = i / (n - 1), len = span * (1 - k * 0.5);
    g.save(); g.rotate(-0.3 + k * 1.35);
    g.fillStyle = i % 2 ? tip : col;
    g.beginPath(); g.ellipse(len * 0.52, 0, len * 0.52, span * 0.1, 0, 0, TAU); g.fill();
    g.restore();
  }
  g.fillStyle = col;
  g.beginPath(); g.ellipse(span * 0.22, span * 0.02, span * 0.26, span * 0.13, 0.35, 0, TAU); g.fill();
  g.restore();
}
export function batWing(g: Ctx, span: number, flap: number, col: string): void {
  g.save(); g.rotate(-0.45 + flap);
  g.fillStyle = col;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(span, -span * 0.5);
  g.quadraticCurveTo(span * 0.82, span * 0.02, span * 0.95, span * 0.36);
  g.quadraticCurveTo(span * 0.62, span * 0.1, span * 0.56, span * 0.46);
  g.quadraticCurveTo(span * 0.36, span * 0.14, span * 0.16, span * 0.42);
  g.closePath(); g.fill();
  g.restore();
}
function horns(g: Ctx, x: number, y: number, s: number, col: string): void {
  g.fillStyle = col;
  tri(g, -x, y, -x - s * 0.5, y - s, -x + s * 0.45, y - s * 0.15);
  tri(g, x, y, x + s * 0.5, y - s, x - s * 0.45, y - s * 0.15);
}
function eyes(g: Ctx, x: number, y: number, s: number, col: string): void {
  g.fillStyle = col;
  circle(g, -x, y, s); circle(g, x, y, s);
}

export interface KaaliaOpts { t: number; pal: Palette; asc: Form; wingK: number; face: number; moving: number; dash: boolean; shield: number }

export function drawKaalia(g: Ctx, o: KaaliaOpts): void {
  const { t, pal, asc } = o, sway = (Math.sin(t * 2.4) * 1.5 + o.moving * 3) * o.face;
  g.save();
  // She cannot stand on those feet, so she never touches the ground: a constant, tired hover.
  g.translate(0, Math.sin(t * (asc ? 2.2 : 5)) * (asc ? 2.5 : 1.6));

  if (asc) {
    const fallen = asc === 'fallen', flap = Math.sin(t * 3) * 0.2, span = 38 * o.wingK;
    glow(g, 0, -8, 60 * o.wingK, fallen ? '#8a3cff' : '#ffe9a8', 0.55);
    for (const s of [1, -1]) {
      g.save(); g.translate(s * 3, -9); g.scale(s, 1);
      featherWing(g, span, flap, fallen ? '#2c1a44' : '#fffaf0', fallen ? '#9a52f0' : '#ffe2a0');
      g.restore();
    }
  } else {
    // Imp wings: far too small for her, flapping far too fast.
    const flap = Math.sin(t * 26) * 0.55;
    for (const s of [1, -1]) {
      g.save(); g.translate(s * 4, -8); g.scale(s, 1);
      batWing(g, 13, flap, pal.wing);
      g.restore();
    }
  }

  // hair
  g.fillStyle = pal.hair;
  g.beginPath(); g.moveTo(-7, -18);
  g.quadraticCurveTo(-11 - sway, -2, -6 - sway * 1.6, 9);
  g.lineTo(5 - sway * 1.6, 7);
  g.quadraticCurveTo(10 - sway, -2, 7, -18);
  g.closePath(); g.fill();

  // legs and broken, bandaged feet, dangling
  g.strokeStyle = pal.skin; g.lineWidth = 2.6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-3, 8); g.lineTo(-3.5 - sway * 0.5, 16); g.moveTo(3, 8); g.lineTo(3.5 - sway * 0.5, 15); g.stroke();
  g.fillStyle = '#e9e2d0';
  g.beginPath(); g.ellipse(-5 - sway * 0.5, 18, 3.2, 1.7, 1, 0, TAU); g.fill();
  g.beginPath(); g.ellipse(5.4 - sway * 0.5, 16.6, 3.2, 1.7, -0.5, 0, TAU); g.fill();
  g.strokeStyle = '#b9a98c'; g.lineWidth = 0.7;
  g.beginPath(); g.moveTo(-6.5 - sway * 0.5, 16.5); g.lineTo(-3.5 - sway * 0.5, 19.5); g.moveTo(4 - sway * 0.5, 15.6); g.lineTo(6.8 - sway * 0.5, 17.6); g.stroke();

  // tabard
  g.fillStyle = pal.cloth;
  g.beginPath(); g.moveTo(-6, 1); g.lineTo(6, 1); g.lineTo(8.5, 11); g.lineTo(0, 8.5); g.lineTo(-8.5, 11); g.closePath(); g.fill();
  // cuirass
  g.fillStyle = pal.armor;
  g.beginPath(); g.roundRect(-6.5, -9.5, 13, 12.5, 3.5); g.fill();
  g.strokeStyle = pal.trim; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(-5, -8); g.lineTo(0, -2); g.lineTo(5, -8); g.moveTo(-6, 1.5); g.lineTo(6, 1.5); g.stroke();
  g.fillStyle = pal.trim;
  circle(g, -7.5, -8, 3.3); circle(g, 7.5, -8, 3.3);
  // sword arm
  g.strokeStyle = pal.skin; g.lineWidth = 2.4;
  g.beginPath(); g.moveTo(7 * o.face, -6); g.lineTo(11 * o.face, 1); g.stroke();
  g.strokeStyle = '#d9dde8'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(11 * o.face, 1); g.lineTo(17 * o.face, -13); g.stroke();
  g.strokeStyle = pal.trim; g.lineWidth = 1.6;
  g.beginPath(); g.moveTo(9 * o.face, -1); g.lineTo(13.4 * o.face, 1.4); g.stroke();

  // head
  g.fillStyle = pal.skin; circle(g, 0, -15, 6.3);
  g.fillStyle = pal.hair;
  g.beginPath(); g.arc(0, -16, 6.9, Math.PI * 1.02, TAU - Math.PI * 0.02);
  g.quadraticCurveTo(2 * o.face, -15, -1 * o.face, -18); g.closePath(); g.fill();
  if (asc) { g.fillStyle = asc === 'fallen' ? '#c79bff' : '#fff6c8'; glow(g, 0, -14.5, 9, asc === 'fallen' ? '#8a3cff' : '#ffe9a8', 0.8); }
  else g.fillStyle = '#2a0f12';
  g.fillRect(-3.4 + o.face, -15.4, 1.7, 2.3); g.fillRect(1.6 + o.face, -15.4, 1.7, 2.3);

  // halo: cracked and dim before ascension, whole and blazing after
  if (asc) {
    const hc = asc === 'fallen' ? '#b06cff' : '#ffe08a';
    glow(g, 0, -25, 14, asc === 'fallen' ? '#8a3cff' : '#ffe9a8', 0.9);
    g.strokeStyle = hc; g.lineWidth = 1.9;
    g.beginPath(); g.ellipse(0, -25, 7.5, 2.4, 0, 0, TAU); g.stroke();
  } else {
    g.save(); g.translate(2, -24.5); g.rotate(0.32);
    g.strokeStyle = '#8a7a55'; g.lineWidth = 1.5;
    g.beginPath(); g.ellipse(0, 0, 6.5, 2.1, 0, 0.5, Math.PI * 1.45); g.stroke();
    g.restore();
  }
  if (o.shield > 0) {
    g.strokeStyle = '#ffe9a8'; g.lineWidth = 1.6; g.globalAlpha = 0.55 + Math.sin(t * 5) * 0.2;
    g.beginPath(); g.arc(0, -3, 27, 0, TAU); g.stroke();
    if (o.shield > 1) { g.beginPath(); g.arc(0, -3, 31, 0, TAU); g.stroke(); }
    g.globalAlpha = 1;
  }
  g.restore();
}

export function drawDrake(g: Ctx, t: number, face: number, big: boolean): void {
  const s = big ? 1.5 : 1, flap = Math.sin(t * 12) * 0.6;
  g.save(); g.scale(face * s, s);
  for (const k of [1, -1]) { g.save(); g.scale(1, k); g.translate(-2, -3); g.rotate(-Math.PI / 2 + 0.3); batWing(g, 13, flap, big ? '#8a2a14' : '#c2591c'); g.restore(); }
  g.fillStyle = big ? '#b8401a' : '#e8822a';
  g.beginPath(); g.ellipse(0, 0, 9, 5, 0, 0, TAU); g.fill();
  tri(g, -8, -2, -8, 2, -18, 0);
  circle(g, 9, -1, 4.2);
  tri(g, 11, -3, 17, 0, 11, 1.5);
  g.fillStyle = '#fff3a0'; circle(g, 10, -2, 1.1);
  g.restore();
}

/** Height of a foe floating in a Rapture: up, hang, then down hard. */
export const liftH = (e: Enemy) => 70 * Math.sin(Math.PI * Math.pow(1 - Math.max(0, e.lift) / (e.liftMax || 1), 1.6));

export function drawEnemy(g: Ctx, e: Enemy, t: number): void {
  const r = e.r, col = EN[e.type].col, ph = e.frozen > 0 ? 0 : t + e.seed;
  g.save();
  g.translate(e.x, e.y);
  if (e.lift > 0) g.translate(0, -liftH(e));
  if (e.humble > 0) g.scale(0.55, 0.55);
  const face = Math.cos(e.ang) >= 0 ? 1 : -1;
  switch (e.type) {
    case 'bloater': {
      const pulse = 1 + Math.sin(ph * 3) * 0.06;
      g.fillStyle = '#5a8a2a'; g.beginPath(); g.ellipse(0, 0, r * pulse, r * 0.92 * pulse, 0, 0, TAU); g.fill();
      g.fillStyle = col;
      for (const [x, y, s] of [[-0.4, -0.3, 0.3], [0.35, 0.2, 0.36], [0.1, -0.55, 0.2], [-0.3, 0.45, 0.24]]) circle(g, x * r, y * r, s * r * pulse);
      eyes(g, r * 0.3, -r * 0.15, r * 0.1, '#1a2a0a');
      g.strokeStyle = '#1a2a0a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-r * 0.3, r * 0.3); g.lineTo(r * 0.3, r * 0.3); g.stroke();
      break;
    }
    case 'hierophant': {
      glow(g, 0, 0, r * 2, '#ffe9a8', 0.35);
      g.fillStyle = '#f0e8d8';
      g.beginPath(); g.moveTo(0, -r * 0.6); g.lineTo(r * 0.85, r); g.lineTo(-r * 0.85, r); g.closePath(); g.fill();
      g.fillStyle = '#d8b090'; circle(g, 0, -r * 0.45, r * 0.4);
      g.fillStyle = col; tri(g, -r * 0.42, -r * 0.7, r * 0.42, -r * 0.7, 0, -r * 1.7);
      g.fillStyle = '#b3202e'; g.fillRect(-r * 0.06, -r * 1.4, r * 0.12, r * 0.5); g.fillRect(-r * 0.2, -r * 1.25, r * 0.4, r * 0.12);
      eyes(g, r * 0.15, -r * 0.45, r * 0.07, '#2a1a0a');
      g.strokeStyle = col; g.lineWidth = 2;
      g.beginPath(); g.moveTo(face * r, r); g.lineTo(face * r, -r * 1.2); g.moveTo(face * r - 4, -r * 0.9); g.lineTo(face * r + 4, -r * 0.9); g.stroke();
      break;
    }
    case 'hydra':
    case 'hydraling': {
      const n = e.type === 'hydra' ? 3 : 1;
      g.fillStyle = '#2a8a70'; g.beginPath(); g.ellipse(0, r * 0.3, r * 0.9, r * 0.6, 0, 0, TAU); g.fill();
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.7 + Math.sin(ph * 3 + i * 2) * 0.2, hx = Math.cos(a) * r * 1.1, hy = r * 0.1 + Math.sin(a) * r * 1.1;
        g.strokeStyle = '#2a8a70'; g.lineWidth = r * 0.34; g.lineCap = 'round';
        g.beginPath(); g.moveTo(0, r * 0.2); g.quadraticCurveTo(hx * 0.2, hy * 0.9, hx, hy); g.stroke();
        g.fillStyle = col; circle(g, hx, hy, r * 0.36);
        g.fillStyle = '#ffe45a'; circle(g, hx - r * 0.12, hy - r * 0.05, r * 0.08); circle(g, hx + r * 0.12, hy - r * 0.05, r * 0.08);
      }
      break;
    }
    case 'eye': {
      const la = Math.atan2(Math.sin(e.st === 1 ? e.actA : e.ang), Math.cos(e.st === 1 ? e.actA : e.ang));
      g.translate(0, Math.sin(ph * 2.5) * 3);
      if (e.st === 1) glow(g, 0, 0, r * 2.6, '#ff3cb0', 0.9);
      g.strokeStyle = '#7a2a5a'; g.lineWidth = 2; g.lineCap = 'round';
      for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * r * 0.4, r * 0.7); g.quadraticCurveTo(i * r * 0.6 + Math.sin(ph * 4 + i) * 4, r * 1.3, i * r * 0.3, r * 1.8); g.stroke(); }
      g.fillStyle = '#f4e8ee'; circle(g, 0, 0, r);
      g.fillStyle = col; circle(g, Math.cos(la) * r * 0.35, Math.sin(la) * r * 0.35, r * 0.5);
      g.fillStyle = '#1a0010'; g.beginPath(); g.ellipse(Math.cos(la) * r * 0.42, Math.sin(la) * r * 0.42, r * 0.12, r * 0.34, la, 0, TAU); g.fill();
      break;
    }
    case 'mimic': {
      const awake = e.st !== 0, hop = awake ? Math.abs(Math.sin(ph * 12)) * 5 : 0, open = awake ? 5 + Math.sin(ph * 14) * 3 : 0;
      glow(g, 0, 0, 34, awake ? '#ff3c2e' : '#f6c65b', 0.7);
      g.translate(0, -hop);
      if (awake) { g.strokeStyle = '#5a2a14'; g.lineWidth = 3; g.beginPath(); g.moveTo(-8, 8); g.lineTo(-10, 15 + hop); g.moveTo(8, 8); g.lineTo(10, 15 + hop); g.stroke(); }
      g.fillStyle = '#5a2a14'; g.beginPath(); g.roundRect(-13, -1, 26, 10, 3); g.fill();
      g.beginPath(); g.roundRect(-13, -9 - open, 26, 9, 3); g.fill();
      g.fillStyle = '#f6c65b'; g.fillRect(-13, -2 - open, 26, 2.5); g.fillRect(-2.5, -5 - open, 5, 6);
      if (awake) {
        g.fillStyle = '#1a0508'; g.fillRect(-12, -open, 24, open + 1);
        g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { tri(g, -11 + i * 5, -open, -7 + i * 5, -open, -9 + i * 5, -open + 4); tri(g, -11 + i * 5, 1, -7 + i * 5, 1, -9 + i * 5, -3); }
        g.fillStyle = '#ff3c2e'; circle(g, -6, -7 - open, 2); circle(g, 6, -7 - open, 2);
      }
      break;
    }
    case 'imp': {
      const flap = Math.sin(ph * 22) * 0.5;
      g.translate(0, Math.sin(ph * 6) * 2);
      for (const s of [1, -1]) { g.save(); g.scale(s, 1); g.translate(r * 0.4, -r * 0.3); batWing(g, r * 1.1, flap, '#6b1a1f'); g.restore(); }
      g.fillStyle = col; circle(g, 0, 0, r * 0.85);
      horns(g, r * 0.45, -r * 0.6, r * 0.6, '#3a0d10');
      eyes(g, r * 0.32, -r * 0.1, r * 0.17, '#ffe45a');
      break;
    }
    case 'soul': {
      const w = Math.sin(ph * 3) * r * 0.2;
      g.globalAlpha = 0.86; g.fillStyle = col;
      g.beginPath(); g.arc(0, -r * 0.2, r * 0.85, Math.PI, 0);
      g.lineTo(r * 0.85, r * 0.7); g.lineTo(r * 0.4 + w, r * 1.05); g.lineTo(0, r * 0.7); g.lineTo(-r * 0.4 + w, r * 1.05); g.lineTo(-r * 0.85, r * 0.7);
      g.closePath(); g.fill();
      g.globalAlpha = 1; g.fillStyle = '#10151c';
      g.beginPath(); g.ellipse(-r * 0.3, -r * 0.25, r * 0.16, r * 0.24, 0, 0, TAU); g.ellipse(r * 0.3, -r * 0.25, r * 0.16, r * 0.24, 0, 0, TAU); g.fill();
      g.beginPath(); g.ellipse(0, r * 0.25, r * 0.14, r * 0.22, 0, 0, TAU); g.fill();
      break;
    }
    case 'hound': {
      g.rotate(e.ang);
      if (e.st === 1) glow(g, 0, 0, r * 2.4, '#ff3c1e', 0.8);
      g.fillStyle = '#6a2418';
      g.beginPath(); g.ellipse(0, 0, r * 1.25, r * 0.72, 0, 0, TAU); g.fill();
      circle(g, r * 1.05, 0, r * 0.56);
      tri(g, r * 0.9, -r * 0.4, r * 0.55, -r * 0.95, r * 1.25, -r * 0.5);
      tri(g, r * 0.9, r * 0.4, r * 0.55, r * 0.95, r * 1.25, r * 0.5);
      g.fillStyle = col;
      for (let i = 0; i < 4; i++) circle(g, -r * 0.8 + i * r * 0.45, 0, r * 0.14);
      circle(g, r * 1.25, -r * 0.22, r * 0.13); circle(g, r * 1.25, r * 0.22, r * 0.13);
      break;
    }
    case 'cultist': {
      g.fillStyle = '#3d2259';
      g.beginPath(); g.moveTo(0, -r * 1.15); g.lineTo(r * 0.95, r); g.lineTo(-r * 0.95, r); g.closePath(); g.fill();
      g.fillStyle = '#1b0f2a'; circle(g, 0, -r * 0.4, r * 0.5);
      eyes(g, r * 0.2, -r * 0.42, r * 0.11, '#ff5ad6');
      g.strokeStyle = '#6b4a2a'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(face * r * 0.95, r); g.lineTo(face * r * 0.95, -r * 0.9); g.stroke();
      glow(g, face * r * 0.95, -r * 1.05, r * (0.8 + Math.max(0, 1 - e.cd) * 0.9), '#c07bff');
      g.fillStyle = col; circle(g, face * r * 0.95, -r * 1.05, r * 0.24);
      break;
    }
    case 'brute': {
      g.fillStyle = '#5d5a66';
      g.beginPath(); g.roundRect(-r * 0.95, -r * 0.85, r * 1.9, r * 1.8, r * 0.4); g.fill();
      g.fillStyle = '#75717f'; circle(g, -r * 0.95, -r * 0.3, r * 0.42); circle(g, r * 0.95, -r * 0.3, r * 0.42);
      horns(g, r * 0.55, -r * 0.75, r * 0.7, '#3a3840');
      g.strokeStyle = '#ff7a2a'; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(-r * 0.3, r * 0.2); g.lineTo(0, r * 0.5); g.lineTo(-r * 0.1, r * 0.85); g.moveTo(r * 0.5, 0); g.lineTo(r * 0.3, r * 0.4); g.stroke();
      eyes(g, r * 0.34, -r * 0.3, r * 0.14, '#ff9a2e');
      break;
    }
    case 'whelp': {
      g.rotate(e.ang);
      const flap = Math.sin(ph * 16) * 0.6;
      for (const k of [1, -1]) { g.save(); g.scale(1, k); g.translate(0, -r * 0.2); g.rotate(-Math.PI / 2 + 0.3); batWing(g, r * 1.5, flap, '#a8401c'); g.restore(); }
      g.fillStyle = col;
      g.beginPath(); g.ellipse(0, 0, r, r * 0.55, 0, 0, TAU); g.fill();
      tri(g, -r * 0.8, -r * 0.25, -r * 0.8, r * 0.25, -r * 1.9, 0);
      circle(g, r, 0, r * 0.48);
      g.fillStyle = '#fff3a0'; circle(g, r * 1.15, -r * 0.2, r * 0.11); circle(g, r * 1.15, r * 0.2, r * 0.11);
      break;
    }
    case 'wraith': {
      const flap = Math.sin(ph * 5) * 0.25;
      g.translate(0, Math.sin(ph * 3) * 2);
      for (const s of [1, -1]) { g.save(); g.scale(s, 1); g.translate(r * 0.3, -r * 0.3); featherWing(g, r * 1.7, flap, '#6e6880', '#3d384a', 5); g.restore(); }
      g.fillStyle = col;
      g.beginPath(); g.moveTo(-r * 0.6, -r * 0.2); g.lineTo(r * 0.6, -r * 0.2); g.lineTo(r * 0.25, r * 1.3); g.lineTo(0, r * 0.9); g.lineTo(-r * 0.25, r * 1.3); g.closePath(); g.fill();
      circle(g, 0, -r * 0.5, r * 0.55);
      g.fillStyle = '#0b0710';
      g.fillRect(-r * 0.32, -r * 0.6, r * 0.2, r * 0.5); g.fillRect(r * 0.12, -r * 0.6, r * 0.2, r * 0.5);
      g.strokeStyle = '#4a4458'; g.lineWidth = 1.3;
      g.beginPath(); g.ellipse(0, -r * 1.25, r * 0.5, r * 0.16, 0.2, 0.4, Math.PI * 1.5); g.stroke();
      break;
    }
    case 'pitlord':
    case 'balor': {
      const flap = Math.sin(ph * 4) * 0.25, boss = e.type === 'balor';
      if (boss) glow(g, 0, 0, r * 2.4, '#ff5a1e', 0.5);
      for (const s of [1, -1]) { g.save(); g.scale(s, 1); g.translate(r * 0.4, -r * 0.4); batWing(g, r * 1.7, flap, '#4a0f16'); g.restore(); }
      g.fillStyle = boss ? '#8a1a1a' : col;
      g.beginPath(); g.ellipse(0, r * 0.1, r * 0.85, r * 0.95, 0, 0, TAU); g.fill();
      circle(g, 0, -r * 0.55, r * 0.5);
      horns(g, r * 0.35, -r * 0.8, r * 0.75, '#1f0a0c');
      eyes(g, r * 0.2, -r * 0.58, r * 0.09, '#ffd84a');
      g.fillStyle = '#1f0a0c'; g.fillRect(-r * 0.22, -r * 0.36, r * 0.44, r * 0.07);
      if (boss) for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i - 2) * 0.35, fl = r * (0.5 + 0.2 * Math.sin(ph * 9 + i));
        glow(g, Math.cos(a) * r * 0.75, -r * 0.55 + Math.sin(a) * r * 0.75, fl, '#ff8a2a');
      }
      break;
    }
    case 'vyrnax': {
      g.rotate(e.ang);
      const flap = Math.sin(ph * 5) * 0.35;
      glow(g, 0, 0, r * 2.2, '#ff7a1e', 0.35);
      g.strokeStyle = '#4a444e'; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-r * 0.7, 0);
      for (let i = 1; i <= 6; i++) g.lineTo(-r * 0.7 - i * r * 0.28, Math.sin(ph * 4 + i * 0.8) * r * 0.16 * i * 0.5);
      g.lineWidth = r * 0.22; g.stroke();
      for (const k of [1, -1]) { g.save(); g.scale(1, k); g.translate(-r * 0.1, -r * 0.3); g.rotate(-Math.PI / 2 + 0.25); batWing(g, r * 1.9, flap, '#3d3742'); g.restore(); }
      g.fillStyle = '#5c5560';
      g.beginPath(); g.ellipse(0, 0, r * 0.95, r * 0.5, 0, 0, TAU); g.fill();
      g.fillStyle = '#c2591c';
      g.beginPath(); g.ellipse(0, 0, r * 0.7, r * 0.2, 0, 0, TAU); g.fill();
      g.fillStyle = '#6a626e';
      g.beginPath(); g.ellipse(r * 1.05, 0, r * 0.45, r * 0.3, 0, 0, TAU); g.fill();
      tri(g, r * 0.85, -r * 0.2, r * 0.55, -r * 0.55, r * 1.05, -r * 0.25);
      tri(g, r * 0.85, r * 0.2, r * 0.55, r * 0.55, r * 1.05, r * 0.25);
      g.fillStyle = '#ffb347'; circle(g, r * 1.2, -r * 0.14, r * 0.07); circle(g, r * 1.2, r * 0.14, r * 0.07);
      if (e.act === 'breath') glow(g, r * 1.5, 0, r * 0.9, '#ff8a2a');
      break;
    }
    case 'inquisitor': {
      const flap = Math.sin(ph * 2.5) * 0.15;
      glow(g, 0, -r * 0.3, r * 2.6, '#ffe9a8', 0.4);
      for (const s of [1, -1]) for (let k = 0; k < 3; k++) {
        g.save(); g.scale(s, 1); g.translate(r * 0.2, -r * 0.5 + k * r * 0.35); g.rotate(k * 0.5 - 0.1);
        featherWing(g, r * (1.6 - k * 0.3), flap, '#f4ecd8', '#d8c48a', 6); g.restore();
      }
      g.fillStyle = '#d8c48a';
      g.beginPath(); g.moveTo(-r * 0.5, -r * 0.4); g.lineTo(r * 0.5, -r * 0.4); g.lineTo(r * 0.3, r * 1.2); g.lineTo(-r * 0.3, r * 1.2); g.closePath(); g.fill();
      g.fillStyle = '#f4ecd8'; circle(g, 0, -r * 0.65, r * 0.38);
      g.fillStyle = '#ff4a3c'; g.fillRect(-r * 0.24, -r * 0.7, r * 0.48, r * 0.08);
      g.strokeStyle = '#ffe08a'; g.lineWidth = 3;
      g.beginPath(); g.arc(0, -r * 0.65, r * 0.7, 0, TAU); g.stroke();
      break;
    }
    case 'deceiver': {
      // He wears the wings he swindled out of her.
      const flap = Math.sin(ph * 2.8) * 0.18;
      glow(g, 0, 0, r * 2.6, '#8a3cff', 0.45);
      for (const s of [1, -1]) { g.save(); g.scale(s, 1); g.translate(r * 0.2, -r * 0.4); featherWing(g, r * 1.9, flap, '#fffaf0', '#ffe2a0', 8); g.restore(); }
      g.fillStyle = '#1c1028';
      g.beginPath(); g.moveTo(-r * 0.55, -r * 0.4); g.lineTo(r * 0.55, -r * 0.4); g.lineTo(r * 0.8, r * 1.2); g.lineTo(0, r); g.lineTo(-r * 0.8, r * 1.2); g.closePath(); g.fill();
      g.fillStyle = '#5a2d6b'; circle(g, 0, -r * 0.6, r * 0.42);
      horns(g, r * 0.3, -r * 0.85, r * 0.85, '#120a1a');
      eyes(g, r * 0.16, -r * 0.64, r * 0.07, '#ffe45a');
      g.strokeStyle = '#ffe45a'; g.lineWidth = 1.6;
      g.beginPath(); g.arc(0, -r * 0.55, r * 0.22, 0.25, Math.PI - 0.25); g.stroke();
      break;
    }
  }
  g.restore();
}

/** Small glyph for cards and the build bar. Draws into a size×size box at the origin. */
export function drawIcon(g: Ctx, id: string, s: number): void {
  const c = s / 2;
  g.save();
  g.lineCap = 'round'; g.lineJoin = 'round';
  const line = (col: string, w: number, pts: number[]) => {
    g.strokeStyle = col; g.lineWidth = w * s;
    g.beginPath(); g.moveTo(pts[0] * s, pts[1] * s);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i] * s, pts[i + 1] * s);
    g.stroke();
  };
  switch (id) {
    case 'blade':
      glow(g, c, c, c, '#ff3c2e', 0.6);
      line('#e6e9f2', 0.1, [0.26, 0.74, 0.8, 0.2]); line('#d8a94a', 0.08, [0.22, 0.56, 0.44, 0.78]); line('#7a1c24', 0.09, [0.2, 0.8, 0.28, 0.72]);
      break;
    case 'lance':
      glow(g, c, c, c, '#ffe9a8', 0.8);
      line('#fff6d0', 0.07, [0.18, 0.82, 0.78, 0.22]);
      g.fillStyle = '#fff6d0'; tri(g, 0.9 * s, 0.1 * s, 0.62 * s, 0.24 * s, 0.76 * s, 0.38 * s);
      break;
    case 'breath':
      glow(g, c, c * 1.1, c, '#ff7a1e', 0.9);
      g.fillStyle = '#ff9a2e'; g.beginPath(); g.moveTo(c, 0.12 * s); g.quadraticCurveTo(0.9 * s, 0.55 * s, c, 0.88 * s); g.quadraticCurveTo(0.1 * s, 0.55 * s, c, 0.12 * s); g.fill();
      g.fillStyle = '#ffe08a'; g.beginPath(); g.moveTo(c, 0.42 * s); g.quadraticCurveTo(0.68 * s, 0.66 * s, c, 0.84 * s); g.quadraticCurveTo(0.32 * s, 0.66 * s, c, 0.42 * s); g.fill();
      break;
    case 'hex': {
      glow(g, c, c, c, '#8a3cff', 0.7);
      g.strokeStyle = '#c79bff'; g.lineWidth = 0.05 * s;
      g.beginPath(); g.arc(c, c, 0.36 * s, 0, TAU); g.stroke();
      g.beginPath();
      for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i * TAU * 0.4; g.lineTo(c + Math.cos(a) * 0.34 * s, c + Math.sin(a) * 0.34 * s); }
      g.stroke();
      break;
    }
    case 'halo':
      glow(g, c, c, c, '#ffe9a8', 0.7);
      g.strokeStyle = '#ffe08a'; g.lineWidth = 0.09 * s;
      g.beginPath(); g.ellipse(c, c, 0.34 * s, 0.16 * s, -0.3, 0.5, TAU - 0.4); g.stroke();
      break;
    case 'pillar':
      glow(g, c, c, c, '#ff5a1e', 0.9);
      g.fillStyle = '#ff7a2a'; g.fillRect(0.36 * s, 0.1 * s, 0.28 * s, 0.72 * s);
      g.fillStyle = '#ffe08a'; g.fillRect(0.44 * s, 0.1 * s, 0.12 * s, 0.72 * s);
      line('#8a2a14', 0.08, [0.2, 0.86, 0.8, 0.86]);
      break;
    case 'wyrm':
      glow(g, c, c, c, '#ff7a1e', 0.5);
      g.translate(c, c); drawDrake(g, 0.1, 1, false);
      break;
    case 'chrono':
      glow(g, c, c, c, '#7fd8ff', 0.7);
      g.fillStyle = '#bfeaff'; tri(g, 0.25 * s, 0.15 * s, 0.75 * s, 0.15 * s, c, c); tri(g, 0.25 * s, 0.85 * s, 0.75 * s, 0.85 * s, c, c);
      line('#7fd8ff', 0.06, [0.2, 0.13, 0.8, 0.13]); line('#7fd8ff', 0.06, [0.2, 0.87, 0.8, 0.87]);
      break;
    case 'hole':
      glow(g, c, c, c, '#8a5cff', 1);
      g.fillStyle = '#05020a'; circle(g, c, c, 0.24 * s);
      g.strokeStyle = '#c9b3ff'; g.lineWidth = 0.05 * s;
      g.beginPath(); g.ellipse(c, c, 0.4 * s, 0.14 * s, -0.4, 0, TAU); g.stroke();
      break;
    case 'aegis':
      glow(g, c, c, c, '#ffe9a8', 0.6);
      g.fillStyle = '#e8d08a'; g.beginPath(); g.moveTo(c, 0.12 * s); g.lineTo(0.82 * s, 0.26 * s); g.quadraticCurveTo(0.8 * s, 0.7 * s, c, 0.9 * s); g.quadraticCurveTo(0.2 * s, 0.7 * s, 0.18 * s, 0.26 * s); g.closePath(); g.fill();
      line('#fffaf0', 0.07, [0.5, 0.3, 0.5, 0.7]); line('#fffaf0', 0.07, [0.34, 0.44, 0.66, 0.44]);
      break;
    case 'wrath':
      line('#ff4a3c', 0.09, [0.25, 0.2, 0.4, 0.8]); line('#ff4a3c', 0.09, [0.45, 0.16, 0.56, 0.84]); line('#ff4a3c', 0.09, [0.66, 0.2, 0.74, 0.8]);
      break;
    case 'haste':
      g.strokeStyle = '#ffe08a'; g.lineWidth = 0.1 * s;
      g.beginPath(); g.arc(c, 0.62 * s, 0.34 * s, Math.PI * 1.1, Math.PI * 1.75); g.stroke();
      line('#fff6d0', 0.05, [0.7, 0.5, 0.84, 0.66]);
      break;
    case 'wingspan':
      g.translate(0.14 * s, 0.6 * s); featherWing(g, 0.72 * s, 0, '#f4ecd8', '#d8c48a', 6);
      break;
    case 'heart':
      glow(g, c, c, c, '#ff5a1e', 0.6);
      g.fillStyle = '#e0452a';
      g.beginPath(); g.moveTo(c, 0.84 * s); g.bezierCurveTo(0.02 * s, 0.5 * s, 0.26 * s, 0.08 * s, c, 0.34 * s); g.bezierCurveTo(0.74 * s, 0.08 * s, 0.98 * s, 0.5 * s, c, 0.84 * s); g.fill();
      break;
    case 'tome':
      g.fillStyle = '#4a1f6b'; g.beginPath(); g.roundRect(0.2 * s, 0.16 * s, 0.6 * s, 0.7 * s, 0.05 * s); g.fill();
      g.fillStyle = '#e8dcc0'; g.fillRect(0.28 * s, 0.76 * s, 0.5 * s, 0.06 * s);
      g.fillStyle = '#c79bff'; circle(g, c, 0.44 * s, 0.1 * s);
      break;
    case 'greed': case 'ember':
      glow(g, c, c, c, '#ff9a2e', 0.6);
      g.fillStyle = '#ff9a2e'; circle(g, c, c, 0.3 * s);
      g.fillStyle = '#ffe08a'; circle(g, c, c, 0.16 * s);
      break;
    case 'stride':
      g.fillStyle = '#7fd8ff';
      g.beginPath(); g.moveTo(0.6 * s, 0.1 * s); g.lineTo(0.28 * s, 0.54 * s); g.lineTo(0.48 * s, 0.54 * s); g.lineTo(0.38 * s, 0.9 * s); g.lineTo(0.74 * s, 0.42 * s); g.lineTo(0.54 * s, 0.42 * s); g.closePath(); g.fill();
      break;
    case 'scale':
      g.fillStyle = '#8b8791';
      for (const [x, y] of [[0.36, 0.34], [0.64, 0.34], [0.5, 0.58]]) { g.beginPath(); g.arc(x * s, y * s, 0.17 * s, 0, Math.PI); g.lineTo(x * s, (y - 0.14) * s); g.fill(); }
      break;
    case 'twin':
      g.strokeStyle = '#ffe9a8'; g.lineWidth = 0.07 * s; g.beginPath(); g.arc(0.4 * s, c, 0.22 * s, 0, TAU); g.stroke();
      g.strokeStyle = '#ff5a3c'; g.beginPath(); g.arc(0.6 * s, c, 0.22 * s, 0, TAU); g.stroke();
      break;
    case 'choir':
      glow(g, c, c, c, '#ff9df0', 0.7);
      g.fillStyle = '#ffd0f6'; circle(g, 0.36 * s, 0.7 * s, 0.11 * s); circle(g, 0.68 * s, 0.62 * s, 0.11 * s);
      line('#ffd0f6', 0.06, [0.46, 0.7, 0.46, 0.24, 0.78, 0.16, 0.78, 0.62]);
      break;
    case 'sermon':
      glow(g, c, c, c, '#ffe9a8', 0.5);
      g.strokeStyle = '#ffe9a8'; g.lineWidth = 0.05 * s; g.beginPath(); g.arc(c, c, 0.36 * s, 0, TAU); g.stroke();
      g.fillStyle = '#d8402e'; circle(g, c, 0.58 * s, 0.1 * s);
      line('#fff6d0', 0.06, [0.5, 0.16, 0.5, 0.4]); line('#fff6d0', 0.06, [0.4, 0.32, 0.5, 0.42, 0.6, 0.32]);
      break;
    case 'flail':
      line('#8b8791', 0.05, [0.18, 0.82, 0.3, 0.66, 0.36, 0.52, 0.5, 0.42]);
      g.fillStyle = '#b8b4c0'; circle(g, 0.64 * s, 0.34 * s, 0.18 * s);
      for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; line('#e6e9f2', 0.05, [0.64 + Math.cos(a) * 0.18, 0.34 + Math.sin(a) * 0.18, 0.64 + Math.cos(a) * 0.29, 0.34 + Math.sin(a) * 0.29]); }
      break;
    case 'pact':
      glow(g, c, c, c, '#e0283c', 0.7);
      g.fillStyle = '#e0283c'; g.beginPath(); g.moveTo(c, 0.12 * s); g.bezierCurveTo(0.92 * s, 0.62 * s, 0.7 * s, 0.9 * s, c, 0.9 * s); g.bezierCurveTo(0.3 * s, 0.9 * s, 0.08 * s, 0.62 * s, c, 0.12 * s); g.fill();
      g.fillStyle = '#ff9aa4'; circle(g, 0.42 * s, 0.62 * s, 0.06 * s);
      break;
    case 'hoard':
      glow(g, c, c, c, '#ffd84a', 0.6);
      for (let i = 0; i < 3; i++) { g.fillStyle = '#b8862a'; g.beginPath(); g.ellipse(c, (0.74 - i * 0.18) * s, 0.3 * s, 0.11 * s, 0, 0, TAU); g.fill(); g.fillStyle = '#ffd84a'; g.beginPath(); g.ellipse(c, (0.7 - i * 0.18) * s, 0.3 * s, 0.11 * s, 0, 0, TAU); g.fill(); }
      break;
    case 'mirror':
      g.fillStyle = '#e8e0f0'; g.beginPath(); g.arc(0.4 * s, 0.4 * s, 0.14 * s, 0, TAU); g.fill(); g.fillRect(0.28 * s, 0.56 * s, 0.24 * s, 0.3 * s);
      g.fillStyle = '#3a2a5a'; g.beginPath(); g.arc(0.64 * s, 0.4 * s, 0.14 * s, 0, TAU); g.fill(); g.fillRect(0.52 * s, 0.56 * s, 0.24 * s, 0.3 * s);
      line('#b9a8ff', 0.03, [0.52, 0.14, 0.52, 0.9]);
      break;
    case 'scales':
      glow(g, c, c, c, '#ffe9a8', 0.5);
      line('#f6c65b', 0.06, [0.5, 0.14, 0.5, 0.86]); line('#f6c65b', 0.06, [0.16, 0.34, 0.84, 0.22]); line('#f6c65b', 0.06, [0.34, 0.86, 0.66, 0.86]);
      g.strokeStyle = '#f6c65b'; g.lineWidth = 0.05 * s;
      g.beginPath(); g.arc(0.2 * s, 0.5 * s, 0.14 * s, 0, Math.PI); g.stroke(); g.beginPath(); g.arc(0.8 * s, 0.38 * s, 0.14 * s, 0, Math.PI); g.stroke();
      break;
    case 'rapture':
      glow(g, c, c, c, '#b89cff', 0.7);
      for (const x of [0.28, 0.5, 0.72]) { line('#d6c4ff', 0.06, [x, 0.8, x, 0.28]); line('#d6c4ff', 0.06, [x - 0.1, 0.4, x, 0.26, x + 0.1, 0.4]); }
      break;
    case 'chain':
      glow(g, c, c, c, '#ff5a3c', 0.7);
      line('#ffd0b0', 0.08, [0.62, 0.1, 0.32, 0.48, 0.54, 0.5, 0.34, 0.9]);
      break;
    case 'egg':
      glow(g, c, c * 1.1, c, '#ff7a1e', 0.7);
      g.fillStyle = '#e8c090'; g.beginPath(); g.ellipse(c, 0.54 * s, 0.26 * s, 0.34 * s, 0, 0, TAU); g.fill();
      g.fillStyle = '#c2591c'; circle(g, 0.42 * s, 0.44 * s, 0.05 * s); circle(g, 0.58 * s, 0.62 * s, 0.06 * s); circle(g, 0.44 * s, 0.7 * s, 0.04 * s);
      break;
    case 'thorns':
      g.strokeStyle = '#8a3a2a'; g.lineWidth = 0.07 * s; g.beginPath(); g.arc(c, c, 0.26 * s, 0, TAU); g.stroke();
      for (let i = 0; i < 9; i++) { const a = (i * TAU) / 9; line('#ff4a3c', 0.05, [0.5 + Math.cos(a) * 0.26, 0.5 + Math.sin(a) * 0.26, 0.5 + Math.cos(a + 0.3) * 0.42, 0.5 + Math.sin(a + 0.3) * 0.42]); }
      break;
    case 'glass':
      g.strokeStyle = '#bfeaff'; g.lineWidth = 0.08 * s; g.beginPath(); g.ellipse(c, c, 0.34 * s, 0.18 * s, -0.2, 0, TAU); g.stroke();
      line('#ffffff', 0.03, [0.3, 0.3, 0.42, 0.46, 0.36, 0.6]); line('#ffffff', 0.03, [0.62, 0.34, 0.7, 0.5]);
      break;
    case 'dice':
      g.fillStyle = '#f3e6d0'; g.beginPath(); g.roundRect(0.2 * s, 0.2 * s, 0.6 * s, 0.6 * s, 0.1 * s); g.fill();
      g.fillStyle = '#b3202e'; for (const [x, y] of [[0.34, 0.34], [0.66, 0.34], [0.5, 0.5], [0.34, 0.66], [0.66, 0.66]]) circle(g, x * s, y * s, 0.055 * s);
      break;
    case 'vow':
      g.strokeStyle = '#9fe8ff'; g.lineWidth = 0.04 * s;
      for (const r of [0.14, 0.26, 0.38]) { g.globalAlpha = 1.1 - r * 2; g.beginPath(); g.arc(c, c, r * s, 0, TAU); g.stroke(); }
      g.globalAlpha = 1; g.fillStyle = '#e8faff'; circle(g, c, c, 0.06 * s);
      break;
    case 'furnace':
      g.fillStyle = '#3a3038'; g.beginPath(); g.roundRect(0.18 * s, 0.2 * s, 0.64 * s, 0.66 * s, 0.08 * s); g.fill();
      glow(g, c, 0.58 * s, 0.3 * s, '#ff7a1e', 1);
      g.fillStyle = '#ffb347'; g.beginPath(); g.moveTo(c, 0.34 * s); g.quadraticCurveTo(0.72 * s, 0.6 * s, c, 0.78 * s); g.quadraticCurveTo(0.28 * s, 0.6 * s, c, 0.34 * s); g.fill();
      break;
    case 'reaper':
      g.fillStyle = '#d6c8aa'; circle(g, c, 0.42 * s, 0.26 * s); g.fillRect(0.36 * s, 0.6 * s, 0.28 * s, 0.18 * s);
      g.fillStyle = '#1a0a0c'; circle(g, 0.4 * s, 0.42 * s, 0.07 * s); circle(g, 0.6 * s, 0.42 * s, 0.07 * s);
      g.fillStyle = '#ff9df0'; circle(g, 0.4 * s, 0.42 * s, 0.03 * s); circle(g, 0.6 * s, 0.42 * s, 0.03 * s);
      break;
    case 'blood': case 'hurry': case 'prodigy': case 'feather': case 'refuse':
      g.fillStyle = '#e8dcc0'; g.beginPath(); g.roundRect(0.24 * s, 0.14 * s, 0.52 * s, 0.72 * s, 0.04 * s); g.fill();
      for (const y of [0.28, 0.38, 0.48]) line('#8a7a60', 0.03, [0.32, y, 0.68, y]);
      if (id === 'refuse') { line('#b3202e', 0.08, [0.2, 0.2, 0.8, 0.8]); line('#b3202e', 0.08, [0.8, 0.2, 0.2, 0.8]); }
      else { glow(g, 0.6 * s, 0.68 * s, 0.24 * s, '#8a3cff', 1); g.fillStyle = '#8a3cff'; circle(g, 0.6 * s, 0.68 * s, 0.1 * s); }
      break;
    case 'heal':
      g.fillStyle = '#9be58a'; g.fillRect(0.42 * s, 0.2 * s, 0.16 * s, 0.6 * s); g.fillRect(0.2 * s, 0.42 * s, 0.6 * s, 0.16 * s);
      break;
  }
  g.restore();
}
