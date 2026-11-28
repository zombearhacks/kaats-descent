// The run itself: player, pickups, levelling, ascension, and the per-frame update order.
import { sfx } from './audio';
import { addFx, addMaxHp, addText, applyBurn, applyHoly, buildGrid, burst, decayCombo, dropItem, forNear, heal, hitEnemy, processBooms, queueBoom } from './combat';
import { DEALS, MAX_SLOTS, MAX_WLV, PASSIVES, PASSIVE_IDS, PassiveId, SKINS, TAG_COL, WEAPONS, WEAPON_IDS, WeaponId, upText } from './data';
import { director, separate, updateEnemies, updateEnemyShots } from './enemies';
import { moveVec, takeDash } from './input';
import { persist, save } from './save';
import { G, Item, area, emberM, hooks, magnet, maxDash, might, needFeathers, pas, regen, skin, speed, xpFor, xpM } from './state';
import { TAU, lerp, rand, shuffle } from './util';
import { runWeapons, updateShots, updateZones } from './weapons';

export interface Choice {
  kind: 'weapon' | 'passive' | 'evo' | 'heal' | 'ember' | 'deal';
  id: string; name: string; label: string; desc: string; hint: string; col: string;
}
export interface Summary {
  time: number; kills: number; level: number; combo: number; ember: number; bosses: number;
  best: boolean; won: boolean; form: string | null; unlocked: string[];
}

function ascend(): void {
  const p = G.p, fallen = G.sin > G.grace, col = fallen ? '#b06cff' : '#fff1b0';
  G.ascended = fallen ? 'fallen' : 'seraph';
  G.ascAnim = 0; G.slowT = 1.8; G.flash = 1; G.flashCol = col; G.shake = 20; G.novaT = 6;
  addMaxHp(30); p.hp = p.maxHp; p.inv = 3.5;
  G.eshots = [];
  queueBoom({ x: p.x, y: p.y, r: 620, dmg: 400 * might(), tag: fallen ? 'infernal' : 'celestial', holy: fallen ? 0 : 3, burn: fallen ? 3 : 0, kb: 520, col });
  for (let i = 0; i < 46; i++) {
    const a = rand(0, TAU), s = rand(60, 330);
    addFx({ k: 'feather', x: p.x, y: p.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: rand(1.2, 2.4), r: rand(4, 7), col: fallen ? '#2a1838' : '#fff7e0', rot: a });
  }
  save.ascensions++; persist();
  hooks.banner(fallen ? 'ASCENSION — wings of black flame. The Fallen Seraph rises.' : 'ASCENSION — her wings are her own again. The Archangel rises.', 'ascend');
  sfx('ascend');
}

function collect(it: Item): void {
  const p = G.p;
  it.dead = true;
  switch (it.type) {
    case 'gem':
      G.xp += it.v * xpM(); sfx('pick');
      if (pas('furnace') && ++G.souls >= 46 - 6 * pas('furnace')) {
        G.souls = 0;
        queueBoom({ x: p.x, y: p.y, r: 140 * area(), dmg: 30 * pas('furnace') * might(), tag: 'infernal', burn: 2, kb: 120, col: '#ff7a2a' });
      }
      while (G.xp >= G.xpNext) { G.xp -= G.xpNext; G.level++; G.xpNext = xpFor(G.level); G.pending++; }
      break;
    case 'ember': G.ember += it.v; sfx('ember'); break;
    case 'heart': heal(30); sfx('level'); break;
    case 'magnet':
      for (const g of G.items) if (g.type === 'gem' || g.type === 'ember') g.pull = true;
      hooks.banner('Soul vortex! Every soul on the field flies to her.'); sfx('level');
      break;
    case 'bomb':
      G.flash = 0.8; G.flashCol = '#fff1b0'; G.shake = 14;
      for (const e of [...G.vis]) hitEnemy(e, e.elite ? 300 * might() : e.hp + 1, 'celestial');
      hooks.banner('Wrath of Heaven! The field is scoured clean.'); sfx('bossdie');
      break;
    case 'chest': G.chests++; break;
    case 'feather':
      G.feathers++; sfx('feather');
      burst(p.x, p.y, '#fff7e0', 18, 200, 'feather');
      if (G.feathers >= needFeathers() && !G.ascended) ascend();
      else hooks.banner(`A feather of her true wings — ${G.feathers} of ${needFeathers()}.`, 'boss');
      break;
  }
}

function updatePlayer(dt: number): void {
  const p = G.p, mv = moveVec(), ml = Math.hypot(mv.x, mv.y), sp = speed(), asc = !!G.ascended;
  if (ml > 0.05) { p.dx = mv.x / ml; p.dy = mv.y / ml; if (Math.abs(mv.x) > 0.05) p.face = mv.x > 0 ? 1 : -1; }
  const dashCd = asc ? 1.8 : 2.5;
  if (takeDash() && p.dashN > 0 && p.dashT <= 0) {
    p.dashN--; p.dashT = asc ? 0.26 : 0.18; p.ddx = p.dx; p.ddy = p.dy;
    p.inv = Math.max(p.inv, p.dashT + 0.15);
    if (p.dashCd <= 0) p.dashCd = dashCd;
    sfx('dash');
  }
  if (p.dashN < maxDash() && (p.dashCd -= dt) <= 0) { p.dashN++; p.dashCd = p.dashN < maxDash() ? dashCd : 0; }
  if (p.dashT > 0) {
    p.dashT -= dt;
    p.x += p.ddx * sp * 4.4 * dt; p.y += p.ddy * sp * 4.4 * dt;
    addFx(asc
      ? { k: 'feather', x: p.x, y: p.y, vx: rand(-30, 30), vy: rand(-30, 30), life: 0.7, r: 5, col: G.ascended === 'fallen' ? '#3a2050' : '#fff7e0', rot: rand(0, TAU) }
      : { k: 'smoke', x: p.x, y: p.y, life: 0.4, r: 12, col: '#5a1a22' });
    // Ascended flight scorches whatever she passes through.
    if (asc) forNear(p.x, p.y, 80, e => {
      if (e.touchCd > 0 || Math.hypot(e.x - p.x, e.y - p.y) > 38 + e.r) return;
      e.touchCd = 0.3;
      hitEnemy(e, 45 * might(), G.ascended === 'fallen' ? 'infernal' : 'celestial', p.ddx, p.ddy, 200);
      if (G.ascended === 'fallen') applyBurn(e, 2); else applyHoly(e, 2);
    });
  } else {
    p.x += mv.x * sp * dt; p.y += mv.y * sp * dt;
  }
  G.still = ml < 0.05 && p.dashT <= 0 ? G.still + dt : 0;
  p.moving = lerp(p.moving, ml, Math.min(1, dt * 8));
  p.anim += dt; p.inv -= dt;
  const rg = regen();
  if (rg && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + rg * dt);
  if (asc) {
    G.ascAnim += dt;
    if (Math.random() < dt * 5) addFx({ k: 'feather', x: p.x + rand(-28, 28), y: p.y + rand(-20, 10), vx: rand(-12, 12), vy: rand(10, 30), life: 1.4, r: 4, col: G.ascended === 'fallen' ? '#3a2050' : '#fff7e0', rot: rand(0, TAU) });
    if ((G.novaT -= dt) <= 0) {
      G.novaT = 6;
      const f = G.ascended === 'fallen';
      queueBoom({ x: p.x, y: p.y, r: 210 * area(), dmg: 40 * might(), tag: f ? 'infernal' : 'celestial', holy: f ? 0 : 2, burn: f ? 2 : 0, curse: f ? 6 : 0, kb: 160, col: f ? '#b06cff' : '#fff1b0' });
    }
  }
}

function updateItems(dt: number): void {
  const p = G.p, mag = magnet();
  for (const it of G.items) {
    const dx = p.x - it.x, dy = p.y - it.y, d = Math.hypot(dx, dy) || 1;
    it.ph += dt;
    if (!it.pull && d < (it.type === 'chest' || it.type === 'feather' ? 40 : mag)) it.pull = true;
    if (it.pull) {
      it.sp = (it.sp || (it.type === 'feather' ? 40 : 140)) + (it.type === 'feather' ? 160 : 1000) * dt;
      const step = Math.min(d, it.sp * dt);
      it.x += (dx / d) * step; it.y += (dy / d) * step;
    }
    if (d < p.r + 10) collect(it);
  }
  G.items = G.items.filter(i => !i.dead);
}

function updateFx(dt: number): void {
  const drag = Math.pow(0.05, dt);
  for (const f of G.fx) {
    f.life -= dt;
    if (f.k === 'bolt') continue; // vx,vy hold the bolt's far end, not a velocity
    f.x += f.vx * dt; f.y += f.vy * dt;
    if (f.k === 'dot' || f.k === 'spark' || f.k === 'shard') { f.vx *= drag; f.vy *= drag; }
    else if (f.k === 'flame') { f.vx *= Math.pow(0.2, dt); f.vy *= Math.pow(0.2, dt); f.vy -= 40 * dt; }
    else if (f.k === 'feather') { f.vx *= Math.pow(0.15, dt); f.vy = lerp(f.vy, 26, Math.min(1, dt * 2)); f.rot += dt * 2; f.x += Math.sin(f.life * 5) * 14 * dt; }
  }
  G.fx = G.fx.filter(f => f.life > 0);
  for (const t of G.texts) { t.life -= dt; t.y -= (t.big ? 44 : 30) * dt; }
  G.texts = G.texts.filter(t => t.life > 0);
}

export function update(dt: number): void {
  G.t += dt;
  if (G.t >= G.nextDeal) { G.nextDeal += 180; G.dealDue = true; }
  G.shake = Math.max(0, G.shake - 34 * dt);
  G.flash = Math.max(0, G.flash - 1.6 * dt);
  updatePlayer(dt);
  decayCombo(dt);
  director(dt);
  updateEnemies(dt);
  buildGrid();
  separate();
  runWeapons(dt);
  updateShots(dt);
  updateZones(dt);
  processBooms(dt);
  updateEnemyShots(dt);
  G.enemies = G.enemies.filter(e => !e.dead);
  updateItems(dt);
  updateFx(dt);
}

// ---- level-ups ----
const evoReady = (id: WeaponId) => (G.weapons[id] || 0) >= MAX_WLV && !G.evo[id] && !!G.passives[WEAPONS[id].evo.needs];

function evoChoice(id: WeaponId): Choice {
  const d = WEAPONS[id];
  return { kind: 'evo', id, name: d.evo.name, label: 'Evolution', desc: d.evo.desc, hint: `${d.name} + ${PASSIVES[d.evo.needs].name}`, col: '#f6c65b' };
}
function weaponChoice(id: WeaponId): Choice {
  const d = WEAPONS[id], l = G.weapons[id] || 0;
  return {
    kind: 'weapon', id, name: d.name, label: l ? `Level ${l + 1}` : `New · ${d.kind}`, desc: l ? upText(id, l) : d.desc,
    hint: G.evo[id] ? '' : `Evolves with ${PASSIVES[d.evo.needs].name}`, col: TAG_COL[d.tag],
  };
}
function passiveChoice(id: PassiveId): Choice {
  const d = PASSIVES[id], l = G.passives[id] || 0;
  const pairs = WEAPON_IDS.filter(w => WEAPONS[w].evo.needs === id).map(w => WEAPONS[w].name);
  return { kind: 'passive', id, name: d.name, label: l ? `Level ${l + 1}` : 'New · Relic', desc: d.desc, hint: pairs.length ? `Evolves ${pairs.join(' / ')}` : '', col: '#d9c8b0' };
}
function upgradePool(ownedOnly: boolean): { c: Choice; w: number }[] {
  const pool: { c: Choice; w: number }[] = [];
  const wFull = Object.keys(G.weapons).length >= MAX_SLOTS, pFull = Object.keys(G.passives).length >= MAX_SLOTS;
  for (const id of WEAPON_IDS) {
    const l = G.weapons[id] || 0;
    if (l >= MAX_WLV || (l === 0 && (wFull || ownedOnly))) continue;
    pool.push({ c: weaponChoice(id), w: l ? 1.6 : 1 });
  }
  for (const id of PASSIVE_IDS) {
    const l = G.passives[id] || 0;
    if (l >= PASSIVES[id].max || (l === 0 && (pFull || ownedOnly))) continue;
    pool.push({ c: passiveChoice(id), w: l ? 1.3 : 1 });
  }
  return pool;
}
function draw(pool: { c: Choice; w: number }[]): Choice | null {
  let tot = 0;
  for (const o of pool) tot += o.w;
  if (!pool.length) return null;
  let r = Math.random() * tot;
  for (let i = 0; i < pool.length; i++) {
    if ((r -= pool[i].w) <= 0 || i === pool.length - 1) return pool.splice(i, 1)[0].c;
  }
  return null;
}
const FILLER: Choice[] = [
  { kind: 'heal', id: 'heal', name: 'Ambrosia', label: 'Boon', desc: 'Heal 40 health.', hint: '', col: '#9be58a' },
  { kind: 'ember', id: 'ember', name: 'Ember Cache', label: 'Boon', desc: '+10 Ember to spend at the Altar.', hint: '', col: '#ff9a2e' },
];

export function rollChoices(): Choice[] {
  const out: Choice[] = WEAPON_IDS.filter(evoReady).slice(0, 2).map(evoChoice);
  const pool = upgradePool(false);
  while (out.length < 3) {
    const c = draw(pool);
    if (!c) break;
    out.push(c);
  }
  for (const f of FILLER) if (out.length < 3) out.push(f);
  return out;
}

export function applyChoice(c: Choice): void {
  const p = G.p;
  if (c.kind === 'weapon') {
    const id = c.id as WeaponId, fresh = !G.weapons[id];
    G.weapons[id] = (G.weapons[id] || 0) + 1;
    if (id === 'aegis' && fresh) p.shield = 1;
  } else if (c.kind === 'passive') {
    const id = c.id as PassiveId;
    G.passives[id] = (G.passives[id] || 0) + 1;
    if (id === 'heart') { addMaxHp(20); heal(20); }
    else if (id === 'glass') addMaxHp(-p.maxHp * 0.12);
    else if (id === 'dice') G.rerolls++;
  } else if (c.kind === 'evo') {
    G.evo[c.id as WeaponId] = true;
    if (c.id === 'aegis') p.shield = 2;
    G.flash = 0.6; G.flashCol = '#f6c65b';
    addText(p.x, p.y - 50, c.name.toUpperCase(), '#f6c65b', true);
    sfx('evo');
  } else if (c.kind === 'heal') heal(40);
  else if (c.kind === 'deal') signDeal(c.id);
  else G.ember += 10;
}

function signDeal(id: string): void {
  const p = G.p, d = G.deal;
  if (id === 'refuse') { heal(25); G.grace += 150; hooks.banner('She tears the contract in half.', 'boss'); return; }
  if (id === 'blood') { d.might *= 1.4; addMaxHp(-p.maxHp * 0.3); }
  else if (id === 'hurry') { d.haste *= 0.75; d.espd *= 1.15; }
  else if (id === 'prodigy') { d.heal *= 0.5; for (let i = 0; i < 3; i++) { G.level++; G.xpNext = xpFor(G.level); G.pending++; } }
  else if (id === 'feather') { d.bossHp *= 1.6; dropItem('feather', p.x, p.y - 50); G.items[G.items.length - 1].pull = true; }
  else if (id === 'twin') { d.amount += 1; d.taken += 4; }
  G.sin += 150; G.flash = 0.5; G.flashCol = '#8a3cff';
  hooks.banner(`Signed: ${DEALS[id].name}. Malzeth smiles.`, 'boss');
  sfx('hex');
}

/** Malzeth's contract: two offers and the option to refuse. */
export function rollDeals(): Choice[] {
  const ok = Object.keys(DEALS).filter(id =>
    id !== 'refuse' && !(id === 'feather' && (G.ascended || G.feathers >= needFeathers())) && !(id === 'blood' && skin().oneHp));
  const mk = (id: string): Choice => ({
    kind: 'deal', id, name: DEALS[id].name, label: id === 'refuse' ? 'Refuse' : 'Contract', desc: DEALS[id].desc,
    hint: id === 'refuse' ? '' : 'Signing leans her toward Sin', col: id === 'refuse' ? '#f6c65b' : '#b06cff',
  });
  return [...shuffle(ok).slice(0, 2).map(mk), mk('refuse')];
}

/** Fate's Fool never chooses: two random upgrades are applied on every level. */
export function foolPicks(): Choice[] {
  const got = shuffle(rollChoices()).slice(0, 2);
  for (const c of got) applyChoice(c);
  return got;
}

/** Reliquaries hand out 1, 3 or 5 upgrades to things she already carries; evolutions come first. */
export function openChest(): Choice[] {
  const r = Math.random(), n = r < 0.06 ? 5 : r < 0.3 || skin().fool ? 3 : 1, got: Choice[] = [];
  for (let i = 0; i < n; i++) {
    const evo = WEAPON_IDS.find(evoReady);
    const c = evo ? evoChoice(evo) : draw(upgradePool(true)) || FILLER[1];
    applyChoice(c);
    got.push(c);
  }
  G.ember += 5 * n;
  return got;
}

/** Banks the run into the save. Call exactly once per run. */
export function endRun(): Summary {
  const ember = Math.round((G.ember + G.t / 8 + G.kills / 150 + G.bossesSlain * 25 + (G.won ? 150 : 0)) * emberM());
  const best = G.t > save.best;
  save.ember += ember; save.kills += G.kills; save.runs++;
  if (best) save.best = G.t;
  if (G.won) save.wins++;
  save.bestLevel = Math.max(save.bestLevel, G.level);
  const unlocked: string[] = [];
  for (const [id, s] of Object.entries(SKINS)) {
    if (save.skins.includes(id)) continue;
    const met = { ascension: save.ascensions > 0, win: save.wins > 0, time: save.best >= 480, level: save.bestLevel >= 30 };
    if (s.needs && met[s.needs]) { save.skins.push(id); unlocked.push(s.title); }
  }
  persist();
  return { time: G.t, kills: G.kills, level: G.level, combo: G.comboBest, ember, bosses: G.bossesSlain, best, won: G.won, form: G.ascended, unlocked };
}
