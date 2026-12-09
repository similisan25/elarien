# HANDOFF – Elarien (Stand 2026-12-09, nach Schritt 19: Dorfleute und Erklärungen)

Übergabe für eine neue Claude-Code-Sitzung. Zuerst `CLAUDE.md` lesen (Projektregeln), dann diese Datei.

## 1. Ziel

Browser-Action-RPG «Elarien – Das verstummte Lied» im HD-2D-Stil: 3D-Landschaft aus Blöcken, Figuren als Pixel-Sprites, Kampf wie Secret of Mana, ca. 60 Minuten Spielzeit.
Technik: Vite + Three.js, reines JavaScript. Veröffentlicht wird automatisch auf GitHub Pages: https://similisan25.github.io/elarien/
Gebaut wird nach dem Fahrplan in `docs/design.md`, Abschnitt 16, ein Schritt pro Sitzung. Simon (Auftraggeber) ist kein Entwickler.

## 2. Aktueller Stand

Fahrplan-Schritte **1 bis 12 sind fertig** und von Simon bestätigt (PRs #1–#19; #13 X-Knopf, #15 Ringmenü auf R, #16 Schnelltasten füllen sich selbst). **Schritt 13 (Musik und Sound) ist als PR offen** und wartet auf Simons Test.

| Schritt | Inhalt | Getestet |
|---|---|---|
| 1 | Vite/Three.js-Projekt, Ordnerstruktur, Asset-Pack entpackt, GitHub-Pages-Workflow, Testszene | Build + Screenshot + Simon |
| 2 | Kamera (fester 50°-Blick, weiches Folgen) und Testgelände aus Blöcken (Höhenstufen 0–4, Gras, Weg, Teich) | Build + Screenshot + Simon |
| 3 | Spielfigur: Sprite, WASD (4 Einheiten/s), Laufanimation in 4 Richtungen, Kollision | Build + Screenshot + Simon |
| 4 | Titelbildschirm, Hauptmenü, Figurenwahl Ana/Simon | Build + Screenshot + Simon |
| 5 | Kampf: Ladebalken (1,2 s), Schwerthieb, Ausweichrolle, Schadenszahlen, Gegner «Schemen» | Build + Screenshot + Simon |
| 5b | Angriff in **Blickrichtung** statt Mausrichtung (Simons Wunsch, PR #6) | Build + Simon |
| 6 | Dialogsystem und NPCs (Meister Odran, Mira) | Build + Playwright + Simon |
| 7 | Inventar (I), Beute, Truhen, Händlerin mit Laden, Kirschblütenblatt | Build + Playwright + Simon |
| 8 | Magie: Licht, Heilung, Windstoss (Rechtsklick, Blickrichtung) | Build + Playwright + Simon |
| 9 | HUD, Ringmenü (R), Schnelltasten 1–4, Erfahrung und Stufen | Build + Playwright + Simon |
| 10 | Speichern am Liedstein, Fortsetzen, Neustart am Liedstein | Build + Playwright + Simon |
| 11 | Karten im Tiled-Format, zweites Gebiet «Testwald», Gebietswechsel mit Überblendung, Speichern beim Wechsel | Build + Playwright + Simon |
| 12 | Aufgaben (Questlog im Pausenmenü, Esc), Auslöser-Felder auf Karten, Zwischensequenzen aus JSON | Build + Playwright + Simon |
| 13 | Musik pro Gebiet mit Überblendung, Soundeffekte, Optionen (Lautstärke Musik/Effekte) im Hauptmenü und Pausenmenü | Build + Playwright-Durchlauf |
| 14 | Prolog (Brunnwald, Brunnenruine, Nachtangriff, Odran vergisst) und Akt 1 (Flüsterwald, Fipp, Waldhüter, Moosgolem im Waldschrein) | Build + Playwright-Durchlauf |
| 15 | Nebel des Vergessens (graue Gebiete, Farbwelle), Geheimnis-System mit Zähler, Wasserfallhöhle, Alp mit Kuh, Fipp-Sprüche, Titelcode | Build + Playwright-Durchlauf |
| 16 | Akt 2: Nebelmoor (Windstoss, Windrad, Graue Dame mit Wahl, Fischer, Moorhändlerin), Reiterturm (Graufang, Liedstein 2, Reiterklinge, Aurin schlüpft, Tagebuch), Moorkriecher, Irrlicht | Build + Playwright-Durchlauf |
| 19 | Feinschliff: Fipp und Aurin gehen neben statt vor der Figur, volle Tasche: Truhe bleibt zu statt Inhalt zu verlieren, Morvain hat mehr Leben (280) | Build + Playwright (Begleiter, Truhe, alle Karten laden) |
| 18 | Akt 3 und Ende: Tor der Zitadelle, Zitadelle (Graue Dame, verstecktes Zimmer), Thronsaal mit Morvain (3 Phasen) und drei Liedsäulen, Heimkehr zu Odran, Epilog-Flug mit Abspann, Ende-Karte; Drachenstatue 5 (Aurin golden), Morvains Tagebuch, Fischer fängt seinen Fisch | Build + Playwright-Durchlauf (Tor bis Ende-Karte) |
| 17 | Drachenflug: Aufbruch am Reiterturm (Aurin wächst), Flug in 4 Abschnitten mit Felsnadeln, Nebelwesen und Drachenfeuer, Landung am Zitadellen-Ufer | Build + Playwright-Durchlauf mit Autopilot bis zur Landung |

Das funktioniert im Spiel:
- Titel → «Neues Spiel» → Figurenwahl (A/D, Enter, Esc) → Überblendung nach Brunnwald (`maps/brunnwald.json`), Zwischensequenz `prolog_start`.
- **Laufen:** WASD. Man kann nicht ins Wasser, nicht über den Kartenrand und keine Stufe höher als 1 hinauf.
- **Kampf:** Linksklick schlägt in Blickrichtung. Leertaste = Ausweichrolle. Schemen streifen herum, jagen die Figur, greifen an und kommen 6 s nach dem Besiegen zurück.
- **Dialoge:** Steht man nah bei einem NPC, erscheint «E». E startet den Dialog mit Porträt, Schreibmaschinen-Text und Antworten (W/S, E). Flags und `next`-Sprünge funktionieren.
- **Gegenstände (Schritt 7):** Schemen lassen Silberlinge, selten Heilelixier oder Mana-Tropfen fallen (`loot` in `data/enemies.json`); man sammelt sie durch Darüberlaufen. Zwei Truhen (E) auf der Testkarte. Taste I öffnet das Inventar (Gegenstände benutzen, Waffe wechseln). Die Händlerin (E, «Zeig mir deine Waren») verkauft Heilelixier, Mana-Tropfen und Silberklinge. Odran gibt bei «Ich sehe nach» zwei Heilelixiere. Ein Kirschblütenblatt belebt bei 0 Leben einmal an Ort und Stelle wieder.
- **Magie (Schritt 8):** Rechtsklick wirkt den gewählten Zauber in Blickrichtung (`src/systems/magic.js`, Werte in `data/spells.json`). Licht = fliegende Kugel mit eigenem Licht, schadet nur Gegnern mit `fearsLight`. Heilung = 40 % Leben × Zauberstärke. Windstoss = Wirbel, der Gegner wegstösst (kein Schaden). Drachenfeuer nur als Daten, wirken geht erst im Drachenflug. Zauber wählt man vorläufig im Inventar (I). Heilung gibt der Waldhüter, Licht der befreite Liedstein (Schritt 14).
- **HUD (Schritt 9, `src/ui/hud.js`):** oben links Name, Stufe, Leben, Mana, Erfahrungsbalken; oben rechts Silberlinge; unten Schnelltasten 1–4 und der Rechtsklick-Zauber; unten links Steuerungshinweis. Die Debug-Anzeige (fps) ist entfernt.
- **Ringmenü (Taste R, `src/ui/ringMenu.js`):** Spiel pausiert, Symbole kreisen um die Figur. A/D oder Mausrad drehen, W/S wechseln den Ring (Gegenstände, Zauber, Waffen), E benutzt/wählt/rüstet aus, 1–4 legt Gegenstand oder Zauber auf eine Schnelltaste, R/Esc/X schliesst. Das Inventar-Fenster (I) bleibt zusätzlich bestehen. **Taste R statt Tab** (Simons Wunsch): In Chrome hat Tab den Browser-Tab bzw. Fokus bedient.
- **Speichern (Schritt 10):** Ein Liedstein (Drachenstatue, Tiled-Klasse `songstone`) speichert beim Hingehen automatisch in `localStorage` (Schlüssel `elarien-save-v2` seit Schritt 14; alte v1-Stände werden ignoriert) und füllt Mana auf. Gespeichert werden Figur, Stufe/Leben/Mana, Inventar, Waffen, Zauber, Schnelltasten, Flags (inkl. offene Truhen) und der Platz vor dem Stein. «Fortsetzen» im Hauptmenü lädt das. Bei einer Niederlage geht es zurück zum letzten Liedstein (sonst zum Start), mit vollem Leben, nichts geht verloren. «Neues Spiel» überschreibt den Spielstand erst beim nächsten Liedstein. Speichern nach Bossen fehlt noch.
- **Karten und Gebiete (Schritt 11):** Alle Karten sind Tiled-JSON in `maps/*.json` (Dateiname = Karten-ID), Anleitung in `docs/karten.md`. `src/world/tiledMap.js` wandelt sie ins interne Format, `src/world/area.js` baut ein Gebiet (Gelände, Licht, Gegner, NPCs, Truhen, Liedsteine, Ausgänge) in einer Gruppe und räumt es beim Verlassen weg. Am Ostrand des Testgeländes (Weg nach rechts) geht es in den «Testwald» (26×20, drei Schemen, Truhe `test_truhe_wald`) und zurück. Beim Betreten eines Gebiets: Überblendung, Gebietsname als Hinweis, Eingang wird zum Neustartpunkt, Spiel wird gespeichert. Ausgänge reagieren erst, wenn man nach der Ankunft einmal ausserhalb aller Ausgänge stand.
- **Aufgaben (Schritt 12, `src/systems/quests.js`, `data/quests.json`):** Eine Aufgabe besteht nur aus Flags: `quest_<id>` = angenommen, jeder Schritt ist erledigt, sobald sein `doneWhen`-Flag gesetzt ist. Dadurch wird alles mit den Flags gespeichert. Dialoge starten Aufgaben mit `startQuest`. Hinweise «Neue Aufgabe», «Erledigt: …», «Aufgabe abgeschlossen». **Pausenmenü (Esc, `src/ui/pauseMenu.js`)** zeigt pro Aufgabe den aktuellen Schritt in einem Satz.
- **Auslöser (Tiled-Klasse `trigger`, `src/systems/triggers.js`):** Rechteck setzt Flags und/oder startet eine Zwischensequenz, Bedingungen `flag`/`notFlag` wie bei Dialogen.
- **Zwischensequenzen (`src/systems/cutscenes.js`, `data/cutscenes/*.json`):** Schritte `wait`, `camera`, `say`, `dialog`, `walk` (Held oder NPC), `look`, `setFlag`, `clearFlag`, `music` (noch ohne Ton, Schritt 13). Start über Auslöser oder im Dialog mit `"cutscene": "<id>"`. Das Spiel pausiert, der Held läuft per `player.walkTo`, NPCs per `npc.walkTo`.
- **Musik und Ton (Schritt 13, `src/core/audio.js`, Liste in `data/audio.json`):** Musik pro Gebiet über die Tiled-Karteneigenschaft `music` (Schlüssel aus `audio.json → music`), weiche Überblendung (1,2 s), Titelmusik `titel`. Zwischensequenzen wechseln mit `{"music": "<track>"}`, zurück mit `"area"`. Effekte per `playSound('<name>')` für Schwert, Treffer, Ausweichen, Zauber, Truhe, Beute, Gegenstand, Stufe, Speichern, Aufgaben, Niederlage, Dialog-Tippen, Menüs. Ton startet erst nach dem ersten Klick/Tastendruck (Browser-Regel). Ein Vite-Plugin in `vite.config.js` (`virtual:audio-files`) bindet nur die in `audio.json` genannten Dateien ein, damit die 60 MB Musik nicht ganz im Build landen. **Optionen** (`src/ui/optionsWindow.js`, `src/core/options.js`): Lautstärke Musik/Effekte 0–10, gespeichert in `localStorage` (`elarien-options-v1`), erreichbar im Hauptmenü und im Pausenmenü (Esc). **Ton-Knopf** (Simons Wunsch, `src/ui/soundButton.js`): Lautsprecher oben rechts im HUD unter den Silberlingen, Klick oder Taste M schaltet allen Ton aus/an (Option `muted`, Lautstärken bleiben). Noch offen: «Musik wächst mit» (graue/farbige Version) kommt mit dem Nebel-Effekt in Schritt 15.
- **Prolog und Akt 1 (Schritt 14):** Karten `brunnwald`, `brunnenruine`, `fluesterwald`, `waldschrein` (erzeugt mit einem Python-Skript, in Tiled weiter bearbeitbar). Aufgaben `prolog` und `akt1` (`data/quests.json`), Zwischensequenzen in `data/cutscenes/prolog.json` und `akt1.json`, Dialoge `odran`, `mira`, `waldhueter`, `fipp`. Ablauf: Start → Odran → Ruine (Steinei, `steinei_fund`) → Odran (`nacht_beginnt`: Flags `prolog_nacht` + `nacht_laeuft`, Gebiet wird als Nacht neu gebaut, 5 Schemen der Gruppe `nachtschemen`) → alle besiegt (`odran_rettung`: Morgen, Odran vergisst, gibt Odrans Klinge, startet `akt1`) → Flüsterwald (`wald_ankunft`) → Fipp im Glas (`fipp_befreien`, Flag `fipp_befreit`) → Waldhüter (Zauber Heilung, Flag `waldhueter_getroffen` öffnet den Schrein) → Waldschrein (`golem_intro`) → Moosgolem besiegt (`besiegt_moosgolem`) → `liedstein_befreit` (Zauber Licht, Flag `liedstein1_befreit`, anderes Musikstück im Wald). Der Held beginnt mit dem Holzstock. Der Weg ins Nebelmoor öffnet sich mit `liedstein1_befreit`.
- **Nebel und Geheimnisse (Schritt 15):** Nebel des Vergessens als Bild-Effekt (`src/core/fogEffect.js`): Gebiete mit Karteneigenschaft `fogEnd` sind grau, bis das Flag gesetzt ist (Brunnwald und Ruine ab `prolog_morgen`, Wald und Schrein von Anfang an, alle bis `liedstein1_befreit`). Zwischensequenz-Schritte `greyWave` (am Morgen in Brunnwald) und `colorWave` (am befreiten Liedstein) lassen die Farbe in einem Kreis gehen oder zurückkehren. Geheimnisse (`data/secrets.json`, `src/systems/secrets.js`, Liste mit Spoilern in `docs/secrets.md`): Hinweis «Geheimnis entdeckt (n/N)», Zähler im Pausenmenü. Neu: Höhle hinter dem Wasserfall (Karte `wasserfallhoehle`, dunkel, Truhe mit Silberklinge und Drachenstatue), versteckte Alp (Karte `alp`, Kuh als erstes Tier-NPC mit `animal` in `data/npcs.json`, Truhe mit Drachenstatue), Fipp-Sprüche nach 25 s Stillstand (`idleLines`), Titelcode F I P P (goldene Blüten). `main.js`: Geschenk-Hooks nach `src/systems/giftHooks.js` ausgelagert.
- **Akt 2 (Schritt 16):** Karten `nebelmoor` (violettes Licht über die Karteneigenschaft `mood: moor`) und `reiterturm` (grau bis `liedstein2_befreit`). Aufgabe `akt2`, Zwischensequenzen in `data/cutscenes/akt2.json`, Dialoge in `data/dialogs/moor.json`. Ablauf: Moor betreten (`moor_ankunft`: Fipp gibt Windstoss, Aufgabe startet) → Graue Dame (`graue_dame`, Wahl setzt `graue_dame_angenommen` oder `graue_dame_abgelehnt`; Fipp, Fischer, Moorhändlerin und die Szene mit Aurin reagieren darauf) → Windrad auf dem Hügel mit Windstoss drehen (`windrad_moor` öffnet die Nebelwand im Osten) → Reiterturm (`graufang_intro`) → Graufang besiegt → `graufang_besiegt` (Liedstein 2, Reiterklinge, Steinei wird zu Aurin, Flag `aurin_geschluepft`) → Tagebuch (`tagebuch_gelesen`). Neu in der Technik: Windräder (Tiled-Klasse `windmill`, `src/entities/windmill.js`), Gegner-Verhalten `dive` und `wisp` (`src/entities/enemyMoves.js`), Boss Graufang (`src/entities/shadowWolf.js`: kreist, duckt sich rot, springt, ist danach müde; verschwindet im Nebel und kommt hinter der Figur wieder; Licht macht ihn sichtbar und benommen). Begleiter sind allgemein (`joinFlag` in `data/npcs.json`): Fipp und Aurin. Zwischensequenz-Schritte `take`, `burst` und Bedingung `if`. Figuren können `tint`/`opacity` haben (Graue Dame).
- **Drachenflug (Schritt 17, `src/flight/`):** eigener Spielmodus mit eigener Szene und Kamera, Seitenansicht (das Asset-Paket hat keinen Drachen von hinten). Zahlen und Abschnitte in `data/flight.json` (Tempo, 3 Leben, Feuer, Nebelwesen, 4 Abschnitte mit Dauer, Zufalls-Seed, Fels- und Gegnerabstand, Muster `straight`/`wave`/`swoop`, Regen, Zitadelle). 3 Treffer → Aurin stürzt, Abschnitt startet neu. Dateien: `flight.js` (Ablauf), `flightScenery.js` (Himmel, Felsreihen, Häuser auf Felsen, Regen, Blitze, Zitadelle), `aurinRider.js` (Aurin mit Figur, WASD), `flightHazards.js` (Felsnadeln mit sich verjüngender Trefferzone, Nebelwesen), `dragonFire.js`, `flightBursts.js`, `flightHud.js`. Maus: `isMouseDown`, `mouseUprightPoint` in `src/core/mouse.js`. Zwischensequenz-Schritte `{"flight": true}` und `{"goto": "<karte>", "spawn": "<name>"}`. Ablauf: Tagebuch → Auslöser `aufbruch` vor dem Reiterturm (Aurin wächst, `aurin_gewachsen`, Frage «Los, Aurin, flieg!») → Flug → `sturmflug_geschafft` → Karte `zitadelle_ufer` (Szene `landung`). Aufgabe `akt3`. Das Tor (`zum_tor`) öffnet sich mit Flag `zitadelle_offen` (kommt in Schritt 18). Tasten fürs Menü sind nach `src/ui/menuKeys.js` ausgelagert (main.js unter 300 Zeilen).
- **Akt 3 und Ende (Schritt 18):** Karten `zitadelle_ufer` (Szene `tor_oeffnen`: Aurin summt, Gitter weg, Flag `zitadelle_offen`), `zitadelle` (grau bis `krone_zerbrochen`; Graue Dame `graue_dame_ende` reagiert auf die Wahl aus Akt 2; verstecktes Zimmer im Westen mit Truhe `zitadelle_truhe` und Tagebuch `morvain_tagebuch`), `thronsaal`. Boss Morvain (`src/entities/morvain.js`, Werte in `data/enemies.json → morvain`): Phase 1 Schwert (rot = Ausfall, danach offen), ab 60 % Nebelkugeln aus der Krone (`src/entities/fogOrbs.js`, jede dritte als Ring) und 2 Schemen, ab 20 % unverwundbar (Flag `morvain_schwach` → Szene, Säulen erwachen). Liedsäulen (`src/entities/songPillar.js`, Gegnerart `liedsaeule`, Gruppe `saeulen`): mit dem Schwert anschlagen, jede singt einen Ton; leuchtende Säulen bleiben (Flag `saeule_x_z`). Alle drei → `besiegt_saeulen` → Szene `krone_zerbricht` (Morvain erinnert sich, «Pass gut auf sie auf.», Farbwelle) → Brunnwald (Spawn `heimkehr`, Odran kennt den Namen wieder) → `{"flight": "epilog"}` (`src/flight/epilogueFlight.js`, ruhiger Flug in bunten Farben, Abspann aus `data/credits.json`, `src/ui/credits.js`) → Überraschung (Fipp, Kuh im Dorf) → Ende-Karte (`src/ui/endCard.js`) mit Geheimnis-Zähler. Danach freies Weiterspielen, Flag `spiel_beendet` (Odran, Fischer und Kuh haben neue Sätze). Neu in der Technik: Zwischensequenz-Schritte `sound`, `endCard`, `name` (Sprecher, der keine Figur ist), `flight: "epilog"`; `playSound(..., { rate })`; Deko aus `TilesetTemple` (`tempelsaeule`, `gargoyle`, `gitter`, `tor_dunkel`, `torbogen`); Flugfarben in `data/flight.json → palette`; Aurin wird golden mit `goldFlags`/`goldSprite` in `data/npcs.json`. Schadenszahl 0 wird nicht mehr angezeigt.
- **Nach Schritt 14 (Simons Wünsche):** Ana hat alle Werte maximal (150 Leben, 50 Mana, Angriff und Magie ×1,5), damit das Spiel mit ihr möglichst einfach ist; Simons Werte bleiben. Der Moosgolem ist 25 % leichter (90 statt 120 Leben, 25 % weniger Schaden). Figuren werden ganz in der Tiefe ihrer Füsse gezeichnet (`src/entities/billboard.js`), so versinken sie nicht mehr in höheren Kanten hinter ihnen.
- **Neu in der Technik (Schritt 14):** Deko-Objekte (`src/world/decorations.js`, `data/decorations.json`): Bilder aus den Kachelsätzen, nach hinten geneigt, sperren Felder. Bedingungen `flag`/`notFlag` für alle Kartenobjekte, verschlossene Ausgänge mit `blockedText`. Nacht (blaues Licht + Abdunklung). Boss-Lebensbalken (`src/ui/bossBar.js`). Moosgolem (`src/entities/mossGolem.js`): schläft, läuft, holt aus, schlägt auf den Boden → Druckwelle (Ausweichrolle hilft), danach leuchtet er 1,8 s und nimmt vollen Schaden, sonst nur 25 %. Bei halbem Leben ruft er zwei Pilzlinge. Gegner Pilzling (hüpft, springt an) und Nebelfalter (flattert, halb durchsichtig, fürchtet Licht). Begleiter Fipp (`src/entities/companion.js`), auch Darsteller `fipp` in Zwischensequenzen. Neue Zwischensequenz-Schritte `give`, `giveSpell`, `startQuest`, `hint`, `reloadArea`. Gebietswechsel, Fipp, Boss-Balken und Nacht stecken jetzt in `src/systems/world.js` (damit `main.js` klein bleibt).
- **Stufen (`src/systems/progression.js`, `data/levels.json`):** Gegner geben `xp`; Schwellen 10/25/45/70/100/140/190 für Stufe 2–8. Pro Stufe +10 Leben, +4 Mana, +1 Schwertschaden, volle Heilung.

## 3. Offene Punkte (priorisiert)

1. **Der Fahrplan ist abgeschlossen** (Schritte 1–19). Weitere Wünsche von Simon nach seinem Durchspielen umsetzen. Mögliche Punkte: Schwierigkeit (Morvain, Drachenflug) nach Rückmeldung; vom Ufer gibt es vor dem Ende keinen Weg zurück aufs Festland (Absicht); «Musik wächst mit» (Design §13) ist nicht umgesetzt; Inventar-Fenster (I) ist noch provisorisch.
   - Begleiter (Schritt 19): Fipp und Aurin haben je einen Platz neben der Figur, leicht dahinter (weiter weg von der Kamera), Seite aus `side` in `data/npcs.json`, Abstand aus `followDistance`.
   - Entschieden: «+1 Angriff» pro Stufe (Design §4) ist als +1 Schwertschaden umgesetzt; Simon hat das bestätigt.
   - Offen aus Schritt 7: Inventar-Fenster ist provisorisch (Taste I), das Ringmenü (R) gibt es seit Schritt 9. Schlüssel, Liedfragment und Drachenstatue sind als Gegenstände angelegt, haben aber noch keine Wirkung. Passt ein Truheninhalt nicht mehr in die Tasche (9 Stück), bleibt die Truhe zu (Hinweis `pickup.chestFull`).
2. Erledigt: Die Musikdateien `11 - Clearing.ogg` … `20 - Good Time.ogg` liegen jetzt bei den anderen in `assets/ninja-adventure/Musics/` (41 Tracks).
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
5. **Offen, nicht entschieden:** Balancing. Schemen machen 6 Schaden pro Berührung und haben 12 Leben. Simon hat noch nichts zur Schwierigkeit gesagt.
6. Entschieden (Schritt 17): Beim Drachenflug zielt die Maus, Linksklick gedrückt halten schiesst Dauerfeuer.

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
- `src/systems/inventory.js` – Tasche: Gegenstände (max. 9), Silberlinge, Waffen, ausgerüstete Waffe
- `src/systems/itemUse.js` – Gegenstand benutzen (Heilen, Mana)
- `src/systems/rewards.js` – Dinge übergeben (Boden, Truhe, Dialog) plus Meldung oben
- `src/systems/pickupManager.js` – Beute würfeln (`rollLoot`), Dinge am Boden, Einsammeln
- `src/systems/chestManager.js` – Truhen; offen = Flag `chest_<id>`
- `src/systems/interactions.js` – was E gerade bewirkt (nächster NPC oder Truhe)
- `src/systems/spellbook.js` – bekannte Zauber, gewählter Zauber
- `src/systems/magic.js` – Zauber wirken, fliegende Zauber, Treffer
- `src/systems/progression.js` – Erfahrung und Stufen
- `src/core/saveGame.js` – Spielstand in `localStorage` lesen/schreiben
- `src/systems/gameSave.js` – Spielstand zusammenstellen und zurückspielen
- `src/systems/songStones.js`, `src/entities/songStone.js` – Liedsteine (Speicherpunkte)
- `src/systems/hotkeys.js` – Schnelltasten 1–4; neue Tränke und Zauber landen einmalig von selbst auf einer freien Taste (`autoFill`), danach entscheidet der Spieler im Ringmenü
- `src/entities/spellProjectile.js` – Lichtkugel und Windwirbel (Sprite-Animation)
- `src/ui/itemWindow.js` – gemeinsames Listenfenster; `inventoryWindow.js` (I) und `shopWindow.js` bauen darauf auf
- `src/ui/toast.js` – kurze Meldungen oben in der Mitte
- `data/items.json`, `data/shops.json`, `data/chests.json` – Gegenstände, Ladensortiment, Truheninhalte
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
- `src/ui/hud.js` – Anzeige (Leben, Mana, Stufe, Silber, Schnelltasten)
- `src/ui/ringMenu.js` – Ringmenü (R)
- `src/ui/dom.js` – Hilfsfunktion `el()`

`data/` und `maps/`:
- `data/characters.json` – Ana/Simon: Sprite, Leben, Mana, Angriff, Zauber
- `data/texts.json` – UI-Texte (Titel, Menü, Figurenwahl, Steuerungshinweis)
- `data/combat.json` – Kampfwerte (Ladezeit 1,2 s, Reichweite 1,1, Bogen 140°, Ausweichen 0,3/0,8 s, Unverwundbarkeit 0,6 s)
- `data/weapons.json` – Odrans Klinge 5, Silberklinge 9, Reiterklinge 14
- `data/enemies.json` – Schemen: 12 Leben, 6 Schaden, Tempo 1,3, Sicht 6, Respawn 6 s, xp 3
- `data/npcs.json` – NPC-Typen (Name, Sprite, Dialog-Liste)
- `data/dialogs/odran.json`, `data/dialogs/mira.json` – Testdialoge (Flags `quest_ruine`, `laternen_geholfen`)
- `maps/test-terrain.json`, `maps/test-wald.json` – Testkarten im Tiled-Format (Ebenen `ground`, `height`, `objects`, `entities`; Kachelsatz `maps/tilesets/gelaende.json` + `.png`, selbst gezeichnet: 3 Bodenarten, 10 Höhenstufen mit Ziffer). Anleitung: `docs/karten.md`.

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
- **Hänger nach Fipps Befreiung (Simon, 2026-12-09):** Liess sich mit Playwright nicht nachstellen (mehrere Wege, Tasten, Klicks). Darum drei Sicherheitsnetze:
  - `npcManager.talk` beendet das Gespräch im `finally`, auch wenn der Dialog oder eine davon gestartete Cutscene einen Fehler wirft. Vorher blieb `talking` gesetzt und das Spiel für immer pausiert.
  - `cutscenes.play` überspringt einen fehlerhaften Schritt (mit `console.error`) statt abzubrechen.
  - `dialogBox.close()` beendet eine Zeile, die noch auf einen Tastendruck wartet, damit nie eine unsichtbare Box das Spiel blockiert.
  - Falls Simon den Hänger wieder sieht: fragen, was genau passiert (Box sichtbar? Figur bewegt sich? Musik läuft?).
- **Erste Begegnung erklären:** `interactions.js` kennt eine Liste `examine` (Dinge, Flag, Cutscene): Beim ersten E an einem Liedstein läuft `liedstein_erklaerung`. Gegenstände mit `firstCutscene` in `data/items.json` spielen beim ersten Erhalt eine Cutscene (Drachenstatue). Texte in `data/cutscenes/erklaerungen.json`.
- **Dorfleute:** Neue NPCs in `data/npcs.json`, Dialoge in `data/dialogs/dorfleute.json`: Elsi (Geschichte) und Tobi (Ringmenü) im Dorf, Beni und Holzfällerin Greta im Flüsterwald, Anne-Sophie und Pilger Anselm im Nebelmoor.
- **Laternen und Miras Aufgabe:** Deko `laterne` und `laternenkorb` (Bild `TilesetElement.png`, Sheet `element`). Neue Kartenobjekte der Klasse `spot` (Eigenschaften `flag`/`notFlag`, `setFlag`, `cutscene`): E an einem offenen Platz setzt das Flag und spielt die Cutscene (`laterne_aufstellen`, baut das Gebiet neu, damit die Laterne erscheint). Offene Plätze blockieren den Weg (`radius`). Aufgabe `laternen` in `data/quests.json`; Mira belohnt mit Kirschblütenblatt und 2 Heilelixieren (`mira_laternen_belohnung`).
- **Häuser zum Betreten:** Karten `zuhause`, `mira_haus`, `odran_haus` (Funktion `room()` im Kartengenerator). Neue Bodenarten `f` (Steinboden, `TilesetInteriorFloor.png`) und `m` (Holzwand, Bretter aus `TilesetHouse.png`; Seitenflächen einer `m`-Zelle zeigen Bretter statt Erde), siehe `terrainTiles.js`. Kartenattribut `indoor` (dunkler Hintergrund) und Licht `mood: indoor`. Möbel als Deko aus `TilesetElement.png` und `tileset_bed.png`. Türen: Ausgang auf der Zelle vor der Tür, nachts gesperrt.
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
2. Simon nach seiner Rückmeldung zum ganzen Spiel fragen (Schwierigkeit, Ende, Fehler).
3. **Simons Rückmeldungen zum ganzen Spiel umsetzen** (der Fahrplan ist fertig).
4. Wie immer zum Abschluss: `npm run build`, Commit, Push, PR mit `gh api`, kurze deutsche Zusammenfassung für Simon (höchstens 5 Zeilen).
