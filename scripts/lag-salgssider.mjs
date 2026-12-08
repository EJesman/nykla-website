// Lager salgssidene fra salg/mal.html og salg/sider.json.
//
//   node scripts/lag-salgssider.mjs
//
// Resultat:
//   samarbeid.html          -> nykla.no/samarbeid (generell salgsside)
//   for/<slug>.html         -> nykla.no/for/<slug> (egen side per mottaker, med tre videoidéer)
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

function ideSeksjon(side) {
  const kort = side.ideer
    .map(
      (ide, i) => `
      <article class="idea reveal">
        <div class="idea-num">0${i + 1}</div>
        <h3 class="idea-title">${esc(ide.tittel)}</h3>
        <p class="idea-txt">${esc(ide.tekst)}</p>
        <span class="idea-tag">TikTok · Reels · Shorts</span>
      </article>`
    )
    .join('');
  return `<section class="ideas">
  <div class="wrap">
    <div class="label reveal">Laget for ${esc(side.navn)}</div>
    <h2 class="h2 reveal">Tre videoer vi ville laget for dere<span class="o">.</span></h2>
    <p class="lead reveal">Dette er et startpunkt. Konseptene lager vi sammen, og neste måned bygger på det som faktisk fungerte.</p>
    <div class="idea-grid">${kort}
    </div>
  </div>
</section>`;
}

function lag({ tittel, eyebrow, sti, slug, ideer, navn }) {
  return mal
    .replaceAll('{{TITTEL}}', esc(tittel))
    .replaceAll('{{EYEBROW}}', esc(eyebrow))
    .replaceAll('{{STI}}', sti)
    .replaceAll('{{SLUG}}', esc(slug))
    .replaceAll('{{MAILTO}}', esc(mailto(navn)))
    .replaceAll('{{IDEER}}', ideer);
}

// Generell side
writeFileSync(
  join(rot, 'samarbeid.html'),
  lag({
    tittel: 'Organisk innhold til sosiale medier | Nykla',
    eyebrow: 'For bedrifter og organisasjoner',
    sti: 'samarbeid',
    slug: 'samarbeid',
    ideer: '',
    navn: '',
  })
);
console.log('samarbeid.html');

// Én side per mottaker
mkdirSync(join(rot, 'for'), { recursive: true });
for (const side of sider) {
  if (!/^[a-z0-9-]+$/.test(side.slug)) throw new Error(`Ugyldig slug: ${side.slug}`);
  if (!Array.isArray(side.ideer) || side.ideer.length !== 3) throw new Error(`${side.slug} må ha tre idéer`);
  writeFileSync(
    join(rot, 'for', `${side.slug}.html`),
    lag({
      tittel: `Til ${side.navn} | Nykla`,
      eyebrow: `Til ${side.navn}`,
      sti: `for/${side.slug}`,
      slug: side.slug,
      ideer: ideSeksjon(side),
      navn: side.navn,
    })
  );
  console.log(`for/${side.slug}.html`);
}
