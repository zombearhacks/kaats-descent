import { EnemyId, PassiveId, SKINS, SkinDef, Tag, WEAPONS, WEAPON_IDS, WeaponId, Attack } from './data';
import { save } from './save';

export interface Enemy {
  id: number; type: EnemyId; x: number; y: number; r: number; hp: number; maxHp: number;
  spd: number; dmg: number; xp: number; elite: boolean; boss: boolean; dead: boolean; gone: boolean;
  kx: number; ky: number; flash: number; ph: number; seed: number; ang: number; tag: Tag;
  // statuses
  burn: number; burnT: number; holy: number; holyT: number; curse: number;
  frozen: number; slow: number; stasisDmg: number; reactCd: number; dotT: number; touchCd: number; flailT: number;
  charm: number; humble: number; lift: number; liftMax: number; liftDmg: number; bounce: number; ward: number;
  // ai
  st: number; stT: number; cd: number; ax: number; ay: number;
  act: Attack | null; actT: number; actN: number; actA: number; cycle: number;
}
export interface Shot {
  type: 'lance' | 'fireball' | 'coin' | 'blood' | 'whelp'; x: number; y: number; vx: number; vy: number; r: number; dmg: number;
  pierce: number; life: number; hit: number[]; tag: Tag; ang: number; big: boolean;
}
export interface EShot { x: number; y: number; vx: number; vy: number; r: number; dmg: number; life: number; col: string; frozen: number }
export interface Zone {
  type: 'slash' | 'cone' | 'pillar' | 'ground' | 'hole' | 'stasis' | 'strike' | 'egg';
  x: number; y: number; r: number; life: number; max: number; tick: number; dmg: number; tag: Tag;
  ang: number; arc: number; delay: number; burst: boolean; mini: boolean; evo: boolean; col: string; dead: boolean;
}
export interface Item { type: 'gem' | 'ember' | 'heart' | 'magnet' | 'bomb' | 'chest' | 'feather'; x: number; y: number; v: number; pull: boolean; sp: number; ph: number; dead: boolean }
export interface Fx { k: 'dot' | 'spark' | 'ring' | 'smoke' | 'feather' | 'shard' | 'flame' | 'bolt'; x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; col: string; rot: number }
export interface Boom { x: number; y: number; r: number; dmg: number; tag: Tag; delay: number; burn: number; holy: number; curse: number; kb: number; col: string; pct: number }
export interface EHz { type: 'beam' | 'cone' | 'pool'; x: number; y: number; ang: number; len: number; w: number; delay: number; life: number; dmg: number; max: number }
export interface Txt { x: number; y: number; txt: string; col: string; life: number; big: boolean }
export interface Drake { x: number; y: number; ph: number; cd: number; face: number }

export interface Deal { might: number; haste: number; espd: number; heal: number; bossHp: number; amount: number; taken: number }
export type Form = null | 'seraph' | 'fallen';

export interface Player {
  x: number; y: number; r: number; hp: number; maxHp: number; face: number; dx: number; dy: number;
  inv: number; anim: number; moving: number; dashT: number; dashCd: number; dashN: number; ddx: number; ddy: number;
  shield: number;
}

export interface Game {
  t: number; kills: number; level: number; xp: number; xpNext: number; ember: number;
  skinId: string; p: Player;
  weapons: Partial<Record<WeaponId, number>>; evo: Partial<Record<WeaponId, boolean>>;
  passives: Partial<Record<PassiveId, number>>; cd: Record<string, number>; haloAng: number;
  enemies: Enemy[]; vis: Enemy[]; shots: Shot[]; eshots: EShot[]; zones: Zone[]; ehz: EHz[]; items: Item[];
  fx: Fx[]; texts: Txt[]; booms: Boom[]; drakes: Drake[];
  id: number; spawnAcc: number; nextElite: number; nextSwarm: number; nextBoss: number; bossIdx: number; bossesSlain: number;
  boss: Enemy | null;
  combo: number; comboT: number; comboBest: number; tier: number;
  sin: number; grace: number; feathers: number; ascended: Form; ascAnim: number; novaT: number; leech: number;
  won: boolean; over: boolean; pending: number; chests: number; rerolls: number; revives: number;
  shake: number; flash: number; flashCol: string; slowT: number; hitstop: number; dmgDealt: number; purg: number;
  flail: { x: number; y: number; vx: number; vy: number; cx: number; cy: number; ang: number; w: number; len: number; m: number; crack: number; dashing: boolean }; mir: { ax: number; ay: number; tick: number };
  still: number; souls: number; deal: Deal; nextDeal: number; dealDue: boolean; nextMimic: number;
  spawnQ: { type: EnemyId; x: number; y: number; charm: number }[];
}

export let G: Game;

/** Viewport in CSS pixels plus the world scale; shared by render and spawn logic. */
export const view = { W: 0, H: 0, S: 1, DPR: 1 };
export const halfW = () => view.W / 2 / view.S;
export const halfH = () => view.H / 2 / view.S;

/** Game → shell callbacks, wired up in main.ts. */
export const hooks = {
  banner: (_msg: string, _kind?: string) => {},
  gameOver: () => {},
  victory: () => {},
};

export const xpFor = (l: number) => Math.round(5 + (l - 1) * 5 + Math.pow(l, 1.75));
const shop = (k: string) => save.shop[k] || 0;
export const bargain = (k: string) => save.bargains.includes(k);
export const skin = (): SkinDef => SKINS[G.skinId];
export const pas = (k: PassiveId) => G.passives[k] || 0;
export const needFeathers = () => skin().feathers;

export function newGame(): Game {
  const sk = SKINS[save.skin] || SKINS.fallen;
  let maxHp = sk.oneHp ? 1 : 120 + 10 * shop('vigor') + sk.hp;
  if (bargain('tithe') && !sk.oneHp) maxHp = Math.round(maxHp / 2);
  const start = sk.fool ? WEAPON_IDS[Math.floor(Math.random() * WEAPON_IDS.length)] : sk.start;
  G = {
    t: 0, kills: 0, level: 1, xp: 0, xpNext: xpFor(1), ember: 0,
    skinId: SKINS[save.skin] ? save.skin : 'fallen',
    p: { x: 0, y: 0, r: 13 * sk.size, hp: maxHp, maxHp, face: 1, dx: 1, dy: 0, inv: 0, anim: 0, moving: 0, dashT: 0, dashCd: 0, dashN: sk.dashes, ddx: 1, ddy: 0, shield: start === 'aegis' ? 1 : 0 },
    weapons: { [start]: 1 }, evo: {}, passives: {}, cd: {}, haloAng: 0,
    enemies: [], vis: [], shots: [], eshots: [], zones: [], ehz: [], items: [], fx: [], texts: [], booms: [], drakes: [],
    id: 1, spawnAcc: 0, nextElite: 60, nextSwarm: 40, nextBoss: 150, bossIdx: 0, bossesSlain: 0, boss: null,
    combo: 0, comboT: 0, comboBest: 0, tier: 0,
    sin: 0, grace: 0, feathers: 0, ascended: null, ascAnim: 0, novaT: 4, leech: 0,
    won: false, over: false, pending: 0, chests: 0, rerolls: 1 + shop('fate'), revives: shop('phoenix'),
    shake: 0, flash: 0, flashCol: '#fff', slowT: 0, hitstop: 0, dmgDealt: 0, purg: 0,
    flail: { x: 80, y: 0, vx: 0, vy: 0, cx: 0, cy: 0, ang: 0, w: 3.4, len: 80, m: 0, crack: 0, dashing: false }, mir: { ax: 0, ay: 0, tick: 0 },
    still: 0, souls: 0, deal: { might: 1, haste: 1, espd: 1, heal: 1, bossHp: 1, amount: 0, taken: 0 }, nextDeal: 120, dealDue: false, nextMimic: 100,
    spawnQ: [],
  };
  return G;
}

// ---- derived stats ----
export const might = () =>
  (1 + 0.1 * pas('wrath') + 0.05 * shop('wrath')) * skin().might *
  (G.ascended === 'fallen' ? 1.55 : G.ascended ? 1.35 : 1) * (1 + Math.min(G.combo, 200) * 0.0015) *
  (1 + 0.18 * pas('glass')) * (1 + 0.15 * pas('vow') * Math.min(1, G.still / 1.2)) * G.deal.might;
export const haste = () => Math.pow(0.93, pas('haste')) * skin().haste * (G.ascended ? 0.9 : 1) * G.deal.haste;
export const area = () => (1 + 0.1 * pas('wingspan')) * (G.ascended ? 1.15 : 1) * skin().areaM;
export const amount = () => pas('twin') + G.deal.amount;
export const speed = () => 165 * (1 + 0.08 * pas('stride') + 0.04 * shop('stride')) * (G.ascended ? 1.2 : 1) * (1 + 0.03 * G.tier) * skin().speedM;
export const magnet = () => 80 * (1 + 0.25 * pas('greed') + 0.15 * shop('lodestone')) * (G.ascended ? 1.5 : 1);
export const armor = () => pas('scale') + shop('plate');
export const regen = () => 0.3 * pas('heart') + 0.2 * shop('mending') + (G.ascended === 'seraph' ? 2 : 0);
export const statusM = () => 1 + 0.2 * pas('tome');
export const durM = () => 1 + 0.1 * pas('tome');
export const xpM = () => (1 + 0.05 * shop('insight')) * (bargain('tithe') ? 1.3 : 1) * (bargain('dark') ? 1.5 : 1);
export const emberM = () => (1 + 0.1 * pas('greed') + 0.1 * shop('avarice')) * (bargain('fineprint') ? 1.4 : 1) * (bargain('legion') ? 1.3 : 1);
export const critChance = () => 0.06 + 0.06 * pas('dice');
export const thrallM = () => skin().thrall * (1 + 0.1 * (G.weapons.choir || 0));
/** A chest that has not bitten anyone yet. Weapons ignore it. */
export const dormant = (e: Enemy) => e.type === 'mimic' && e.st === 0;
export const maxDash = () => skin().dashes;

export function wstat(k: WeaponId): Record<string, number> {
  const l = G.weapons[k] || 1, T = WEAPONS[k].lv, o: Record<string, number> = {};
  for (const s in T) o[s] = T[s][l - 1];
  return o;
}
