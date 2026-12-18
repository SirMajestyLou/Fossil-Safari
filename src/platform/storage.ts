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
