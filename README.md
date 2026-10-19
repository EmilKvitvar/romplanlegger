# Romplanlegger (arbeidsnavn «Settle»)

Tegn rom, sett inn møbler med ekte mål og gå rundt i 3D.

```
npm install
npm run dev     # utviklingsserver på http://localhost:5173
npm run build   # bygger til dist/ (med service worker, installerbar)
npm run preview # tester bygget på http://localhost:4173
npm run lint
npm run check:i18n  # alle tekstnøkler finnes i en.json og no.json
npm run icons       # lager app-ikonene fra public/logo.svg
```

- `index.html` + `src/` – appen (Vite, vanlig JS, three.js r128).
- `legacy/romplan.html` – den opprinnelige enfilsversjonen.
- `legacy/electron/` – Windows-app-versjonen.
- `design/` – merkevareskisser.
- `CLAUDE.md` – status og plan, som Claude Code leser automatisk.
