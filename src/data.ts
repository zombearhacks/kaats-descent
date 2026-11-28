// All tunable content lives here: weapons, passives, enemies, skins, shop.

export type Tag = 'infernal' | 'celestial' | 'draconic' | 'arcane';
export type WeaponId = 'blade' | 'lance' | 'breath' | 'hex' | 'halo' | 'pillar' | 'wyrm' | 'chrono' | 'hole' | 'aegis'
  | 'choir' | 'sermon' | 'flail' | 'pact' | 'hoard' | 'mirror' | 'scales' | 'rapture' | 'chain' | 'egg';
export type PassiveId = 'wrath' | 'haste' | 'wingspan' | 'heart' | 'tome' | 'greed' | 'stride' | 'scale' | 'twin'
  | 'thorns' | 'glass' | 'dice' | 'vow' | 'furnace' | 'reaper';

export const TAG_COL: Record<Tag, string> = { infernal: '#ff5a3c', celestial: '#ffe9a8', draconic: '#ff9a2e', arcane: '#9d7bff' };
export const MAX_WLV = 6;
export const MAX_SLOTS = 6;

export interface WeaponDef {
  name: string; tag: Tag; kind: string; desc: string;
  evo: { name: string; needs: PassiveId; desc: string };
  lv: Record<string, number[]>;
}

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  blade: {
    name: 'Fallen Blade', tag: 'infernal', kind: 'Melee', desc: 'A wide sweep at the nearest foe. Cuts enemy projectiles out of the air.',
    evo: { name: 'Soulreaver', needs: 'wrath', desc: 'Sweeps a full circle for far more damage and drinks life from what it cuts.' },
    lv: { dmg: [18, 24, 30, 38, 46, 58], cd: [1.1, 1.05, 1, 0.95, 0.9, 0.8], range: [88, 92, 100, 106, 114, 124], arc: [1.6, 1.6, 1.9, 1.9, 2.2, 2.5] },
  },
  lance: {
    name: 'Seraph Lances', tag: 'celestial', kind: 'Ranged', desc: 'Hurls piercing spears of light that set foes alight with Angelfire.',
    evo: { name: 'Judgment Rain', needs: 'haste', desc: 'Lances also fall from the sky onto random foes and burst in holy fire.' },
    lv: { count: [1, 1, 2, 2, 3, 3], dmg: [14, 18, 18, 24, 24, 32], cd: [0.9, 0.85, 0.8, 0.75, 0.7, 0.6], pierce: [1, 1, 2, 2, 3, 4] },
  },
  breath: {
    name: 'Dragon Breath', tag: 'draconic', kind: 'Cone', desc: 'A sweeping cone of flame. Everything it touches stacks Hellfire.',
    evo: { name: 'Inferno Wyrm', needs: 'heart', desc: 'The cone widens and reaches farther, and the ground it scorches keeps burning.' },
    lv: { dmg: [6, 8, 10, 12, 15, 18], cd: [3.2, 3, 2.8, 2.6, 2.4, 2.2], range: [140, 150, 165, 180, 195, 215], dur: [1, 1.1, 1.2, 1.3, 1.4, 1.6] },
  },
  hex: {
    name: 'Hex Sigil', tag: 'infernal', kind: 'Curse', desc: 'Curses foes: they take 30% more damage, and when they die they explode and pass the curse on.',
    evo: { name: 'Mark of Damnation', needs: 'tome', desc: 'The curse also rots away max health each second, and death blasts grow much larger.' },
    lv: { count: [2, 3, 3, 4, 5, 6], dmg: [10, 13, 16, 20, 25, 30], cd: [4, 3.8, 3.6, 3.4, 3.2, 2.8], dur: [5, 5, 6, 6, 7, 8] },
  },
  halo: {
    name: 'Halo Blades', tag: 'celestial', kind: 'Orbit', desc: 'Shards of a broken halo circle her and carve through anything close.',
    evo: { name: 'Ophanim Wheels', needs: 'wingspan', desc: 'A second, wider wheel spins the other way. Both sear with Angelfire.' },
    lv: { count: [2, 2, 3, 3, 4, 5], dmg: [8, 10, 12, 15, 18, 22], radius: [70, 74, 80, 86, 92, 100], spin: [2.8, 3, 3.2, 3.4, 3.6, 4] },
  },
  pillar: {
    name: 'Hellfire Pillars', tag: 'infernal', kind: 'Eruption', desc: 'Pillars of fire erupt under foes and leave the ground burning.',
    evo: { name: 'Cataclysm', needs: 'twin', desc: 'Every pillar sets off a ring of smaller eruptions around it.' },
    lv: { count: [1, 2, 2, 3, 3, 4], dmg: [22, 26, 32, 38, 46, 56], cd: [2.8, 2.7, 2.5, 2.4, 2.2, 2], radius: [42, 45, 48, 52, 56, 62] },
  },
  wyrm: {
    name: 'Wyrmling', tag: 'draconic', kind: 'Familiar', desc: 'A young dragon follows her and spits exploding fireballs.',
    evo: { name: 'Elder Drake', needs: 'greed', desc: 'The drakes grow up: twin fireballs, far bigger blasts, deeper burns.' },
    lv: { count: [1, 1, 1, 2, 2, 2], dmg: [12, 15, 19, 24, 30, 38], cd: [1.3, 1.2, 1.1, 1, 0.9, 0.75] },
  },
  chrono: {
    name: 'Chronoshatter', tag: 'arcane', kind: 'Time', desc: 'Stops time around her. When it resumes, frozen foes take a share of the damage dealt to them again.',
    evo: { name: "Eternity's End", needs: 'stride', desc: 'Time stops across the whole battlefield, erases enemy projectiles, and frozen foes take 30% more damage.' },
    lv: { cd: [14, 13, 12, 11, 10, 9], dur: [2, 2.3, 2.6, 3, 3.3, 3.8], radius: [220, 240, 260, 290, 320, 360], echo: [40, 50, 60, 70, 85, 100] },
  },
  hole: {
    name: 'Singularity', tag: 'arcane', kind: 'Gravity', desc: 'Opens a black hole that drags foes together, crushes them, then collapses in a blast.',
    evo: { name: 'Event Horizon', needs: 'scale', desc: 'Pulls from much farther away, swallows souls for her, and the collapse tears off a tenth of each foe’s health.' },
    lv: { dmg: [8, 10, 12, 15, 18, 22], cd: [7, 6.6, 6.2, 5.8, 5.4, 5], radius: [90, 100, 110, 120, 135, 150], dur: [2.5, 2.7, 3, 3.2, 3.5, 4] },
  },
  aegis: {
    name: 'Aegis of Faith', tag: 'celestial', kind: 'Defense', desc: 'A ward that absorbs one hit, then bursts in a holy nova that clears nearby projectiles.',
    evo: { name: 'Bulwark of Heaven', needs: 'scale', desc: 'Holds two wards. Each break heals her and scorches everything with Angelfire.' },
    lv: { dmg: [30, 40, 50, 65, 80, 100], cd: [12, 11, 10, 9, 8, 7], radius: [130, 140, 150, 160, 175, 190] },
  },
  choir: {
    name: 'Choir of the Damned', tag: 'celestial', kind: 'Heresy', desc: 'Sings foes into Heresy. They turn on their own kind and cannot be harmed, then burn out in a martyr’s blast.',
    evo: { name: 'Hallelujah Chorus', needs: 'reaper', desc: 'Converts twice as many, and every martyr’s blast spreads Angelfire.' },
    lv: { count: [1, 2, 2, 3, 3, 4], cd: [6, 5.6, 5.2, 4.8, 4.4, 4], dur: [5, 5, 6, 6, 7, 8] },
  },
  sermon: {
    name: 'Sermon of Humility', tag: 'celestial', kind: 'Shrink', desc: 'A word that makes foes small: slower, weaker, half again as fragile, and tiny enough for her to stomp flat.',
    evo: { name: 'The Meek Inherit', needs: 'thorns', desc: 'Stomping a humbled foe heals her and bursts it into a spray of souls.' },
    lv: { dmg: [8, 10, 12, 15, 18, 22], cd: [5, 4.8, 4.5, 4.2, 3.9, 3.5], radius: [150, 165, 180, 195, 215, 240], dur: [3, 3.3, 3.6, 4, 4.4, 5] },
  },
  flail: {
    name: 'Penitent’s Flail', tag: 'infernal', kind: 'Physics', desc: 'A spiked ball on a chain with real weight. Keep moving to wind it up, then dash to crack it out in a long, crushing sweep.',
    evo: { name: 'Wrecking Star', needs: 'stride', desc: 'The ball doubles in size, glows white-hot, and sets fire to everything it strikes.' },
    lv: { dmg: [16, 20, 25, 31, 38, 48], range: [80, 85, 92, 100, 108, 118], radius: [13, 14, 15, 16, 18, 20] },
  },
  pact: {
    name: 'Blood Pact', tag: 'infernal', kind: 'Sacrifice', desc: 'Pays in her own blood to hurl a huge lance through everything. Hits harder the more health she is missing.',
    evo: { name: 'Crimson Covenant', needs: 'glass', desc: 'Every foe the lance kills gives blood back, and it brands what it pierces with Hellfire.' },
    lv: { dmg: [60, 78, 98, 122, 150, 190], cd: [2.6, 2.5, 2.4, 2.3, 2.2, 2], cost: [3, 3, 3, 4, 4, 4] },
  },
  hoard: {
    name: 'Gilded Hoard', tag: 'draconic', kind: 'Greed', desc: 'Flings coins from her hoard. Every Ember she is carrying adds 1% damage, so greed pays.',
    evo: { name: 'Dragon’s Avarice', needs: 'greed', desc: 'Coins ricochet to a second foe, and kills can mint fresh Ember.' },
    lv: { count: [2, 2, 3, 3, 4, 5], dmg: [9, 11, 13, 16, 19, 23], cd: [1.2, 1.15, 1.1, 1.05, 1, 0.9] },
  },
  mirror: {
    name: 'Shadow Self', tag: 'arcane', kind: 'Mirror', desc: 'A shadow of her that drifts the opposite way she moves and shreds whatever it touches. Positioning it is the weapon.',
    evo: { name: 'Legion of One', needs: 'dice', desc: 'Three shadows fan out around her, and everything they cut is cursed.' },
    lv: { dmg: [7, 9, 11, 14, 17, 21], radius: [46, 50, 54, 58, 64, 70] },
  },
  scales: {
    name: 'Scales of Judgment', tag: 'celestial', kind: 'Execute', desc: 'Weighs every foe in sight. Those found wanting, below a share of their health, are executed outright.',
    evo: { name: 'Final Judgment', needs: 'vow', desc: 'Executions detonate in holy fire, and even bosses can be judged at the brink of death.' },
    lv: { thr: [12, 14, 16, 19, 22, 26], cd: [3, 2.8, 2.6, 2.4, 2.2, 2], dmg: [20, 26, 32, 40, 50, 62] },
  },
  rapture: {
    name: 'Rapture', tag: 'arcane', kind: 'Gravity', desc: 'Gravity lets go. Foes around her float helplessly upward, then are slammed back into the ground.',
    evo: { name: 'Second Coming', needs: 'wingspan', desc: 'Slammed foes bounce and are slammed twice more.' },
    lv: { dmg: [26, 32, 40, 50, 62, 78], cd: [6, 5.7, 5.4, 5, 4.6, 4.2], radius: [110, 120, 130, 145, 160, 180], dur: [1.2, 1.2, 1.3, 1.3, 1.4, 1.5] },
  },
  chain: {
    name: 'Chain of Sins', tag: 'infernal', kind: 'Lightning', desc: 'Lightning that leaps from sinner to sinner, growing 15% stronger with every jump.',
    evo: { name: 'Seven Deadly', needs: 'wrath', desc: 'Forks to a second foe at every jump, and the last one struck erupts.' },
    lv: { dmg: [16, 20, 24, 30, 36, 44], cd: [1.8, 1.7, 1.6, 1.5, 1.4, 1.2], jumps: [3, 4, 5, 6, 7, 8] },
  },
  egg: {
    name: 'Dragon Egg', tag: 'draconic', kind: 'Trap', desc: 'Lays an egg where she hovers. Two seconds later it hatches in a firestorm. Lure them over it.',
    evo: { name: 'Phoenix Clutch', needs: 'furnace', desc: 'Each egg also hatches three whelps that hunt foes down and explode.' },
    lv: { dmg: [45, 56, 70, 86, 105, 130], cd: [5, 4.7, 4.4, 4.1, 3.8, 3.4], radius: [80, 86, 92, 100, 108, 118] },
  },
};
export const WEAPON_IDS = Object.keys(WEAPONS) as WeaponId[];

export interface PassiveDef { name: string; max: number; desc: string }
export const PASSIVES: Record<PassiveId, PassiveDef> = {
  wrath: { name: 'Wrath', max: 5, desc: '+10% damage.' },
  haste: { name: 'Halo Shard', max: 5, desc: 'Weapons recharge 7% faster.' },
  wingspan: { name: 'Wingspan', max: 5, desc: '+10% attack size.' },
  heart: { name: 'Dragon Heart', max: 5, desc: '+20 max health and +0.3 health per second.' },
  tome: { name: 'Forbidden Tome', max: 5, desc: 'Fire and curses hit 20% harder and last 10% longer.' },
  greed: { name: 'Soul Greed', max: 5, desc: 'Pull souls from 25% farther and find 10% more Ember.' },
  stride: { name: 'Cloven Stride', max: 5, desc: 'Move 8% faster.' },
  scale: { name: 'Ironscale', max: 5, desc: 'Take 1 less damage from every hit.' },
  twin: { name: 'Twin Soul', max: 2, desc: '+1 projectile, slash, sigil and pillar.' },
  thorns: { name: 'Martyr’s Thorns', max: 5, desc: 'When she is hit, everything close takes heavy damage and catches fire.' },
  glass: { name: 'Glass Halo', max: 3, desc: '+18% damage, but −12% max health.' },
  dice: { name: 'Loaded Dice', max: 5, desc: '+6% critical hit chance and +1 reroll.' },
  vow: { name: 'Vow of Stillness', max: 5, desc: 'While she holds still, damage climbs to +15%. Moving breaks the vow.' },
  furnace: { name: 'Soul Furnace', max: 5, desc: 'Souls she gathers stoke a furnace that erupts in Hellfire around her. More levels, more often.' },
  reaper: { name: 'Gravecaller', max: 5, desc: '4% chance that a slain foe rises again as her thrall.' },
};
export const PASSIVE_IDS = Object.keys(PASSIVES) as PassiveId[];

const STAT_TEXT: Record<string, (d: number) => string> = {
  count: d => `+${d} more`,
  dmg: d => `+${d} damage`,
  cd: () => 'recharges faster',
  range: () => 'longer reach',
  radius: () => 'larger area',
  arc: () => 'wider sweep',
  pierce: d => `pierces ${d} more`,
  dur: () => 'lasts longer',
  spin: () => 'spins faster',
  echo: d => `+${d}% shatter echo`,
  cost: d => `costs ${d} more health`,
  thr: d => `executes ${d}% sooner`,
  jumps: d => `+${d} jump${d > 1 ? 's' : ''}`,
};
/** Describes what going from level l to l+1 changes. */
export function upText(k: WeaponId, l: number): string {
  const T = WEAPONS[k].lv, out: string[] = [];
  for (const s in T) {
    const a = T[s][l - 1], b = T[s][l];
    if (a === b) continue;
    out.push(STAT_TEXT[s](+Math.abs(b - a).toFixed(2)));
  }
  const txt = out.join(', ');
  return txt.charAt(0).toUpperCase() + txt.slice(1) + '.';
}

export type EnemyId = 'imp' | 'soul' | 'hound' | 'cultist' | 'brute' | 'whelp' | 'wraith' | 'bloater' | 'hierophant' | 'hydra' | 'hydraling' | 'eye' | 'mimic' | 'pitlord' | 'balor' | 'vyrnax' | 'inquisitor' | 'deceiver';
export type Attack = 'charge' | 'ring' | 'summon' | 'aimed' | 'spiral' | 'breath' | 'beams' | 'teleport';
export interface EnemyDef {
  hp: number; spd: number; r: number; dmg: number; xp: number; col: string;
  elite?: boolean; boss?: boolean; name?: string; attacks?: Attack[];
}
export const EN: Record<EnemyId, EnemyDef> = {
  imp: { hp: 10, spd: 78, r: 10, dmg: 6, xp: 1, col: '#d8402e' },
  soul: { hp: 22, spd: 46, r: 13, dmg: 9, xp: 1, col: '#93a5b8' },
  hound: { hp: 30, spd: 66, r: 13, dmg: 12, xp: 2, col: '#ff7a3c' },
  cultist: { hp: 26, spd: 52, r: 12, dmg: 8, xp: 3, col: '#a45cff' },
  brute: { hp: 120, spd: 38, r: 20, dmg: 16, xp: 6, col: '#8b8791' },
  whelp: { hp: 16, spd: 200, r: 10, dmg: 9, xp: 2, col: '#f08a2e' },
  wraith: { hp: 42, spd: 108, r: 11, dmg: 12, xp: 4, col: '#d8d0e8' },
  bloater: { hp: 70, spd: 34, r: 18, dmg: 14, xp: 5, col: '#8fd04a' },
  hierophant: { hp: 60, spd: 44, r: 13, dmg: 8, xp: 6, col: '#e8d08a' },
  hydra: { hp: 90, spd: 56, r: 17, dmg: 13, xp: 4, col: '#3fbf9a' },
  hydraling: { hp: 28, spd: 92, r: 10, dmg: 9, xp: 2, col: '#3fbf9a' },
  eye: { hp: 45, spd: 30, r: 14, dmg: 14, xp: 5, col: '#ff5ad6' },
  mimic: { hp: 420, spd: 150, r: 16, dmg: 18, xp: 40, col: '#f6c65b', elite: true },
  pitlord: { hp: 520, spd: 64, r: 26, dmg: 20, xp: 30, col: '#b3202e', elite: true },
  balor: { hp: 2600, spd: 58, r: 42, dmg: 24, xp: 120, col: '#ff5a3c', elite: true, boss: true, name: 'Balor, Warden of the First Pit', attacks: ['charge', 'ring', 'summon'] },
  vyrnax: { hp: 6500, spd: 66, r: 46, dmg: 28, xp: 200, col: '#ff9a2e', elite: true, boss: true, name: 'Vyrnax, the Ash Dragon', attacks: ['breath', 'charge', 'aimed', 'ring'] },
  inquisitor: { hp: 14000, spd: 60, r: 40, dmg: 30, xp: 300, col: '#ffe9a8', elite: true, boss: true, name: 'The Seraph Inquisitor', attacks: ['beams', 'spiral', 'aimed', 'teleport'] },
  deceiver: { hp: 34000, spd: 70, r: 44, dmg: 34, xp: 500, col: '#b06cff', elite: true, boss: true, name: 'Malzeth the Deceiver', attacks: ['teleport', 'spiral', 'beams', 'summon', 'aimed', 'breath'] },
};
export const BOSS_ORDER: EnemyId[] = ['balor', 'vyrnax', 'inquisitor', 'deceiver'];
export const BOSS_EVERY = 150;

export interface Palette { hair: string; armor: string; trim: string; cloth: string; skin: string; wing: string }
export interface SkinDef {
  name: string; title: string; lore: string; perks: string[]; start: WeaponId; pal: Palette;
  cost?: number; needs?: 'ascension' | 'win' | 'time' | 'level';
  might: number; haste: number; hp: number; burnM: number; holyM: number;
  curseSpread: number; feathers: number; dashes: number; freeze: number; pyre: boolean; leech: boolean;
  thrall: number; fool: boolean; size: number; speedM: number; areaM: number; oneHp: boolean;
}
export const NEEDS_TEXT: Record<string, string> = {
  ascension: 'Ascend once to unlock', win: 'Slay the Deceiver to unlock',
  time: 'Survive 8 minutes to unlock', level: 'Reach level 30 to unlock',
};
const baseSkin = {
  might: 1, haste: 1, hp: 0, burnM: 1, holyM: 1, curseSpread: 2, feathers: 3, dashes: 1, freeze: 0, pyre: false, leech: false,
  thrall: 1, fool: false, size: 1, speedM: 1, areaM: 1, oneHp: false,
};
export const SKINS: Record<string, SkinDef> = {
  fallen: {
    ...baseSkin, name: 'The Fallen', title: 'Kaalia, the Fallen', start: 'blade',
    lore: 'Cheated of her wings, armed with a grudge.',
    perks: ['Starts with Fallen Blade', 'Balanced, no drawbacks'],
    pal: { hair: '#7a1420', armor: '#3b3f52', trim: '#d8a94a', cloth: '#7a1c24', skin: '#f0cdb0', wing: '#6b1a1f' },
  },
  pyre: {
    ...baseSkin, name: 'Pyre-Bound', title: 'Kaalia, Pyre-Bound', start: 'breath', cost: 300, hp: -20, burnM: 1.5, pyre: true,
    lore: 'She swallowed a dragon’s ember and kept it lit.',
    perks: ['Starts with Dragon Breath', 'Hellfire burns 50% harder', 'Burning foes explode when they die', '−20 max health'],
    pal: { hair: '#ff8a2a', armor: '#4a2418', trim: '#ffc35a', cloth: '#b5361a', skin: '#f0c4a0', wing: '#a8401c' },
  },
  hex: {
    ...baseSkin, name: 'Hexwing', title: 'Kaalia, Hexwing', start: 'hex', cost: 300, might: 0.9, curseSpread: 4, leech: true,
    lore: 'If a demon’s bargain cursed her, she can curse right back.',
    perks: ['Starts with Hex Sigil', 'Curses spread to twice as many foes', 'Cursed kills sometimes heal her', '−10% damage'],
    pal: { hair: '#2b1b3f', armor: '#2a2238', trim: '#b06cff', cloth: '#4a1f6b', skin: '#e4cfd6', wing: '#3c1f5c' },
  },
  dawn: {
    ...baseSkin, name: 'Dawnbringer', title: 'Kaalia, Dawnbringer', start: 'lance', needs: 'ascension', holyM: 1.4, feathers: 2,
    lore: 'She has felt real wings once. She remembers the way.',
    perks: ['Starts with Seraph Lances', 'Ascends with only 2 feathers', 'Angelfire burns 40% harder'],
    pal: { hair: '#f4e6b8', armor: '#e8e2d2', trim: '#f6c65b', cloth: '#5a7fc0', skin: '#f3d6bd', wing: '#8b5a4a' },
  },
  chrono: {
    ...baseSkin, name: 'Chronarch', title: 'Kaalia, Chronarch', start: 'chrono', needs: 'win', haste: 0.88, dashes: 2, freeze: 1,
    lore: 'She killed the Deceiver. Then she went back to do it again.',
    perks: ['Starts with Chronoshatter', 'Weapons recharge 12% faster', 'Time stops 1s longer', 'Two dash charges'],
    pal: { hair: '#bfeaff', armor: '#1f2f4a', trim: '#7fd8ff', cloth: '#2b5a8a', skin: '#e6d8d0', wing: '#2a4a6b' },
  },
  shepherd: {
    ...baseSkin, name: 'Shepherd', title: 'Kaalia, Shepherd of the Lost', start: 'choir', cost: 500, might: 0.6, thrall: 2.5,
    lore: 'She stopped fighting hell and started recruiting it.',
    perks: ['Starts with Choir of the Damned', 'Thralls hit 2.5× harder', 'Her own weapons deal −40% damage'],
    pal: { hair: '#e8e0f0', armor: '#5a4a6b', trim: '#ff9df0', cloth: '#8a5a9a', skin: '#f0d8d0', wing: '#6b3a5c' },
  },
  fool: {
    ...baseSkin, name: 'Fate’s Fool', title: 'Kaalia, Fate’s Fool', start: 'blade', needs: 'level', fool: true,
    lore: 'She signed one contract without reading it. Why start reading now?',
    perks: ['Starts with a random weapon', 'Never chooses: every level grants TWO random upgrades', 'Reliquaries always hold at least three'],
    pal: { hair: '#3fd0a0', armor: '#6b2a5a', trim: '#ffe45a', cloth: '#2a6b8a', skin: '#f0cdb0', wing: '#8a2a6b' },
  },
  nephilim: {
    ...baseSkin, name: 'Nephilim', title: 'Kaalia, Nephilim', start: 'flail', needs: 'time', size: 1.6, hp: 130, areaM: 1.25, speedM: 0.86,
    lore: 'Hell made her small. She disagreed.',
    perks: ['Starts with Penitent’s Flail', 'Towering: +130 max health, +25% attack size', 'A much bigger target, and 14% slower'],
    pal: { hair: '#1a1a22', armor: '#7a6a4a', trim: '#e8d08a', cloth: '#3a2a1a', skin: '#d8b090', wing: '#4a3a2a' },
  },
  unbound: {
    ...baseSkin, name: 'Unbound', title: 'Kaalia, Unbound', start: 'chain', needs: 'win', oneHp: true, might: 2, dashes: 3, feathers: 1,
    lore: 'Nothing left to lose but the one thing.',
    perks: ['Starts with Chain of Sins', 'ONE health. Always.', 'Double damage, three dashes', 'Ascends with a single feather'],
    pal: { hair: '#ffffff', armor: '#111118', trim: '#ff2a3c', cloth: '#111118', skin: '#f4e8e0', wing: '#2a0a0e' },
  },
};

/** Standing difficulty bargains, toggled on the menu: harder runs for better pay. */
export interface BargainDef { name: string; cost: string; gain: string }
export const BARGAINS: Record<string, BargainDef> = {
  fineprint: { name: 'The Fine Print', cost: 'Enemies move 20% faster.', gain: '+40% Ember' },
  tithe: { name: 'Blood Tithe', cost: 'She descends with half her max health.', gain: '+30% souls' },
  legion: { name: 'Open Gates', cost: '40% more enemies pour in.', gain: '+30% Ember' },
  dark: { name: 'Blindfold', cost: 'Darkness closes in. She sees only what is near.', gain: '+50% souls' },
};

/** Malzeth's mid-run contracts: a boon with a price. */
export interface DealDef { name: string; desc: string }
export const DEALS: Record<string, DealDef> = {
  blood: { name: 'Signed in Blood', desc: '+40% damage. Lose 30% of her max health.' },
  hurry: { name: 'The Hurried Clause', desc: 'Weapons recharge 25% faster. Enemies move 15% faster.' },
  prodigy: { name: 'Borrowed Brilliance', desc: 'Gain 3 levels right now. Healing is halved for the rest of the descent.' },
  feather: { name: 'A Feather, On Credit', desc: 'Gain a feather right now. Every boss has 60% more health.' },
  twin: { name: 'Two For One', desc: '+1 projectile. Every hit she takes deals 4 more damage.' },
  refuse: { name: 'Tear It Up', desc: 'Refuse him. Heal 25 and lean toward Grace.' },
};

export interface ShopDef { name: string; desc: string; max: number; cost: number }
export const SHOP: Record<string, ShopDef> = {
  wrath: { name: 'Old Grudge', desc: '+5% damage', max: 5, cost: 40 },
  vigor: { name: 'Scar Tissue', desc: '+10 max health', max: 5, cost: 30 },
  stride: { name: 'Stubborn Wings', desc: '+4% move speed', max: 3, cost: 40 },
  lodestone: { name: 'Soul Lodestone', desc: '+15% pickup range', max: 3, cost: 30 },
  mending: { name: 'Mending', desc: '+0.2 health per second', max: 5, cost: 40 },
  plate: { name: 'Hellforged Plate', desc: '−1 damage taken', max: 2, cost: 120 },
  avarice: { name: 'Avarice', desc: '+10% Ember earned', max: 5, cost: 50 },
  insight: { name: 'Insight', desc: '+5% souls gained', max: 5, cost: 50 },
  fate: { name: 'Twist of Fate', desc: '+1 reroll per run', max: 3, cost: 60 },
  phoenix: { name: 'Phoenix Feather', desc: 'Revive once per run at half health', max: 1, cost: 400 },
};
export const shopCost = (id: string, rank: number) => SHOP[id].cost * (rank + 1);

export const COMBO_TIERS: [number, string][] = [[25, 'Bloodlust'], [60, 'Massacre'], [120, 'Carnage'], [250, 'Apocalypse'], [500, 'Godslayer']];
