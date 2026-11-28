export const keys: Record<string, boolean> = {};
export const joy = { active: false, id: 0, ox: 0, oy: 0, x: 0, y: 0 };
/** Test/automation override: when on, replaces human movement input. */
export const bot = { on: false, x: 0, y: 0 };
let dashQueued = false;

export function queueDash(): void { dashQueued = true; }
export function takeDash(): boolean { const d = dashQueued; dashQueued = false; return d; }
export function clearInput(): void {
  for (const k in keys) keys[k] = false;
  joy.active = false; dashQueued = false;
}

export function moveVec(): { x: number; y: number } {
  if (bot.on) return { x: bot.x, y: bot.y };
  let x = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
  let y = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
  if (joy.active) {
    const jx = joy.x - joy.ox, jy = joy.y - joy.oy, jl = Math.hypot(jx, jy);
    if (jl > 8) { const m = Math.min(1, jl / 48); x += (jx / jl) * m; y += (jy / jl) * m; }
  }
  const l = Math.hypot(x, y);
  if (l > 1) { x /= l; y /= l; }
  return { x, y };
}

export function initInput(cvs: HTMLCanvasElement, on: { key: (k: string) => void; playing: () => boolean; blur: () => void }): void {
  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (on.playing() && ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!e.repeat) {
      if (k === ' ' || k === 'shift') queueDash();
      on.key(k);
    }
    keys[k] = true;
  });
  addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
  addEventListener('blur', () => { clearInput(); on.blur(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearInput(); on.blur(); } });
  cvs.addEventListener('pointerdown', e => {
    if (!on.playing()) return;
    joy.active = true; joy.id = e.pointerId; joy.ox = joy.x = e.clientX; joy.oy = joy.y = e.clientY;
    try { cvs.setPointerCapture(e.pointerId); } catch { /* not capturable */ }
  });
  cvs.addEventListener('pointermove', e => { if (joy.active && e.pointerId === joy.id) { joy.x = e.clientX; joy.y = e.clientY; } });
  const end = (e: PointerEvent) => { if (e.pointerId === joy.id) joy.active = false; };
  cvs.addEventListener('pointerup', end);
  cvs.addEventListener('pointercancel', end);
  cvs.addEventListener('contextmenu', e => e.preventDefault());
}
