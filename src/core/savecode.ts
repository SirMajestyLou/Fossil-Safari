// Save codes (2.3): the whole save as one block of text that can be copied on one device and pasted on another.
// There is no server behind the game, so the code carries the save itself: it is long, but it is copied and pasted, never typed.
// Layout: FS1.<checksum>.<compressed save, base64url>   (FS0 = not compressed, for browsers without CompressionStream)
import { exportSave, importSave, type SaveData } from './save';

const fnv = (u8: Uint8Array) => { let h = 0x811c9dc5; for (let i = 0; i < u8.length; i++) { h ^= u8[i]; h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); };
const toB64 = (u8: Uint8Array) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const fromB64 = (t: string) => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')); const u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i); return u8; };
type Squeezer = { new(format: string): { readable: ReadableStream<Uint8Array>; writable: WritableStream<Uint8Array> } };
const G = globalThis as unknown as { CompressionStream?: Squeezer; DecompressionStream?: Squeezer };
async function through(u8: Uint8Array, T: Squeezer): Promise<Uint8Array> { const s = new Blob([u8 as unknown as BlobPart]).stream().pipeThrough(new T('deflate-raw') as unknown as ReadableWritablePair<Uint8Array, Uint8Array>); return new Uint8Array(await new Response(s).arrayBuffer()); }

export async function encodeSaveCode(data: SaveData): Promise<string> {
  const raw = new TextEncoder().encode(JSON.stringify(JSON.parse(exportSave(data))));
  if (G.CompressionStream) { try { return `FS1.${fnv(raw)}.${toB64(await through(raw, G.CompressionStream))}`; } catch { /* fall through to the plain form */ } }
  return `FS0.${fnv(raw)}.${toB64(raw)}`;
}
/** Read a pasted code. Throws a plain-words error when the code is cut short, mistyped or not a save code at all. */
export async function decodeSaveCode(text: string): Promise<SaveData> {
  const t = text.replace(/\s+/g, ''), m = /^(FS[01])\.([0-9a-z]+)\.([A-Za-z0-9_-]+)$/.exec(t);
  if (!m) throw new Error('That is not a Fossil Safari save code.');
  let raw: Uint8Array;
  try { const body = fromB64(m[3]); if (m[1] === 'FS1') { if (!G.DecompressionStream) throw new Error('old'); raw = await through(body, G.DecompressionStream); } else raw = body; }
  catch (e) { throw new Error((e as Error).message === 'old' ? 'This browser is too old to read that code. Use Export save to a file instead.' : 'The code is damaged. Copy the whole code again.'); }
  if (fnv(raw) !== m[2]) throw new Error('Part of the code is missing. Copy the whole code again.');
  return importSave(new TextDecoder().decode(raw));
}
