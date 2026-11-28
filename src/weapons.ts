// Weapon behaviours. Stats come from data.ts; evolutions are flags that bend the same code path.
import { sfx } from './audio';
import { addFx, addText, applyBurn, applyCharm, applyCurse, applyHoly, applyHumble, burst, forNear, heal, hitEnemy, killEnemy, nearestEnemy, queueBoom, ringFx } from './combat';
import { WeaponId } from './data';
import { Enemy, G, Zone, amount, area, dormant, durM, halfH, halfW, haste, might, skin, wstat } from './state';
import { TAU, angDiff, clamp, lerp, rand, shuffle } from './util';

function zone(z: Partial<Zone> & { type: Zone['type']; x: number; y: number; r: number; life: number }): Zone {
  const o: Zone = { max: z.life, tick: 0, dmg: 0, tag: 'infernal', ang: 0, arc: 0, delay: 0, burst: false, mini: false, evo: false, col: '#fff', dead: false, ...z };
  G.zones.push(o);
  return o;
}

function targets(n: number, ok?: (e: Enemy) => boolean): Enemy[] {
  const c = G.vis.filter(e => !e.dead && (!ok || ok(e)));
  return shuffle(c).slice(0, n);
}

function slash(ang: number, s: Record<string, number>, evo: boolean, M: number, A: number): void {
  const p = G.p, R = s.range * A * (evo ? 1.25 : 1), arc = evo ? TAU : s.arc, dmg = s.dmg * M * (evo ? 1.6 : 1);
  const inArc = (dx: number, dy: number) => arc >= TAU || Math.abs(angDiff(Math.atan2(dy, dx), ang)) <= arc / 2;
  forNear(p.x, p.y, R + 50, e => {
    const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
    if (d > R + e.r || !inArc(dx, dy)) return;
    hitEnemy(e, dmg, 'infernal', dx / d, dy / d, 150);
    if (evo && Math.random() < 0.08) heal(1);
  });
  // The blade parries: enemy projectiles inside the sweep are destroyed.
  G.eshots = G.eshots.filter(b => {
    const dx = b.x - p.x, dy = b.y - p.y;
    if (Math.hypot(dx, dy) > R || !inArc(dx, dy)) return true;
    addFx({ k: 'spark', x: b.x, y: b.y, life: 0.25, r: 3, col: '#fff' });
    return false;
  });
  zone({ type: 'slash', x: p.x, y: p.y, r: R, life: 0.2, ang, arc, evo });
}

export function haloBlades(): { x: number; y: number; a: number; r: number }[] {
  if (!G.weapons.halo) return [];
  const s = wstat('halo'), n = s.count + amount(), A = area(), R = s.radius * A, out = [];
  for (let i = 0; i < n; i++) {
    const a = G.haloAng + (i * TAU) / n;
    out.push({ x: G.p.x + Math.cos(a) * R, y: G.p.y + Math.sin(a) * R, a, r: 11 * A });
  }
  if (G.evo.halo) for (let i = 0; i < n; i++) {
    const a = -G.haloAng * 0.7 + (i * TAU) / n;
    out.push({ x: G.p.x + Math.cos(a) * R * 1.7, y: G.p.y + Math.sin(a) * R * 1.7, a, r: 13 * A });
  }
  return out;
}

function updateDrakes(dt: number, s: Record<string, number>, evo: boolean, M: number, H: number): void {
  const p = G.p;
  while (G.drakes.length < s.count) G.drakes.push({ x: p.x, y: p.y, ph: rand(0, TAU), cd: 0.5, face: 1 });
  G.drakes.forEach((d, i) => {
    d.ph += dt;
    const a = d.ph * 0.9 + i * Math.PI, ox = d.x;
    d.x = lerp(d.x, p.x + Math.cos(a) * 72, Math.min(1, dt * 3.5));
    d.y = lerp(d.y, p.y - 42 + Math.sin(a * 1.7) * 30, Math.min(1, dt * 3.5));
    if (Math.abs(d.x - ox) > 0.3) d.face = d.x > ox ? 1 : -1;
    if ((d.cd -= dt) > 0) return;
    const t = nearestEnemy(d.x, d.y, 460);
    if (!t) { d.cd = 0.2; return; }
    d.cd = s.cd * H; d.face = t.x > d.x ? 1 : -1;
    const a0 = Math.atan2(t.y - d.y, t.x - d.x), k = evo ? 2 : 1;
    for (let j = 0; j < k; j++) {
      const aa = a0 + (j - (k - 1) / 2) * 0.25;
      G.shots.push({ type: 'fireball', x: d.x, y: d.y, vx: Math.cos(aa) * 390, vy: Math.sin(aa) * 390, r: evo ? 11 : 8, dmg: s.dmg * M * (evo ? 1.5 : 1), pierce: 0, life: 1.4, hit: [], tag: 'draconic', ang: aa, big: evo });
    }
    sfx('fire');
  });
}

function bolt(x1: number, y1: number, x2: number, y2: number, col: string): void {
  addFx({ k: 'bolt', x: x1, y: y1, vx: x2, vy: y2, life: 0.22, col });
}

export const flailR = () => wstat('flail').radius * area() * (G.evo.flail ? 2 : 1) * (G.flail.crack > 0 ? 1.3 : 1);
/** The flail always orbits, around a point that lags behind her so it has weight. Moving winds it up; a dash cracks it out long and fast. */
function updateFlail(dt: number, s: Record<string, number>, evo: boolean, M: number, A: number): void {
  const p = G.p, f = G.flail, L = s.range * A;
  if (Math.hypot(f.cx - p.x, f.cy - p.y) > L * 3) { f.cx = p.x; f.cy = p.y; }
  f.cx = lerp(f.cx, p.x, Math.min(1, dt * 9)); f.cy = lerp(f.cy, p.y, Math.min(1, dt * 9));
  const dashing = p.dashT > 0;
  if (dashing && !f.dashing) { f.crack = 0.6; sfx('slash'); G.shake = Math.max(G.shake, 4); }
  f.dashing = dashing;
  f.crack = Math.max(0, f.crack - dt);
  f.m = clamp(f.m + (G.still > 0 ? -dt / 1.5 : dt / 1.2), 0, 1);
  const ck = f.crack > 0, R = flailR();
  f.w = lerp(f.w, lerp(3.4, 6.8, f.m) * (ck ? 1.8 : 1), Math.min(1, dt * 8));
  f.len = lerp(f.len, L * (ck ? 1.9 : 1), Math.min(1, dt * (ck ? 14 : 5)));
  const dmg = s.dmg * M * lerp(0.7, 1.4, f.m) * (ck ? 2.2 : 1) * (evo ? 1.4 : 1), kb = ck ? 420 : lerp(120, 240, f.m);
  // Sweep in sub-steps so a fast ball cannot skip over a foe between frames.
  const da = f.w * dt, n = Math.max(1, Math.ceil((da * f.len) / R));
  for (let i = 0; i < n; i++) {
    f.ang += da / n;
    const cx = Math.cos(f.ang), sy = Math.sin(f.ang);
    f.x = f.cx + cx * f.len; f.y = f.cy + sy * f.len;
    forNear(f.x, f.y, R + 50, e => {
      if (e.flailT > G.t || Math.hypot(e.x - f.x, e.y - f.y) > R + e.r) return;
      e.flailT = G.t + 0.4;
      hitEnemy(e, dmg, 'infernal', -sy * 0.8 + cx * 0.6, cx * 0.8 + sy * 0.6, kb);
      if (evo) applyBurn(e, 2);
      if (ck) burst(e.x, e.y, evo ? '#ffd27a' : '#ffb39a', 5, 220, 'spark');
    });
  }
  f.ang %= TAU;
  f.vx = -Math.sin(f.ang) * f.w * f.len; f.vy = Math.cos(f.ang) * f.w * f.len;
  if (evo && Math.random() < dt * 24) addFx({ k: 'flame', x: f.x, y: f.y, life: 0.4, r: R * 0.6, col: '#ffd27a' });
}

export function mirrorClones(): { x: number; y: number }[] {
  if (!G.weapons.mirror) return [];
  const p = G.p, m = G.mir, ox = (m.ax - p.x) * 1.3, oy = (m.ay - p.y) * 1.3, n = G.evo.mirror ? 3 : 1, out = [];
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n, c = Math.cos(a), s = Math.sin(a);
    out.push({ x: p.x + ox * c - oy * s, y: p.y + ox * s + oy * c });
  }
  return out;
}
/** The shadow sits at her position mirrored through a point that lags behind her, so it always drifts opposite. */
function updateMirror(dt: number, s: Record<string, number>, evo: boolean, M: number, A: number): void {
  const p = G.p, m = G.mir;
  if (Math.hypot(m.ax - p.x, m.ay - p.y) > 420) { m.ax = p.x; m.ay = p.y; }
  m.ax = lerp(m.ax, p.x, Math.min(1, dt * 1.5)); m.ay = lerp(m.ay, p.y, Math.min(1, dt * 1.5));
  if ((m.tick -= dt) > 0) return;
  m.tick = 0.25;
  const R = s.radius * A;
  for (const c of mirrorClones()) forNear(c.x, c.y, R + 50, e => {
    if (Math.hypot(e.x - c.x, e.y - c.y) > R + e.r) return;
    hitEnemy(e, s.dmg * M, 'arcane', 0, 0, 0, '#b9a8ff', true);
    if (evo) applyCurse(e, 3);
  });
}

export function runWeapons(dt: number): void {
  const p = G.p, M = might(), H = haste(), A = area(), N = amount();
  for (const k of Object.keys(G.weapons) as WeaponId[]) {
    const s = wstat(k), evo = !!G.evo[k];
    if (k === 'halo') { G.haloAng += s.spin * dt; continue; }
    if (k === 'wyrm') { updateDrakes(dt, s, evo, M, H); continue; }
    if (k === 'flail') { updateFlail(dt, s, evo, M, A); continue; }
    if (k === 'mirror') { updateMirror(dt, s, evo, M, A); continue; }
    if (k === 'aegis') {
      if (p.shield < (evo ? 2 : 1)) {
        G.cd.aegis = (G.cd.aegis ?? s.cd * H) - dt;
        if (G.cd.aegis <= 0) { p.shield++; G.cd.aegis = s.cd * H; sfx('shield'); }
      }
      continue;
    }
    G.cd[k] = (G.cd[k] ?? 0.4) - dt;
    if (G.cd[k] > 0) continue;
    G.cd[k] = s.cd * H;
    switch (k) {
      case 'blade': {
        const t = nearestEnemy(p.x, p.y, s.range * A * 1.6);
        const a = t ? Math.atan2(t.y - p.y, t.x - p.x) : Math.atan2(p.dy, p.dx);
        slash(a, s, evo, M, A);
        for (let i = 1; i <= N && !evo; i++) slash(a + Math.PI * (i === 1 ? 1 : 0.5), s, evo, M, A);
        sfx('slash');
        break;
      }
      case 'lance': {
        const t = nearestEnemy(p.x, p.y, 600);
        const a = t ? Math.atan2(t.y - p.y, t.x - p.x) : Math.atan2(p.dy, p.dx), n = s.count + N;
        for (let i = 0; i < n; i++) {
          const aa = a + (i - (n - 1) / 2) * 0.14;
          G.shots.push({ type: 'lance', x: p.x, y: p.y - 4, vx: Math.cos(aa) * 580, vy: Math.sin(aa) * 580, r: 8 * A, dmg: s.dmg * M, pierce: s.pierce, life: 1.3, hit: [], tag: 'celestial', ang: aa, big: false });
        }
        if (evo) for (const e of targets(2 + N)) zone({ type: 'strike', x: e.x, y: e.y, r: 62 * A, life: 0.75, delay: 0.4, dmg: s.dmg * M * 1.6, tag: 'celestial' });
        sfx('lance');
        break;
      }
      case 'breath': {
        const t = nearestEnemy(p.x, p.y, s.range * A * 1.5);
        zone({ type: 'cone', x: p.x, y: p.y, r: s.range * A * (evo ? 1.3 : 1), life: s.dur * durM(), ang: t ? Math.atan2(t.y - p.y, t.x - p.x) : Math.atan2(p.dy, p.dx), arc: evo ? 0.7 : 0.44, dmg: s.dmg * M, tag: 'draconic', evo });
        break;
      }
      case 'hex': {
        const c = targets(999, e => e.curse <= 0).sort((a, b) => +b.elite - +a.elite).slice(0, s.count + N);
        if (!c.length) { G.cd[k] = 0.5; break; }
        for (const e of c) {
          applyCurse(e, s.dur * durM());
          hitEnemy(e, s.dmg * M, 'infernal');
          addFx({ k: 'ring', x: e.x, y: e.y, r: 26, col: '#b06cff', life: 0.4 });
        }
        sfx('hex');
        break;
      }
      case 'pillar': {
        const n = s.count + N, c = targets(n);
        for (let i = 0; i < n; i++) {
          const e = c[i], a = rand(0, TAU), d = rand(60, 200);
          zone({ type: 'pillar', x: e ? e.x : p.x + Math.cos(a) * d, y: e ? e.y : p.y + Math.sin(a) * d, r: s.radius * A, life: 9, delay: 0.42, dmg: s.dmg * M, evo });
        }
        break;
      }
      case 'chrono': {
        const R = evo ? Math.hypot(halfW(), halfH()) + 80 : s.radius * A, dur = (s.dur + skin().freeze) * durM();
        const inside = (o: { x: number; y: number }) => (o.x - p.x) ** 2 + (o.y - p.y) ** 2 < R * R;
        for (const e of G.enemies) {
          if (e.dead || !inside(e)) continue;
          e.stasisDmg = 0;
          if (e.boss) e.slow = dur; else e.frozen = dur;
        }
        if (evo) G.eshots = G.eshots.filter(b => !inside(b));
        else for (const b of G.eshots) if (inside(b)) b.frozen = dur;
        zone({ type: 'stasis', x: p.x, y: p.y, r: R, life: dur, evo });
        G.flash = 0.3; G.flashCol = '#9fe8ff';
        addText(p.x, p.y - 44, 'TIME STOPS', '#9fe8ff', true);
        sfx('time');
        break;
      }
      case 'hole': {
        let best: Enemy | null = null, bs = -1;
        for (const e of targets(8, e => !e.boss)) {
          let n = 0;
          forNear(e.x, e.y, 110, () => n++);
          if (n > bs) { bs = n; best = e; }
        }
        if (!best) { G.cd[k] = 0.5; break; }
        zone({ type: 'hole', x: best.x, y: best.y, r: s.radius * A, life: s.dur * durM(), dmg: s.dmg * M, tag: 'arcane', evo });
        sfx('hole');
        break;
      }
      case 'choir': {
        const c = targets(999, e => !e.boss).sort((a, b) => b.maxHp - a.maxHp).slice(0, (s.count + N) * (evo ? 2 : 1));
        if (!c.length) { G.cd[k] = 0.5; break; }
        for (const e of c) { applyCharm(e, s.dur * durM()); ringFx(e.x, e.y, 34, '#ff9df0'); }
        sfx('choir');
        break;
      }
      case 'sermon': {
        const R = s.radius * A;
        forNear(p.x, p.y, R + 50, e => {
          if (e.boss || Math.hypot(e.x - p.x, e.y - p.y) > R + e.r) return;
          hitEnemy(e, s.dmg * M, 'celestial');
          applyHumble(e, s.dur * durM());
        });
        ringFx(p.x, p.y, R, '#ffe9a8', 0.5);
        sfx('choir');
        break;
      }
      case 'pact': {
        const t = nearestEnemy(p.x, p.y, 640);
        const a = t ? Math.atan2(t.y - p.y, t.x - p.x) : Math.atan2(p.dy, p.dx), miss = 1 - p.hp / p.maxHp;
        if (p.hp > s.cost + 10) p.hp -= s.cost;
        for (let i = 0; i <= N; i++) {
          const aa = a + (i - N / 2) * 0.2;
          G.shots.push({ type: 'blood', x: p.x, y: p.y, vx: Math.cos(aa) * 540, vy: Math.sin(aa) * 540, r: 14 * A, dmg: s.dmg * M * (1 + miss * 1.5), pierce: 999, life: 1.2, hit: [], tag: 'infernal', ang: aa, big: evo });
        }
        sfx('slash');
        break;
      }
      case 'hoard': {
        const n = s.count + N, c = targets(n), m = 1 + Math.min(G.ember, 300) * 0.01;
        for (let i = 0; i < n; i++) {
          const e = c[i] || c[0];
          const a = e ? Math.atan2(e.y - p.y, e.x - p.x) : Math.atan2(p.dy, p.dx) + rand(-0.4, 0.4);
          G.shots.push({ type: 'coin', x: p.x, y: p.y, vx: Math.cos(a) * 470, vy: Math.sin(a) * 470, r: 6 * A, dmg: s.dmg * M * m, pierce: evo ? 1 : 0, life: 1.2, hit: [], tag: 'draconic', ang: a, big: evo });
        }
        sfx('ember');
        break;
      }
      case 'scales': {
        let n = 0;
        for (const e of [...G.vis]) {
          if (e.dead) continue;
          const thr = (e.boss ? (evo ? 8 : 0) : e.elite ? s.thr / 2 : s.thr) / 100;
          if (e.hp / e.maxHp >= thr) continue;
          n++;
          bolt(e.x, e.y - 320, e.x, e.y, '#fff1b0');
          addText(e.x, e.y - e.r - 8, 'JUDGED', '#fff1b0', true);
          if (evo) queueBoom({ x: e.x, y: e.y, r: 60 * A, dmg: s.dmg * M, tag: 'celestial', holy: 2, col: '#fff1b0' });
          e.tag = 'celestial';
          killEnemy(e);
        }
        for (const e of targets(3 + N)) { bolt(e.x, e.y - 320, e.x, e.y, '#ffe9a8'); hitEnemy(e, s.dmg * M, 'celestial'); }
        if (n) sfx('lance');
        break;
      }
      case 'rapture': {
        const R = s.radius * A;
        let n = 0;
        forNear(p.x, p.y, R + 50, e => {
          if (e.boss || e.charm > 0 || e.lift > 0 || e.frozen > 0 || dormant(e) || Math.hypot(e.x - p.x, e.y - p.y) > R + e.r) return;
          n++;
          e.lift = e.liftMax = s.dur * (e.elite ? 0.5 : 1); e.liftDmg = s.dmg * M; e.bounce = evo ? 2 : 0;
        });
        if (!n) { G.cd[k] = 0.5; break; }
        ringFx(p.x, p.y, R, '#c9b3ff', 0.5);
        sfx('time');
        break;
      }
      case 'chain': {
        let e = nearestEnemy(p.x, p.y, 380);
        if (!e) { G.cd[k] = 0.3; break; }
        const hit: number[] = [];
        let px = p.x, py = p.y, last = e;
        for (let j = 0; e && j <= s.jumps; j++) {
          const dmg = s.dmg * M * Math.pow(1.15, j);
          bolt(px, py, e.x, e.y, '#ff8a5a');
          hit.push(e.id); px = e.x; py = e.y; last = e;
          hitEnemy(e, dmg, 'infernal');
          if (evo) {
            const f = nearestEnemy(px, py, 170, hit);
            if (f) { bolt(px, py, f.x, f.y, '#ffb08a'); hit.push(f.id); hitEnemy(f, dmg * 0.6, 'infernal'); }
          }
          e = nearestEnemy(px, py, 210, hit);
        }
        if (evo) queueBoom({ x: last.x, y: last.y, r: 74 * A, dmg: s.dmg * M * 3, tag: 'infernal', burn: 2, col: '#ff6a4a' });
        sfx('zap');
        break;
      }
      case 'egg':
        zone({ type: 'egg', x: p.x, y: p.y + 10, r: s.radius * A, life: 2.6, delay: 2, dmg: s.dmg * M, tag: 'draconic', evo });
        break;
    }
  }

  if (G.weapons.halo) {
    const s = wstat('halo'), evo = !!G.evo.halo;
    for (const b of haloBlades()) forNear(b.x, b.y, b.r + 50, e => {
      if (e.touchCd > 0 || Math.hypot(e.x - b.x, e.y - b.y) > b.r + e.r) return;
      const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
      e.touchCd = 0.4;
      hitEnemy(e, s.dmg * M, 'celestial', dx / d, dy / d, 130);
      if (evo) applyHoly(e, 1);
    });
  }
}

const SHOT_COL = { lance: '#fff1b0', fireball: '#ff9a2e', coin: '#ffd84a', blood: '#e0283c', whelp: '#ff9a2e' };

export function updateShots(dt: number): void {
  for (const s of G.shots) {
    s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.life <= 0) continue;
    if (s.type === 'whelp') {
      const t = nearestEnemy(s.x, s.y, 420);
      if (t) s.ang += clamp(angDiff(Math.atan2(t.y - s.y, t.x - s.x), s.ang), -5 * dt, 5 * dt);
      s.vx = Math.cos(s.ang) * 280; s.vy = Math.sin(s.ang) * 280;
    }
    if (Math.random() < dt * 30) addFx({ k: 'dot', x: s.x, y: s.y, life: 0.25, r: s.type === 'lance' ? 2 : 3, col: SHOT_COL[s.type] });
    forNear(s.x, s.y, s.r + 50, e => {
      if (s.life <= 0 || s.hit.includes(e.id)) return;
      if ((e.x - s.x) ** 2 + (e.y - s.y) ** 2 > (e.r + s.r) ** 2) return;
      if (e.charm > 0 || dormant(e)) return;
      if (s.type === 'fireball' || s.type === 'whelp') {
        s.life = 0;
        queueBoom({ x: s.x, y: s.y, r: (s.type === 'whelp' ? 46 : s.big ? 64 : 40) * area(), dmg: s.dmg, tag: 'draconic', burn: s.big ? 2 : 1, col: '#ff9a2e' });
        return;
      }
      s.hit.push(e.id);
      const v = Math.hypot(s.vx, s.vy) || 1;
      hitEnemy(e, s.dmg, s.tag, s.vx / v, s.vy / v, 50);
      if (s.type === 'lance') applyHoly(e, 1);
      else if (s.type === 'blood' && s.big) { applyBurn(e, 2); if (e.dead) heal(1); }
      else if (s.type === 'coin' && s.big && s.hit.length === 1) {
        const n = nearestEnemy(s.x, s.y, 280, s.hit);
        if (n) { const a = Math.atan2(n.y - s.y, n.x - s.x); s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; s.ang = a; s.life = 0.8; }
      }
      if (s.hit.length > s.pierce) s.life = 0;
    });
  }
  G.shots = G.shots.filter(s => s.life > 0);
}

export function updateZones(dt: number): void {
  const p = G.p;
  for (const z of G.zones) {
    z.life -= dt;
    switch (z.type) {
      case 'slash': z.x = p.x; z.y = p.y; break;
      case 'cone': {
        z.x = p.x; z.y = p.y;
        const t = nearestEnemy(p.x, p.y, z.r * 1.4);
        if (t) z.ang += clamp(angDiff(Math.atan2(t.y - p.y, t.x - p.x), z.ang), -3.2 * dt, 3.2 * dt);
        for (let i = 0; i < 3; i++) {
          const a = z.ang + rand(-z.arc, z.arc), sp = (rand(0.6, 1.1) * z.r) / 0.45;
          addFx({ k: 'flame', x: p.x + Math.cos(a) * 14, y: p.y + Math.sin(a) * 14, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.45, r: rand(5, 11), col: z.evo ? '#ffd27a' : '#ff8a2a' });
        }
        if ((z.tick -= dt) > 0) break;
        z.tick = 0.2;
        forNear(p.x, p.y, z.r + 50, e => {
          const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
          if (d > z.r + e.r || Math.abs(angDiff(Math.atan2(dy, dx), z.ang)) > z.arc + 0.1) return;
          hitEnemy(e, z.dmg, 'draconic', dx / d, dy / d, 30);
          applyBurn(e, 1);
        });
        if (z.evo) {
          const a = z.ang + rand(-z.arc, z.arc), d = rand(0.4, 1) * z.r;
          zone({ type: 'ground', x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, r: 34 * area(), life: 2.5 * durM(), dmg: z.dmg * 0.6, tag: 'draconic' });
        }
        sfx('fire');
        break;
      }
      case 'pillar':
        if (z.burst || (z.delay -= dt) > 0) break;
        z.burst = true; z.life = z.max = 0.45;
        queueBoom({ x: z.x, y: z.y, r: z.r, dmg: z.dmg, tag: 'infernal', burn: 2, kb: 60, col: '#ff6a2a' });
        zone({ type: 'ground', x: z.x, y: z.y, r: z.r * 0.9, life: 2 * durM(), dmg: z.dmg * 0.2 });
        G.shake = Math.max(G.shake, 3);
        if (z.evo && !z.mini) for (let i = 0; i < 4; i++) {
          const a = (i * TAU) / 4 + z.x;
          zone({ type: 'pillar', x: z.x + Math.cos(a) * z.r * 1.9, y: z.y + Math.sin(a) * z.r * 1.9, r: z.r * 0.7, life: 9, delay: 0.25 + i * 0.06, dmg: z.dmg * 0.6, mini: true });
        }
        break;
      case 'egg':
        if (z.burst || (z.delay -= dt) > 0) break;
        z.burst = true; z.life = z.max = 0.4;
        queueBoom({ x: z.x, y: z.y, r: z.r, dmg: z.dmg, tag: 'draconic', burn: 3, kb: 200, col: '#ff9a2e' });
        G.shake = Math.max(G.shake, 5);
        if (z.evo) for (let i = 0; i < 3; i++) {
          const a = (i * TAU) / 3 + z.y;
          G.shots.push({ type: 'whelp', x: z.x, y: z.y, vx: Math.cos(a) * 280, vy: Math.sin(a) * 280, r: 9, dmg: z.dmg * 0.5, pierce: 0, life: 4, hit: [], tag: 'draconic', ang: a, big: false });
        }
        break;
      case 'strike':
        if (z.burst || (z.delay -= dt) > 0) break;
        z.burst = true; z.life = z.max = 0.3;
        queueBoom({ x: z.x, y: z.y, r: z.r, dmg: z.dmg, tag: 'celestial', holy: 2, col: '#fff1b0' });
        break;
      case 'ground':
        if ((z.tick -= dt) > 0) break;
        z.tick = 0.4;
        forNear(z.x, z.y, z.r + 50, e => {
          if (Math.hypot(e.x - z.x, e.y - z.y) > z.r + e.r) return;
          hitEnemy(e, z.dmg, z.tag, 0, 0, 0, '#ff9a4a', true);
          applyBurn(e, 1);
        });
        break;
      case 'hole': {
        const pullR = z.r * (z.evo ? 3.4 : 2.3);
        forNear(z.x, z.y, pullR + 40, e => {
          if (e.boss) return;
          const dx = z.x - e.x, dy = z.y - e.y, d = Math.hypot(dx, dy) || 1;
          if (d > pullR || d < 6) return;
          const f = (e.elite ? 50 : 230) * (1 - (d / pullR) * 0.5);
          e.x += ((dx / d) * f - (dy / d) * f * 0.35) * dt;
          e.y += ((dy / d) * f + (dx / d) * f * 0.35) * dt;
        });
        if (z.evo) for (const it of G.items) {
          if ((it.type === 'gem' || it.type === 'ember') && (it.x - z.x) ** 2 + (it.y - z.y) ** 2 < pullR * pullR) it.pull = true;
        }
        if ((z.tick -= dt) <= 0) {
          z.tick = 0.25;
          forNear(z.x, z.y, z.r + 50, e => {
            if (Math.hypot(e.x - z.x, e.y - z.y) < z.r + e.r) hitEnemy(e, z.dmg, 'arcane', 0, 0, 0, '#c9b3ff', true);
          });
        }
        if (z.life <= 0) {
          queueBoom({ x: z.x, y: z.y, r: z.r * 1.4, dmg: z.dmg * 6, tag: 'arcane', kb: 260, col: '#b89cff', pct: z.evo ? 0.1 : 0 });
          G.shake = Math.max(G.shake, 6);
        }
        break;
      }
    }
  }
  G.zones = G.zones.filter(z => z.life > 0);
}
