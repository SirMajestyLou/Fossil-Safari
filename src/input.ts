// Unified input: keyboard, gamepad and the on-screen touch pad all feed the same actions.
export type Act = 'up' | 'down' | 'left' | 'right' | 'confirm' | 'back' | 'menu' | 'run' | 'bike';
const KEYS: Record<string, Act> = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  KeyZ: 'confirm', Enter: 'confirm', Space: 'confirm', KeyX: 'back', Escape: 'back', Backspace: 'back', KeyC: 'menu', Tab: 'menu', ShiftLeft: 'run', ShiftRight: 'run', KeyB: 'bike',
};
class InputHub {
  private held = new Map<string, Act>(); // source-id -> action
  private queue: Act[] = []; private just = new Set<Act>(); private repeatAt = new Map<Act, number>();
  /** Set when a text field is active, so letters go to it instead of game actions. */
  textSink: ((key: string) => void) | null = null;
  constructor() {
    window.addEventListener('keydown', e => {
      if (this.textSink && (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter')) { this.textSink(e.key); e.preventDefault(); return; }
      const a = KEYS[e.code]; if (!a) return; e.preventDefault(); if (!e.repeat) this.down('k:' + e.code, a);
    });
    window.addEventListener('keyup', e => { if (KEYS[e.code]) this.up('k:' + e.code); });
    window.addEventListener('blur', () => this.held.clear());
  }
  private lastSrc = new Map<Act, string>();
  /** True when the latest press of this action came from the touch pad or a gamepad, not the keyboard or a mouse click. */
  fromPad(a: Act) { const s = this.lastSrc.get(a); return !!s && !s.startsWith('k:'); }
  /** True while this action is held on the touch pad or a gamepad. */
  padHeld(a: Act) { for (const [k, v] of this.held) if (v === a && !k.startsWith('k:')) return true; return false; }
  down(src: string, a: Act) { if (!this.held.has(src)) { this.lastSrc.set(a, src); this.held.set(src, a); this.queue.push(a); this.repeatAt.set(a, performance.now() + 320); } }
  up(src: string) { this.held.delete(src); }
  /** Let go of everything held on the touch pad (a finger lifted somewhere we did not see). */
  releaseTouch(only?: (src: string) => boolean) { for (const k of [...this.held.keys()]) if (k.startsWith('t:') && (!only || only(k))) this.held.delete(k); }
  isHeld(a: Act) { for (const v of this.held.values()) if (v === a) return true; return false; }
  /** Called once per frame before scenes update. */
  update() {
    this.pollPad();
    this.just = new Set(this.queue); this.queue = [];
    const now = performance.now();
    for (const a of ['up', 'down', 'left', 'right'] as Act[]) if (this.isHeld(a) && (this.repeatAt.get(a) ?? Infinity) <= now) { this.just.add(a); this.repeatAt.set(a, now + 110); }
  }
  pressed(a: Act) { return this.just.has(a); }
  consume(a: Act) { const had = this.just.has(a); this.just.delete(a); return had; }
  /** Feed a press directly (used by tap-to-advance). */
  tap(a: Act) { this.lastSrc.delete(a); this.queue.push(a); }
  private padPrev = new Set<string>();
  private pollPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : []; const now = new Set<string>();
    for (const p of pads) {
      if (!p) continue; const b = (i: number) => p.buttons[i]?.pressed;
      const ax = p.axes[0] ?? 0, ay = p.axes[1] ?? 0;
      if (b(12) || ay < -0.5) now.add('up'); if (b(13) || ay > 0.5) now.add('down'); if (b(14) || ax < -0.5) now.add('left'); if (b(15) || ax > 0.5) now.add('right');
      if (b(0)) now.add('confirm'); if (b(1)) now.add('back'); if (b(9) || b(3)) now.add('menu'); if (b(2) || b(7)) now.add('run');
    }
    for (const a of now) if (!this.padPrev.has(a)) this.down('p:' + a, a as Act);
    for (const a of this.padPrev) if (!now.has(a)) this.up('p:' + a);
    this.padPrev = now;
  }
}
export const Input = new InputHub();

/** Builds the translucent on-screen D-pad and Confirm/Back/Menu/Run buttons. */
export function buildTouchPad(root: HTMLElement) {
  root.innerHTML = `
    <div class="pad dpad" aria-label="Direction pad">
      <button data-a="up" class="d up" aria-label="Up">▲</button><button data-a="left" class="d left" aria-label="Left">◀</button>
      <button data-a="right" class="d right" aria-label="Right">▶</button><button data-a="down" class="d down" aria-label="Down">▼</button>
    </div>
    <div class="pad abtn">
      <button data-a="back" class="b back" aria-label="Back">B</button><button data-a="confirm" class="b confirm" aria-label="Confirm">A</button>
      <button data-a="menu" class="s menu" aria-label="Menu">MENU</button>
    </div>`;
  root.querySelectorAll<HTMLButtonElement>('button').forEach(btn => {
    const a = btn.dataset.a as Act; const id = 't:' + a;
    btn.addEventListener('pointerdown', e => { e.preventDefault(); btn.setPointerCapture(e.pointerId); btn.classList.add('on'); Input.down(id, a); navigator.vibrate?.(8); });
    // 1.6.2: a lifted finger always lets go. On the arrows a slide may have moved the press to another arrow, so lifting releases all four.
    const isDir = ['up', 'down', 'left', 'right'].includes(a);
    const up = (e: Event) => { e.preventDefault(); btn.classList.remove('on'); Input.up(id); if (isDir) { Input.releaseTouch(k => ['t:up', 't:down', 't:left', 't:right'].includes(k)); root.querySelectorAll('.dpad button').forEach(b => b.classList.remove('on')); } };
    btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up); btn.addEventListener('lostpointercapture', up);
    btn.addEventListener('contextmenu', e => e.preventDefault());
  });
  // safety net: when no finger is left on the screen, or the page loses focus, nothing can still be held
  const clearAll = () => { Input.releaseTouch(); root.querySelectorAll('button').forEach(b => b.classList.remove('on')); };
  window.addEventListener('touchend', e => { if (e.touches.length === 0) clearAll(); }, { passive: true }); window.addEventListener('touchcancel', clearAll, { passive: true });
  document.addEventListener('visibilitychange', clearAll); window.addEventListener('pagehide', clearAll); window.addEventListener('blur', clearAll);
  // sliding a finger across the D-pad changes direction
  const dpad = root.querySelector<HTMLElement>('.dpad')!;
  dpad.addEventListener('pointermove', e => {
    if (!e.buttons) return; const r = dpad.getBoundingClientRect(); const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < r.width * 0.12) return; const a: Act = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    for (const d of ['up', 'down', 'left', 'right'] as Act[]) if (d !== a) Input.up('t:' + d);
    Input.down('t:' + a, a); dpad.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.a === a));
  });
}
