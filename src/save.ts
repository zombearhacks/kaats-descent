// Persistent meta-progression. localStorage is the store; JSON export/import is the backup path.
const KEY = 'kaats-descent-save-v1';
/** Pre-rename key. One-time migration only; the one intentional leftover of the old name. */
const LEGACY_KEY = 'kaalias-descent-save-v1';

export interface Save {
  v: 1;
  ember: number;
  shop: Record<string, number>;
  skins: string[];
  skin: string;
  best: number;
  kills: number;
  runs: number;
  ascensions: number;
  wins: number;
  sound: boolean;
  music: boolean;
  bargains: string[];
  bestLevel: number;
}

const defaults = (): Save => ({
  v: 1, ember: 0, shop: {}, skins: ['fallen'], skin: 'fallen',
  best: 0, kills: 0, runs: 0, ascensions: 0, wins: 0, sound: true, music: true, bargains: [], bestLevel: 0,
});

function sanitize(raw: unknown): Save {
  const d = defaults();
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Record<string, unknown>;
  const num = (k: keyof Save) => (typeof r[k] === 'number' && isFinite(r[k] as number) ? Math.max(0, r[k] as number) : (d[k] as number));
  const shop: Record<string, number> = {};
  if (r.shop && typeof r.shop === 'object') {
    for (const [k, v] of Object.entries(r.shop as object)) if (typeof v === 'number') shop[k] = Math.max(0, Math.floor(v));
  }
  const skins = Array.isArray(r.skins) ? (r.skins as unknown[]).filter((s): s is string => typeof s === 'string') : d.skins;
  if (!skins.includes('fallen')) skins.push('fallen');
  const skin = typeof r.skin === 'string' && skins.includes(r.skin) ? r.skin : 'fallen';
  return {
    v: 1, ember: Math.floor(num('ember')), shop, skins, skin,
    best: num('best'), kills: Math.floor(num('kills')), runs: Math.floor(num('runs')),
    ascensions: Math.floor(num('ascensions')), wins: Math.floor(num('wins')),
    sound: r.sound !== false, music: r.music !== false,
    bargains: Array.isArray(r.bargains) ? (r.bargains as unknown[]).filter((s): s is string => typeof s === 'string') : [],
    bestLevel: Math.floor(num('bestLevel')),
  };
}

function migrateLegacy(): void {
  try {
    const old = localStorage.getItem(LEGACY_KEY);
    if (old !== null && localStorage.getItem(KEY) === null) localStorage.setItem(KEY, old);
    if (old !== null) localStorage.removeItem(LEGACY_KEY);
  } catch { /* storage blocked: nothing to migrate */ }
}

function load(): Save {
  migrateLegacy();
  try { return sanitize(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { return defaults(); }
}

export const save: Save = load();

export function persist(): void {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode: play on without saving */ }
}

export function exportSave(): string {
  return JSON.stringify(save, null, 2);
}

export function importSave(text: string): boolean {
  try {
    Object.assign(save, sanitize(JSON.parse(text)));
    persist();
    return true;
  } catch { return false; }
}

export function wipeSave(): void {
  Object.assign(save, defaults());
  persist();
}
