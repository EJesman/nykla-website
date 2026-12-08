// Lager sponsorsiden for RØST fra salg/rost-mal.html og salg/rost-sider.json.
//
//   node scripts/lag-rost-sider.mjs
//
// Resultat:
//   rost/salg.html          -> nykla.no/røst/salg (generell side)
//   rost/salg/<slug>.html   -> nykla.no/røst/salg/<slug> (samme side, egen adresse per mottaker)
//
// nykla.no/røst/salg viser rost/salg.html via en rewrite i vercel.json, så adressen med ø blir stående.
// nykla.no/rost/salg virker også.
//
// Hver mottaker får sin egen adresse, så besøkene kan telles per mottaker
// i Vercel Web Analytics (uten cookies) og i PostHog (når besøkende har godtatt).

import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const rot = join(dirname(fileURLToPath(import.meta.url)), '..');
const mal = readFileSync(join(rot, 'salg/rost-mal.html'), 'utf8');
const { sider } = JSON.parse(readFileSync(join(rot, 'salg/rost-sider.json'), 'utf8'));

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const mailto = (navn) => {
  const emne = navn ? `RØST x ${navn}` : 'Samarbeid med RØST';
  return 'mailto:emil@nykla.no?subject=' + encodeURIComponent(emne);
};

function lag({ slug, navn }) {
  return mal
    .replaceAll('{{TITTEL}}', esc('Samarbeid med RØST | YouTube-kanalen fra Nykla'))
    .replaceAll('{{EYEBROW}}', esc('For merkevarer og annonsører'))
    .replaceAll('{{STI}}', 'r%C3%B8st/salg')
    .replaceAll('{{SLUG}}', esc(slug))
    .replaceAll('{{MAILTO}}', esc(mailto(navn)));
}

mkdirSync(join(rot, 'rost'), { recursive: true });
writeFileSync(join(rot, 'rost', 'salg.html'), lag({ slug: 'rost-salg', navn: '' }));
console.log('rost/salg.html');

rmSync(join(rot, 'rost', 'salg'), { recursive: true, force: true });
mkdirSync(join(rot, 'rost', 'salg'), { recursive: true });
for (const side of sider) {
  if (!/^[a-z0-9-]+$/.test(side.slug)) throw new Error(`Ugyldig slug: ${side.slug}`);
  writeFileSync(join(rot, 'rost', 'salg', `${side.slug}.html`), lag({ slug: `rost-${side.slug}`, navn: side.navn }));
  console.log(`rost/salg/${side.slug}.html`);
}
