# Salgssiden og salgslenkene

Én salgsside for alle: **nykla.no/samarbeid**. Hver mottaker får sin egen lenke,
**nykla.no/samarbeid/<mottaker>**, som viser nøyaktig den samme siden. Den eneste
forskjellen er adressen, så vi ser hvem som har åpnet.

Mappen `salg/` lastes ikke opp til nettsiden (se `.vercelignore`).

## Slik lager du en ny lenke

Du trenger ikke lage noe. Skriv bare firmanavnet etter skråstreken:

**https://www.nykla.no/samarbeid/firmanavn**

- Alt etter `/samarbeid/` viser den samme siden, og navnet logges.
- Store bokstaver, æøå og mellomrom går fint. Siden gjør det om til små bokstaver med
  bindestrek: `NHO Byggenæringen` logges som `nho-byggenaeringen`, `Godt Brød` som `godt-brod`.
- I e-posten skjules lenken i teksten, for eksempel «Her kan dere se **noen av konseptene vi har laget**, og hvordan vi jobber.», der de uthevede ordene lenker til adressen over.
- Ikke klikk på mottakerens lenke selv, da teller besøket. Bruk nykla.no/samarbeid.
- Lenken skal være vanlig blå (ingen egen farge), og gå rett til www.nykla.no/samarbeid/firmanavn.
- **Viktig:** Gmail-koblingen Claude bruker, pakker alle lenker i utkast inn i en Google-adresse
  (google.com/url?q=...). Etter at utkastet er laget, må lenken rettes i Gmail i nettleseren:
  åpne utkastet, bytt href til den ekte adressen, og skriv og slett et tegn så Gmail lagrer.
  Sjekk med get_draft at htmlBody har den ekte adressen før Emil sender.

**Valgfritt:** registrer selskapsnavnet i tabellen `salgsside_lenker` i Supabase-prosjektet
`crxamcmtquclkdtubtwx` (portalen). Da står fullt selskapsnavn i morgenvarselet, i stedet for
navnet fra adressen. Bare selskapet, aldri hvem lenken er sendt til:

```sql
insert into public.salgsside_lenker (side, selskap, sendt)
values ('revisorforeningen', 'Den norske Revisorforening', null);
```

## Slik spores det

- Siden sender hendelser til `/api/salgsbesok` (`api/salgsbesok.js`): åpnet, fane, lyd,
  snakk_med_emil og kontakt.
- Funksjonen logger dem i `salgsside_besok` via databasefunksjonen `logg_salgsbesok()`.
  Ingen cookies, ingen IP-adresser. Roboter telles ikke.
- Bare besøk på nykla.no (miljo = production) teller. Besøk på forhåndsvisninger merkes preview.
- Den planlagte oppgaven «Salgslenker hvem har åpnet» kjører hverdager kl. 07:36 og sender Emil
  en pushmelding hvis noen har åpnet en lenke.

Se hvem som har åpnet:

```sql
select b.tid at time zone 'Europe/Oslo' as tid, b.side, l.selskap, b.hendelse, b.detalj, b.enhet
from public.salgsside_besok b left join public.salgsside_lenker l using (side)
where b.miljo = 'production'
order by b.tid desc limit 50;
```

## Endre innholdet på siden

Rediger `salg/mal.html`, kjør `node scripts/lag-salgssider.mjs` og publiser.
Alle lenkene viser den nye versjonen med en gang, fordi de alle peker på `samarbeid.html`.
