// Picks the right save storage for the platform: Capacitor Preferences on iOS/Android, IndexedDB on web and desktop (Tauri webview data dir).
import { get, set, del } from 'idb-keyval';
import type { StorageAdapter } from '../core/save';

export async function getStorage(): Promise<StorageAdapter> {
  const cap = (window as any).Capacitor;
  if (cap?.isNativePlatform?.()) {
    try {
      const { Preferences } = await import('@capacitor/preferences');
      return { get: async k => (await Preferences.get({ key: k })).value, set: async (k, v) => { await Preferences.set({ key: k, value: v }); }, del: async k => { await Preferences.remove({ key: k }); } };
    } catch { /* fall back to IndexedDB inside the native webview */ }
  }
  try { await set('fossil-safari/probe', '1'); return { get: async k => (await get(k)) ?? null, set: (k, v) => set(k, v), del: k => del(k) }; }
  catch { return { get: async k => localStorage.getItem(k), set: async (k, v) => localStorage.setItem(k, v), del: async k => localStorage.removeItem(k) }; }
}
export function downloadText(name: string, text: string) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
export function pickTextFile(): Promise<string | null> { return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = async () => res(i.files?.[0] ? await i.files[0].text() : null); i.oncancel = () => res(null); i.click(); }); }

/** A box over the game holding a save code. With `value` it shows the code with a Copy button; without, it is empty for pasting and
 *  resolves with what was pasted (null when closed). A real text field is used so that the phone's own copy and paste work. */
export function codeDialog(o: { title: string; note: string; value?: string }): Promise<string | null> {
  return new Promise(res => {
    const wrap = document.createElement('div'); wrap.id = 'fs-code';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(8,6,4,.86);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;font-family:Nunito,system-ui,sans-serif';
    const box = document.createElement('div'); box.style.cssText = 'width:min(520px,100%);background:#1c1611;border:2px solid #d9a441;border-radius:12px;padding:14px;color:#f4e7c6;box-shadow:0 8px 30px #000';
    const h = document.createElement('div'); h.textContent = o.title; h.style.cssText = 'font-weight:800;font-size:18px;color:#ffd77a;margin-bottom:6px';
    const p = document.createElement('div'); p.textContent = o.note; p.style.cssText = 'font-size:14px;line-height:1.35;margin-bottom:10px';
    const ta = document.createElement('textarea'); ta.value = o.value ?? ''; ta.readOnly = o.value !== undefined; ta.spellcheck = false; ta.autocapitalize = 'off'; ta.setAttribute('autocorrect', 'off'); ta.placeholder = 'Paste your save code here';
    ta.style.cssText = 'width:100%;height:120px;box-sizing:border-box;background:#0e0b08;color:#f4e7c6;border:1px solid #8a6a2c;border-radius:8px;padding:8px;font:13px/1.3 ui-monospace,Menlo,monospace;word-break:break-all;resize:none;user-select:text;-webkit-user-select:text';
    const msg = document.createElement('div'); msg.style.cssText = 'min-height:18px;font-size:13px;color:#9ee8a0;margin-top:6px';
    const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:10px;margin-top:8px';
    const btn = (text: string, gold: boolean) => { const b = document.createElement('button'); b.textContent = text; b.type = 'button'; b.style.cssText = `flex:1;padding:12px 8px;border-radius:10px;font:800 16px Nunito,system-ui,sans-serif;border:2px solid #d9a441;cursor:pointer;${gold ? 'background:#d9a441;color:#1c1611' : 'background:#1c1611;color:#ffd77a'}`; row.appendChild(b); return b; };
    const main = btn(o.value !== undefined ? 'Copy code' : 'Load this save', true), close = btn(o.value !== undefined ? 'Done' : 'Cancel', false);
    const done = (v: string | null) => { wrap.remove(); res(v); };
    for (const ev of ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'wheel', 'contextmenu']) wrap.addEventListener(ev, e => e.stopPropagation());
    main.onclick = async () => {
      if (o.value === undefined) { if (!ta.value.trim()) { msg.style.color = '#ffb0a0'; msg.textContent = 'Paste the code first.'; return; } done(ta.value); return; }
      let ok = false; try { await navigator.clipboard.writeText(ta.value); ok = true; } catch { try { ta.focus(); ta.select(); ta.setSelectionRange(0, ta.value.length); ok = document.execCommand('copy'); } catch { ok = false; } }
      msg.style.color = ok ? '#9ee8a0' : '#ffb0a0'; msg.textContent = ok ? 'Copied. Paste it into a message or note to yourself.' : 'Could not copy by itself. Press and hold the code, choose Select All, then Copy.';
    };
    close.onclick = () => done(null);
    box.append(h, p, ta, msg, row); wrap.appendChild(box); document.body.appendChild(wrap); if (o.value !== undefined) { ta.focus(); ta.select(); }
  });
}
