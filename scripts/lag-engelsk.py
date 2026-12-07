#!/usr/bin/env python3
"""Lager en.html (nykla.no/en) fra index.html.

Kjør etter hver endring av tekst på forsiden:

    python3 scripts/lag-engelsk.py

Hver norsk tekst under må finnes i index.html akkurat så mange ganger som
oppgitt. Endres en norsk tekst, stopper skriptet og sier hvilken, så den
engelske siden aldri blir liggende igjen med gammel eller norsk tekst.
"""

import re
import sys
from pathlib import Path

ROT = Path(__file__).resolve().parent.parent

# (norsk, engelsk, antall ganger den norske teksten skal finnes)
OVERSETTELSER = [
    # ---------- <head> ----------
    ('<html lang="nb-NO">', '<html lang="en">', 1),
    ('<title>SoMe-byrå i Oslo — organisk vekst på sosiale medier | Nykla</title>',
     '<title>Social media agency in Oslo — organic growth on social | Nykla</title>', 1),
    ('content="SoMe-byrå i Oslo — organisk vekst på sosiale medier | Nykla"',
     'content="Social media agency in Oslo — organic growth on social | Nykla"', 2),
    ('"name": "SoMe-byrå i Oslo — organisk vekst på sosiale medier | Nykla"',
     '"name": "Social media agency in Oslo — organic growth on social | Nykla"', 1),
    ('Nykla er SoMe-byrået i Oslo som lager, publiserer og måler innhold for bedrifter over hele Norge. TikTok, Instagram, Facebook og YouTube, styrt av data.',
     'Nykla is a social media agency in Oslo that creates, publishes and measures content for companies across Norway. TikTok, Instagram, Facebook and YouTube, driven by data.', 4),
    ('<link rel="canonical" href="https://www.nykla.no/">', '<link rel="canonical" href="https://www.nykla.no/en">', 1),
    ('<meta property="og:url" content="https://www.nykla.no/">', '<meta property="og:url" content="https://www.nykla.no/en">', 1),
    ('<meta property="og:locale" content="nb_NO">', '<meta property="og:locale" content="en_GB">\n<meta property="og:locale:alternate" content="nb_NO">', 1),
    ('Nykla — SoMe-byrå med base i Oslo, kunder over hele Norge', 'Nykla — social media agency based in Oslo, clients across Norway', 2),
    ('"@id": "https://www.nykla.no/#webpage",\n      "url": "https://www.nykla.no/",',
     '"@id": "https://www.nykla.no/en#webpage",\n      "url": "https://www.nykla.no/en",', 1),

    # ---------- Navigasjon ----------
    ('aria-label="Mobil navigasjon"', 'aria-label="Mobile navigation"', 1),
    ('aria-label="Til toppen"', 'aria-label="Back to top"', 1),
    ('data-attr="mfb-kontakt">Kontakt</a>', 'data-attr="mfb-kontakt">Contact</a>', 1),
    ('        Logg inn\n', '        Log in\n', 1),  # først den med mest innrykk
    ('      Logg inn\n', '      Log in\n', 1),
    ('aria-label="Åpne meny"', 'aria-label="Open menu"', 1),
    ('<div class="mobile-menu-section-label">Navigasjon</div>', '<div class="mobile-menu-section-label">Navigation</div>', 1),
    ('data-menu-link>Om oss</a>', 'data-menu-link>About</a>', 1),
    ('data-menu-link>Tjenester</a>', 'data-menu-link>Services</a>', 1),
    ('data-menu-link>Prosess</a>', 'data-menu-link>Process</a>', 1),
    ('data-menu-link>Kontakt</a>', 'data-menu-link>Contact</a>', 1),
    ('<a href="/jobb">Karriere</a>', '<a href="/jobb">Careers</a>', 2),
    ('<span>RØST · YouTube-serie</span>', '<span>RØST · YouTube series</span>', 1),
    ('<a href="/en" hreflang="en" lang="en">English</a>', '<a href="/" hreflang="nb" lang="nb">Norsk</a>', 1),
    ('<a class="topbar-lang" href="/en" hreflang="en" lang="en">EN</a>', '<a class="topbar-lang" href="/" hreflang="nb" lang="nb">NO</a>', 1),
    ('<a href="#about">Om oss</a>', '<a href="#about">About</a>', 2),
    ('<a href="#tjenester">Tjenester</a>', '<a href="#tjenester">Services</a>', 2),
    ('<a href="#prosess">Prosess</a>', '<a href="#prosess">Process</a>', 2),
    ('<a href="#contact">Kontakt</a>', '<a href="#contact">Contact</a>', 2),

    # ---------- Hero ----------
    ('<div class="rail-text">SoMe-byrå</div>', '<div class="rail-text">Social media agency</div>', 1),
    ('<div class="hero-eyebrow">Fast innhold hver måned</div>', '<div class="hero-eyebrow">Fresh content every month</div>', 1),
    ('Nykla er <strong>SoMe-byrået<span class="msg-anchor"><span class="msg-note">med base</span>',
     'Nykla is the <strong>social media agency<span class="msg-anchor"><span class="msg-note">based</span>', 1),
    ('</span> i Oslo</strong> som driver sosiale medier for bedrifter over hele Norge. <br class="hero-br">Vi produserer selvfølgelig innhold, men publiseringen styres av hundretusenvis av datapunkter.',
     '</span> in Oslo</strong> that runs social media for companies across Norway. <br class="hero-br">We produce the content, of course, but publishing is driven by hundreds of thousands of data points.', 1),
    ('<div class="rail-text">Oslo · Norge</div>', '<div class="rail-text">Oslo · Norway</div>', 1),
    ('aria-label="Veibeskrivelse til Gullhaugveien 10, Nydalen"', 'aria-label="Directions to Gullhaugveien 10, Nydalen"', 1),
    ('text-transform:uppercase">Lokal tid</span>', 'text-transform:uppercase">Local time</span>', 1),

    # ---------- Kunder og Om oss ----------
    ('<div class="logos-strip" aria-label="Kunder">', '<div class="logos-strip" aria-label="Clients">', 1),
    ('<div class="logos-strip-label">Kunder & Samarbeid</div>', '<div class="logos-strip-label">Clients & Partners</div>', 1),
    ('<div class="section-label">01 — Om oss</div>', '<div class="section-label">01 — About</div>', 1),
    ('<h2 class="about-h">Hei, vi er Nykla<span class="o">.</span><br>Vi bygger mennesker<br>og merkevarer<span class="o">.</span></h2>',
     '<h2 class="about-h">Hi, we’re Nykla<span class="o">.</span><br>We build people<br>and brands<span class="o">.</span></h2>', 1),
    ('<p class="data-counter-lead">Tallene bak hver beslutning.</p>', '<p class="data-counter-lead">The numbers behind every decision.</p>', 1),
    ('datapunkter registrert · rundt 2 900 nye hver dag', 'data points recorded · around 2,900 new every day', 1),
    ('<p>Vi lager organisk innhold for sosiale medier, levert hver måned og analysert for å finne hva som fungerer. Ikke kampanjer, men tilstedeværelse som bygges over tid.</p>',
     '<p>We make organic content for social media, delivered every month and analysed to find what works. Not campaigns, but a presence that builds over time.</p>', 1),
    ('<p>Folkene bak har vært med å starte og bygge <span class="highlight">GUTTA</span>, og har jobbet fast med <span class="highlight">Oskar Westerlin</span> i flere år.</p>',
     '<p>The people behind Nykla helped start and build <span class="highlight">GUTTA</span>, and worked with <span class="highlight">Oskar Westerlin</span> for several years.</p>', 1),

    # ---------- Bildestripen ----------
    ('aria-label="Noe av det vi gjør"', 'aria-label="Some of what we do"', 1),
    ('<div class="frames-strip-label">Noe av det vi gjør</div>', '<div class="frames-strip-label">Some of what we do</div>', 1),
    ('alt="VG X-film: «Har du prøvd VG X enda?»"', 'alt="VG X film: “Have you tried VG X yet?”"', 1),
    ('alt="Gateintervju: «Er det omsorg»"', 'alt="Street interview: “Is it care?”"', 1),
    ('alt="Forskerfabrikken: «Hvordan lage en regnbue»"', 'alt="Forskerfabrikken: “How to make a rainbow”"', 1),
    ('alt="RØST: «Kan AI gjøre jobben din?»"', 'alt="RØST: “Can AI do your job?”"', 1),
    ('alt="Gateformat med grønn pult: «Vi er tilbake med Hull i kompetansen»"', 'alt="Street format with a green desk: “Hull i kompetansen” is back"', 1),
    ('alt="Gateformat: Molde vs Kristiansund"', 'alt="Street format: Molde vs Kristiansund"', 1),
    ('alt="RØST: «Fantes det dinosaurer i Norge?»"', 'alt="RØST: “Were there dinosaurs in Norway?”"', 1),
    ('alt="Gatefilm i Ålesund: «Jeg er i Ålesund i 15 minutter, hva må jeg gjøre?»"', 'alt="Street film in Ålesund: “I’m in Ålesund for 15 minutes, what should I do?”"', 1),
    ('alt="Gateformat med grønn pult: «Hvilket år falt Berlinmuren?»"', 'alt="Street format with a green desk: “What year did the Berlin Wall fall?”"', 1),
    ('alt="Gatefilm: «En av Europas mest ettersøkte personer»"', 'alt="Street film: “One of Europe’s most wanted people”"', 1),

    # ---------- Tjenester ----------
    ('>02 — Tjenester</div>', '>02 — Services</div>', 1),
    ('<h2 class="flow-h">Vi tar over deres<br>sosiale medier<span class="o">.</span></h2>', '<h2 class="flow-h">We take over<br>your social media<span class="o">.</span></h2>', 1),
    ('15 eller 30 ferdige filmer i måneden, med ekte mennesker foran kamera. Vi produserer og publiserer — du bare godkjenner.',
     '15 or 30 finished films a month, with real people in front of the camera. We produce and publish — you just approve.', 1),
    ('<div class="cal-month-name">Denne måneden</div>', '<div class="cal-month-name">This month</div>', 1),
    ('<span id="cal-count">15</span> filmer publiseres', '<span id="cal-count">15</span> films published', 1),
    ('<span>Man</span><span>Tir</span><span>Ons</span><span>Tor</span><span>Fre</span><span>Lør</span><span>Søn</span>',
     '<span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>', 1),
    ('<div class="output-label">Volum & publisering</div>', '<div class="output-label">Volume & publishing</div>', 1),
    ('<h3 class="output-title">Velg tempo<span class="o">.</span></h3>', '<h3 class="output-title">Choose your pace<span class="o">.</span></h3>', 1),
    ('<p class="output-desc">Vi publiserer, du følger med i portalen.</p>', '<p class="output-desc">We publish, you follow along in the portal.</p>', 1),
    ('aria-label="Volum"', 'aria-label="Volume"', 1),
    ('<span class="seg-suffix">/ mnd</span>', '<span class="seg-suffix">/ month</span>', 2),
    ('<span id="vol-cadence-text">Publisering annenhver dag</span>', '<span id="vol-cadence-text">Publishing every other day</span>', 1),
    ('data-attr="foresporsel-tjenester">Send forespørsel →</a>', 'data-attr="foresporsel-tjenester">Send a request →</a>', 1),
    ('margin-bottom:2rem">Vi lager også</div>', 'margin-bottom:2rem">We also make</div>', 1),
    ('<span class="svc-name">YouTube-serier</span>', '<span class="svc-name">YouTube series</span>', 1),
    ('<div class="svc-panel-label">For GUTTA · Stortingspartiene vs 20 Velgere</div>', '<div class="svc-panel-label">For GUTTA · The parliamentary parties vs 20 voters</div>', 1),
    ('<p class="svc-panel-lead">Vi laget serien der hver partileder ble stilt ovenfor 20 velgere. Vi stod ikke bare for produksjonen — vi satte sammen casten: <strong>ungdomspolitikere, mikropartier og mannen i gata</strong>. Likt utfordret, for alle ni stortingspartier.</p>',
     '<p class="svc-panel-lead">We made the series where every party leader faced 20 voters. We didn’t just handle the production — we put together the cast: <strong>young politicians, micro-parties and the man in the street</strong>. Equally challenged, for all nine parties in parliament.</p>', 1),
    ('<li>Konseptutvikling</li>', '<li>Concept development</li>', 1),
    ('<li>Balansert casting på tvers av politisk spektrum</li>', '<li>Balanced casting across the political spectrum</li>', 1),
    ('<li>Lik regi for alle ni partier</li>', '<li>Equal direction for all nine parties</li>', 1),
    ('<li>Flerkamera-produksjon</li>', '<li>Multi-camera production</li>', 1),
    ('<li>Klipp av ni hele episoder</li>', '<li>Editing of nine full episodes</li>', 1),
    ('<li>Thumbnail-design og publisering på YouTube</li>', '<li>Thumbnail design and publishing on YouTube</li>', 1),
    ('<div class="svc-panel-label">Utvalgt episode</div>', '<div class="svc-panel-label">Featured episode</div>', 1),
    ('<div class="svc-stat-label">Partier</div>', '<div class="svc-stat-label">Parties</div>', 1),
    ('<div class="svc-stat-label">Episoder</div>', '<div class="svc-stat-label">Episodes</div>', 1),
    ('<div class="svc-stat-label">Velgere castet</div>', '<div class="svc-stat-label">Voters cast</div>', 1),
    ('<div class="svc-panel-label">Hva som inngår</div>', '<div class="svc-panel-label">What’s included</div>', 1),
    ('<li>Tre-kamera produksjon</li>', '<li>Three-camera production</li>', 1),
    ('<li>Produsent som monitorerer under innspilling</li>', '<li>A producer monitoring the recording</li>', 1),
    ('<li>Podcaststudio designet for video</li>', '<li>Podcast studio designed for video</li>', 1),
    ('<li>Klipping av hele episoden</li>', '<li>Editing of the full episode</li>', 1),
    ('<li>Kort photoshoot for grafikk</li>', '<li>Short photo shoot for graphics</li>', 1),
    ('<li>Thumbnail til YouTube-publisering</li>', '<li>Thumbnail for YouTube</li>', 1),
    ('<li>Coverbilde til Spotify</li>', '<li>Cover image for Spotify</li>', 1),
    ('<li>Publisering på YouTube og Spotify</li>', '<li>Publishing on YouTube and Spotify</li>', 1),
    ('<li>Kortformats-klipp til sosiale medier</li>', '<li>Short-form clips for social media</li>', 1),
    ('<div class="svc-panel-label">Leveranse</div>', '<div class="svc-panel-label">Deliverables</div>', 1),
    ('alt="Spotify-cover produsert av Nykla for podcast"', 'alt="Spotify cover made by Nykla for a podcast"', 1),
    ('alt="YouTube-thumbnail produsert av Nykla for podcastepisode"', 'alt="YouTube thumbnail made by Nykla for a podcast episode"', 1),
    ('title="Hele episoden"', 'title="Full episode"', 1),
    ('<div class="svc-deliv-tag">Hele episoden · YouTube</div>', '<div class="svc-deliv-tag">Full episode · YouTube</div>', 1),
    ('<div class="svc-deliv-tag">Kortformats-klipp · 9:16</div>', '<div class="svc-deliv-tag">Short-form clips · 9:16</div>', 1),
    ('<span class="svc-name">Studioutleie</span>', '<span class="svc-name">Studio rental</span>', 1),

    # ---------- Slik jobber vi ----------
    ('>03 — Slik jobber vi</div>', '>03 — How we work</div>', 1),
    ('<h2 class="services-h">SOSIALE MEDIER<br>SATT I SYSTEM<span class="o">.</span></h2>', '<h2 class="services-h">SOCIAL MEDIA,<br>SYSTEMATISED<span class="o">.</span></h2>', 1),
    ('<p class="services-desc"><strong>Ikke en frilanser.</strong> Et team med faste leveranser på faste datoer.</p>',
     '<p class="services-desc"><strong>Not a freelancer.</strong> A team with fixed deliveries on fixed dates.</p>', 1),
    ('Hva som ligger klart i innboksen din', 'What lands in your inbox', 1),
    ('<div class="del-day">−7 dager</div>', '<div class="del-day">−7 days</div>', 1),
    ('<h3 class="del-name">Konseptplan</h3>', '<h3 class="del-name">Concept plan</h3>', 1),
    ('Hele månedens idéer, klare til godkjenning.', 'The whole month’s ideas, ready for approval.', 1),
    ('<div class="del-day">−3 dager</div>', '<div class="del-day">−3 days</div>', 1),
    ('<h3 class="del-name">Dagsplan</h3>', '<h3 class="del-name">Day plan</h3>', 1),
    ('Du vet nøyaktig hva som skjer på dagen.', 'You know exactly what happens on the day.', 1),
    ('<div class="del-day">DAG 0</div>', '<div class="del-day">DAY 0</div>', 1),
    ('<h3 class="del-name">Innspilling</h3>', '<h3 class="del-name">Shoot</h3>', 1),
    ('Hele måneden på 1–2 dager. Ingen overraskelser.', 'The whole month in 1–2 days. No surprises.', 1),
    ('<div class="del-day">Etter innspilling</div>', '<div class="del-day">After the shoot</div>', 1),
    ('<h3 class="del-name">Godkjenning</h3>', '<h3 class="del-name">Approval</h3>', 1),
    ('Du godkjenner alt før det legges ut.', 'You approve everything before it goes out.', 1),
    ('<div class="del-day">Etter publisering</div>', '<div class="del-day">After publishing</div>', 1),
    ('<h3 class="del-name">Publisering og måling</h3>', '<h3 class="del-name">Publishing and measuring</h3>', 1),
    ('Vi poster, og registrerer 58 parametere per film. Neste måneds konsepter bygger på tallene.',
     'We post, and record 58 parameters per film. Next month’s concepts build on the numbers.', 1),

    # ---------- Portalen ----------
    ('<div class="section-label">04 — Nyklaportalen</div>', '<div class="section-label">04 — The portal</div>', 1),
    ('<p class="portal-desc">Vår egen plattform. Du godkjenner, vi publiserer, alt måles. Ingen lenker som forsvinner i e-posten.</p>',
     '<p class="portal-desc">Our own platform. You approve, we publish, everything is measured. No links lost in your inbox.</p>', 1),
    ('Se hvordan Nyklaportalen fungerer <span aria-hidden="true">→</span>', 'See how the portal works (in Norwegian) <span aria-hidden="true">→</span>', 1),
    ('<span class="mockup-nav-item active">Filmer</span>', '<span class="mockup-nav-item active">Films</span>', 1),
    ('<span class="mockup-nav-item">Innspillinger</span>', '<span class="mockup-nav-item">Shoots</span>', 1),
    ('<span class="mockup-nav-item">Arkiv</span>', '<span class="mockup-nav-item">Archive</span>', 1),
    ('<div class="mockup-main-h">30 filmer</div>', '<div class="mockup-main-h">30 films</div>', 1),
    ('<div class="mockup-status approved">Godkjent</div>', '<div class="mockup-status approved">Approved</div>', 2),
    ('<div class="mockup-status pending">Venter</div>', '<div class="mockup-status pending">Pending</div>', 1),
    ('<div class="mockup-status review">Til revidering</div>', '<div class="mockup-status review">In revision</div>', 1),

    # ---------- Folkene ----------
    ('>05 — Folkene</div>', '>05 — The people</div>', 1),
    ('<h2 class="team-h reveal">FOLKENE.</h2>', '<h2 class="team-h reveal">THE PEOPLE.</h2>', 1),
    ('<div class="member-detail">Dobbel Mocca Latte<br>Stavanger</div>', '<div class="member-detail">Double mocha latte<br>Stavanger</div>', 1),
    ('<div class="member-detail">Svart kaffe & Mocca Latte<br>Tromsø</div>', '<div class="member-detail">Black coffee & mocha latte<br>Tromsø</div>', 1),
    ('<div class="member-detail">Svart kaffe og bare det!<br>Ålesund</div>', '<div class="member-detail">Black coffee, nothing else!<br>Ålesund</div>', 1),
    ('<div class="member-detail">Ismocca<br>Siggerud</div>', '<div class="member-detail">Iced mocha<br>Siggerud</div>', 1),
    ('<div class="member-detail">Cappuccino på havre<br>Oslo</div>', '<div class="member-detail">Oat cappuccino<br>Oslo</div>', 1),
    ('<div class="member-detail">Hvit Monster<br>Hønefoss</div>', '<div class="member-detail">White Monster<br>Hønefoss</div>', 1),
    ('<div class="member-detail">Svart kaffe<br>Narvik</div>', '<div class="member-detail">Black coffee<br>Narvik</div>', 1),
    ('alt="Torjus Vinjevoll, tegnet som strekmann med capsen bak frem"', 'alt="Torjus Vinjevoll, drawn as a stick figure with his cap on backwards"', 1),
    ('alt="William Jakobsen, tegnet som strekmann med hockeykølle"', 'alt="William Jakobsen, drawn as a stick figure with a hockey stick"', 1),

    # ---------- Kontakt ----------
    ('<div class="section-label">06 — Kontakt</div>', '<div class="section-label">06 — Contact</div>', 1),
    ('<h2 class="contact-h">KONTAKT<br>OSS.</h2>', '<h2 class="contact-h">CONTACT<br>US.</h2>', 1),
    ('<span class="cf-label">Navn</span>', '<span class="cf-label">Name</span>', 1),
    ('<span class="cf-label">Bedrift</span>', '<span class="cf-label">Company</span>', 1),
    ('<span class="cf-label">E-post</span>', '<span class="cf-label">Email</span>', 1),
    ('<span class="cf-label">Hva trenger dere?</span>', '<span class="cf-label">What do you need?</span>', 1),
    ('<label>Nettside<input', '<label>Website<input', 1),
    ('data-attr="foresporsel-send">Send forespørsel →</button>', 'data-attr="foresporsel-send">Send request →</button>', 1),
    ('<p class="cf-note">Alle felt må fylles ut. Vi bruker opplysningene bare til å svare deg.</p>',
     '<p class="cf-note">All fields are required. We only use your details to reply to you.</p>', 1),
    ('<div class="cf-takk-h">Takk!<br>Forespørselen er sendt.</div>', '<div class="cf-takk-h">Thank you!<br>Your request has been sent.</div>', 1),
    ('Vi svarer deg på e-post så snart vi kan, vanligvis innen én arbeidsdag.', 'We’ll reply by email as soon as we can, usually within one working day.', 1),
    ('<div class="contact-direct-label reveal">Eller kontakt oss direkte</div>', '<div class="contact-direct-label reveal">Or contact us directly</div>', 1),
    ('<div class="contact-col-label">Generelt & Samarbeid</div>', '<div class="contact-col-label">General & Partnerships</div>', 1),
    ('<div class="contact-col-label">Sosiale Medier</div>', '<div class="contact-col-label">Social Media</div>', 1),
    ('<div class="contact-col-label">Utleie & Podcast</div>', '<div class="contact-col-label">Rentals & Podcast</div>', 1),
    ('aria-label="Veibeskrivelse til Gullhaugveien 10, Nydalen, Oslo"', 'aria-label="Directions to Gullhaugveien 10, Nydalen, Oslo"', 1),
    ('© 2026 NYKLA AS — ORG.NR 936 516 963', '© 2026 NYKLA AS — ORG. NO. 936 516 963', 1),
    ('aria-label="Gå til RØST"', 'aria-label="Go to RØST"', 1),

    # ---------- Tekst fra JavaScript ----------
    ("const months=['JAN','FEB','MAR','APR','MAI','JUN','JUL','AUG','SEP','OKT','NOV','DES'];",
     "const months=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];", 1),
    ("el.textContent=`${d.getDate()}. ${months[d.getMonth()]}", "el.textContent=`${d.getDate()} ${months[d.getMonth()]}", 1),
    ("'nb-NO'", "'en-GB'", 3),
    ("mockup.textContent=tittel+' · 30 filmer';", "mockup.textContent=tittel+' · 30 films';", 1),
    ("? 'Publisering hver dag'", "? 'Publishing every day'", 1),
    (": 'Publisering annenhver dag';", ": 'Publishing every other day';", 1),
    ("navn:'Skriv navnet ditt.',", "navn:'Please enter your name.',", 1),
    ("bedrift:'Skriv hvilken bedrift du er fra.',", "bedrift:'Please enter your company.',", 1),
    ("epost:'Skriv en gyldig e-postadresse.',", "epost:'Please enter a valid email address.',", 1),
    ("melding:'Fortell kort hva dere trenger (minst 10 tegn).'", "melding:'Tell us briefly what you need (at least 10 characters).'", 1),
    ("knapp.textContent='Sender …';", "knapp.textContent='Sending …';", 1),
    ("nettside:felt('nettside').value, fylltid:Date.now()-start", "nettside:felt('nettside').value, fylltid:Date.now()-start, sprak:'en'", 1),
    # Serveren svarer med norske feilmeldinger: bruk de engelske her.
    ("visFeil(n,svar.feil[n])", "visFeil(n,MELDINGER[n]||svar.feil[n])", 1),
    ("'Vi har tatt imot mange forespørsler akkurat nå. Send oss gjerne en e-post på '",
     "'We’ve received a lot of requests right now. Feel free to email us at '", 1),
    ("'Noe gikk galt, og forespørselen ble ikke sendt. Send oss gjerne en e-post på '",
     "'Something went wrong and your request wasn’t sent. Feel free to email us at '", 1),
    ("'Fikk ikke kontakt. Sjekk nettet, eller send oss en e-post på '",
     "'Couldn’t connect. Check your connection, or email us at '", 1),
    ("knapp.textContent='Send forespørsel →';", "knapp.textContent='Send request →';", 1),
]

# Rester som ikke skal finnes igjen på den engelske siden (synlig norsk tekst).
VARSELORD = ['Kontakt oss', 'Logg inn', 'forespørsel', 'Tjenester', 'måneden', 'Godkjenning', 'Hva trenger']


def main():
    kilde = (ROT / 'index.html').read_text(encoding='utf-8')
    s = kilde
    feil = []
    for norsk, engelsk, antall in OVERSETTELSER:
        funnet = s.count(norsk)
        if funnet != antall:
            feil.append(f'  Fant {funnet} (ventet {antall}): {norsk[:90]}')
            continue
        s = s.replace(norsk, engelsk)
    if feil:
        print('Teksten på forsiden er endret. Oppdater OVERSETTELSER i scripts/lag-engelsk.py:')
        print('\n'.join(feil))
        sys.exit(1)

    # Synlig tekst i <body> som fortsatt ser norsk ut
    kropp = s[s.index('<body'):]
    kropp = re.sub(r'<(script|style)[^>]*>.*?</\1>', ' ', kropp, flags=re.S)
    kropp = re.sub(r'<[^>]+>', ' ', kropp)
    rester = [o for o in VARSELORD if o in kropp]
    if rester:
        print('Advarsel: norsk tekst ser ut til å være igjen:', ', '.join(rester))

    ut = ROT / 'en.html'
    ut.write_text(s, encoding='utf-8')
    print(f'Skrev {ut.relative_to(ROT)} ({len(OVERSETTELSER)} oversettelser)')


if __name__ == '__main__':
    main()
