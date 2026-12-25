# Kettlebell-Helfer

Web-App für Kettlebell-Intervall-Workouts mit einer einzigen Kettlebell (12 kg). Alle Bewegungen werden live berechnet, zur Laufzeit gibt es keine externen Dienste.

```bash
npm install
```

```bash
npm run dev
```

`npm run dev` zeigt auch eine Adresse für das iPhone im selben WLAN. Ohne HTTPS funktioniert dort die Bildschirmsperre-Verhinderung (Wake Lock) nicht.

| Befehl | Zweck |
|---|---|
| `npm test` | Logik, Generator (500 Seeds je Fall), alle Animationen, Farbkontraste |
| `npm run e2e` | Bedienung und Layout im Browser |
| `npm run build` | fertige Dateien in `dist/` |
| `node tests/e2e/bilder.mjs` | Bildschirmfotos in `bilder/` (vorher `npm run build` und `npm run preview -- --port 4173`) |

## Veröffentlichung

Jeder Push auf `main` testet und veröffentlicht die App über GitHub Pages (`.github/workflows/pages.yml`). Einmalig nötig: in den Repo-Einstellungen unter „Pages“ als Quelle „GitHub Actions“ wählen. Mit einem kostenlosen GitHub-Konto muss das Repo dafür öffentlich sein.

Die App-Icons in `public/` zeichnet `node scripts/icons.mjs`.

## Neue Übung

In Claude Code `/neue-uebung Name der Übung` eingeben. Der Ablauf steht in `.claude/skills/neue-uebung/SKILL.md`. `node scripts/filmstreifen.mjs <id>` zeigt eine Übung in 10 Einzelbildern.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `src/figur` | Engine: Kinematik (`engine.ts`), Zeichnen (`zeichnen.ts`), Posen-Bausteine (`posen.ts`) |
| `src/uebungen` | Übungsdaten (`daten.ts`) und Bezeichnungen |
| `src/plan` | Plan-Generator, Shuffle, Tauschen, Fixieren, Ausschließen |
| `src/workout` | Phasenfolge und Timer, ohne DOM |
| `src/ton` | Töne und Sprachansage |
| `src/plattform` | Bildschirm wach halten, Offline-Betrieb und Updates |
| `src/ui` | Oberfläche |
| `referenz` | unveränderte Vorlage; die Tests vergleichen jede Animation damit |
