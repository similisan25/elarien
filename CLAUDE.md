# Elarien – Projektregeln für Claude Code

Browser-Action-RPG im HD-2D-Stil (3D-Landschaft aus Blöcken, Figuren als Pixel-Sprites), inspiriert von Secret of Mana. Spielzeit ca. 60 Minuten.

## Dokumente
- `docs/story.md` – Geschichte, Figuren, Orte, Easter Eggs
- `docs/design.md` – Spielmechanik, Zahlen, Ordnerstruktur, Fahrplan (Abschnitt 16)
- Lies pro Aufgabe **nur die Abschnitte, die du brauchst**, nicht die ganzen Dokumente.
- `docs/secrets.md` (später) – Liste der Easter Eggs

## Technik
- Vite + Three.js, reines JavaScript (ES-Module), kein TypeScript, kein Framework
- Neue npm-Pakete nur nach Rückfrage
- Pixel-Texturen immer mit `NearestFilter` und ohne Mipmaps
- Grafik, Musik, Sound: `assets/ninja-adventure/` (CC0, Quelle in `CREDITS.md` nennen)
- Inhalte (Dialoge, Gegenstände, Gegner, Zauber, Quests) in JSON unter `/data`, nicht im Code
- Kleine Module: eine Aufgabe pro Datei, möglichst unter 300 Zeilen

## Sprache
- Code, Dateinamen, Variablen und Kommentare auf Englisch
- Alle Texte im Spiel auf Deutsch, Schweizer Schreibweise (ss statt ß)

## Veröffentlichung
- GitHub Pages über GitHub Actions bei jedem Push auf `main`
- Vite `base` ist `/<Repository-Name>/`

## Arbeitsweise
- Ein Schritt aus dem Fahrplan pro Sitzung. Nichts umbauen, was nicht zum Schritt gehört.
- Vor dem Abschluss muss `npm run build` ohne Fehler laufen.
- Am Ende: Commit, Pull Request, und eine kurze Zusammenfassung auf Deutsch (höchstens 5 Zeilen): was neu ist und was Simon im Browser testen soll.
- Simon ist kein Entwickler: Erklärungen kurz und ohne Fachjargon.
