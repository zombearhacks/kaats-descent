// DOM shell: menus, cards, HUD. The canvas only ever draws the world.
import { BARGAINS, COMBO_TIERS, EN, MAX_WLV, NEEDS_TEXT, PASSIVES, PassiveId, SHOP, SKINS, WEAPONS, WeaponId, shopCost } from './data';
import { sfx } from './audio';
import type { Choice, Summary } from './game';
import { exportSave, importSave, persist, save, wipeSave } from './save';
import { drawIcon, drawKaalia } from './sprites';
import { G, maxDash, needFeathers } from './state';
import { fmtTime } from './util';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const PANELS = ['pMenu', 'pSkins', 'pShop', 'pBargains', 'pLevel', 'pChest', 'pPause', 'pWin', 'pOver'];

export interface UIHandlers {
  start(): void; pick(i: number): void; reroll(): void; skip(): void; chestDone(): void;
  resume(): void; quit(): void; pause(): void; endless(): void; claim(): void; audio(): void; dash(): void;
}
let H: UIHandlers;
let shopBack = 'pMenu';

function el(tag: string, cls = '', text = ''): HTMLElement {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}
function iconCanvas(id: string, px = 52): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = px * 2;
  const g = c.getContext('2d')!;
  g.scale(2, 2);
  drawIcon(g, id, px);
  return c;
}
function portrait(c: HTMLCanvasElement, skinId: string, asc: 'seraph' | 'fallen' | null = null): void {
  const g = c.getContext('2d')!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, c.width, c.height);
  const s = c.width / 62;
  g.translate(c.width / 2, c.height * 0.56); g.scale(s, s);
  drawKaalia(g, { t: 0.4, pal: SKINS[skinId].pal, asc, wingK: 1, face: 1, moving: 0, dash: false, shield: 0 });
}

export function show(id: string | null): void {
  for (const p of PANELS) $(p).hidden = p !== id;
  $('ov').hidden = id === null;
  if (id) ($(id).querySelector('button.cta, button.card') as HTMLElement | null)?.focus();
}
export function setHud(on: boolean): void {
  for (const id of ['hud', 'build', 'dashBtn']) $(id).hidden = !on;
  if (!on) $('combo').hidden = true;
  lastBuild = '';
}

export function banner(msg: string, kind = ''): void {
  const b = $('banner');
  b.textContent = msg;
  b.className = kind;
  void b.offsetWidth;
  b.classList.add('show');
}

// ---------- menu / meta ----------
export function showMenu(): void {
  const sk = SKINS[save.skin];
  portrait($<HTMLCanvasElement>('heroCv'), save.skin);
  $('skinLine').textContent = `Aspect: ${sk.title} — ${sk.perks[0].toLowerCase()}.` + (save.bargains.length ? ` ${save.bargains.length} bargain${save.bargains.length > 1 ? 's' : ''} signed.` : '');
  $('menuEmber').textContent = String(save.ember);
  $('record').textContent = save.runs
    ? `Longest descent ${fmtTime(save.best)} · ${save.kills.toLocaleString()} slain · ${save.ascensions} ascension${save.ascensions === 1 ? '' : 's'} · ${save.wins} Deceiver kill${save.wins === 1 ? '' : 's'}`
    : 'First descent. Hell is not expecting you.';
  show('pMenu');
}

function showSkins(): void {
  const grid = $('skinGrid');
  grid.replaceChildren();
  $('skinEmber').textContent = String(save.ember);
  for (const [id, s] of Object.entries(SKINS)) {
    const owned = save.skins.includes(id), t = el('div', 'tile' + (save.skin === id ? ' sel' : '') + (owned ? '' : ' locked'));
    const cv = document.createElement('canvas');
    cv.width = cv.height = 192;
    portrait(cv, id, owned && id !== 'fallen' && save.ascensions > 0 && id === 'dawn' ? 'seraph' : null);
    const ul = el('ul');
    for (const p of s.perks) ul.append(el('li', '', p));
    const b = el('button', owned ? 'ghost' : 'cta') as HTMLButtonElement;
    if (owned) { b.textContent = save.skin === id ? 'Chosen' : 'Choose'; b.disabled = save.skin === id; }
    else if (s.cost) { b.textContent = `Unlock · ${s.cost}`; b.disabled = save.ember < s.cost; }
    else { b.className = 'ghost'; b.textContent = NEEDS_TEXT[s.needs!]; b.disabled = true; }
    b.onclick = () => {
      if (!owned) { save.ember -= s.cost!; save.skins.push(id); sfx('buy'); }
      save.skin = id; persist();
      showSkins();
    };
    t.append(cv, el('div', 'nm', s.title), el('div', 'lore', s.lore), ul, b);
    grid.append(t);
  }
  show('pSkins');
}

function showShop(): void {
  const grid = $('shopGrid');
  grid.replaceChildren();
  $('shopEmber').textContent = String(save.ember);
  for (const [id, s] of Object.entries(SHOP)) {
    const rank = save.shop[id] || 0, maxed = rank >= s.max, cost = shopCost(id, rank);
    const t = el('div', 'tile'), pips = el('div', 'pips');
    for (let i = 0; i < s.max; i++) pips.append(el('i', i < rank ? 'on' : ''));
    const b = el('button', 'ghost', maxed ? 'Maxed' : `Burn ${cost}`) as HTMLButtonElement;
    b.disabled = maxed || save.ember < cost;
    b.onclick = () => { save.ember -= cost; save.shop[id] = rank + 1; persist(); sfx('buy'); showShop(); };
    t.append(el('div', 'nm', s.name), el('div', '', s.desc), pips, b);
    grid.append(t);
  }
  show('pShop');
}

function showBargains(): void {
  const grid = $('bargainGrid');
  grid.replaceChildren();
  for (const [id, b] of Object.entries(BARGAINS)) {
    const on = save.bargains.includes(id), t = el('div', 'tile' + (on ? ' sel' : ''));
    const btn = el('button', 'ghost', on ? 'Signed — tear it up' : 'Sign');
    btn.onclick = () => {
      save.bargains = on ? save.bargains.filter(x => x !== id) : [...save.bargains, id];
      persist(); sfx(on ? 'no' : 'hex');
      showBargains();
    };
    t.append(el('div', 'nm', b.name), el('div', '', b.cost), el('div', 'gain', b.gain), btn);
    grid.append(t);
  }
  show('pBargains');
}

// ---------- in-run panels ----------
function card(c: Choice, i: number): HTMLElement {
  const b = el('button', 'card' + (c.kind === 'evo' ? ' evo' : ''));
  b.style.setProperty('--c', c.col);
  b.append(iconCanvas(c.id), el('span', 'tag', c.label), el('span', 'nm', c.name), el('span', 'ds', c.desc));
  if (c.hint) b.append(el('span', 'hint', c.hint));
  b.append(el('kbd', '', String(i + 1)));
  b.onclick = () => H.pick(i);
  return b;
}
export function showLevel(choices: Choice[], deal = false): void {
  $('lvEyebrow').textContent = deal ? 'Malzeth appears, contract in hand' : `Level ${G.level - G.pending + 1}`;
  $('lvTitle').textContent = deal ? 'Care to sign again?' : 'Choose your sin';
  $('cards').replaceChildren(...choices.map(card));
  const r = $<HTMLButtonElement>('bReroll');
  r.textContent = `Reroll (${G.rerolls})`; r.disabled = G.rerolls <= 0;
  r.hidden = $('bSkip').hidden = deal;
  show('pLevel');
}
function buildRow(id: string, name: string, sub: string, right: string): HTMLElement {
  const r = el('div', 'brow'), mid = el('div');
  mid.append(name, el('small', '', sub));
  r.append(iconCanvas(id, 32), mid, el('em', '', right));
  return r;
}
export function showChest(got: Choice[], title = ''): void {
  $('chestEyebrow').textContent = title ? `Level ${G.level - G.pending}` : 'Reliquary';
  $('chestTitle').textContent = title ? title : got.length >= 5 ? 'A hoard of five!' : got.length >= 3 ? 'Three relics!' : 'It opens';
  $('chestList').replaceChildren(...got.map(c => buildRow(c.id, c.name, c.desc, c.label)));
  sfx(got.some(c => c.kind === 'evo') ? 'evo' : 'chest');
  show('pChest');
}
export function showPause(): void {
  const rows: HTMLElement[] = [];
  for (const [id, l] of Object.entries(G.weapons)) {
    const d = WEAPONS[id as WeaponId], evo = G.evo[id as WeaponId];
    rows.push(buildRow(id, evo ? d.evo.name : d.name, evo ? d.evo.desc : d.desc, evo ? 'EVOLVED' : l! >= MAX_WLV ? `MAX · needs ${PASSIVES[d.evo.needs].name}` : `Lv ${l}`));
  }
  for (const [id, l] of Object.entries(G.passives)) rows.push(buildRow(id, PASSIVES[id as PassiveId].name, PASSIVES[id as PassiveId].desc, `Lv ${l}`));
  $('pauseBuild').replaceChildren(...rows);
  show('pPause');
}
export function showWin(): void { show('pWin'); }
export function showOver(s: Summary): void {
  $('overEyebrow').textContent = s.won ? 'Victory' : 'The descent ends';
  $('overTitle').textContent = s.won ? 'She walks out on her own wings' : s.form ? 'Even angels fall twice' : 'Hell keeps her, for now';
  const stat = (k: string, v: string, cls = '') => { const d = el('div', cls); d.append(el('dt', '', k), el('dd', '', v)); return d; };
  $('overStats').replaceChildren(
    stat('Survived', fmtTime(s.time)), stat('Slain', s.kills.toLocaleString()), stat('Level', String(s.level)),
    stat('Best combo', '×' + s.combo), stat('Bosses', String(s.bosses)), stat('Ember', '+' + s.ember, 'gain'),
  );
  const notes: string[] = [];
  if (s.best) notes.push('New longest descent.');
  for (const u of s.unlocked) notes.push(`Aspect unlocked: ${u}.`);
  notes.push(`${save.ember} Ember to burn at the Altar.`);
  $('overNote').textContent = notes.join(' ');
  show('pOver');
}

// ---------- HUD ----------
const cache: Record<string, string> = {};
function setText(id: string, v: string): void { if (cache[id] !== v) { cache[id] = v; $(id).textContent = v; } }
function setStyle(id: string, prop: string, v: string): void {
  const k = id + prop;
  if (cache[k] !== v) { cache[k] = v; $(id).style.setProperty(prop, v); }
}
let lastBuild = '';
function chips(): void {
  const key = JSON.stringify([G.weapons, G.passives, G.evo]);
  if (key === lastBuild) return;
  lastBuild = key;
  const row = (o: Record<string, number | undefined>, evo: Record<string, boolean | undefined>) => {
    const d = el('div');
    for (const [id, l] of Object.entries(o)) {
      const c = el('div', 'chip' + (evo[id] ? ' evo' : ''));
      c.append(iconCanvas(id, 28), el('b', '', evo[id] ? '★' : String(l)));
      d.append(c);
    }
    return d;
  };
  $('build').replaceChildren(row(G.weapons, G.evo), row(G.passives, {}));
}
export function updateHud(): void {
  const p = G.p;
  setText('lvl', 'Lv ' + G.level);
  setStyle('xpFill', 'width', ((G.xp / G.xpNext) * 100).toFixed(1) + '%');
  setStyle('hpFill', 'width', Math.max(0, (p.hp / p.maxHp) * 100).toFixed(1) + '%');
  setText('hpTxt', `${Math.ceil(p.hp)} / ${p.maxHp}`);
  setText('time', fmtTime(G.t));
  setText('kills', G.kills.toLocaleString() + ' slain');
  setText('ember', String(G.ember));

  const need = needFeathers(), fk = `${G.feathers}/${need}/${G.ascended}`;
  if (cache.feathers !== fk) {
    cache.feathers = fk;
    const f = $('feathers');
    f.className = G.ascended || '';
    f.replaceChildren();
    for (let i = 0; i < need; i++) f.append(el('i', i < G.feathers ? 'on' : ''));
    if (G.ascended) f.append(el('b', '', G.ascended === 'fallen' ? 'FALLEN SERAPH' : 'ARCHANGEL'));
  }
  const tot = G.sin + G.grace;
  setStyle('alignMark', 'left', (tot ? 8 + (G.grace / tot) * 84 : 50).toFixed(0) + '%');
  setText('alignTxt', G.ascended ? '' : tot < 20 ? 'Sin ◂ ▸ Grace' : G.sin > G.grace ? 'Leaning Sin — black wings await' : 'Leaning Grace — white wings await');

  const boss = G.boss && !G.boss.dead ? G.boss : null;
  $('boss').hidden = !boss;
  if (boss) { setText('bossName', EN[boss.type].name!); setStyle('bossFill', 'width', ((boss.hp / boss.maxHp) * 100).toFixed(1) + '%'); }

  const cb = $('combo');
  cb.hidden = G.combo < 5;
  if (G.combo >= 5) {
    setText('comboN', '×' + G.combo);
    setText('comboL', G.tier ? COMBO_TIERS[G.tier - 1][1] : 'Combo');
    setStyle('comboT', 'width', ((G.comboT / 3) * 100).toFixed(0) + '%');
    if (cache.comboCls !== String(G.tier)) { cache.comboCls = String(G.tier); cb.className = G.tier >= 5 ? 't5' : G.tier >= 3 ? 't3' : ''; }
  }
  const d = $('dashBtn'), ready = p.dashN > 0;
  if (cache.dash !== String(ready)) { cache.dash = String(ready); d.classList.toggle('ready', ready); }
  setStyle('dashBtn', '--cd', p.dashN >= maxDash() ? '0' : (1 - Math.max(0, p.dashCd) / (G.ascended ? 1.8 : 2.5)).toFixed(2));
  chips();
}
export function paintAudio(): void {
  $('musBtn').classList.toggle('off', !save.sound);
}

export function initUI(h: UIHandlers): void {
  H = h;
  $('bStart').onclick = h.start;
  $('bAgain').onclick = h.start;
  $('bSkins').onclick = showSkins;
  $('bBargains').onclick = showBargains;
  $('bShop').onclick = () => { shopBack = 'pMenu'; showShop(); };
  $('bOverShop').onclick = () => { shopBack = 'pOver'; showShop(); };
  $('bOverMenu').onclick = showMenu;
  document.querySelectorAll<HTMLElement>('.back').forEach(b => (b.onclick = () => {
    if (b.closest('#pShop') && shopBack === 'pOver') show('pOver'); else showMenu();
  }));
  $('bReroll').onclick = h.reroll;
  $('bSkip').onclick = h.skip;
  $('bChest').onclick = h.chestDone;
  $('bResume').onclick = h.resume;
  $('bQuit').onclick = h.quit;
  $('bEndless').onclick = h.endless;
  $('bClaim').onclick = h.claim;
  $('pauseBtn').onclick = h.pause;
  $('musBtn').onclick = h.audio;
  $('dashBtn').addEventListener('pointerdown', e => { e.preventDefault(); h.dash(); });

  $('bExport').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([exportSave()], { type: 'application/json' }));
    a.download = 'kaalias-descent-save.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const file = $<HTMLInputElement>('fImport');
  $('bImport').onclick = () => file.click();
  file.onchange = async () => {
    const f = file.files?.[0];
    if (!f) return;
    const ok = importSave(await f.text());
    file.value = '';
    showMenu();
    $('record').textContent = ok ? 'Save imported.' : 'That file is not a valid save.';
  };
  $('bWipe').onclick = () => { if (confirm('Erase all Ember, boons and aspects? This cannot be undone.')) { wipeSave(); showMenu(); } };
  paintAudio();
  showMenu();
}
