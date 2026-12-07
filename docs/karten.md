# Karten bauen mit Tiled

Alle Gebiete liegen als Tiled-Karten in `maps/` (Dateiname = Karten-ID, z. B. `test-wald.json`).
Tiled gibt es gratis unter https://www.mapeditor.org.

## Neue Karte
1. Am einfachsten eine bestehende Karte kopieren (z. B. `maps/test-wald.json`) und in Tiled öffnen.
2. Kartengrösse unter «Karte → Kartengrösse ändern». Kacheln sind 16×16 Pixel, «Unendlich» muss aus sein.
3. Speichern als JSON (`.json`) im Ordner `maps/`, Ebenenformat **CSV**.
4. Unter «Karte → Karteneigenschaften» die Eigenschaft `name` setzen: So heisst das Gebiet im Spiel.
5. Ebenfalls dort die Eigenschaft `music` setzen: ein Musikstück aus `data/audio.json` (z. B. `testwald`).

## Ebenen
| Ebene | Art | Inhalt |
|---|---|---|
| `ground` | Kachelebene | Boden: Gras (grün), Weg (beige), Wasser (blau) |
| `height` | Kachelebene | Höhenstufe 0–9 (graue Kacheln mit Ziffer). Man kann höchstens 1 Stufe hinauf oder hinunter gehen. |
| `objects` | Objektebene | Truhen, Liedsteine |
| `entities` | Objektebene | Startpunkt, Ankunftspunkte, Gegner, Figuren, Ausgänge, Auslöser |

Beide Kachelebenen benutzen den Kachelsatz `maps/tilesets/gelaende.json`.

## Objekte
Jedes Objekt bekommt eine **Klasse** (in älteren Tiled-Versionen «Typ») und einen **Namen**:

| Klasse | Form | Name | Weitere Eigenschaften |
|---|---|---|---|
| `start` | Punkt | beliebig | – (hier beginnt ein neues Spiel) |
| `spawn` | Punkt | Name des Ankunftspunkts, z. B. `west` | – |
| `enemy` | Punkt | Gegnerart aus `data/enemies.json`, z. B. `schemen` | – |
| `npc` | Punkt | Figur aus `data/npcs.json`, z. B. `mira` | `path`: Laufweg, z. B. `19,13 24,13 24,14` |
| `chest` | Punkt | Truhe aus `data/chests.json` | – |
| `songstone` | Punkt | beliebige ID | – |
| `exit` | Rechteck | beliebig | `to`: Ziel-Karte (z. B. `test-terrain`), `spawn`: Ankunftspunkt dort |
| `trigger` | Rechteck | beliebig | `cutscene`: Zwischensequenz aus `data/cutscenes`, `setFlag`: Flag setzen, `flag` / `notFlag`: nur wenn dieses Flag (nicht) gesetzt ist |

Tipp: Den Ankunftspunkt nicht in ein Ausgangs-Rechteck legen, sondern ein, zwei Felder daneben.

Tipp: Ein Auslöser, der nur einmal etwas tun soll, bekommt `notFlag` mit dem Flag, das er (oder seine Zwischensequenz) setzt.
