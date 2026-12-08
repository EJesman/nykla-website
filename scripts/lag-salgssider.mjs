// Lager salgssiden samarbeid.html fra salg/mal.html.
//
//   node scripts/lag-salgssider.mjs
//
// Én side for alle: nykla.no/samarbeid. Hver mottaker får sin egen lenke,
// nykla.no/samarbeid/<mottaker>, som viser den samme siden (se rewrites i vercel.json).
// Siden leser <mottaker> fra adressen og logger besøket i Supabase (api/salgsbesok.js).
// Nye lenker krever derfor ingen ny publisering. Se salg/LES-MEG.md.

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const rot = join(dirname(fileURLToPath(import.meta.url)), '..');
const mal = readFileSync(join(rot, 'salg/mal.html'), 'utf8');

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const html = mal
  .replaceAll('{{TITTEL}}', esc('Organisk innhold til sosiale medier | Nykla'))
  .replaceAll('{{EYEBROW}}', esc('For bedrifter og organisasjoner'))
  .replaceAll('{{STI}}', 'samarbeid');

if (/\{\{[A-Z]+\}\}/.test(html)) throw new Error('Malen har plassholdere som ikke er fylt ut');
writeFileSync(join(rot, 'samarbeid.html'), html);
console.log('samarbeid.html');
