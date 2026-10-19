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
- **Forside (landingsside)**: hero med slagord, «Plan your room» (tomt rom), «Try a furnished room» og «View from the sofa» (åpner `sampleProject()` fra `project.js`, sistnevnte rett i sofavinkelen via `openProject(p,'sofa')`). «Your rooms» viser kort med miniatyrbilde (`P.thumb`, JPEG 480×300 tatt av `roomThumb()` i `snapshot.js` når du går tilbake til forsiden), «…»-meny og stiplet «Plan another room». Import ligger i dialogen `#importBox`. Lys/mørk-bryter i `ui/theme.js` (`settle-theme-v1`, settes i `<head>` før siden tegnes). Malprosjektet med Emils leilighet (`templateProject`) vises ikke lenger på forsiden, men brukes fortsatt ved migrering.
- **Editor i fullskjerm**: `#stage` fyller vinduet; mørke paneler flyter oppå (fast mørk palett i `.editor`, både lys og mørk modus). Toppen: navn (klikk = nytt navn), angre/gjør om, Share, All rooms. Øverst i midten: nedtrekk for vegger (`#wallSeg`) og trinn (`#stepSeg`). Venstre kant (`ui/chrome.js`): Select = flytte møbler, Build = byggemodus (gjensidig utelukkende; klikk igjen = bare se), Furniture/Colours = panelet til høyre (husket i `settle-panel-v1`), Measure = `#dimToggle`. Avkrysningsboksene `moveToggle`/`buildToggle`/`dimToggle` finnes fortsatt (skjult) som tilstand; `refreshModeUI()` sender `settle:mode` så kanten oppdateres. Katalogkortene har bilder tegnet av `ui/thumbs.js` (egen liten renderer, lages når katalogen vises første gang). På telefon (≤700 px) ligger kanten nederst og panelet er et ark nedenfra; `showStage()` sender `settle:showstage` som lukker arket.
- **Katalogen er generell**: kategorier i `GROUPS` (catalog.js): sofas, chairs, tables, storage, beds, media, decor, kitchen; `group` på hver type. Hanami-modellene og «Sjeselongsofa 250» var eksempler for en kompis og har `legacy:true` (vises ikke, men lastes i gamle prosjekter – ikke slett dem). Nye byggere i `furniture-generic.js` (sofa i stilene classic/modern/round med valgfri sjeselong, puff, fotskammel, TV på fot, bordlampe, planter, rundt teppe, spisebord med stoler); mange varer bruker `buildCustom` med faste mål. Kategoriene i panelet er lukket fra start; søk åpner dem med treff; bildene tegnes når en kategori åpnes.
- **Oppå andre møbler**: typer med `stack:true` (TV på fot, bordlampe, liten plante) får høyden fra toppen av møbelet under midtpunktet (`settleStacked()` i items.js, kjøres i `changed()`); hengende ting (bunn > 30 cm) og andre stack-ting teller ikke.
- **Vegghøyde**: feltet «Height» i veggpanelet (100–500 cm) og «All walls»; taket ligger på den høyeste veggen; nye vegger får samme høyde som rommet.
- **Sentrering**: (1) midtmagnet mens du drar (`centreTargets`/`centreSnap` i collide.js): midten smetter til midten av en vegg innen 2,2 m, midten av et gulv/rom eller midten av et annet møbel (6 cm), med hjelpelinjer; Alt slår av. (2) «Align»-knappen i møbelkortet (`align.js` + align-delen i editor.js): trykk på en vegg (møbelet glir til midten og viser avstand til hjørnene) eller et møbel (flyttes langs det andre møbelets bredde), så «Apply» eller avbryt.
- **Toppvisning**: når kameraet ser nesten rett ned (polarvinkel < 0,3), flytter venstre dra bildet som et kart og høyre dra snur (`syncTopDrag` i camera.js; høyre knapp ellers fra `controls.rightNormal`).
- **Møbler mot vegger** (`src/collide.js`): når et møbel dras, kan det ikke gå gjennom vegger (fotavtrykket flyttes langs x og så z, så det glir langs veggen); dører, åpninger og balkongdører er hull man kan flytte gjennom. Nærmere enn 8 cm fra en rett vegg → legger seg inntil (Alt slår av). En vegg møbelet allerede står i ved dragstart, ignoreres. Gjelder bare dra; rotering og møbel-mot-møbel sjekkes ikke.
- **Hero-bildet** `public/hero.webp` er tatt fra appen selv: eksempelrommet, gjennomsiktig bakgrunn (rendereren har `alpha:true`), fov 28, kamera fra fremre venstre hjørne, bakveggene oppe, 2× oppløsning, beskåret med sharp. Endres eksempelrommet, bør bildet tas på nytt.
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
