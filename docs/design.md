# Elarien – Design-Dokument

Schritt 0.2. Die Geschichte steht in `story.md`. Dieses Dokument beschreibt, **wie** das Spiel funktioniert. Claude Code liest pro Schritt nur den jeweils nötigen Abschnitt.

## 1. Technik
- Browser-Spiel: **Vite + Three.js**, JavaScript (ES-Module), kein Framework
- Stil **HD-2D**: 3D-Landschaft aus Blöcken (Kacheln mit Höhenstufen), Figuren und Pflanzen als Pixel-Sprites (Billboards, drehen sich zur Kamera)
- Pixel-Grafik: 16×16-Kacheln aus dem Asset-Pack «Ninja Adventure» (CC0), Filter `NearestFilter`, keine Glättung
- 1 Kachel = 1 Welteinheit; Höhenstufen à 0,5 Einheiten
- Ziel: 60 fps auf einem normalen Laptop (Chrome, Edge, Firefox)
- Code und Variablen auf Englisch, alle Spieltexte auf Deutsch
- Inhalte (Dialoge, Gegenstände, Gegner, Zauber, Quests) liegen in **JSON-Dateien**, nicht im Code
- Karten werden mit **Tiled** (kostenloser Karten-Editor) erstellt und als JSON exportiert
- Veröffentlichung über **GitHub Pages** (GitHub Actions bei jedem Push auf `main`)

## 2. Kamera und Darstellung
- Perspektivische Kamera, fester Blickwinkel schräg von oben (ca. 50°), folgt der Figur weich
- Keine Kamera-Drehung (vereinfacht die Sprites)
- Stimmung: Farbverlauf-Himmel, Nebel in der Ferne, weiches Licht, Partikel (Kirschblüten, Glühwürmchen, Blätter)
- Später optional: Tiefenunschärfe am oberen/unteren Rand (Tilt-Shift), Bloom für Laternen und Magie
- **Nebel des Vergessens:** Gebiete im Nebel sind entsättigt (grau). Nach Befreiung des Liedsteins kehrt die Farbe in einer Welle zurück (Shader-Effekt).

## 3. Steuerung
| Aktion | Eingabe |
|---|---|
| Laufen | WASD |
| Angriff (in Blickrichtung der Figur, wie Secret of Mana) | Linksklick |
| Ausgewählten Zauber wirken (in Blickrichtung der Figur) | Rechtsklick |
| Ausweichrolle | Leertaste |
| Reden / Aufheben / Öffnen | E |
| Ringmenü | R (nicht Tab: Chrome nutzt Tab selbst) |
| Schnelltasten | 1–4 |
| Pause / Hauptmenü | Esc |

Im Ringmenü: Mausrad oder A/D zum Drehen, W/S zum Wechseln des Rings, Linksklick oder E zum Bestätigen.

## 4. Spielfiguren
| | Ana (Heiler-Lehrling) | Simon (Schmiede-Lehrling) |
|---|---|---|
| Leben (Start) | 80 | 100 |
| Mana (Start) | 30 | 15 |
| Angriff | 0,9× | 1,1× |
| Zauberstärke | 1,2× | 0,8× |

- Erfahrungspunkte durch besiegte Gegner, Stufe 1 bis ca. 8 im ganzen Spiel
- Pro Stufe: +10 Leben, +4 Mana, +1 Angriff, volle Heilung
- Laufen: 4 Einheiten/s; Animation in 4 Richtungen

## 5. Kampf (wie Secret of Mana)
- **Ladebalken** unter der Figur: nach jedem Schlag leer, füllt sich in 1,2 Sekunden auf 100 %
- Schaden = Waffenschaden × Angriff × Ladestand (bei 30 % Ladung also nur 30 % Schaden)
- Treffer bei 100 % stösst Gegner leicht zurück
- **Ausweichrolle:** 0,3 s unverwundbar, danach 0,8 s Abklingzeit
- Nach einem Treffer ist die Figur 0,6 s unverwundbar (blinkt)
- Schadenszahlen steigen über dem Ziel auf (weiss = normal, gelb = voller Treffer, grün = Heilung)
- Gegner-KI einfach: herumstreifen → Spieler entdecken → angreifen → kurz zurückweichen
- Besiegte Gegner lassen manchmal Silberlinge, Elixiere oder Mana-Tropfen fallen

### Gegner
| Gegner | Gebiet | Verhalten |
|---|---|---|
| Schemen | Prolog | langsam, läuft direkt auf die Figur zu |
| Pilzling | Akt 1 | hüpft, springt plötzlich vor |
| Nebelfalter | Akt 1 | fliegt im Zickzack, nur mit Licht sichtbar zu machen |
| Moorkriecher | Akt 2 | taucht im Wasser unter und wieder auf |
| Irrlicht | Akt 2 | lockt in die Irre, flieht, schiesst kleine Kugeln |
| Nebelwesen | Akt 3 | fliegend, nur im Drachenflug |

### Bosse
- **Moosgolem** (Akt 1): Schläge auf den Boden mit Schockwelle (ausweichen), Schwachpunkt leuchtet nach jedem Schlag kurz auf. Ab halbem Leben ruft er Pilzlinge.
- **Graufang** (Akt 2): springt schnell an, verschwindet im Nebel und taucht hinter der Figur auf. Mit Licht wird er sichtbar.
- **Morvain** (Akt 3): Phase 1 Schwertkampf; Phase 2 Nebelangriffe aus der Krone; Phase 3 kein Schaden möglich, bis die Figur an den drei Liedsäulen den Weltgesang spielt (Zwischensequenz, Krone zerbricht).

## 6. Magie
| Zauber | Erhalten | Mana | Wirkung |
|---|---|---|---|
| Licht | Akt 1, erster Liedstein | 4 | Lichtkugel: vertreibt Nebel, macht Geheimnisse und unsichtbare Gegner sichtbar, schadet Schemen |
| Heilung | Akt 1, Waldhüter | 6 | heilt 40 % Leben |
| Windstoss | Akt 2, von Fipp | 5 | stösst Gegner weg, dreht Windräder (Rätsel) |
| Drachenfeuer | Akt 3, mit Aurin | – | nur im Drachenflug, Feuerstrahl |

- Mana füllt sich nicht von selbst auf: durch Mana-Tropfen, Liedsteine und Stufenaufstieg

## 7. Gegenstände
| Gegenstand | Wirkung | Herkunft |
|---|---|---|
| Heilelixier | +50 Leben | NPCs, Truhen, Händlerin (20 Silberlinge) |
| Grosses Elixier | volle Heilung | selten, versteckt |
| Mana-Tropfen | +15 Mana | Truhen, Händlerin (30 Silberlinge) |
| Kirschblütenblatt | belebt einmal automatisch wieder | versteckt (Easter Egg) |
| Schlüssel | öffnet Türen und Truhen | Dungeons |
| Liedfragment | Sammelobjekt, Lore-Text | versteckt |
| Drachenstatue (5) | alle 5 → goldene Aurin | versteckt |

### Waffen
| Waffe | Schaden | Herkunft |
|---|---|---|
| Odrans Klinge | 5 | Prolog |
| Silberklinge | 9 | Händlerin im Nebelmoor (150 Silberlinge) oder versteckte Truhe |
| Reiterklinge | 14 | Reiterturm, nach Graufang |

Maximal 9 Stück pro Gegenstand. Währung: Silberlinge.

## 8. Ringmenü und Anzeige (HUD)
- **Ringmenü** (R): Spiel pausiert, drei Ringe um die Figur: Gegenstände, Zauber, Waffen. Symbole drehen sich, Name und Beschreibung erscheinen unten.
- **Schnelltasten 1–4:** frei belegbar mit Gegenständen oder Zaubern (im Ringmenü zuweisen)
- **HUD:** oben links Leben- und Manabalken, Stufe; unten Schnelltasten; Ladebalken direkt unter der Figur; oben rechts Silberlinge
- Stil: Pixel-Schrift und UI aus dem Asset-Pack

## 9. NPCs und Dialoge
- Dialogfenster unten mit Name, Porträt (wenn vorhanden) und Text, der Buchstabe für Buchstabe erscheint (Klick oder E überspringt)
- Antwortmöglichkeiten möglich (2–3 Optionen)
- Dialoge können: Gegenstände oder Zauber geben, Story-Flags setzen, Quests starten, Händler-Fenster öffnen
- Dialoge reagieren auf Flags, Figur (Ana/Simon) und Fortschritt
- NPCs bewegen sich optional auf kurzen Wegen hin und her

Dialog-Format (Beispiel `data/dialogs/odran.json`):
```json
{
  "id": "odran_fest",
  "speaker": "Meister Odran",
  "condition": { "flag": "prolog_started" },
  "lines": [
    { "text": "Ah, da bist du ja! Das Laternenfest beginnt bald." },
    { "text": "Ana, könntest du mir einen Gefallen tun?", "only": "ana" },
    { "text": "Simon, könntest du mir einen Gefallen tun?", "only": "simon" },
    { "text": "In der alten Brunnenruine summt etwas…",
      "choices": [
        { "text": "Ich sehe nach.", "setFlag": "quest_ruine" },
        { "text": "Später.", "next": "odran_spaeter" }
      ] }
  ]
}
```

## 10. Welt und Gebiete
- Gebiete: Brunnwald, Brunnenruine, Flüsterwald, Waldschrein (Liedstein 1), Nebelmoor, Reiterturm (Liedstein 2), Drachenflug, Stille Zitadelle
- Übergänge an Gebietsrändern oder Türen, mit kurzer Überblendung
- Tiled-Ebenen: `ground` (Kacheln), `height` (Höhenstufe als Kachel-Eigenschaft), `objects` (Bäume, Häuser, Truhen), `entities` (NPCs, Gegner, Übergänge, Auslöser)
- Geheimnisse: unsichtbare Wege (mit Licht sichtbar), Wände, die man mit Windstoss öffnet, Höhle hinter dem Wasserfall

## 11. Story-Fortschritt und Quests
- Zentrales Objekt `flags` (z. B. `liedstein1_befreit`, `graue_dame_angenommen`)
- Questlog im Pausenmenü: aktuelle Aufgabe in einem Satz
- Zwischensequenzen als einfache Skripte in JSON (Kamera bewegen, Figur laufen lassen, Dialog, Musik wechseln)

## 12. Drachenflug (Akt 3)
- Aurin fliegt automatisch vorwärts durch eine Schlucht
- WASD: ausweichen (hoch, runter, links, rechts); Maus zielen; Linksklick: Drachenfeuer
- Nebelwesen und Felsen; 3 Treffer erlaubt, danach Neustart am letzten Abschnitt
- Dauer ca. 3 Minuten, endet bei der Zitadelle
- Umsetzung: Seitenansicht (Aurin fliegt nach rechts), weil das Asset-Paket keinen Drachen von hinten hat. Linke Maustaste gedrückt halten = Dauerfeuer
- Epilog: freier, ruhiger Flug über die farbige Welt, Abspann

## 13. Musik und Ton
- Hintergrundmusik pro Gebiet, weiche Überblendung beim Wechsel
- **Musik wächst mit:** Wenn Stems (Einzelspuren) vorhanden sind, kommt pro Liedstein eine Spur dazu. Sonst Wechsel zwischen einer «grauen» und einer «farbigen» Version.
- Soundeffekte: Schlag, Treffer, Ausweichen, Zauber, Truhe, Stufenaufstieg, Dialog-Tippen
- Lautstärke für Musik und Effekte getrennt einstellbar, Ton erst nach erstem Klick (Browser-Regel)

## 14. Speichern und Schwierigkeit
- Automatisches Speichern an Liedsteinen, Gebietswechseln und nach Bossen (localStorage)
- **Sanfte Niederlage:** Bei 0 Leben Neustart am letzten Speicherpunkt mit vollem Leben, nichts geht verloren
- Hauptmenü: Neues Spiel (Figurenwahl), Fortsetzen, Optionen

## 15. Ordnerstruktur
```
/src
  main.js           Einstieg, Spielschleife
  core/             Renderer, Kamera, Eingabe, Audio, Speichern
  world/            Kartenladen (Tiled), Kacheln, Nebel-Shader, Partikel
  entities/         Spieler, Gegner, NPCs, Bosse
  systems/          Kampf, Magie, Inventar, Dialog, Quests, Flags
  ui/               HUD, Ringmenü, Dialogfenster, Menüs
/data               JSON: items, spells, enemies, dialogs/, quests, cutscenes/
/maps               Tiled-Karten (JSON)
/assets             Grafiken, Musik, Sounds
/docs               story.md, design.md, secrets.md (Easter Eggs)
```

## 16. Fahrplan (je ein Schritt = eine Claude-Code-Sitzung)
1. Projekt aufsetzen: Vite, Three.js, Ordner, Asset-Pack entpacken, GitHub Pages; einfache 3D-Testszene
2. Kamera und Testgelände aus Blöcken mit Höhenstufen
3. Spielfigur: Sprite, WASD, Animation, Kollision
4. Titelbildschirm und Figurenwahl Ana/Simon
5. Kampf: Ladebalken, Angriff, Ausweichen, Gegner Schemen
6. Dialogsystem und NPCs
7. Inventar, Gegenstände, Händler
8. Magie
9. HUD und Ringmenü
10. Speichern und Laden
11. Tiled-Karten laden, Gebietswechsel
12. Flags, Quests, Zwischensequenzen
13. Musik und Sound
14. Inhalte Prolog und Akt 1 (inkl. Moosgolem)
15. Easter-Egg-System und Nebel-Farbeffekt
16. Inhalte Akt 2 (inkl. Graufang, Aurin schlüpft)
17. Drachenflug
18. Inhalte Akt 3, Endkampf, Epilog
19. Feinschliff und Balancing
