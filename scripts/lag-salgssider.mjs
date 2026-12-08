// Lager salgssidene fra salg/mal.html og salg/sider.json.
//
//   node scripts/lag-salgssider.mjs
//
// Resultat:
//   samarbeid.html          -> nykla.no/samarbeid (generell salgsside)
//   samarbeid/<slug>.html   -> nykla.no/samarbeid/<slug> (samme side, egen adresse per mottaker for sporing)
//
// Hver mottaker får sin egen adresse, så besøkene kan telles per mottaker
// i Vercel Web Analytics (uten cookies) og i PostHog (når besøkende har godtatt).

import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const rot = join(dirname(fileURLToPath(import.meta.url)), '..');
const mal = readFileSync(join(rot, 'salg/mal.html'), 'utf8');
const { sider } = JSON.parse(readFileSync(join(rot, 'salg/sider.json'), 'utf8'));

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const mailto = (navn) => {
  const emne = navn ? `30 minutter med Nykla (${navn})` : '30 minutter med Nykla';
  return 'mailto:emil@nykla.no?subject=' + encodeURIComponent(emne);
};

function lag({ tittel, eyebrow, sti, slug, navn }) {
  return mal
    .replaceAll('{{TITTEL}}', esc(tittel))
    .replaceAll('{{EYEBROW}}', esc(eyebrow))
    .replaceAll('{{STI}}', sti)
    .replaceAll('{{SLUG}}', esc(slug))
    .replaceAll('{{MAILTO}}', esc(mailto(navn)));
}

// Alle sidene har samme innhold. Den eneste forskjellen er adressen,
// så vi kan se i Vercel Web Analytics hvilke mottakere som har åpnet lenken.
const felles = {
  tittel: 'Organisk innhold til sosiale medier | Nykla',
  eyebrow: 'For bedrifter og organisasjoner',
  sti: 'samarbeid',
};

// Generell side: nykla.no/samarbeid
writeFileSync(join(rot, 'samarbeid.html'), lag({ ...felles, slug: 'samarbeid', navn: '' }));
console.log('samarbeid.html');

// Én sporingsadresse per mottaker: nykla.no/samarbeid/<slug>
rmSync(join(rot, 'samarbeid'), { recursive: true, force: true });
mkdirSync(join(rot, 'samarbeid'), { recursive: true });
for (const side of sider) {
  if (!/^[a-z0-9-]+$/.test(side.slug)) throw new Error(`Ugyldig slug: ${side.slug}`);
  writeFileSync(join(rot, 'samarbeid', `${side.slug}.html`), lag({ ...felles, slug: side.slug, navn: side.navn }));
  console.log(`samarbeid/${side.slug}.html`);
}
