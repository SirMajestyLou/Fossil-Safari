// Organism calls (2.3): every organism has its own short sound, built from its real body mass (big is low), what it is
// (bird, sea animal, insect, plant or fungus, or a beast that roars) and its name (which shapes the call).
import type { CreatureDef } from './types';

export type CryKind = 'roar' | 'chirp' | 'song' | 'buzz' | 'rustle';
export interface Cry { seed: number; kg: number; kind: CryKind }

/** Body mass in kilograms from the Field Journal's words ("about 3.5 t", "up to about 900 g", "many tonnes"). */
export function massKg(text: string): number {
  const t = text.toLowerCase(), nums = (t.match(/\d[\d,]*\.?\d*/g) ?? []).map(n => parseFloat(n.replace(/,/g, '')));
  const unit = /\d\s*t\b|tonne/.test(t) ? 1000 : /\d\s*kg\b|kilogram/.test(t) ? 1 : /\d\s*g\b|gram/.test(t) ? 0.001 : 0;
  if (nums.length && unit) return Math.max(...nums) * unit;
  if (/less than a gram/.test(t)) return 0.0005; if (/few grams/.test(t)) return 0.005;
  if (/thousands of tonnes/.test(t)) return 2e6; if (/many tonnes/.test(t)) return 20000; if (/several tonnes/.test(t)) return 4000;
  if (/hundreds of kilograms/.test(t)) return 300; if (/tens of kilograms/.test(t)) return 30; if (/few kilograms/.test(t)) return 3;
  return 50; // unknown
}
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % 100000; };
export function cryOf(def: CreatureDef): Cry {
  const ty = def.types, kg = massKg(def.mass);
  const kind: CryKind = ty[0] === 'Plant' || ty[0] === 'Fungus' ? 'rustle' : ty.includes('Bug') ? 'buzz' : ty.includes('Wind') ? 'chirp' : ty[0] === 'Water' ? 'song' : kg < 2 ? 'chirp' : 'roar';
  return { seed: hash(def.id), kg, kind };
}
/** The pitch the call is built on, in hertz: about 1200 for a small bird, 300 for a dolphin, 100 for a whale. */
export function cryPitch(kg: number): number { return Math.max(70, Math.min(1500, 950 * Math.pow(Math.max(0.001, Math.min(kg, 200000)), -0.2))); }
