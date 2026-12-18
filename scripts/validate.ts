import path from 'path';
import { validateContent, validateMaps } from '../src/core/validate';
const root = path.resolve(import.meta.dirname, '..');
const problems = [...validateContent(path.join(root, 'content')), ...validateMaps(path.join(root, 'public/maps'), path.join(root, 'content'))];
if (problems.length) { console.error(`Content validation failed (${problems.length} problem${problems.length > 1 ? 's' : ''}):`); for (const p of problems) console.error(`  ${p.file}: ${p.message}`); process.exit(1); }
console.log('Content OK: creatures, moves, types, items, encounters, trainers, dialogue, rules, sources and maps all valid.');
