// Lager salgssidene fra salg/mal.html og salg/sider.json.
//
//   node scripts/lag-salgssider.mjs
//
// Resultat:
//   samarbeid.html          -> nykla.no/samarbeid (generell salgsside)
//   for/<slug>.html         -> nykla.no/for/<slug> (egen side per mottaker, med navnet deres)
//
// Hver mottaker får sin egen adresse, så besøkene kan telles per mottaker
// i Vercel Web Analytics (uten cookies) og i PostHog (når besøkende har godtatt).

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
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

// Generell side
writeFileSync(
  join(rot, 'samarbeid.html'),
  lag({
    tittel: 'Organisk innhold til sosiale medier | Nykla',
    eyebrow: 'For bedrifter og organisasjoner',
    sti: 'samarbeid',
    slug: 'samarbeid',
    navn: '',
  })
);
console.log('samarbeid.html');

// Én side per mottaker
mkdirSync(join(rot, 'for'), { recursive: true });
for (const side of sider) {
  if (!/^[a-z0-9-]+$/.test(side.slug)) throw new Error(`Ugyldig slug: ${side.slug}`);
  writeFileSync(
    join(rot, 'for', `${side.slug}.html`),
    lag({
      tittel: `Til ${side.navn} | Nykla`,
      eyebrow: `Til ${side.navn}`,
      sti: `for/${side.slug}`,
      slug: side.slug,
      navn: side.navn,
    })
  );
  console.log(`for/${side.slug}.html`);
}
