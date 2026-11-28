import './style.css';
import { applyAudioSettings, ensureAudio, setMood, sfx, startMusic } from './audio';
import { Choice, applyChoice, endRun, foolPicks, openChest, rollChoices, rollDeals, update } from './game';
import { bot, clearInput, initInput, queueDash } from './input';
import { initRender, render } from './render';
import { persist, save } from './save';
import { G, hooks, newGame, skin } from './state';
import { banner, initUI, paintAudio, setHud, show, showChest, showLevel, showOver, showPause, showWin, updateHud } from './ui';

type Mode = 'menu' | 'play' | 'level' | 'chest' | 'pause' | 'win' | 'over';
let mode: Mode = 'menu';
let choices: Choice[] = [];
let winT = 0;
let dealing = false;
/** Simulation steps per frame; raised only by automated playtests. */
const dev = { speed: 1 };

function start(): void {
  ensureAudio(); startMusic();
  newGame();
  clearInput();
  winT = 0; dealing = false;
  mode = 'play';
  show(null); setHud(true);
  banner('Find three feathers. Take back your wings.', 'boss');
}
function resumePlay(): void {
  clearInput();
  G.p.inv = Math.max(G.p.inv, 0.4);
  mode = 'play';
  show(null);
}
/** Works through queued reliquaries and level-ups before handing control back. */
function nextPrompt(): void {
  if (G.chests > 0) {
    G.chests--; mode = 'chest';
    showChest(openChest());
  } else if (G.dealDue) {
    G.dealDue = false; dealing = true;
    mode = 'level'; choices = rollDeals();
    sfx('hex');
    showLevel(choices, true);
  } else if (G.pending > 0 && skin().fool) {
    G.pending--; mode = 'chest';
    showChest(foolPicks(), 'Fate decides');
  } else if (G.pending > 0) {
    mode = 'level'; choices = rollChoices();
    sfx('level');
    showLevel(choices);
  } else resumePlay();
}
function pick(i: number): void {
  if (mode !== 'level' || !choices[i]) return;
  applyChoice(choices[i]);
  if (dealing) dealing = false; else G.pending--;
  nextPrompt();
}
function finish(): void {
  mode = 'over';
  setHud(false);
  showOver(endRun());
}

hooks.banner = banner;
hooks.gameOver = () => { sfx('over'); finish(); };
hooks.victory = () => { winT = 1.6; banner('MALZETH THE DECEIVER IS SLAIN', 'ascend'); };

const cvs = document.getElementById('game') as HTMLCanvasElement;
newGame();
initRender(cvs);
initInput(cvs, {
  playing: () => mode === 'play',
  blur: () => { if (mode === 'play') pause(); },
  key: k => {
    if (k === 'escape' || k === 'p') { if (mode === 'play') pause(); else if (mode === 'pause') resumePlay(); }
    else if (mode === 'level') {
      if (k === '1' || k === '2' || k === '3') pick(+k - 1);
      else if (k === 'r') reroll();
    } else if (mode === 'chest' && (k === 'enter' || k === ' ')) nextPrompt();
  },
});
function pause(): void { mode = 'pause'; showPause(); }
function reroll(): void {
  if (mode !== 'level' || dealing || G.rerolls <= 0) return;
  G.rerolls--; choices = rollChoices();
  showLevel(choices);
}
initUI({
  start, pick, reroll,
  skip: () => { if (mode === 'level' && !dealing) { G.pending--; nextPrompt(); } },
  chestDone: () => { if (mode === 'chest') nextPrompt(); },
  resume: resumePlay,
  quit: finish,
  pause: () => { if (mode === 'play') pause(); },
  endless: () => { banner('Endless descent. Hell only gets deeper.', 'boss'); resumePlay(); },
  claim: finish,
  audio: () => { save.sound = !save.sound; save.music = save.sound; persist(); ensureAudio(); applyAudioSettings(); paintAudio(); },
  dash: queueDash,
});

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (mode === 'play') {
    for (let i = 0; i < dev.speed && mode === 'play'; i++) {
      if (G.hitstop > 0) { G.hitstop -= dt; continue; }
      let d = dt;
      if (G.slowT > 0) { G.slowT -= dt; d *= 0.3; }
      update(d);
      if (winT > 0 && (winT -= dt) <= 0) { mode = 'win'; showWin(); break; }
      if (mode === 'play' && (G.chests > 0 || G.pending > 0 || G.dealDue)) nextPrompt();
    }
    updateHud();
    setMood(G.boss ? 'boss' : G.ascended || 'hell');
  }
  render(now / 1000, dt, mode === 'play');
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

if (import.meta.env.DEV) {
  (window as unknown as Record<string, unknown>).__k = {
    get G() { return G; }, get mode() { return mode; }, get choices() { return choices; },
    bot, dev, pick, start, next: nextPrompt, finish, save,
  };
}
