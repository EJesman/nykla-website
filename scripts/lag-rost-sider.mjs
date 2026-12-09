// Lager sponsorsiden for RØST fra salg/rost-mal.html og salg/rost-sider.json,
// på norsk og på engelsk.
//
//   node scripts/lag-rost-sider.mjs
//
// Resultat:
//   rost/samarbeid.html            -> nykla.no/røst/samarbeid (generell side)
//   rost/samarbeid/<slug>.html     -> nykla.no/røst/samarbeid/<slug> (samme side, egen adresse per mottaker)
//   rost/collaborate.html          -> nykla.no/røst/collaborate (engelsk versjon)
//   rost/collaborate/<slug>.html   -> nykla.no/røst/collaborate/<slug>
//
// nykla.no/røst/... viser filene i rost/ via rewrites i vercel.json, så adressen med ø blir stående.
// nykla.no/rost/... virker også.
//
// Den engelske siden lages fra den samme norske malen, med oversettelsene i salg/rost-en.json.
// Hver norsk tekst må finnes akkurat så mange ganger som oppgitt der. Endres noe i den norske malen
// som ikke er oversatt, stopper scriptet og sier hva, så den engelske siden aldri blir hengende etter.
//
// Hver mottaker får sin egen adresse, så besøkene kan telles per mottaker
// i Vercel Web Analytics (uten cookies) og i PostHog (når besøkende har godtatt).

import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const rot = join(dirname(fileURLToPath(import.meta.url)), '..');
const malNo = readFileSync(join(rot, 'salg/rost-mal.html'), 'utf8');
const { sider } = JSON.parse(readFileSync(join(rot, 'salg/rost-sider.json'), 'utf8'));
const { oversettelser } = JSON.parse(readFileSync(join(rot, 'salg/rost-en.json'), 'utf8'));

// Engelsk mal: bytt hver norsk tekst og sjekk at antallet stemmer
let malEn = malNo;
const feil = [];
for (const [norsk, engelsk, antall] of oversettelser) {
  const funnet = malEn.split(norsk).length - 1;
  if (funnet !== antall) {
    feil.push(`Fant ${funnet} (ventet ${antall}): ${norsk.slice(0, 90)}`);
    continue;
  }
  malEn = malEn.replaceAll(norsk, engelsk);
}
// Engelske tusenskilletegn: 15&nbsp;400 blir 15,400
malEn = malEn.replace(/(\d+)&nbsp;(\d{3})(?!\d)/g, '$1,$2');
if (feil.length) {
  console.error('Den engelske siden er ikke i takt med den norske malen:\n' + feil.join('\n'));
  process.exit(1);
}
// Typiske norske ord som ikke skal stå igjen i synlig tekst på den engelske siden
const synlig = malEn.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
const rester = [' og ', ' visninger', ' millioner', ' på ', ' er ', ' vi ', ' dere '].filter((ord) =>
  synlig.replace(/«[^»]*»|“[^”]*”/g, '').toLowerCase().includes(ord)
);
if (rester.length) {
  console.error('Norsk tekst står igjen på den engelske siden: ' + rester.join(', '));
  process.exit(1);
}

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const SPRAK = {
  no: {
    mal: malNo,
    mappe: 'samarbeid',
    sti: 'r%C3%B8st/samarbeid',
    tittel: 'Samarbeid med RØST | YouTube-kanalen fra Nykla',
    eyebrow: 'For merkevarer og annonsører',
    emne: 'Samarbeid med RØST',
    side: (slug) => (slug ? `rost-${slug}` : 'rost-samarbeid'),
  },
  en: {
    mal: malEn,
    mappe: 'collaborate',
    sti: 'r%C3%B8st/collaborate',
    tittel: 'Work with RØST | The YouTube channel from Nykla',
    eyebrow: 'For brands and advertisers',
    emne: 'Working with RØST',
    side: (slug) => (slug ? `rost-en-${slug}` : 'rost-en'),
  },
};

function lag(sprak, { slug, navn }) {
  const s = SPRAK[sprak];
  const emne = navn ? `RØST x ${navn}` : s.emne;
  const mailto = 'mailto:emil@nykla.no?subject=' + encodeURIComponent(emne);
  return s.mal
    .replaceAll('{{TITTEL}}', esc(s.tittel))
    .replaceAll('{{EYEBROW}}', esc(s.eyebrow))
    .replaceAll('{{STI}}', s.sti)
    .replaceAll('{{SLUG}}', esc(s.side(slug)))
    .replaceAll('{{MAILTO}}', esc(mailto));
}

for (const sprak of Object.keys(SPRAK)) {
  const { mappe } = SPRAK[sprak];
  mkdirSync(join(rot, 'rost'), { recursive: true });
  writeFileSync(join(rot, 'rost', `${mappe}.html`), lag(sprak, { slug: '', navn: '' }));
  console.log(`rost/${mappe}.html`);

  rmSync(join(rot, 'rost', mappe), { recursive: true, force: true });
  mkdirSync(join(rot, 'rost', mappe), { recursive: true });
  for (const side of sider) {
    if (!/^[a-z0-9-]+$/.test(side.slug)) throw new Error(`Ugyldig slug: ${side.slug}`);
    writeFileSync(join(rot, 'rost', mappe, `${side.slug}.html`), lag(sprak, side));
    console.log(`rost/${mappe}/${side.slug}.html`);
  }
}
