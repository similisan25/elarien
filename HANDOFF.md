# HANDOFF – Elarien (Stand 2026-12-07)

Übergabe für eine neue Claude-Code-Sitzung. Zuerst `CLAUDE.md` lesen (Projektregeln), dann diese Datei.

## 1. Ziel

Browser-Action-RPG «Elarien – Das verstummte Lied» im HD-2D-Stil: 3D-Landschaft aus Blöcken, Figuren als Pixel-Sprites, Kampf wie Secret of Mana, ca. 60 Minuten Spielzeit.
Technik: Vite + Three.js, reines JavaScript. Veröffentlicht wird automatisch auf GitHub Pages: https://similisan25.github.io/elarien/
Gebaut wird nach dem Fahrplan in `docs/design.md`, Abschnitt 16, ein Schritt pro Sitzung. Simon (Auftraggeber) ist kein Entwickler.

## 2. Aktueller Stand

Fahrplan-Schritte **1 bis 6 sind fertig**, gemergt auf `main` (PRs #1–#8) und auf GitHub Pages veröffentlicht. Der letzte Deploy (Commit `6d45d40`) war erfolgreich. Simon hat jeden Schritt im Browser getestet und mit «Funktioniert» bestätigt (Schritt 6 ist veröffentlicht, die Rückmeldung zu Schritt 6 steht noch aus).

| Schritt | Inhalt | Getestet |
|---|---|---|
| 1 | Vite/Three.js-Projekt, Ordnerstruktur, Asset-Pack entpackt, GitHub-Pages-Workflow, Testszene | Build + Screenshot + Simon |
| 2 | Kamera (fester 50°-Blick, weiches Folgen) und Testgelände aus Blöcken (Höhenstufen 0–4, Gras, Weg, Teich) | Build + Screenshot + Simon |
| 3 | Spielfigur: Sprite, WASD (4 Einheiten/s), Laufanimation in 4 Richtungen, Kollision | Build + Screenshot + Simon |
| 4 | Titelbildschirm, Hauptmenü, Figurenwahl Ana/Simon | Build + Screenshot + Simon |
| 5 | Kampf: Ladebalken (1,2 s), Schwerthieb, Ausweichrolle, Schadenszahlen, Gegner «Schemen» | Build + Screenshot + Simon |
| 5b | Angriff in **Blickrichtung** statt Mausrichtung (Simons Wunsch, PR #6) | Build + Simon |
| 6 | Dialogsystem und NPCs (Meister Odran, Mira) | Build + Playwright-Durchlauf |

Das funktioniert im Spiel:
- Titel → «Neues Spiel» → Figurenwahl (A/D, Enter, Esc) → Überblendung ins Testgelände (`maps/test-terrain.json`, 40×32 Felder).
- **Laufen:** WASD. Man kann nicht ins Wasser, nicht über den Kartenrand und keine Stufe höher als 1 hinauf.
- **Kampf:** Linksklick schlägt in Blickrichtung. Leertaste = Ausweichrolle. Schemen streifen herum, jagen die Figur, greifen an und kommen 6 s nach dem Besiegen zurück.
- **Niederlage:** Bei 0 Leben Überblendung und Neustart am Startpunkt mit vollem Leben (provisorisch, Speichern kommt in Schritt 10).
- **Dialoge:** Steht man nah bei einem NPC, erscheint «E». E startet den Dialog mit Porträt, Schreibmaschinen-Text und Antworten (W/S, E). Flags und `next`-Sprünge funktionieren.
- **Debug-Anzeige oben links:** fps, Steuerungshinweis, Leben (provisorisch bis zum HUD in Schritt 9).

## 3. Offene Punkte (priorisiert)

1. **Fahrplan Schritt 7: Inventar, Gegenstände, Händler** (`docs/design.md` §7; Beute aus §5). Das ist der nächste Schritt.
   - Dafür vorbereitet: `hooks.give` und `hooks.openShop` in `src/systems/dialogRunner.js` (loggen bisher nur in die Konsole).
   - Gegner-Beute fehlt noch: Silberlinge, Elixiere, Mana-Tropfen. Am Gegner ist bereits `xp` in `data/enemies.json` hinterlegt, wird aber nicht verwendet.
   - Waffen stehen schon in `data/weapons.json`. Der Spieler hat fest `weapons.odrans_klinge` (in `src/main.js`).
2. **Lose Musikdateien im Hauptordner:** `11 - Clearing.ogg` … `20 - Good Time.ogg` (10 Dateien) hat Simon nach Schritt 1 per Upload hinzugefügt (Commit `638595e`). Sie gehören nach `assets/ninja-adventure/Musics/`, wo die anderen 31 Tracks liegen. Verschieben, aber nicht in einem fremden Schritt; am besten kurz mit Simon abklären.
3. Spätere Fahrplan-Schritte 8–19 gemäss `docs/design.md` §16:
   - 8 Magie
   - 9 HUD und Ringmenü
   - 10 Speichern
   - 11 Tiled-Karten
   - 12 Flags, Quests, Zwischensequenzen
   - 13 Musik und Sound
   - 14 Prolog und Akt 1
   - 15 Easter Eggs und Nebel-Effekt
   - 16 Akt 2
   - 17 Drachenflug
   - 18 Akt 3
   - 19 Feinschliff
4. Provisorien, die in späteren Schritten ersetzt werden:
   - `src/ui/debugOverlay.js` (fps, Leben) → HUD in Schritt 9
   - Neustart bei 0 Leben in `onDefeat()` in `src/main.js` → Schritt 10
   - Testkarte `maps/test-terrain.json` (eigenes Format) → Tiled in Schritt 11
   - «Fortsetzen» und «Optionen» im Hauptmenü sind deaktiviert → Schritt 10 bzw. 13
5. **Offen, nicht entschieden:** Balancing. Schemen machen 6 Schaden pro Berührung und haben 12 Leben. Simon hat noch nichts zur Schwierigkeit gesagt.
6. **Offen:** Beim Drachenflug (§12) steht im Design noch «Maus zielen». Das soll entschieden werden, wenn Schritt 17 dran ist.

## 4. Wichtige Entscheidungen

- **Angriff und Zauber in Blickrichtung der Figur, nicht in Mausrichtung** (Simons Wunsch, wie Secret of Mana). Die Maus dient nur noch zum Klicken. In `docs/design.md` §3 nachgeführt. `mouseGroundPoint()` in `src/core/mouse.js` existiert noch, wird aber nicht mehr verwendet.
- **Figuren sind `THREE.Sprite`** (bildschirmparallel, Ankerpunkt an den Füssen, `center (0.5, 0)`) in `src/entities/billboard.js`.
  - **Verworfen:** senkrechte Ebene, vertikal um 1/cos(50°) gestreckt. Sie wirkte am Bildschirmrand perspektivisch schief (Scherung).
  - Sprites sind unbeleuchtet (`SpriteMaterial`) und werfen keinen echten Schatten, dafür gibt es einen Blob-Schatten (`blobShadow.js`).
  - Treffer-Aufblitzen bei Gegnern: `material.color.setScalar(4)`, weil `SpriteMaterial` kein `emissive` hat.
- **Gelände als ein zusammengefügtes Modell** (`QuadBuilder`), nur sichtbare Flächen; eine Höhenstufe = 0,5 Einheiten.
  - Kartenrand fällt bis y = −1,5 ab (Diorama-Look).
  - Wandkachel: braune Erdklippe `TilesetRelief` Spalte 5/Zeile 6. Die graugrüne Variante (5,1) wirkte zu dunkel.
- **Sonne von vorne links** (`lights.js`), damit die Wände zur Kamera hin beleuchtet sind. Von hinten wirkten sie schwarz.
- **Himmel als Bildschirm-Farbverlauf** (`scene.background` = CanvasTexture), nicht als Kugel: Bei 50° Blick nach unten sah man das Violett sonst nie.
- **Kollision** (`walkability.js`): Kartenrand, Wasser und Höhenunterschied > 1 Stufe blockieren. Jede Achse wird einzeln geprüft (an Wänden entlangrutschen). NPCs blockieren als Kreise (`blockers`).
- **Figuren:** Ana = Sprite «Woman», Simon = Sprite «Boy» (aus dem Asset-Pack, in `data/characters.json` austauschbar). Odran = «Master», Mira = «Villager3», Schemen = «Spirit» (Monster), dunkelviolett eingefärbt (`tint`).
- **Sprite-Bögen:** Figuren haben 4 Spalten (unten, oben, links, rechts) × 7 Zeilen (0–3 Laufen, 4 Angriff, 5 Sprung/Ausweichen), Monster 4×4 (nur Laufen).
- **Sprites per Name nachschlagen:** `import.meta.glob` in `src/core/characterAssets.js`, damit JSON-Daten Sprites per Ordnername wählen können.
- **`assetsInlineLimit: 0` in `vite.config.js`:** Sonst bettet Vite alle ca. 180 kleinen Sprite-PNGs als Base64 in das JS ein (Bundle stieg auf 1,1 MB, jetzt ca. 0,6 MB).
- **`publicDir: false`:** Assets werden importiert, damit nur genutzte Dateien im Build landen.
- **Pixel-Schrift `Ui/Font/NormalFont.ttf`:**
  - Hat ä, ö, ü, aber **kein «, », –, … und ·**. In Spieltexten vermeiden.
  - Das Leerzeichen ist fast 0 breit, deshalb `word-spacing: 0.4em` in `menu.css`. Bei `<button>` braucht es zusätzlich `word-spacing: inherit`.
- **Inhalte in JSON** (`data/`):
  - Figuren, Texte, Kampfwerte, Waffen, Gegner, NPCs, Dialoge.
  - Mehrere Dialoge pro Datei als Array erlaubt.
  - Dialogauswahl: Die erste ID in `npcs.json → dialogs`, deren `condition` erfüllt ist, gewinnt (spezifischste zuerst eintragen).
- **Branch-Workflow:** Immer auf `claude/blissful-newton-ct7t6l` arbeiten. Nach jedem Merge den Branch neu von `origin/main` aufsetzen (`git checkout -B claude/blissful-newton-ct7t6l origin/main`), dann PR erstellen. Simon merged selbst.

## 5. Relevante Dateien

Projekt-Wurzel:
- `CLAUDE.md` – Projektregeln (Sprache, Technik, Arbeitsweise)
- `docs/story.md`, `docs/design.md` – Geschichte bzw. Mechanik und Fahrplan (§16); pro Aufgabe nur die nötigen Abschnitte lesen
- `docs/references/` – 12 Stimmungsbilder von Simon plus `README.md` mit Zuordnung (nur Vorlage, nicht im Spiel)
- `CREDITS.md` – Quellen (Ninja Adventure CC0, Three.js, Vite)
- `README.md` – Kurzbeschreibung und Startbefehle
- `vite.config.js` – `base: '/elarien/'`, `publicDir: false`, `assetsInlineLimit: 0`, `chunkSizeWarningLimit: 1000`
- `.github/workflows/deploy.yml` – Build und Deploy auf GitHub Pages bei Push auf `main` (Node 22)
- `index.html` – Einstieg, lädt `src/main.js`

`src/` (Spiel-Code):
- `src/main.js` – baut Welt, Kamera, Titel → Figurenwahl → Spiel; Spielschleife; `onDefeat()`; Dialog-Pause
- `src/core/renderer.js` – WebGLRenderer, Schatten (PCFShadowMap)
- `src/core/cameraRig.js` – Kamera 50°, Abstand 16, `snapTo()`, `follow()`
- `src/core/resize.js` – Fenstergrösse anpassen
- `src/core/input.js` – Tastatur: `isDown`, `wasPressed`, `moveDirection`, `endInputFrame`
- `src/core/mouse.js` – Klicks nur auf dem Canvas: `wasClicked`, `endMouseFrame`; Kontextmenü gesperrt
- `src/core/characterAssets.js` – `characterSheetUrl(name, folder)`, `characterFacesetUrl(name)`
- `src/world/terrainGrid.js` – Karte lesen: `levelAt`, `groundAt`, `topY`, `surfaceHeight`; `LEVEL_HEIGHT = 0.5`
- `src/world/terrainMesh.js` – Blockgelände bauen (nur sichtbare Flächen)
- `src/world/terrainTiles.js` – welche Kachel wofür (Gras, Weg, Klippe, Wasser)
- `src/world/quadBuilder.js` – sammelt Vierecke zu einer BufferGeometry
- `src/world/waterMesh.js` – halbtransparente Wasserflächen
- `src/world/tileset.js` – `loadPixelTexture` (NearestFilter, keine Mipmaps), `tileUV`
- `src/world/walkability.js` – Kollision: `move(position, dx, dz, radius, blockers)`
- `src/world/sky.js` – Farbverlauf-Himmel, Nebelfarbe
- `src/world/lights.js` – Licht und Schatten
- `src/world/titleCameraPath.js` – Kameraflug hinter dem Titel
- `src/entities/player.js` – Spielfigur: Bewegung, Angriff (Linksklick, Blickrichtung), Ausweichen (Leertaste), `lookAt`, `respawn`
- `src/entities/enemy.js` – Gegner-KI: roam → chase → Angriff → retreat; `hit()`, `revive()`
- `src/entities/npc.js` – NPC mit optionalem Laufweg, `lookAt`, bleibt in Spielernähe stehen
- `src/entities/spriteAnimator.js` – Sprite-Bogen-Animation, Posen idle/walk/attack/dodge; `directionFromVector`
- `src/entities/billboard.js` – Figur als `THREE.Sprite`
- `src/entities/blobShadow.js` – runder Schatten am Boden
- `src/entities/chargeBar.js` – Ladebalken unter der Figur
- `src/entities/effects.js` – Hieb- und Rauch-Effekte (Sprite-Streifen)
- `src/systems/playerCombat.js` – Ladestand, Schaden = Waffe × Angriff × Ladung, Ausweichen, Unverwundbarkeit, `takeDamage`
- `src/systems/enemyManager.js` – Gegner aus Karte erzeugen, Respawn, `reviveAll`
- `src/systems/npcManager.js` – NPCs erzeugen, `nearest`, `talk` (Dialog starten), `isTalking`
- `src/systems/dialogRunner.js` – lädt `data/dialogs/*.json`, `pickDialog`, `runDialog`, `conditionMet`, `hooks`
- `src/systems/flags.js` – Flag-Speicher (`hasFlag`, `setFlag`, `clearFlag`, `clearAllFlags`); noch ohne Speichern
- `src/ui/menu.css` – alle UI-Stile (Schrift, Holz-Panels, Dialogbox 900×174 px, Schadenszahlen, E-Hinweis)
- `src/ui/titleScreen.js` – Titel und Hauptmenü
- `src/ui/characterSelect.js` – Figurenwahl
- `src/ui/menuNavigation.js` – Tastatur- und Maus-Navigation für Menüs und Antworten
- `src/ui/dialogBox.js` – Dialogfenster (Schreibmaschine, Antworten)
- `src/ui/interactPrompt.js` – «E» über NPC
- `src/ui/damageNumbers.js` – aufsteigende Zahlen
- `src/ui/fade.js` – Schwarzblende `fadeThrough()`
- `src/ui/petals.js` – Kirschblüten auf dem Titel
- `src/ui/spritePreview.js` – animierte Figur in der Figurenwahl
- `src/ui/debugOverlay.js` – fps, Hinweis, Leben (provisorisch)
- `src/ui/dom.js` – Hilfsfunktion `el()`

`data/` und `maps/`:
- `data/characters.json` – Ana/Simon: Sprite, Leben, Mana, Angriff, Zauber
- `data/texts.json` – UI-Texte (Titel, Menü, Figurenwahl, Steuerungshinweis)
- `data/combat.json` – Kampfwerte (Ladezeit 1,2 s, Reichweite 1,1, Bogen 140°, Ausweichen 0,3/0,8 s, Unverwundbarkeit 0,6 s)
- `data/weapons.json` – Odrans Klinge 5, Silberklinge 9, Reiterklinge 14
- `data/enemies.json` – Schemen: 12 Leben, 6 Schaden, Tempo 1,3, Sicht 6, Respawn 6 s, xp 3
- `data/npcs.json` – NPC-Typen (Name, Sprite, Dialog-Liste)
- `data/dialogs/odran.json`, `data/dialogs/mira.json` – Testdialoge (Flags `quest_ruine`, `laternen_geholfen`)
- `maps/test-terrain.json` – Testkarte: `heights` (Ziffern 0–9), `ground` (g/p/w), `start`, `enemies`, `npcs`. Erzeugt per Python-Skript, das nicht im Repo liegt; Änderungen direkt im JSON machen.

## 6. Bekannte Probleme und Stolpersteine

- **Git-Push:** Ganz zu Beginn schlug jeder Push mit HTTP 403 fehl («Claude doesn't have GitHub access…»). Simon hat dann die Claude-GitHub-App installiert, seither geht es. Bei erneutem 403 Simon bitten, unter https://claude.ai/connect-github neu zu verbinden.
- **Push-Befehl:** `git -c push.negotiate=true push -u origin claude/blissful-newton-ct7t6l` verwenden.
- **GitHub-CLI:** `gh pr …` und GraphQL funktionieren hier nicht. PRs mit `gh api repos/similisan25/elarien/pulls -f title=… -f head=claude/blissful-newton-ct7t6l -f base=main -F body=@datei.md` erstellen.
- **Nicht erreichbar:** `gh api repos/.../pages` (Proxy 403). Die veröffentlichte Seite `similisan25.github.io` ist aus dem Container nicht erreichbar. Den Deploy-Erfolg stattdessen über `gh api repos/similisan25/elarien/actions/runs?per_page=1` prüfen.
- **GitHub Pages:** In den Repo-Einstellungen ist Source = «GitHub Actions» gesetzt (hat Simon gemacht).
- **Three.js r187:**
  - `THREE.Clock` ist veraltet: `THREE.Timer` verwenden (`timer.update(timestamp)` in `setAnimationLoop`).
  - `PCFSoftShadowMap` wurde entfernt: `PCFShadowMap` verwenden.
- **Textur-Klone:** Wird eine Textur geklont, bevor ihr Bild geladen ist, kommt die Warnung «Texture marked for update but no image data found». Lösung in `effects.js`: Basistexturen beim Start vorladen.
- **Gleicher Tastendruck in zwei Zuständen:** Zwei Dinge sorgen dafür, dass ein Tastendruck oder Klick nicht doppelt wirkt:
  - Die Dialogbox registriert ihre Tasten-Listener erst nach `setTimeout(0)`, damit das E, das den Dialog öffnet, nicht gleich die erste Zeile überspringt.
  - Die Dialog-Ebene deckt den ganzen Bildschirm ab, damit Klicks nicht als Schwerthieb ankommen.
- **Screenshots/Tests:** Kein Test-Framework im Projekt. Geprüft wird mit `npm run build` plus Playwright-Skripten im Scratchpad. Chromium mit `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`; Software-Rendering liefert nur ca. 20 fps, das ist normal.
- **Asset-Pack-Ordner:** `Actor/Character/…` und `Actor/Monster/…` (nicht «Characters»). `Ui/Theme/Theme Wood/` enthält ein Leerzeichen, in CSS-URLs in Anführungszeichen setzen.
- **NPCs während Dialogen:** Andere NPCs laufen während eines Dialogs weiter, Gegner und Spieler sind pausiert. Bewusst so gelassen; bei Bedarf in `src/main.js` ändern.

## 7. Nützliche Befehle

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build
```

```bash
npx vite preview --port 4173
```

Die Vorschau läuft unter http://localhost:4173/elarien/

Branch nach einem Merge auf den neusten Stand bringen:

```bash
git fetch origin main && git checkout -B claude/blissful-newton-ct7t6l origin/main
```

Stand des letzten Deploys prüfen:

```bash
gh api "repos/similisan25/elarien/actions/runs?per_page=1" --jq '.workflow_runs[0] | [.head_sha[0:7], .status, .conclusion] | @tsv'
```

## 8. Nächster Schritt

1. `CLAUDE.md` lesen, dann `git fetch origin main && git checkout -B claude/blissful-newton-ct7t6l origin/main`.
2. Simon nach seiner Rückmeldung zu Schritt 6 (Dialoge) fragen, falls noch nicht erfolgt.
3. **Fahrplan Schritt 7 umsetzen: Inventar, Gegenstände, Händler.** Dafür `docs/design.md` §7 lesen, für die Beute §5 und für «E = Aufheben/Öffnen» §3.
   - Gegenstände nach `data/items.json`, Händler-Sortiment ebenfalls in JSON.
   - Maximal 9 Stück pro Gegenstand, Währung Silberlinge.
   - `hooks.give` und `hooks.openShop` in `src/systems/dialogRunner.js` anschliessen.
   - Gegner-Beute in `src/entities/enemy.js` bei `life <= 0` auslösen.
4. Wie immer zum Abschluss: `npm run build`, Commit, Push, PR mit `gh api`, kurze deutsche Zusammenfassung für Simon (höchstens 5 Zeilen).
