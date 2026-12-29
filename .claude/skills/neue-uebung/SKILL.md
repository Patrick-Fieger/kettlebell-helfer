---
name: neue-uebung
description: Ergänzt den Kettlebell-Helfer um eine neue animierte Übung. Nutzen, wenn jemand /neue-uebung mit einem Übungsnamen aufruft oder um eine neue Kettlebell-Übung für die App bittet, zum Beispiel "/neue-uebung Bottoms-up Press".
---

# Neue Übung ergänzen

Gewünschte Übung: $ARGUMENTS

Fehlt der Name, frag danach. Sprich Deutsch. Arbeite die fünf Schritte der Reihe nach ab.

Feste Regeln: Es gibt genau **eine** Kettlebell (12 kg), nie zwei. Einziges weiteres Hilfsmittel ist ein Stuhl oder eine Bank (Kennzeichen B). Bestehende Übungen, Bausteine und die Engine bleiben unverändert, denn die Tests vergleichen sie mit `referenz/`. Ändere auch `referenz/` nicht.

## 1. Prüfen, ob die Übung passt

Fehlt `node_modules`, zuerst `npm ci`. Dann die vorhandenen Übungen lesen:

```bash
grep -nE "ex\(" src/uebungen/daten.ts | cut -c1-200
```

- Gibt es sie schon, auch unter anderem Namen, oder eine sehr ähnliche (gleiche Bewegung, gleicher Griff)?
- Geht sie mit einer einzigen Kettlebell, höchstens mit Stuhl oder Bank?

Wenn es sie schon gibt oder sie nicht geht: **nichts anlegen**, den Grund nennen, eine konkrete Variante vorschlagen und auf Antwort warten. Ist sie nur verwandt (gleiche Familie, aber anderer Griff oder Ablauf), weitermachen und die Verwandtschaft am Ende erwähnen.

## 2. Datensatz anlegen

In `src/uebungen/daten.ts` am Ende des passenden Slot-Abschnitts einen Aufruf einfügen:

```ts
ex('id','Name','slot','bereich','familie','Muskeln','flags','Technikhinweis',dauer,{ ...Bewegung })
```

| Feld | Inhalt |
|---|---|
| `id` | kleinbuchstaben-mit-bindestrich, eindeutig. Danach nie ändern, Geräte speichern sie |
| `name` | Anzeigename, eindeutig, möglichst unter 45 Zeichen |
| `slot` | `huefte` `knie` `druecken` `ziehen` `arme` `core` |
| `bereich` | Zeichen aus `U` `L` `F`. Der Slot muss im Muster des Bereichs vorkommen: U = druecken, ziehen, core, arme; L = knie, huefte, core; F = alle |
| `familie` | Ähnliche Übungen teilen sich eine Familie, pro Runde kommt höchstens eine dran. Bestehende bevorzugen |
| `muskel` | ein bis drei Muskelgruppen, zuerst die wichtigste. Die erste Angabe zählt als Hauptmuskel für die ausgewogene Auswahl und muss in `src/plan/muskeln.ts` stehen |
| `flags` | `E` einseitig (Seitenwechsel zur Hälfte), `G` griffintensiv, `T` technisch anspruchsvoll, `B` Stuhl oder Bank (braucht `bench`), `P` Platz zum Gehen (braucht `scroll`) |
| `hint` | ein Technikhinweis, höchstens 40 Zeichen |
| `dur` | Sekunden je sauberer Wiederholung, meist 2,4 bis 4 |

Felder der Bewegung, alle freiwillig außer `keys` oder `fn`:

| Feld | Inhalt |
|---|---|
| `grip` | ohne Angabe: rechte Hand. `both` beide Hände, `hip` Kugel auf der Hüfte, `free` Kugel steht frei bei bX bY bZ, `none` ohne Kettlebell |
| `bar:'x'` | Griffbügel zeigt nach vorn (Neutralgriff, Tragen am Arm). Sonst quer |
| `gap` | halber Handabstand bei `both`, Standard 3 |
| `support:'knee'` | linke Hand stützt sich auf den linken Oberschenkel |
| `cam:[drehung,neigung]` | Standard `[-28,9]`. Drücken `[-45,9]`, Kugel neben dem Kopf `[-66,9]`, am Boden `[-24,14]`, von vorn etwa `[-74,12]` |
| `bench:[x0,x1,höhe,z0,z1]` | Stuhl oder Bank |
| `scroll` | Boden läuft, cm je Wiederholung, nur beim Gehen |
| `base` | Kanäle, die in allen Posen gelten |
| `keys` | Keyframes `{t, ...Pose}`, `t` von 0 bis unter 1, steigend, der erste bei 0. Die Bewegung ist eine Schleife |
| `fn` | statt `keys`: Funktion von `t`, für Gehen und Kreisen |

Einseitige Übungen immer für die **rechte** Hand schreiben, die App spiegelt sie.

## 3. Keyframes schreiben

Zwei Posen mit `two(A,B)` reichen meist. Zwischenposen nur bei Schwung, Richtungswechsel oder wenn die Hand sonst durch Kopf oder Rumpf ginge.

Bausteine aus `src/figur/posen.ts` (Import in `daten.ts` ergänzen, falls nötig):

| Baustein | Bedeutung |
|---|---|
| `UP` `SQ` `HINGE` `FLOOR` `ROWH` `DIP` | stehen, tiefe Hocke, Hüfte zurück, Griff vom Boden, Ruderhaltung, kurz eintauchen |
| `LIE` `KNEES` | Rückenlage, Füße aufgestellt |
| `WIDE` | breiter Stand, gehört nach `base` |
| `RACK` `OVER` `SUIT` `gob(neigung)` | Kettlebell im Rack, über Kopf, am hängenden Arm, Goblet |
| `FREE` | freier linker Arm hält Balance |
| `fold(oberarm,unterarm)` | Arm aus zwei Winkeln (0 unten, 90 vorn, 180 oben), liefert `ra` und `rr` |
| `two(A,B,{a,b,c})` | A halten bis a, zu B bis b, B halten bis c, zurück |
| `ball('R'/'L',x,winkel,z)` | Fuß auf dem Ballen |
| `plank(schulterhöhe,z)` | Liegestützposition, Hände mit `rw:1` und `lw:1` am Boden festsetzen |
| `BACK` `FWD` | Beinarbeit der Ausfallschritte, mit `HOLD` kombinierbar |
| `swing(oben)` `SWB` `SWT` `ONEB` | Schwung beidhändig, unten, oben, unten einarmig |
| `walk(t,GO)` `walk(t,LUNGEGO)` | Gehen, gehender Ausfallschritt (in `fn`) |

Such zuerst die ähnlichste vorhandene Übung und geh von ihren Zahlen aus.

### Kanäle einer Pose

Einheiten cm und Grad. x = Blickrichtung, y = oben, z = rechte Körperseite, Boden y = 0. Nicht genannte Kanäle haben den Standardwert aus `DEF` in `src/figur/engine.ts` (aufrechter Stand). Knie und Ellenbogen werden berechnet, nie gesetzt.

| Kanal | Bedeutung |
|---|---|
| `x y z` | Hüfte. Stehen y = 92, Hocke 44, liegen 11 |
| `yaw` | Drehung des ganzen Körpers |
| `tr` | Rumpfneigung: 0 aufrecht, 90 waagerecht nach vorn, -90 Rückenlage |
| `sl` `tw` `hd` | Neigung nach rechts, Schulterdrehung, Kopf nicken (negativ = Blick hoch, bei Hüftübungen etwa -20) |
| `Rx Ry Rz` | rechtes Sprunggelenk, flacher Fuß y = 8, normaler Stand z = 11 (links `Lx Ly Lz`, z = -11) |
| `Rp Rt` | Fuß auf Zehen, Zehen nach außen (links `Lp Lt`) |
| `ra rr rz` | rechte Hand ab Schulter: Winkel (0 unten, 90 vorn, 180 oben), Abstand (gestreckt 54), seitlich (links `la lr lz`) |
| `re` | Ellenbogen nach außen (links `le`) |
| `rw` mit `rX rY rZ` | bei 1 liegt die Hand an einem festen Punkt im Raum (links `lw lX lY lZ`) |
| `ka kl` | Richtung vom Griff zur Kugel: `ka` 0 hängt nach unten, 90 nach vorn, 180 nach oben; `kl` kippt nach rechts |
| `sw` | 0 rechte Hand hält, 1 linke Hand hält |
| `bX bY bZ` | freie Kugel bei `grip:'free'`, Griffhöhe am Boden 27,5 |

Steht die Kettlebell am Boden, ist die Griffhöhe 27,5. Winkel laufen stetig: von 180 auf 330 dreht die Kugel über oben, von 180 auf -30 andersherum.

## 4. Bild rendern und korrigieren

```bash
node scripts/filmstreifen.mjs <id>
```

Das Bild `bilder/<id>.png` mit dem Read-Werkzeug **wirklich ansehen** (bei einseitigen Übungen auch mit `--links`). Zum Prüfen von Überdeckungen eine zweite Ansicht mit `--cam=-80,9` rendern. Danach das Bild ohne `--cam` neu erzeugen. Korrigieren und neu rendern, bis alles stimmt:

- Übung ist ohne Namen eindeutig erkennbar, der Umkehrpunkt ist deutlich.
- Kettlebell liegt in der Hand, genau eine, und geht nicht durch Kopf, Rumpf oder Beine.
- Nichts steckt im Boden, Standfüße bleiben stehen.
- Knie beugen nach vorn, Ellenbogen natürlich, nichts knickt um.
- Rücken bei Hüftübungen gerade, Blick nicht im Nacken.
- Gemeldeter `miss` unter 0,1. Die Übung ist nicht mit einer vorhandenen zu verwechseln.

## 5. Testen, zeigen, fragen

Unabhängige Prüfungen zusammen starten:

```bash
npm run build && (npm test & npm run e2e & wait)
```

Schlägt etwas fehl, die neue Übung korrigieren, nie den Test lockern. Danach:

1. Bild zeigen (mit SendUserFile, wenn vorhanden, sonst den Pfad nennen).
2. In wenigen Zeilen nennen: Slot, Bereich, Familie, Kennzeichen, Hinweis, was sie von ähnlichen Übungen unterscheidet und das Testergebnis.
3. Fragen: „Soll die Übung so bleiben?“

**Vor dem Ja weder committen noch pushen**, denn jeder Push auf `main` geht sofort online. Bei Ja: committen, auf `main` pushen und sagen, dass sie nach dem nächsten Laden der App da ist. Bei Änderungswünschen zurück zu Schritt 3. Bei Nein den Datensatz wieder entfernen.
