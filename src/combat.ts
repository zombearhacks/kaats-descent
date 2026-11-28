// Shared combat primitives: spatial grid, damage, status effects, explosions, drops.
import { COMBO_TIERS, EN, Tag } from './data';
import { sfx } from './audio';
import { Boom, Enemy, Fx, G, Item, area, armor, critChance, dormant, durM, hooks, might, needFeathers, pas, skin, statusM, thrallM, wstat } from './state';
import { TAU, rand } from './util';

// ---- spatial grid ----
const CELL = 64;
const grid = new Map<number, Enemy[]>();
const gk = (cx: number, cy: number) => (cx + 100000) * 200003 + (cy + 100000);
export function buildGrid(): void {
  grid.clear();
  for (const e of G.enemies) {
    if (e.dead) continue;
    const k = gk(Math.floor(e.x / CELL), Math.floor(e.y / CELL));
    let a = grid.get(k);
    if (!a) { a = []; grid.set(k, a); }
    a.push(e);
  }
}
/** Calls fn for every live enemy whose cell overlaps the circle. Callers still do the exact distance test. */
export function forNear(x: number, y: number, r: number, fn: (e: Enemy) => void): void {
  const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL), y0 = Math.floor((y - r) / CELL), y1 = Math.floor((y + r) / CELL);
  for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
    const a = grid.get(gk(cx, cy));
    if (!a) continue;
    for (const e of a) if (!e.dead) fn(e);
  }
}
export function nearestEnemy(x: number, y: number, maxD: number, exclude?: number[]): Enemy | null {
  let best: Enemy | null = null, bd = maxD * maxD;
  for (const e of G.enemies) {
    if (e.dead || e.charm > 0 || dormant(e) || (exclude && exclude.includes(e.id))) continue;
    const d = (e.x - x) ** 2 + (e.y - y) ** 2;
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

// ---- fx ----
const FX_MAX = 520;
export function addFx(f: Partial<Fx> & { k: Fx['k']; x: number; y: number; life: number }): void {
  if (G.fx.length >= FX_MAX) return;
  G.fx.push({ vx: 0, vy: 0, r: 2, col: '#fff', rot: 0, max: f.life, ...f });
}
export function burst(x: number, y: number, col: string, n: number, spd = 130, k: Fx['k'] = 'dot'): void {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), s = rand(spd * 0.3, spd);
    addFx({ k, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.3, 0.6), r: rand(1.5, 3.4), col, rot: a });
  }
}
export function ringFx(x: number, y: number, r: number, col: string, life = 0.35): void {
  addFx({ k: 'ring', x, y, r, col, life });
}
export function addText(x: number, y: number, txt: string, col = '#f3e6d0', big = false): void {
  if (G.texts.length > 90 && !big) return;
  G.texts.push({ x: x + rand(-5, 5), y, txt, col, life: big ? 1.1 : 0.7, big });
}

// ---- damage ----
export function hitEnemy(e: Enemy, dmg: number, tag: Tag, kx = 0, ky = 0, kb = 0, col?: string, dot = false): void {
  // Thralls are on her side until they burn out; a sleeping mimic is just a chest.
  if (e.dead || e.charm > 0 || dormant(e)) return;
  let d = dmg, crit = false;
  if (e.curse > 0) d *= 1.3;
  if (e.humble > 0) d *= 1.5;
  if (e.ward > 0 && e.type !== 'hierophant') d *= 0.3;
  if (e.frozen > 0 || e.slow > 0) { if (G.evo.chrono) d *= 1.3; e.stasisDmg += d; }
  if (!dot && Math.random() < critChance()) { d *= 2; crit = true; }
  e.hp -= d; e.tag = tag; G.dmgDealt += d;
  if (!dot) e.flash = 0.09;
  if (kb && e.frozen <= 0) { const m = e.boss ? 0.05 : e.elite ? 0.25 : 1; e.kx += kx * kb * m; e.ky += ky * kb * m; }
  if (d >= 1) addText(e.x, e.y - e.r, String(Math.round(d)), crit ? '#ffd84a' : col, crit);
  if (e.hp <= 0) killEnemy(e);
}

export function applyBurn(e: Enemy, n: number): void {
  if (e.dead) return;
  e.burn = Math.min(8, e.burn + n); e.burnT = 3 * durM();
  react(e);
}
export function applyHoly(e: Enemy, n: number): void {
  if (e.dead) return;
  e.holy = Math.min(5, e.holy + n); e.holyT = 4 * durM();
  if (react(e)) return;
  if (e.holy >= 5) {
    e.holy = 0;
    queueBoom({ x: e.x, y: e.y, r: 62 * area(), dmg: 45 * might() * statusM() * skin().holyM, tag: 'celestial', col: '#fff1b0' });
    addText(e.x, e.y - e.r - 10, 'SMITE', '#fff1b0', true);
  }
}
export function applyCurse(e: Enemy, dur: number): void {
  if (!e.dead) e.curse = Math.max(e.curse, dur);
}
/** Heresy: the foe fights for her, immune to her weapons, then dies in a martyr's blast. */
export function applyCharm(e: Enemy, dur: number): void {
  if (e.dead || e.boss || dormant(e)) return;
  e.charm = Math.max(e.charm, e.elite ? dur * 0.5 : dur);
  e.cd = 0; e.frozen = 0; e.lift = 0;
  addText(e.x, e.y - e.r - 8, 'HERESY', '#ff9df0', true);
}
/** Humility: shrunk. Slower, weaker, fragile, and stompable. */
export function applyHumble(e: Enemy, dur: number): void {
  if (!e.dead && !e.boss) e.humble = Math.max(e.humble, dur);
}
let martyrdom = false;
function martyr(e: Enemy): void {
  e.charm = 0;
  queueBoom({ x: e.x, y: e.y, r: 66 * area(), dmg: e.maxHp * 0.4 * thrallM() + 20 * might(), tag: 'celestial', holy: G.evo.choir ? 2 : 0, col: '#ff9df0' });
  martyrdom = true;
  killEnemy(e);
  martyrdom = false;
}
export function addMaxHp(n: number): void {
  const p = G.p;
  if (skin().oneHp) return;
  p.maxHp = Math.max(10, Math.round(p.maxHp + n));
  p.hp = Math.min(p.hp, p.maxHp);
}
/** Purgatory: Hellfire and Angelfire on the same foe annihilate each other in a blast. */
function react(e: Enemy): boolean {
  if (e.burn <= 0 || e.holy <= 0 || e.reactCd > 0) return false;
  const stacks = e.burn + e.holy;
  e.burn = 0; e.holy = 0; e.reactCd = 1; G.purg++;
  queueBoom({ x: e.x, y: e.y, r: 78 * area(), dmg: (25 + 10 * stacks) * might() * statusM(), tag: 'arcane', col: '#ff9df0', kb: 120 });
  addText(e.x, e.y - e.r - 10, 'PURGATORY', '#ff9df0', true);
  sfx('purg');
  return true;
}
export function tickStatus(e: Enemy, dt: number): void {
  e.reactCd -= dt; e.touchCd -= dt; e.flash -= dt;
  if (e.humble > 0) e.humble -= dt;
  if (e.ward > 0) e.ward -= dt;
  if (e.charm > 0) { if ((e.charm -= dt) <= 0) martyr(e); return; }
  if (e.curse > 0) e.curse -= dt;
  if (e.burn > 0 && (e.burnT -= dt) <= 0) e.burn = 0;
  if (e.holy > 0 && (e.holyT -= dt) <= 0) e.holy = 0;
  if ((e.dotT -= dt) > 0) return;
  e.dotT = 0.5;
  const m = might() * statusM() * (1 + G.level * 0.04) * 0.5;
  if (e.burn > 0) hitEnemy(e, e.burn * 4 * m * skin().burnM, 'infernal', 0, 0, 0, '#ff9a4a', true);
  if (e.holy > 0) hitEnemy(e, e.holy * 3 * m * skin().holyM, 'celestial', 0, 0, 0, '#fff1b0', true);
  if (e.curse > 0 && G.evo.hex) hitEnemy(e, e.maxHp * (e.elite ? 0.003 : 0.015) * 0.5 + 2 * m, 'infernal', 0, 0, 0, '#c88bff', true);
}

// ---- explosions are queued so death chains ripple outward instead of recursing ----
export function queueBoom(b: Partial<Boom> & { x: number; y: number; r: number; dmg: number; tag: Tag }): void {
  if (G.booms.length > 220) return;
  G.booms.push({ delay: 0, burn: 0, holy: 0, curse: 0, kb: 0, col: '#ff7a3c', pct: 0, ...b });
}
export function processBooms(dt: number): void {
  if (!G.booms.length) return;
  const due: Boom[] = [], rest: Boom[] = [];
  for (const b of G.booms) { b.delay -= dt; (b.delay <= 0 && due.length < 40 ? due : rest).push(b); }
  G.booms = rest;
  for (const b of due) {
    let cursed = 0;
    forNear(b.x, b.y, b.r + 50, e => {
      const dx = e.x - b.x, dy = e.y - b.y, d = Math.hypot(dx, dy) || 1;
      if (d > b.r + e.r) return;
      if (b.curse && cursed < b.curse && e.curse <= 0) { cursed++; applyCurse(e, 5 * durM()); }
      hitEnemy(e, b.dmg + (b.pct && !e.elite ? e.maxHp * b.pct : 0), b.tag, dx / d, dy / d, b.kb);
      if (b.burn) applyBurn(e, b.burn);
      if (b.holy) applyHoly(e, b.holy);
    });
    ringFx(b.x, b.y, b.r, b.col);
    burst(b.x, b.y, b.col, Math.min(14, 4 + b.r / 12), 60 + b.r * 1.6, 'spark');
    sfx('boom');
  }
}

// ---- drops ----
export function dropItem(type: Item['type'], x: number, y: number, v = 0): void {
  G.items.push({ type, x, y, v, pull: false, sp: 0, ph: rand(0, TAU), dead: false });
}
function dropGem(x: number, y: number, v: number): void {
  if (G.items.length > 420) {
    const g = G.items[Math.floor(Math.random() * G.items.length)];
    if (g.type === 'gem') { g.v += v; return; }
  }
  dropItem('gem', x, y, v);
}

export function hexDamage(): number {
  return (G.weapons.hex ? wstat('hex').dmg * 1.3 : 18) * might() * statusM();
}

export function killEnemy(e: Enemy): void {
  if (e.dead) return;
  e.dead = true; G.kills++;
  G.combo++; G.comboT = 3;
  if (G.combo > G.comboBest) G.comboBest = G.combo;
  const tier = COMBO_TIERS.filter(([n]) => G.combo >= n).length;
  if (tier > G.tier) { G.tier = tier; hooks.banner(`${COMBO_TIERS[tier - 1][1]}!  ×${G.combo}`, 'combo'); sfx('tier'); }
  if (e.tag === 'infernal') G.sin += e.xp;
  else if (e.tag === 'celestial') G.grace += e.xp;
  else if (e.tag === 'draconic') { G.sin += e.xp * 0.5; G.grace += e.xp * 0.5; }

  const sk = skin(), col = EN[e.type].col;
  if (e.elite) {
    for (let i = 0; i < 8; i++) dropGem(e.x + rand(-34, 34), e.y + rand(-34, 34), Math.ceil(e.xp / 8));
    for (let i = 0; i < (e.boss ? 6 : 3); i++) dropItem('ember', e.x + rand(-40, 40), e.y + rand(-40, 40), e.boss ? 3 : 2);
    dropItem('chest', e.x, e.y);
  } else {
    dropGem(e.x, e.y, e.xp);
    const r = Math.random();
    if (r < 0.02) dropItem('ember', e.x + 8, e.y, 1);
    else if (r < 0.031) dropItem('heart', e.x + 8, e.y);
    else if (r < 0.033) dropItem('magnet', e.x + 8, e.y);
    else if (r < 0.034) dropItem('bomb', e.x + 8, e.y);
  }

  // Death triggers — these are where the build combos live.
  if (e.curse > 0) {
    queueBoom({ x: e.x, y: e.y, r: 56 * area() * (G.evo.hex ? 1.35 : 1), dmg: hexDamage(), tag: 'infernal', curse: sk.curseSpread, burn: Math.min(3, e.burn), col: '#b06cff', delay: 0.09 });
    if (sk.leech && Math.random() < 0.12) heal(1);
  }
  if (e.burn > 0 && sk.pyre) queueBoom({ x: e.x, y: e.y, r: 50 * area(), dmg: 10 * e.burn * might(), tag: 'draconic', burn: 1, col: '#ff9a2e', delay: 0.09 });
  if (G.ascended === 'fallen' && ++G.leech >= 10) { G.leech = 0; heal(1); }

  if (e.type === 'hydra') for (const s of [-1, 1]) G.spawnQ.push({ type: 'hydraling', x: e.x + s * 12, y: e.y + rand(-8, 8), charm: 0 });
  if (e.type === 'bloater') G.ehz.push({ type: 'pool', x: e.x, y: e.y, ang: 0, len: 62, w: 0, delay: 0.6, life: 4.6, max: 4.6, dmg: e.dmg * 0.6 });
  if (!e.elite && !martyrdom && e.type !== 'hydraling' && Math.random() < 0.04 * pas('reaper')) G.spawnQ.push({ type: e.type, x: e.x, y: e.y, charm: 5 });
  if (G.evo.hoard && Math.random() < 0.04) dropItem('ember', e.x - 8, e.y, 1);

  burst(e.x, e.y, col, e.elite ? 22 : 5, e.elite ? 220 : 130);
  if (!e.elite) addFx({ k: 'smoke', x: e.x, y: e.y, vy: -30, life: 0.5, r: e.r, col: '#2a0d10' });
  sfx('pop');

  if (e.boss) {
    if (G.boss === e) G.boss = null;
    G.bossesSlain++; G.hitstop = 0.25; G.shake = 22; G.flash = 0.7; G.flashCol = col; G.eshots = []; G.ehz = [];
    ringFx(e.x, e.y, 320, col, 0.8);
    sfx('bossdie');
    // The feather drifts to her on its own: the run's payoff must never be missable.
    if (!G.ascended && G.feathers < needFeathers()) { dropItem('feather', e.x, e.y - 30); G.items[G.items.length - 1].pull = true; }
    if (e.type === 'deceiver' && !G.won) { G.won = true; hooks.victory(); }
    else hooks.banner(`${EN[e.type].name!.split(',')[0]} is slain`, 'boss');
  }
}

export function heal(n: number): void {
  const p = G.p;
  if (p.hp >= p.maxHp) return;
  n *= G.deal.heal;
  p.hp = Math.min(p.maxHp, p.hp + n);
  addText(p.x, p.y - 30, '+' + Math.round(n), '#9be58a');
}

function syncTier(): void {
  G.tier = COMBO_TIERS.filter(([n]) => G.combo >= n).length;
}
export function decayCombo(dt: number): void {
  if (G.combo > 0 && (G.comboT -= dt) <= 0) { G.combo = 0; G.tier = 0; }
}

export function hurtPlayer(d: number): void {
  const p = G.p;
  if (p.inv > 0 || G.over) return;
  if (p.shield > 0) {
    p.shield--; p.inv = 0.7; G.shake = 6;
    const s = wstat('aegis'), R = s.radius * area();
    queueBoom({ x: p.x, y: p.y, r: R, dmg: s.dmg * might(), tag: 'celestial', holy: G.evo.aegis ? 3 : 1, kb: 320, col: '#ffe9a8' });
    G.eshots = G.eshots.filter(b => (b.x - p.x) ** 2 + (b.y - p.y) ** 2 > R * R);
    if (G.evo.aegis) heal(5);
    addText(p.x, p.y - 30, 'BLOCKED', '#ffe9a8', true);
    sfx('block');
    return;
  }
  const dmg = Math.max(1, Math.round(d - armor())) + G.deal.taken;
  p.hp -= dmg; p.inv = 0.75; G.shake = 9;
  if (pas('thorns')) queueBoom({ x: p.x, y: p.y, r: 95 * area(), dmg: 30 * pas('thorns') * might(), tag: 'infernal', burn: 1, kb: 220, col: '#ff4a3c' });
  G.combo = Math.floor(G.combo / 2); syncTier();
  addText(p.x, p.y - 30, '-' + dmg, '#ff7a6a', true);
  sfx('hurt');
  if (p.hp > 0) return;
  if (G.revives > 0) {
    G.revives--; p.hp = Math.round(p.maxHp * 0.5); p.inv = 3; G.flash = 0.8; G.flashCol = '#ffb35a';
    queueBoom({ x: p.x, y: p.y, r: 320, dmg: 200 * might(), tag: 'draconic', burn: 3, kb: 500, col: '#ffb35a' });
    G.eshots = [];
    hooks.banner('The Phoenix Feather burns. She rises again.', 'boss');
    sfx('ascend');
  } else {
    p.hp = 0; G.over = true;
    hooks.gameOver();
  }
}
