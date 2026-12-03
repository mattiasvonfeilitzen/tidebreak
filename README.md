# TIDEBREAK: 2189

**Spela i webbläsaren / mobilen:** https://mattiasvonfeilitzen.github.io/tidebreak/

Ett stiliserat low-poly FPS-RPG i den sjunkna megastaden Meridian. Allt – modeller, texturer, ljud och musik – genereras av kod. Byggt med TypeScript, Vite och Three.js.

## Kör lokalt

```bash
npm install
```

```bash
npm run dev
```

Öppna adressen som Vite skriver ut (t.ex. `http://localhost:5173/tidebreak/`).

## Bygg, testa, lint

```bash
npm run build
```

```bash
npm test
```

```bash
npm run lint
```

```bash
npm run e2e
```

`npm run e2e` bygger inte själv – kör `npm run build` först. Skärmdumpar hamnar i `e2e/screenshots/`.

## Publicera

- **GitHub Pages:** push till `main` kör `.github/workflows/deploy.yml`. Aktivera Pages med källa "GitHub Actions" i repots inställningar första gången.
- **Netlify/Vercel:** bygg med `BASE=/ npm run build` och publicera mappen `dist/`.

## Installera som app på mobilen
Öppna spelets adress i Chrome (Android) eller Safari (iOS). Välj *Installera app* / *Lägg till på hemskärmen*. Spelet startar då i helskärm och liggande läge och fungerar offline.

## Kontroller (desktop)
WASD gå · Mus sikta · Vänsterklick skjut · Högerklick sikta · Shift spring · Mellanslag hoppa/simma upp · C/Ctrl huka/dyk · E använd · R ladda om · Q Fokus · Tab handdatorn · Esc paus · F5/F8 snabbspara/-ladda

## Projektstruktur
Se `PROGRESS.md` (status) och `DECISIONS.md` (designval). Innehåll ligger i `src/data/`, all text i `src/i18n/`.
