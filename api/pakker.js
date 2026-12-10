// Pakke-builderen på /pakker henter prisene herfra, men bare med riktig passord.
//
// Prisene ligger IKKE i koden (repoet er offentlig). De ligger i to miljøvariabler i Vercel:
//   PAKKER_PASSORD  felles passord for teamet
//   PAKKER_PRISER   prisoppsettet som JSON (se formatet under)
// Etter at en av dem er endret i Vercel, må siden publiseres på nytt før endringen virker.
//
// Format for PAKKER_PRISER:
// {
//   "mva": 0.25,
//   "mal": {
//     "filmer": 15, "prisPerFilm": 0, "filmTekst": "redigert for ...",
//     "inkluderteDager": 1, "bindinger": [6, 12],
//     "inkludert": ["punkt som alltid er med", "..."]
//   },
//   "tillegg": [
//     { "id": "...", "navn": "...", "beskrivelse": "...", "pris": 0,
//       "enhet": "mnd" | "dag" | "innspillingsdag",
//       "ekstraInnspilling": true,      bare for ekstra innspillingsdager
//       "rabatt": true }                om rabatten i den skjulte rabattboksen gjelder dette tillegget
//   ]
// }
// Det finnes ingen fast rabatt. Rabattboksen på siden vises med tasten R, og rabatten
// gjelder alltid filmene og de tilleggene som har "rabatt": true.

const crypto = require('node:crypto');

const TILLATTE_OPPHAV = /^https:\/\/(www\.)?nykla\.no$|^https:\/\/[a-z0-9-]+\.vercel\.app$|^http:\/\/localhost(:\d+)?$/;
const MAKS_FORSOK = 8;
const VINDU_MS = 10 * 60 * 1000;
const forsok = new Map();

function les(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  try { return JSON.parse(req.body || '{}'); } catch { return {}; }
}

function hash(s) {
  return crypto.createHash('sha256').update(String(s)).digest();
}

function forMangeForsok(ip) {
  const na = Date.now();
  const rad = forsok.get(ip);
  if (!rad || na - rad.start > VINDU_MS) {
    forsok.set(ip, { antall: 1, start: na });
    return false;
  }
  rad.antall += 1;
  return rad.antall > MAKS_FORSOK;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ feil: 'Bare POST.' });
  }

  const opphav = req.headers.origin || '';
  if (opphav && !TILLATTE_OPPHAV.test(opphav)) {
    return res.status(403).json({ feil: 'Ikke tillatt.' });
  }

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'ukjent';
  if (forMangeForsok(ip)) {
    return res.status(429).json({ feil: 'For mange forsøk. Vent ti minutter.' });
  }

  const fasit = process.env.PAKKER_PASSORD;
  const rapriser = process.env.PAKKER_PRISER;
  if (!fasit || !rapriser) {
    return res.status(500).json({ feil: 'Prisene er ikke satt opp i Vercel ennå.' });
  }

  const { passord = '' } = les(req);
  const riktig = crypto.timingSafeEqual(hash(passord), hash(fasit));
  if (!riktig) {
    await new Promise((r) => setTimeout(r, 400));
    return res.status(401).json({ feil: 'Feil passord.' });
  }

  forsok.delete(ip);

  let priser;
  try {
    priser = JSON.parse(rapriser);
  } catch {
    return res.status(500).json({ feil: 'PAKKER_PRISER i Vercel er ikke gyldig JSON.' });
  }

  return res.status(200).json({ ok: true, priser });
};
