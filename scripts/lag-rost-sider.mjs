// Lager sponsorsiden for RØST fra salg/rost-mal.html og salg/rost-sider.json.
//
//   node scripts/lag-rost-sider.mjs
//
// Resultat:
//   rost/samarbeid.html          -> nykla.no/røst/samarbeid (generell side)
//   rost/samarbeid/<slug>.html   -> nykla.no/røst/samarbeid/<slug> (samme side, egen adresse per mottaker)
//
// nykla.no/røst/samarbeid viser rost/samarbeid.html via en rewrite i vercel.json, så adressen med ø blir stående.
// nykla.no/rost/samarbeid virker også.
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
    .replaceAll('{{STI}}', 'r%C3%B8st/samarbeid')
    .replaceAll('{{SLUG}}', esc(slug))
    .replaceAll('{{MAILTO}}', esc(mailto(navn)));
}

mkdirSync(join(rot, 'rost'), { recursive: true });
writeFileSync(join(rot, 'rost', 'samarbeid.html'), lag({ slug: 'rost-samarbeid', navn: '' }));
console.log('rost/samarbeid.html');

rmSync(join(rot, 'rost', 'samarbeid'), { recursive: true, force: true });
mkdirSync(join(rot, 'rost', 'samarbeid'), { recursive: true });
for (const side of sider) {
  if (!/^[a-z0-9-]+$/.test(side.slug)) throw new Error(`Ugyldig slug: ${side.slug}`);
  writeFileSync(join(rot, 'rost', 'samarbeid', `${side.slug}.html`), lag({ slug: `rost-${side.slug}`, navn: side.navn }));
  console.log(`rost/samarbeid/${side.slug}.html`);
}
