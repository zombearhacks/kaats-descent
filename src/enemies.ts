// Spawn director, enemy AI, boss attack patterns, enemy projectiles and hazards.
import { sfx } from './audio';
import { addText, burst, dropItem, forNear, heal, hitEnemy, hurtPlayer, killEnemy, queueBoom, ringFx, tickStatus } from './combat';
import { BOSS_EVERY, BOSS_ORDER, EN, EnemyId } from './data';
import { Enemy, G, area, bargain, dormant, halfH, halfW, hooks, might, thrallM, wstat } from './state';
import { TAU, pick, rand } from './util';

const MAX_E = 420;

export function spawnEnemy(type: EnemyId, x?: number, y?: number): Enemy {
  const d = EN[type], t = G.t, p = G.p;
  if (x === undefined || y === undefined) {
    const a = rand(0, TAU), R = Math.hypot(halfW(), halfH()) + 50;
    x = p.x + Math.cos(a) * R; y = p.y + Math.sin(a) * R;
  }
  const m = t / 60, late = Math.max(0, t - 600) / 60;
  const cycle = Math.floor(G.bossIdx / BOSS_ORDER.length);
  const hp = d.boss
    ? d.hp * (1 + cycle * 1.6) * (1 + late * 0.15) * G.deal.bossHp
    : d.hp * (1 + m * 0.5 + m * m * 0.08 + Math.pow(late, 1.5) * 0.6) * rand(0.92, 1.08);
  const e: Enemy = {
    id: G.id++, type, x, y, r: d.r, hp, maxHp: hp, spd: d.spd * rand(0.92, 1.08),
    dmg: Math.round(d.dmg * (1 + (t / 300) * 0.5)), xp: d.xp, elite: !!d.elite, boss: !!d.boss, dead: false, gone: false,
    kx: 0, ky: 0, flash: 0, ph: rand(0, 10), seed: rand(0, TAU), ang: 0, tag: 'arcane',
    burn: 0, burnT: 0, holy: 0, holyT: 0, curse: 0, frozen: 0, slow: 0, stasisDmg: 0, reactCd: 0, dotT: rand(0, 0.5), touchCd: 0, flailT: 0,
    charm: 0, humble: 0, lift: 0, liftMax: 0, liftDmg: 0, bounce: 0, ward: 0,
    st: 0, stT: 0, cd: rand(1.5, 3), ax: 0, ay: 0, act: null, actT: 0, actN: 0, actA: 0, cycle,
  };
  G.enemies.push(e);
  return e;
}

function pickType(): EnemyId {
  const t = G.t;
  const ramp = (from: number, over: number, max: number) => (t > from ? Math.min(max, (t - from) / over) : 0);
  const w: [EnemyId, number][] = [
    ['imp', Math.max(0.3, 1 - t / 240)],
    ['soul', 0.5 + ramp(10, 60, 0.5)],
    ['hound', ramp(45, 50, 0.8)],
    ['cultist', ramp(95, 60, 0.6)],
    ['brute', ramp(160, 80, 0.6)],
    ['wraith', ramp(250, 80, 0.8)],
    ['bloater', ramp(130, 80, 0.35)],
    ['hydra', ramp(190, 80, 0.45)],
    ['hierophant', ramp(220, 80, 0.2)],
    ['eye', ramp(320, 80, 0.3)],
  ];
  let tot = 0;
  for (const [, v] of w) tot += v;
  let r = Math.random() * tot;
  for (const [k, v] of w) { r -= v; if (r <= 0) return k; }
  return 'imp';
}

function swarm(): void {
  const p = G.p, kind = Math.floor(G.t / 45) % 3, extra = Math.floor(G.t / 40);
  if (kind === 0) {
    const n = 22 + extra, R = Math.max(halfW(), halfH()) + 30;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; spawnEnemy('imp', p.x + Math.cos(a) * R, p.y + Math.sin(a) * R); }
    hooks.banner('An imp ring closes in from every side.');
  } else if (kind === 1) {
    const n = 16 + extra, a = rand(0, TAU), R = Math.hypot(halfW(), halfH()) + 60;
    for (let i = 0; i < n; i++) {
      const off = (i - n / 2) * 30;
      const e = spawnEnemy('whelp', p.x + Math.cos(a) * (R + (i % 3) * 30) - Math.sin(a) * off, p.y + Math.sin(a) * (R + (i % 3) * 30) + Math.cos(a) * off);
      e.ax = -Math.cos(a); e.ay = -Math.sin(a);
    }
    hooks.banner('A flight of dragon whelps screams overhead.');
  } else {
    const n = 18 + extra, a = pick([0, Math.PI / 2, Math.PI, -Math.PI / 2]), R = (a % Math.PI === 0 ? halfW() : halfH()) + 40;
    for (let i = 0; i < n; i++) {
      const off = (i - n / 2) * 34;
      spawnEnemy('soul', p.x + Math.cos(a) * R - Math.sin(a) * off, p.y + Math.sin(a) * R + Math.cos(a) * off);
    }
    hooks.banner('A tide of the damned rolls in.');
  }
}

export function director(dt: number): void {
  const t = G.t, p = G.p;
  for (const q of G.spawnQ.splice(0)) {
    const e = spawnEnemy(q.type, q.x, q.y);
    if (q.charm) { e.charm = q.charm; burst(e.x, e.y, '#ff9df0', 8, 120); }
  }
  if (t >= G.nextMimic) {
    G.nextMimic += 110;
    const a = rand(0, TAU), d = rand(380, 520);
    spawnEnemy('mimic', p.x + Math.cos(a) * d, p.y + Math.sin(a) * d);
  }
  if (t >= G.nextSwarm) { G.nextSwarm += 45; swarm(); }
  if (t >= G.nextElite) {
    G.nextElite += 60;
    for (let i = 0; i < 1 + Math.floor(t / 300); i++) spawnEnemy('pitlord');
    hooks.banner('A Pit Lord hunts you. It guards a reliquary.');
  }
  if (t >= G.nextBoss) {
    G.nextBoss += BOSS_EVERY;
    const type = BOSS_ORDER[G.bossIdx % BOSS_ORDER.length], e = spawnEnemy(type);
    G.bossIdx++; G.boss = e; e.cd = 2;
    hooks.banner(EN[type].name!, 'boss');
    sfx('boss');
    G.shake = 12;
  }
  const m = t / 60, rate = Math.min(46, 1 + t / 20 + m * m * 0.22) * (G.boss ? 0.7 : 1) * (bargain('legion') ? 1.4 : 1);
  G.spawnAcc += dt * rate;
  while (G.spawnAcc >= 1) { G.spawnAcc -= 1; if (G.enemies.length < MAX_E) spawnEnemy(pickType()); }
}

function eshot(x: number, y: number, a: number, spd: number, dmg: number, col: string, r = 7, life = 5): void {
  if (G.eshots.length > 500) return;
  G.eshots.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r, dmg, life, col, frozen: 0 });
}

/** Time resumes for a frozen foe: replay a share of the damage it took while stopped. */
function shatter(e: Enemy): void {
  const pct = G.weapons.chrono ? wstat('chrono').echo / 100 : 0.5;
  const d = e.stasisDmg * pct + 12 * might();
  e.stasisDmg = 0; e.frozen = 0; e.slow = 0;
  burst(e.x, e.y, '#9fe8ff', 5, 170, 'shard');
  sfx('shatter');
  hitEnemy(e, d, 'arcane', 0, 0, 0, '#9fe8ff');
}

/** Runs the boss's current attack. Returns its movement for this frame as [dirX, dirY, speed]. */
function bossAI(e: Enemy, dt: number, dx: number, dy: number, sp: number): [number, number, number] {
  const def = EN[e.type], p = G.p, rage = e.hp < e.maxHp * 0.35, ts = e.slow > 0 ? 0.35 : 1;
  if (!e.act) {
    if ((e.cd -= dt * ts) <= 0) { e.act = pick(def.attacks!); e.actT = 0; e.actN = 0; e.actA = Math.atan2(dy, dx); }
    return [dx, dy, sp];
  }
  const T = (e.actT += dt * ts);
  const end = (cd: number) => { e.act = null; e.cd = cd * (rage ? 0.55 : 1); };
  const fire = (a: number, spd: number, col = def.col, r = 7, life = 5) =>
    eshot(e.x + Math.cos(a) * e.r * 0.6, e.y + Math.sin(a) * e.r * 0.6, a, spd, e.dmg * 0.6, col, r, life);
  switch (e.act) {
    case 'ring':
      if (T >= 0.55) {
        const n = 14 + e.cycle * 4 + (rage ? 4 : 0);
        for (let i = 0; i < n; i++) fire(e.actA + (i * TAU) / n, 150);
        end(2.2);
      }
      return [dx, dy, sp * 0.3];
    case 'aimed': {
      const vol = Math.floor(T / 0.35);
      if (vol > e.actN) {
        e.actN = vol;
        const a = Math.atan2(p.y - e.y, p.x - e.x);
        for (let i = -2; i <= 2; i++) fire(a + i * 0.16, 230);
        if (vol >= 3 + (rage ? 1 : 0)) end(2);
      }
      return [dx, dy, sp * 0.5];
    }
    case 'charge':
      if (T < 0.75) { if (T < 0.55) e.actA = Math.atan2(dy, dx); return [0, 0, 0]; }
      if (T < 1.35) return [Math.cos(e.actA), Math.sin(e.actA), 640 * ts];
      end(1.8);
      return [dx, dy, sp];
    case 'summon':
      if (T >= 0.6) {
        const n = 6 + e.cycle * 2;
        for (let i = 0; i < n; i++) { const a = (i * TAU) / n; spawnEnemy(e.type === 'deceiver' ? 'wraith' : 'imp', e.x + Math.cos(a) * 80, e.y + Math.sin(a) * 80); }
        ringFx(e.x, e.y, 110, def.col);
        end(2.5);
      }
      return [0, 0, 0];
    case 'spiral': {
      const k = Math.floor(T / 0.09);
      while (e.actN < k) {
        e.actN++;
        const a = e.actA + e.actN * 0.33;
        fire(a, 165); fire(a + Math.PI, 165);
        if (rage) { fire(a + Math.PI / 2, 165); fire(a - Math.PI / 2, 165); }
      }
      if (T > 2.4) end(2.2);
      return [dx, dy, sp * 0.25];
    }
    case 'breath':
      if (T < 0.8) {
        if (e.actN === 0) { e.actN = 1; G.ehz.push({ type: 'cone', x: e.x, y: e.y, ang: e.actA, len: 430, w: 0.4, delay: 0.8, life: 0.8, max: 0.8, dmg: 0 }); }
        return [0, 0, 0];
      }
      for (const k = Math.floor((T - 0.8) / 0.045) + 1; e.actN < k; e.actN++) fire(e.actA + rand(-0.38, 0.38), rand(260, 340), '#ff8a2a', 8, 1.35);
      if (T > 1.9) end(2);
      return [0, 0, 0];
    case 'beams':
      if (e.actN === 0) {
        e.actN = 1;
        const n = rage ? 5 : 3;
        for (let i = 0; i < n; i++) G.ehz.push({ type: 'beam', x: e.x, y: e.y, ang: e.actA + (i - (n - 1) / 2) * 0.42, len: 1000, w: 16, delay: 0.85, life: 1.15, max: 1.15, dmg: e.dmg });
      }
      if (T > 1.3) end(2);
      return [0, 0, 0];
    case 'teleport':
      if (T < 0.4) return [0, 0, 0];
      if (e.actN === 0) {
        e.actN = 1;
        burst(e.x, e.y, def.col, 16, 200);
        const a = rand(0, TAU);
        e.x = p.x + Math.cos(a) * 250; e.y = p.y + Math.sin(a) * 250;
        burst(e.x, e.y, def.col, 16, 200); ringFx(e.x, e.y, 90, def.col);
      }
      if (T > 0.85) { e.act = 'ring'; e.actT = 0.2; e.actA = rand(0, TAU); }
      return [0, 0, 0];
  }
  return [dx, dy, sp];
}

/** Rapture ends: the foe hits the ground. */
function land(e: Enemy): void {
  e.lift = 0;
  G.shake = Math.max(G.shake, 2);
  queueBoom({ x: e.x, y: e.y, r: 44 * area(), dmg: e.liftDmg * 0.5, tag: 'arcane', col: '#c9b3ff' });
  hitEnemy(e, e.liftDmg, 'arcane');
  if (!e.dead && e.bounce > 0) { e.bounce--; e.lift = e.liftMax = 0.55; }
}

function stomp(e: Enemy): void {
  addText(e.x, e.y - 14, 'STOMP', '#ffe9a8', true);
  burst(e.x, e.y, '#ffe9a8', 8, 160);
  if (G.evo.sermon) { heal(2); for (let i = 0; i < 3; i++) dropItem('gem', e.x + rand(-18, 18), e.y + rand(-18, 18), e.xp); }
  e.tag = 'celestial';
  sfx('pop');
  killEnemy(e);
}

/** A converted foe hunts its former friends, or heels to her when there is nothing to kill. */
function thrall(e: Enemy, dt: number, sp: number): void {
  const p = G.p;
  let found: Enemy | null = null, bd = 300 * 300;
  forNear(e.x, e.y, 300, o => {
    if (o === e || o.charm > 0 || dormant(o)) return;
    const dd = (o.x - e.x) ** 2 + (o.y - e.y) ** 2;
    if (dd < bd) { bd = dd; found = o; }
  });
  const t = found as Enemy | null;
  const tx = t ? t.x : p.x, ty = t ? t.y : p.y, stop = t ? 0 : 70;
  const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1;
  if (d > stop) { e.x += (dx / d) * sp * 1.4 * dt; e.y += (dy / d) * sp * 1.4 * dt; e.ang = Math.atan2(dy, dx); }
  e.cd -= dt;
  if (t && d < e.r + t.r + 6 && e.cd <= 0) {
    e.cd = 0.45;
    hitEnemy(t, e.maxHp * 0.35 * thrallM() + 10 * might(), 'celestial', dx / d, dy / d, 140);
  }
}

export function updateEnemies(dt: number): void {
  const p = G.p, hw = halfW() + 40, hh = halfH() + 40, far = Math.hypot(hw, hh) + 260, decay = Math.pow(0.004, dt);
  const spdM = G.deal.espd * (bargain('fineprint') ? 1.2 : 1);
  G.vis.length = 0;
  for (const e of G.enemies) {
    if (e.dead) continue;
    tickStatus(e, dt);
    if (e.dead) continue;
    const onScreen = Math.abs(e.x - p.x) < hw && Math.abs(e.y - p.y) < hh;
    let dx = p.x - e.x, dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    dx /= d; dy /= d;
    if (dormant(e)) {
      if (d < 85) { e.st = 1; hooks.banner('That reliquary has TEETH. A mimic!', 'boss'); sfx('boss'); G.shake = 8; }
      else if (d > 1700) { e.dead = true; e.gone = true; }
      continue;
    }
    if (e.lift > 0) {
      if ((e.lift -= dt) <= 0) land(e);
      if (!e.dead && onScreen) G.vis.push(e);
      continue;
    }
    if (e.frozen > 0) {
      if ((e.frozen -= dt) <= 0) shatter(e);
      if (!e.dead && onScreen && e.charm <= 0) G.vis.push(e);
      continue;
    }
    let slowM = 1;
    if (e.slow > 0) {
      slowM = 0.35;
      if ((e.slow -= dt) <= 0) shatter(e);
      if (e.dead) continue;
    }
    let sp = e.spd * slowM * spdM * (e.humble > 0 ? 0.6 : 1);
    e.ph += dt;
    if (e.charm > 0) { thrall(e, dt, sp); continue; }
    const weave = (freq: number, amp: number) => {
      const w = Math.sin(e.ph * freq + e.seed) * amp, c = Math.cos(w), s = Math.sin(w), nx = dx * c - dy * s;
      dy = dx * s + dy * c; dx = nx;
    };
    if (e.boss) [dx, dy, sp] = bossAI(e, dt, dx, dy, sp);
    else switch (e.type) {
      case 'imp': weave(4, 0.5); break;
      case 'hydraling': weave(5, 0.6); break;
      case 'mimic': weave(6, 0.3); break;
      case 'soul': sp *= 0.7 + 0.5 * Math.max(0, Math.sin(e.ph * 2 + e.seed)); break;
      case 'wraith': weave(3.2, 0.9); break;
      case 'hound':
        e.cd -= dt; e.stT -= dt;
        if (e.st === 0 && d < 230 && e.cd <= 0) { e.st = 1; e.stT = 0.45; }
        else if (e.st === 1) { sp = 0; if (e.stT <= 0) { e.st = 2; e.stT = 0.45; e.ax = dx; e.ay = dy; } }
        else if (e.st === 2) { dx = e.ax; dy = e.ay; sp = 340; if (e.stT <= 0) { e.st = 0; e.cd = 2.5; } }
        break;
      case 'cultist':
        if (d < 190) { dx = -dx; dy = -dy; sp *= 0.6; }
        else if (d < 290) { const nx = -dy; dy = dx; dx = nx; sp *= 0.5; }
        if ((e.cd -= dt) <= 0 && d < 460) { e.cd = 3.2; eshot(e.x, e.y, Math.atan2(p.y - e.y, p.x - e.x), 150, e.dmg, '#c07bff', 6, 4); }
        break;
      case 'hierophant':
        // Hides behind the horde and wards everything near it. Kill it first.
        if (d < 230) { dx = -dx; dy = -dy; sp *= 0.7; }
        else if (d < 320) sp = 0;
        if ((e.cd -= dt) <= 0) {
          e.cd = 0.3;
          forNear(e.x, e.y, 150, o => { if (o.type !== 'hierophant' && o.charm <= 0) o.ward = 0.5; });
        }
        break;
      case 'eye':
        e.cd -= dt;
        if (e.st === 1) { sp = 0; if ((e.stT -= dt) <= 0) { e.st = 0; e.cd = 3.6; } }
        else if (e.cd <= 0 && d < 520) {
          e.st = 1; e.stT = 1.15; e.actA = Math.atan2(p.y - e.y, p.x - e.x);
          G.ehz.push({ type: 'beam', x: e.x, y: e.y, ang: e.actA, len: 760, w: 9, delay: 0.9, life: 1.15, max: 1.15, dmg: e.dmg });
        } else if (d < 300) sp = 0;
        break;
      case 'whelp':
        dx = e.ax; dy = e.ay;
        if (d > far + 150) { e.dead = true; e.gone = true; continue; }
        break;
    }
    if (sp > 1) e.ang = Math.atan2(dy, dx);
    e.x += (dx * sp + e.kx) * dt; e.y += (dy * sp + e.ky) * dt;
    e.kx *= decay; e.ky *= decay;
    if (d > far && e.type !== 'whelp') {
      const a = Math.atan2(p.dy, p.dx) + rand(-1, 1), R = Math.hypot(hw, hh) + 40;
      e.x = p.x + Math.cos(a) * R; e.y = p.y + Math.sin(a) * R;
    }
    if (d < e.r * (e.humble > 0 ? 0.6 : 1) + p.r * 0.7) {
      if (e.humble > 0 && !e.elite) stomp(e);
      else hurtPlayer(e.dmg * (e.humble > 0 ? 0.5 : 1));
    }
    if (onScreen) G.vis.push(e);
  }
}

export function separate(): void {
  for (const e of G.enemies) {
    if (e.dead || e.type === 'whelp' || e.frozen > 0 || e.lift > 0 || dormant(e)) continue;
    forNear(e.x, e.y, e.r + 24, o => {
      if (o === e) return;
      const dx = e.x - o.x, dy = e.y - o.y, d2 = dx * dx + dy * dy, rr = e.r + o.r;
      if (d2 >= rr * rr || d2 < 0.01) return;
      const d = Math.sqrt(d2), push = (rr - d) * 0.25 * (e.boss ? 0.1 : 1);
      e.x += (dx / d) * push; e.y += (dy / d) * push;
    });
  }
}

export function updateEnemyShots(dt: number): void {
  const p = G.p;
  for (const b of G.eshots) {
    if (b.frozen > 0) { b.frozen -= dt; continue; }
    b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt;
    if (p.inv <= 0 && (b.x - p.x) ** 2 + (b.y - p.y) ** 2 < (b.r + p.r * 0.6) ** 2) { b.life = 0; hurtPlayer(b.dmg); }
  }
  G.eshots = G.eshots.filter(b => b.life > 0);
  for (const h of G.ehz) {
    h.delay -= dt; h.life -= dt;
    if (h.type === 'pool' && h.delay <= 0 && Math.hypot(p.x - h.x, p.y - h.y) < h.len + p.r * 0.4) hurtPlayer(h.dmg);
    if (h.type !== 'beam' || h.delay > 0) continue;
    // distance from the player to the beam's ray
    const cx = Math.cos(h.ang), cy = Math.sin(h.ang), rx = p.x - h.x, ry = p.y - h.y, along = rx * cx + ry * cy;
    if (along > 0 && along < h.len && Math.abs(rx * cy - ry * cx) < h.w + p.r * 0.6) hurtPlayer(h.dmg);
  }
  G.ehz = G.ehz.filter(h => h.life > 0);
}
