# Streckendichte: Daten und Grenzen

**Ein Fahrplantag:** Dienstag, 12. Januar 2027, Ortszeit Europe/Berlin. Die 4-Stunden-Fenster und der Tageswert sind verschieden lange Mittelwerte aus demselben Sollfahrplan. Ein Wechsel des Fensters oder Zugtyps löst keine Live-Abfrage aus.

- Nahverkehr inklusive S-Bahn: [GTFS.de / DELFI e. V.](https://gtfs.de/de/feeds/de_rv_shapes/), Archiv https://download.gtfs.de/germany/rv_free/latest-shapes.zip
- Fernverkehr: [GTFS.de / DELFI e. V.](https://gtfs.de/de/feeds/de_fv_shapes/), Archiv https://download.gtfs.de/germany/fv_free/latest-shapes.zip
- Beide Archive: Feed-Version `latest-free-20261226`. SHA-256 und Abdeckungsprüfung: [streckendichte.audit.json](streckendichte.audit.json). Die Download-URLs liefern einen rollierenden Stand, keinen unveränderlichen Snapshot.
- Zugfahrpläne: GTFS.de / DELFI e. V., [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Bearbeitung: gefiltert, zeitlich interpoliert und aggregiert.
- Geometrie: [© OpenStreetMap-Mitwirkende](https://www.openstreetmap.org/copyright) über GTFS.de, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Die abgeleitete Geodatenbank `streckendichte.json` liegt vollständig bei und steht ebenfalls unter ODbL 1.0. Der Anwendungscode bleibt unter der bestehenden MIT-Lizenz.

Gezählt werden geplante Passagen auf gemeinsamen, richtungsunabhängigen Liniensegmenten. Ankunfts- und Abfahrtszeiten bestimmen per Längeninterpolation das Zeitfenster; es handelt sich nicht um tatsächliche Überfahrzeiten. Ausnahmen im Kalender und Fahrten nach Mitternacht aus dem Vortag sind berücksichtigt. Identische Segmente werden nach Rundung auf 5 Koordinaten-Nachkommastellen in beiden Richtungen zusammengeführt. Parallel gezeichnete Gleise und abweichend unterteilte Geometrien können getrennt bleiben. „Abschnitt“ meint hier die Kartengeometrie, nicht eine amtliche Streckennummer. Die Karte fragt beim Antippen mehrerer eng benachbarter Linien den jeweils stärksten Treffer ab und addiert sie nicht.

Für 44.978 von 45.604 Kandidaten mit relevanter Servicezeit wurde mindestens eine Passage kartiert. Davon haben 720 Fahrten mindestens einen ausgelassenen Geometrieabschnitt über 7 km; das blendet auch einzelne legitime besonders lange gerade Segmente aus und ist **kein Beleg für falsche Fahrtdaten**. Es werden keine Ersatz-Geraden erzeugt. Die regionale Begrenzung ist ein Rechteck rund um Deutschland; bei grenzüberschreitenden Verkehren können angrenzende Linienabschnitte sichtbar sein. Güterverkehr fehlt. Ein leerer Abschnitt kann fehlende Geometrie, fehlende Fahrplandaten oder keine passenden Fahrten bedeuten.

Feed-Überlappung: geprüft wurde auf unzweideutige identische geordnete Haltestellenfolgen mit Ankunfts-/Abfahrtsminute über beide Feeds. In diesem Snapshot gab es unter dieser Regel keine Treffer. Abweichende oder teilweise identische Folgen sind dadurch nicht zuverlässig deduplizierbar.

## Bauen und prüfen

```sh
python -m pip install numpy
python scripts/streckendichte.py 2027-01-12 rv.zip fv.zip data/streckendichte.json
python tests/test_streckendichte.py
npm ci
npm run build
python -m http.server 8000
```

Die Periodenwerte in jeder Datenzeile sind nach einer Google-Polyline (5 Stellen) codiert. Danach folgen sechs Nahverkehrswerte und sechs Fernverkehrswerte in Vierstundenfenstern. Die HTML-Datei enthält dieselben Daten. Für den Browsertest: `tests/density-browser.cjs` (Playwright, Chromium, Pfad zur MapLibre-JS gemäß `tests/national-browser.cjs`).

## Zugpunkte in der Deutschlandübersicht

Die Punkte sind aus denselben beiden unverändert gepinnten Archiven berechnet.
Pro voller Stunde wird je aktiver Fahrt eine Position rekonstruiert: zwischen
Haltestellen linear entlang der Streckengeometrie, während eines Halts an
dessen Distanzposition. Die Ansichten sind 24 Momentaufnahmen, keine laufende
Animation und keine Live-Zählung. Um 08:00 Uhr sind 2.400 Fahrten darstellbar,
um 03:00 Uhr 68. Punkte ohne brauchbare Geometrie werden nicht erfunden.
Die bundesweite Darstellung fragt beim Zoomen und Umschalten keine Live-Daten
ab. Optional werden nahe Punkte bei Zoomstufen bis 7 gebündelt. Die Zahl in der
Gruppe zählt die Punkte, nicht die Züge eines ganzen Streckenabschnitts.
Die Dateien unterliegen den oben genannten Datenlizenzen.

```sh
python scripts/zugpunkte.py rv.zip fv.zip data/streckendichte.audit.json data/zugpunkte.json
npm run build
```

`zugpunkte.json` enthält je voller Stunde zwei Base64-Strings (Nah, Fern) mit
Little-Endian-Uint16-Paaren für Längen- und Breitengrad relativ zu 5,85° E und
47,2° N; Skalierung 5.000 pro Grad. Dazu gehören die Feed-Prüfsummen und
Fahrtanzahlen. Der Browser prüft beide Darstellungen, das Bündeln und die
Rückkehr zur Live-Karte unter `tests/zugpunkte-browser.cjs`.

### Deutschland-Live-Pilot

- Echtzeit und Verspätungen: [GTFS.de GTFS-RT](https://gtfs.de/de/realtime/), veröffentlicht unter [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Die Karte verwendet datierte und exakt passenden Fahrten zugeordnete TripUpdates; der Anbieter garantiert keine Vollständigkeit.
- Sollfahrplan: aktuelle regionale und Fernverkehrs-Feeds von GTFS.de auf Basis DELFI e. V. ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)); Streckenformen daraus basieren auf [© OpenStreetMap-Mitwirkende](https://www.openstreetmap.org/copyright) und sind [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- Bearbeitung: abgeleitete gerundete Zeitstichprobe entlang zugeordneter Shapes. Die **offene Datennutzung und Quellenangaben bleiben erhalten**; der Rohfeed und der Realtime-Snapshot werden nicht in Git gespeichert. Ein mitgelieferter privater Archivstand nennt die Quelle auch in der Kartenattribuierung. Die Original- und abgeleiteten Daten sind nicht urheberrechtlich Teil der MIT-Softwarelizenz.
