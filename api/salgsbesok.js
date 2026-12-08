// Tar imot besøk og klikk fra salgssidene (/samarbeid og /samarbeid/<mottaker>)
// og logger dem i tabellen salgsside_besok i Supabase (portalprosjektet).
//
// Ingen cookies, og ingen IP-adresser lagres. Vi lagrer bare hvilken side,
// hva som skjedde, tidspunkt, enhetstype og land. Claude leser loggen hver
// morgen og melder fra om nye besøk.
//
// Nøkkelen under er Supabase sin publiserbare nøkkel, som er laget for å være
// offentlig. Den kan bare kalle funksjonen logg_salgsbesok(), ikke lese noe.

const SUPABASE_URL = process.env.SALG_SUPABASE_URL || 'https://crxamcmtquclkdtubtwx.supabase.co';
const SUPABASE_NOKKEL = process.env.SALG_SUPABASE_NOKKEL || 'sb_publishable_UJ4GWDkxrU8enTRqmL9wqA__CXsyNQJ';

const TILLATTE_OPPHAV = /^https:\/\/(www\.)?nykla\.no$|^https:\/\/[a-z0-9-]+\.vercel\.app$|^http:\/\/localhost(:\d+)?$/;
const HENDELSER = new Set(['åpnet', 'fane', 'lyd', 'snakk_med_emil', 'kontakt']);
// Roboter og automatiske sjekker skal ikke telle som besøk.
const ROBOT = /bot|crawl|spider|headless|python|curl|wget|phantom|lighthouse|facebookexternalhit|preview/i;

function les(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  try { return JSON.parse(req.body || '{}'); } catch { return {}; }
}

function enhet(ua) {
  if (/ipad|tablet/i.test(ua)) return 'nettbrett';
  if (/mobi|iphone|android/i.test(ua)) return 'mobil';
  return 'pc';
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).end(); return; }

  const opphav = String(req.headers.origin || '');
  const ua = String(req.headers['user-agent'] || '');
  if ((opphav && !TILLATTE_OPPHAV.test(opphav)) || !ua || ROBOT.test(ua)) { res.status(204).end(); return; }

  const b = les(req);
  const side = String(b.side || '').toLowerCase();
  const hendelse = String(b.hendelse || '');
  const detalj = b.detalj == null ? null : String(b.detalj).toLowerCase().slice(0, 60);
  if (!/^[a-z0-9-]{1,60}$/.test(side) || !HENDELSER.has(hendelse)) { res.status(204).end(); return; }

  const land = String(req.headers['x-vercel-ip-country'] || '').toUpperCase();
  try {
    await fetch(`${SUPABASE_URL}/rest/v1/rpc/logg_salgsbesok`, {
      method: 'POST',
      headers: { apikey: SUPABASE_NOKKEL, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        p_side: side,
        p_hendelse: hendelse,
        p_detalj: detalj,
        p_enhet: enhet(ua),
        p_land: /^[A-Z]{2}$/.test(land) ? land : null,
        p_miljo: process.env.VERCEL_ENV || 'development',
      }),
      signal: AbortSignal.timeout(4000),
    });
  } catch (e) {
    // Loggen skal aldri ødelegge siden. Feil ignoreres.
  }
  res.status(204).end();
};
