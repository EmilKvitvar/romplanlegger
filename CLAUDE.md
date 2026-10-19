# Romplanlegger (arbeidsnavn «Settle»)

En 3D-romplanlegger i nettleseren: tegn rom som i The Sims, sett inn møbler med ekte mål, gå rundt i 3D og se avstanden fra TV-en til der du sitter. Startet som et verktøy for å velge ny sofa til Emils stue, og skal nå bli en offentlig, engelskspråklig nettside.

## Kommunikasjon
- Snakk norsk med Emil. Selve nettsiden/appen skal være på **engelsk** (med norsk som valgfritt språk).
- Emil studerer Datateknologi ved UiS – teknisk nivå er greit, men hold svarene konkrete.

## Status nå
- **Steg 1 (ny struktur) er gjort**: Vite + vanlig JS, `three@0.128.0` fra npm. `index.html` + `src/` er den samme appen delt i moduler, linje for linje (samme oppførsel, fortsatt norsk tekst og gammel stil). `npm run dev` starter, `npm run lint` (ESLint med `no-undef` og `no-import-assign`) fanger manglende importer.
- Moduler i `src/`: `util` (små hjelpere), `scene` (renderer, kamera, lys, resize), `materials`, `meshes` (boxR, label, dimLine …), `furniture` (møbelbyggere, CUSTOM), `catalog` (TYPES), `project` (malprosjekt, `P` + `setP`), `room` (vegger/gulv/tak, cutaway), `items`, `readout`, `camera` (vinkler, tween, gåing), `snap`, `wallops` (flytte/endre vegger og gulv), `editor` (valg, bygg, peker og taster), `history` (angre/lagre), `storage` (localStorage, migrering), `session` (åpne prosjekt, loadScene), `ui/*` (forside, katalogpanel, deling, farger, fargeknapper), `main` (løkke og oppstart).
- Modulene importerer hverandre i ring. Det går fordi toppnivåkode bare bruker «løv»-moduler (util, scene, materials, meshes, furniture, catalog, project, storage, toast); variabler som flere moduler endrer, eies av én modul og endres via settere (`setP`, `setProjects`, `setNoMagnet`, `stopTween`, `resetHistory` …).
- **Steg 2 (merkevare) er gjort**: `src/brand.js` har navn, slagord, domene, logo og 3D-farger (`C3D`, gjort om til lineære verdier med `lin()` fordi three.js lysner fargekoder). `applyBrand()` fyller `[data-brand]` i HTML-en. `style.css` bruker Settle-tokenene (sand/lin/valnøtt/terrakotta/oliven, Young Serif + Figtree, pilleknapper) med varm mørk modus. Teksten i appen er fortsatt norsk, bortsett fra slagordet.
- **Steg 3 (engelsk) er gjort**: `src/i18n.js` + `src/i18n/en.json` (standard) og `no.json`. I JS brukes `import { t as tr } from './i18n.js'` (ikke `t`, det er et vanlig lokalt variabelnavn), `tn(key, n)` for entall/flertall (`key.one`/`key.other`) og `num()` for desimaltall. HTML bruker `data-i18n="key"` og `data-i18n-attr="title:key;aria-label:key"`. Navn i TYPES/CUSTOM/OPEN_TYPES/fargelister hentes fra nøkler som `type.<k>`, `custom.<k>`, `fabric.<k>`. Språkvelger på forsiden; bytte lagres i `settle-lang-v1` og laster siden på nytt. `npm run check:i18n` sjekker at alle nøkler finnes i begge filene – oppdater lista over dynamiske nøkler i `scripts/check-i18n.mjs` ved nye grupper.
- **Steg 4 (PWA) er gjort**: `vite-plugin-pwa` i `vite.config.js` (manifest fra `BRAND`, `registerType: 'autoUpdate'`, alt forhåndslagret + Google-fonter i runtime-buffer). `registerSW` kalles i `main.js`. Ikonene i `public/` lages fra `public/logo.svg` med `npm run icons` (`pwa-assets.config.js`, sand bakgrunn på maskerbart ikon og iOS-ikon). Service workeren finnes bare i bygget: test med `npm run build` + `npm run preview` (port 4173). Frakoblet bruk er testet ved å stoppe preview-serveren og laste på nytt.
- **Hosting**: privat GitHub-repo `EmilKvitvar/romplanlegger`. Cloudflare Workers (statiske filer) bygger automatisk ved push til `master`: byggekommando `npm run build`, deploy `npx wrangler deploy`, oppsett i `wrangler.jsonc` (navn `roomplanner`, må matche prosjektnavnet i dashbordet), Node fra `.node-version`.
- `legacy/romplan.html` – den opprinnelige enfilsversjonen, beholdt som fasit.
- `legacy/electron/` – Windows-app (Electron 43) som pakker samme side offline. Bygges med `@electron/packager` for win32-x64; `seticon.js` setter ikon/versjonsinfo med `resedit` (ingen wine). Trolig ikke nødvendig når nettsiden er installerbar (PWA).
- `design/` – skisser av merkevaren (Design-canvas-filer, `.dc.html`). `Settle.dc.html` er valgt retning.

## Funksjoner som finnes (må beholdes)
- **Forside/prosjekter**: flere prosjekter i `localStorage` (`stua-prosjekter-v1`), fortsett, nytt fra mal (Emils leilighet) eller tomt, gi nytt navn, kopier, slett, del/importer via kode (`STUA1:` + base64-JSON).
- **Byggemodus (Sims-stil)**: tegne vegg / rom / gulv på rutenett; magnetisk snapping til hjørner, rett på vegger og på linje (hjelpelinjer); dra vegger (gulv, dører/vinduer og veggting følger med); hjørnehåndtak; skriv inn vegglengde og rombredde/-dybde; dører, åpninger, vinduer, store vinduer, balkongdører; vegger Oppe/Kuttet/Nede (dører lager hakk med terskel og slagbue); veggfarge per vegg, gulvtype per gulv, kjøkkenfronter.
- **Møbler**: katalog (Hanami-serien med produktmål, andre sofaer, TV-er, bord, kjøkkenmoduler …) + «Lag eget møbel» med typer (bord, rundt bord, stol, sofa, seng, hylle, kommode, skap, TV, teppe, boks) og mål. Flytte, rotere (mellomrom/Shift, ↺/↻ 90°, vinkelfelt, roteringsring med 15°-trinn), speilvende V/H, låse, slette, stoff- og benfarger.
- **Mål**: «TV til sitteplass» (fra skjermsenter til anslått hodeposisjon), gulvareal, mållinjer på sofaer og vegger.
- **Navigasjon**: OrbitControls, WASD/piler + Q/E, pad-knapper, kameravinkler (Dukkehus, Ovenfra, Inne i rommet, Fra sofaen, Mot sofaen).
- **Trinn**: Fritt / 1 / 5 / 10 cm, Alt slår av magneter. Angre/gjør om (Ctrl+Z / Ctrl+Y).
- **Mobil**: egen layout under 700 px, verktøylinjer under bildet, to fingre styrer kameraet mens én finger redigerer.
- **Skjulbart**: visningsvalg, katalog og hver katalogkategori (husket i `stua-kategorier-v1`).

## Viktige konvensjoner i koden
- Scenen er speilet (`scene.scale.z = -1`) så planen får samme retning som tegningen: alt i `scene` bruker **plan-koordinater** (x til høyre, z «opp» i planen), mens kamera/raycast er i verdenskoordinater (`plan z = -verden z`).
- Vegger: `{id,a:[x,z],b:[x,z],t,h,open:[{type,pos,w,h,sill}]}`, lengde målt i senterlinjen. Gulv: rektangler `{x0,z0,x1,z1,mat}`.
- Møbler bygges rundt origo i `build(inner, opts)`, sentreres automatisk; sofaer har fronten mot −x og et `seatPoint` (hodeposisjon) for TV-avstanden; TV har et `screen`-punkt.
- `commit()` lagrer et øyeblikksbilde for angre og persisterer prosjektet.

## Plan videre (avtalt)
1. ✅ **Ny struktur**: Vite + vanlig JS (eller TS), three fra npm, moduler: `scene`, `build`, `furniture`, `catalog`, `ui`, `storage`, `i18n`, `brand`. Ikke React foreløpig.
2. ✅ **Merkevare (retning 4, «varm og hjemmekoselig»)** – se `design/Settle.dc.html`:
   - Farger: Terracotta `#C2643F` (aksent; `#A9502F` på knapper for kontrast), Olive `#6B6F4A`, Sand `#EFE6D6` (bakgrunn), Linen `#FAF6EE` (kort), Walnut `#3B2F2A` (tekst), lys oliven `#E3E6D3`.
   - Skrift: Young Serif (overskrifter), Figtree (tekst, knapper, mål). Runde former, pilleknapper.
   - Slagord: «Plan the room. Then settle in.» Tone: varm, personlig, litt leken.
3. **Navn er ikke bestemt.** Legg navn, slagord og domene i én fil (f.eks. `src/brand.js`) så det er én linje å endre. `settle.in` går ikke (krever tilknytning til India siden aug. 2025); alternativer som `settlein.app` vurderes. Sjekk varemerker (Patentstyret, TMview, USPTO, klasse 9/42) før navnet låses.
4. ✅ **Engelsk UI** med `en.json` som standard og `no.json` som valg.
5. ✅ **PWA** (installerbar, virker offline) – f.eks. `vite-plugin-pwa`.
6. **Hosting**: GitHub + Cloudflare Pages eller Netlify (gratis, auto-deploy). Eget domene senere.
7. **Senere**: delelenker med prosjektet i URL-en; ev. innlogging/skylagring med Supabase.

## Merk
- Hanami-målene er offentlige produktfakta og kan brukes, men ikke butikkens bilder/logo, og siden skal ikke se ut som et samarbeid med butikken.
- Eksisterende brukere har data i `localStorage`-nøklene `stua-*`; ny versjon bør kunne importere dem (eller via delekode).
