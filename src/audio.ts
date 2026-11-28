// Everything is synthesized with WebAudio: no asset files to ship or license.
import { save } from './save';

let AC: AudioContext | null = null;
let master: GainNode, musicBus: GainNode, noiseBuf: AudioBuffer;

export function ensureAudio(): void {
  if (!AC) {
    try {
      AC = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      master = AC.createGain(); master.gain.value = 0.9; master.connect(AC.destination);
      musicBus = AC.createGain(); musicBus.gain.value = save.music ? 1 : 0; musicBus.connect(master);
      noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.6, AC.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch { AC = null; }
  }
  if (AC && AC.state === 'suspended') AC.resume().catch(() => {});
}

function tone(f: number, dur: number, type: OscillatorType, vol: number, slide = 1, at = 0, bus: AudioNode = master): void {
  if (!AC) return;
  const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.03);
}
function noise(dur: number, vol: number, freq: number, slide = 1, at = 0, bus: AudioNode = master): void {
  if (!AC) return;
  const t = AC.currentTime + at, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t);
  if (slide !== 1) f.frequency.exponentialRampToValueAtTime(Math.max(60, freq * slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(bus); s.start(t); s.stop(t + dur + 0.03);
}

const GAP: Record<string, number> = { pick: 0.03, hit: 0.05, pop: 0.045, slash: 0.08, lance: 0.08, boom: 0.07, fire: 0.12, zap: 0.1, hurt: 0.15, ember: 0.05 };
const last: Record<string, number> = {};
export function sfx(k: string): void {
  if (!save.sound || !AC) return;
  const now = AC.currentTime;
  if (last[k] && now - last[k] < (GAP[k] || 0)) return;
  last[k] = now;
  switch (k) {
    case 'pick': tone(700 + Math.random() * 400, 0.06, 'sine', 0.03, 1.5); break;
    case 'ember': tone(1200, 0.08, 'triangle', 0.035, 1.3); tone(1800, 0.1, 'sine', 0.02, 1, 0.04); break;
    case 'pop': noise(0.06, 0.035, 1800, 0.4); break;
    case 'slash': noise(0.12, 0.06, 5000, 0.2); break;
    case 'lance': tone(1100, 0.1, 'triangle', 0.025, 1.8); break;
    case 'fire': noise(0.3, 0.05, 900, 2.5); break;
    case 'boom': noise(0.28, 0.09, 900, 0.15); tone(90, 0.22, 'sine', 0.08, 0.5); break;
    case 'choir': [523, 659, 784].forEach(f => { tone(f, 0.6, 'sine', 0.03, 1.01); tone(f * 1.005, 0.6, 'triangle', 0.015); }); break;
    case 'zap': tone(1500, 0.09, 'square', 0.018, 0.3); noise(0.08, 0.04, 6000, 0.4); break;
    case 'hex': tone(180, 0.3, 'sawtooth', 0.03, 0.6); tone(271, 0.3, 'sawtooth', 0.02, 0.6); break;
    case 'purg': tone(880, 0.25, 'triangle', 0.04, 0.5); noise(0.3, 0.07, 3000, 0.2); break;
    case 'time': tone(1600, 0.7, 'sine', 0.05, 0.12); tone(800, 0.7, 'triangle', 0.03, 0.12); break;
    case 'shatter': for (let i = 0; i < 4; i++) tone(1800 + Math.random() * 1600, 0.12, 'triangle', 0.025, 0.7, i * 0.03); break;
    case 'hole': tone(70, 0.9, 'sawtooth', 0.05, 0.5); noise(0.9, 0.04, 300, 3); break;
    case 'shield': tone(660, 0.18, 'sine', 0.04, 1.5); break;
    case 'block': tone(520, 0.3, 'triangle', 0.07, 2); noise(0.2, 0.06, 4000, 0.3); break;
    case 'dash': noise(0.14, 0.05, 2500, 0.3); break;
    case 'hurt': tone(170, 0.22, 'sawtooth', 0.06, 0.5); noise(0.12, 0.05, 1200, 0.4); break;
    case 'level': [392, 494, 587, 784].forEach((f, i) => tone(f, 0.16, 'triangle', 0.05, 1, i * 0.07)); break;
    case 'chest': [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.2, 'triangle', 0.05, 1, i * 0.07)); break;
    case 'evo': [262, 392, 523, 784, 1047, 1568].forEach((f, i) => { tone(f, 0.35, 'sawtooth', 0.03, 1, i * 0.09); tone(f * 1.5, 0.35, 'triangle', 0.03, 1, i * 0.09); }); break;
    case 'tier': tone(220, 0.25, 'sawtooth', 0.05, 2); tone(330, 0.3, 'sawtooth', 0.04, 2, 0.08); break;
    case 'boss': tone(55, 1.4, 'sawtooth', 0.09, 0.8); tone(58, 1.4, 'sawtooth', 0.07, 0.8); noise(1.2, 0.05, 200, 4); break;
    case 'bossdie': noise(1.2, 0.12, 2000, 0.05); tone(110, 1.2, 'sawtooth', 0.07, 0.25); break;
    case 'feather': [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.4, 'sine', 0.045, 1, i * 0.1)); break;
    case 'ascend':
      [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => { tone(f, 1.6 - i * 0.12, 'triangle', 0.05, 1, i * 0.12); tone(f * 2, 1.2, 'sine', 0.025, 1, i * 0.12); });
      noise(1.6, 0.06, 400, 12);
      break;
    case 'over': [294, 262, 220, 147].forEach((f, i) => tone(f, 0.5, 'triangle', 0.06, 1, i * 0.22)); break;
    case 'buy': tone(880, 0.1, 'triangle', 0.05, 1.5); tone(1320, 0.14, 'triangle', 0.04, 1, 0.07); break;
    case 'no': tone(140, 0.15, 'square', 0.03, 0.8); break;
  }
}

// ---- generative music: a 16-step loop that changes key and voice with the run's mood ----
type Mood = 'hell' | 'boss' | 'seraph' | 'fallen';
let mood: Mood = 'hell', step = 0, nextT = 0, timer = 0;
const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
const BARS = [0, 0, -4, -2];
const ARP: Record<Mood, number[]> = {
  hell: [0, 7, 12, 15, 12, 7, 10, 7],
  boss: [0, 12, 1, 13, 0, 12, 6, 13],
  seraph: [0, 7, 12, 16, 19, 16, 12, 7],
  fallen: [0, 7, 12, 15, 18, 15, 12, 6],
};
function tick(): void {
  if (!AC) return;
  while (nextT < AC.currentTime + 0.15) {
    const at = Math.max(0, nextT - AC.currentTime), s = step % 16, bar = Math.floor(step / 16) % 4;
    const root = 38 + BARS[bar] + (mood === 'seraph' ? 2 : 0);
    const fast = mood !== 'hell';
    if (s % 8 === 0 || (fast && s % 4 === 0)) { tone(110, 0.16, 'sine', 0.16, 0.35, at, musicBus); }
    if (s % 4 === 2) noise(0.05, fast ? 0.03 : 0.018, 6000, 0.5, at, musicBus);
    if (s === 0 || s === 6 || s === 10 || (fast && s === 13)) tone(midi(root), 0.3, 'sawtooth', 0.045, 1, at, musicBus);
    if (s % 2 === 0) {
      const n = root + 24 + ARP[mood][(s / 2) % 8];
      tone(midi(n), 0.2, mood === 'seraph' ? 'triangle' : 'square', mood === 'seraph' ? 0.03 : 0.012, 1, at, musicBus);
      if (mood === 'seraph' || mood === 'fallen') tone(midi(n + 12), 0.3, 'sine', 0.015, 1, at + 0.06, musicBus);
    }
    step++;
    nextT += mood === 'hell' ? 0.15 : 0.13;
  }
}
export function startMusic(): void {
  if (!AC || timer) return;
  nextT = AC.currentTime + 0.1; step = 0;
  timer = window.setInterval(tick, 50);
}
export function stopMusic(): void {
  if (timer) { clearInterval(timer); timer = 0; }
}
export function setMood(m: Mood): void { mood = m; }
export function applyAudioSettings(): void {
  if (AC) musicBus.gain.value = save.music ? 1 : 0;
}
