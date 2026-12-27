# Nahverkehr live in 3D

Die Deutschlandansicht lässt sich frei bis in kleinere Orte hinein erkunden. Zoome heran und wähle **Fahrzeuge hier laden**. Geladen wird nur der lokale Ausschnitt, nicht der gesamte Verkehr auf einmal. Stadt-Schnelleinstiege bleiben erhalten; Fahrzeugzahlen trennen Echtzeitmeldungen von reinem Fahrplan. Die Abdeckung hängt von den offenen Daten ab. Auch mit Echtzeitmeldung bleiben Positionen geschätzt, nicht GPS-gemessen.

**Ansehen:** https://skopf87.github.io/live-transit-3d/

Die Idee stammt von [OVNL](https://ovnl.matttimmermans.com/) von Matt Timmermans für die Niederlande. Code, Modelle und Gestaltung hier sind eigenständig.

## Start und Mitfahrt

Beim ersten Öffnen startet Berlin hinter einer gerade verfügbaren Bahn. Ein gespeicherter Stadtstart oder ein Stadt-Link (z. B. `#leipzig`) hat Vorrang. Die Deutschlandübersicht startet weiterhin ohne Live-Abruf. Wenn keine Bahn verfügbar ist oder du schon selbst bedienst, bleibt die Karte frei. **Ansicht → Nur Karte** schaltet die automatische Mitfahrt beim Öffnen ab.

**Nächste Bahn** wechselt zu einer anderen Fahrt im geladenen Ausschnitt. **Fahrtspur** zeigt dort den berechneten Weg des ausgewählten Fahrzeugs über bis zu rund 90 Sekunden, keine GPS-Aufzeichnung. Die Lichttaste im Fahrtfenster wechselt zwischen Auto, Tag und Nacht, ohne die Mitfahrt abzubrechen. Diese Bedienelemente sind von [OVNL](https://ovnl.matttimmermans.com/) inspiriert.

## Was geht

- Mitfahren hinterher, in Fahrersicht oder von oben
- Abfahrten mit Verspätung, Suche nach Haltestelle und Linie
- Schilder nach Linie, Verkehrsmittel oder Verspätung färben
- Meldungen des Verkehrsverbunds Oberelbe (nur Dresden) und der Autobahn GmbH
- Amtliche 3D-Häuser mit Dachformen, Fenstern und Schatten im Nahbereich
- Dächer über Gleisen öffnen sich beim Heranzoomen, damit Züge im Bahnhof sichtbar sind
- Züge fahren an 16 Hauptbahnhöfen über die Weichen auf ihr echtes Gleis
- Licht nach echtem Sonnenstand oder per Regler

## Wie genau ist das?

Die genutzten Daten enthalten Verspätungen, aber keine GPS-Positionen. Der Ort wird zwischen zwei Halten berechnet, die Zeiten sind auf ganze Minuten gerundet. Tempo, Haltezeit, Fahrzeugtyp und Länge sind geschätzt. Tunnel werden an der Oberfläche gezeigt.

Abstand: Weil die Zeiten gerundet sind, lägen Fahrzeuge oft übereinander. Im Nahbereich wartet das hintere deshalb hinter dem vorderen (`src/1c-abstand.js`) und holt danach auf. Dauert es zu lange, fährt es seitlich vorbei.

Gleise: Wo Transitous kein Gleis kennt, kommt es an den Bahnhöfen aus `BAHNHOF` (`src/1b-gleise.js`) von der Abfahrtstafel DBF. Ohne Angabe steht ein Zug auf einem freien, also geratenen Gleis; die Karte nennt dann keine Gleisnummer.

## Neue Stadt eintragen

Ein Eintrag in `REGIONEN` in `src/1-daten.js` genügt:

```js
bremen: stadt('Bremen', 8.807, 53.078, ['A1','A27']),
```

Angaben: Name, Länge, Breite, Autobahnen für Staumeldungen, optional Fahrzeugfarben. In Bremen, Braunschweig, Cottbus und Duisburg fehlten Ende 2026 für viele oder alle Straßenbahnen Echtzeitdaten, deshalb sind sie nicht dabei. Wie viel davon live ist, hängt von den Echtzeitdaten der jeweiligen Stadt ab.

## Bauen

```sh
npm install
npm run build
```

Das setzt `src/` zu `index.html` zusammen. Die Seite braucht keinen Server.

## Datenquellen

| Was | Quelle |
| --- | --- |
| Fahrplan und Echtzeit | [Transitous](https://transitous.org/sources/), Daten von DELFI e. V. und FlixBus |
| Karte und Gebäude | [OpenFreeMap](https://openfreemap.org), [OpenMapTiles](https://www.openmaptiles.org/), [© OpenStreetMap-Mitwirkende](https://www.openstreetmap.org/copyright) |
| Häuser mit Dachform | [basemap.de 3D](https://basemap.de/produkte-und-dienste/3d), © GeoBasis-DE / [BKG](https://www.bkg.bund.de) (2026) [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), Farben und Fenster ergänzt |
| Gleise an großen Bahnhöfen | [DBF](https://dbf.finalrewind.org) mit Daten der Deutschen Bahn, Gleislage aus OpenStreetMap |
| Meldungen Dresden | [Verkehrsverbund Oberelbe](https://www.vvo-online.de) |
| Autobahn | [Autobahn GmbH des Bundes](https://verkehr.autobahn.de) |

DBF wird privat betrieben. Die Karte fragt es nur nah an einem Bahnhof und höchstens alle drei Minuten ab.

Transitous wird ehrenamtlich betrieben und ist nur für freie, nicht kommerzielle Projekte gedacht. Bitte die [Nutzungsregeln](https://transitous.org/api/) beachten, wenn du eine eigene Fassung veröffentlichst, und dort eine eigene Kontaktangabe eintragen.

## Lizenz

Code: [MIT](LICENSE). Kartenbibliothek: [MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js) (BSD-3-Clause). Eingebettete Schrift: [Barlow](https://github.com/jpt/barlow) (SIL Open Font License 1.1). Für die Daten gelten die Bedingungen der jeweiligen Quellen.

## Deutschlandansicht prüfen

1. `index.html` über einen lokalen Webserver öffnen, etwa mit `python -m http.server 8000`. Kartenkacheln und Fahrten benötigen Internet sowie WebGL 2.
2. **Deutschland** auswählen, zum gewünschten Ort zoomen und **Fahrzeuge hier laden** wählen. Große Übersichten laden bewusst keine Fahrzeuge.
3. In der Statuszeile stehen Echtzeit- und Fahrplanfahrten getrennt. Auch Fahrten mit Echtzeitmeldungen haben nur eine berechnete Kartenposition. Ein leerer Ausschnitt ist kein Beleg, dass dort nichts fährt.
4. Zum nächsten Ort schwenken und erst dort neu laden. Leipzig und die anderen Stadtansichten funktionieren wie zuvor.

Der Playwright-Test in `tests/national-browser.cjs` benötigt Node.js, Playwright, Chromium (`CHROMIUM_PATH`) und die in der HTML-Datei referenzierte MapLibre-JavaScript-Datei (`MAPLIBRE_JS_PATH`). Er prüft die tatsächliche HTML-Oberfläche mit abgefangenen Verkehrsanfragen bei 360 und 1280 Pixeln. Stichproben mit der echten Transitous-Schnittstelle lieferten am 26. Dezember 2026 Fahrten für Meerane, Emden und Freudenstadt, jeweils mit und ohne Echtzeitdaten. Das ist keine Vollständigkeitsprüfung.

## Streckendichte

Über **Streckendichte** wechselst du von der Live-Karte zum Sollfahrplan für Dienstag, 12. Januar 2027. Farben und Linienbreiten zeigen geplante Zugpassagen je Stunde im ausgewählten Zeitfenster. Antippen zeigt die Anzahl für den jeweiligen Abschnitt. Nah- und Fernverkehr lassen sich filtern. Die Daten sind in der HTML-Datei enthalten; die Grundkarte benötigt eine Internetverbindung. [Quellen, Abdeckung und Reproduktion](data/QUELLEN.md).

### Zugpunkte beim Herauszoomen

Wähle **Streckendichte → Darstellung → Zugpunkte** für alle darstellbaren
Sollpositionen zur ausgewählten vollen Stunde. Lasse **Punkte bündeln** an
für eine ruhige Landesübersicht, oder deaktiviere es für einzelne Marker.
In der Live-Karte bleiben die Fahrzeuge des bereits geladenen Ausschnitts
beim Herauszoomen sichtbar, solange er in der herausgezoomten Ansicht sichtbar bleibt.

## Mitfahrt prüfen

`tests/mitfahrt-browser.cjs` verwendet dieselben Playwright-/MapLibre-Variablen wie der Deutschlandtest. Geprüft werden Berlin als erster Start, S-Bahn statt Bus, Kamera, Wechsel zur weiteren Bahn, Beleuchtung, Spur, Abbruch, gespeicherte Einstellung, verspätete Antwort nach manueller Bedienung und Sollfahrplan ohne zusätzliche Fahrzeuganfragen. Die Fahrtdaten im Browsertest sind simuliert; ein separater echter Berlin-Abruf hat am 26. Dezember 2026 Bahnsegmente geliefert.

## Fahrzeugmodelle

Im Fahrtdetail stehen belegte Flottenbeispiele oder dokumentierte Fahrzeuge einer Linie. Sie sind keine Identifikation der konkreten Fahrt; ohne belastbares Beispiel bleibt es bei der Fahrzeugart. Quellen sind jeweils am Eintrag verlinkt.

Das Mini-Modell im Fahrtdetail ist eine selbst gezeichnete, schematische
Seitenansicht, keine Rekonstruktion des live eingesetzten Fahrzeugs. Wo ein
Flotten- oder Linienbeispiel belegt ist, richtet sich auch die Illustration
danach; andernfalls zeigt sie nur die bekannte Fahrzeugkategorie.

`tests/fahrzeuggrafiken-browser.cjs` prüft das Öffnen per Tap/Klick sowie
den Wechsel der Mini-Modelle bei 320 und 1280 Pixeln. Es nutzt dieselben
Playwright-/MapLibre-Variablen wie der Deutschlandtest und simulierte Fahrtdaten.

### Deutschland Live: Zugpilot

Unter **Deutschland → Deutschland Live (Pilot)** zeigt die Karte Regionalzüge, S-Bahn und Fernzüge als farblich getrennte Gruppen/Punkte. Türkis bedeutet: Die Position nutzt eine passende Echtzeitmeldung; Grau: nur Fahrplan oder Archivstand. Tippen öffnet Linie und Haltepaar. Die Position wird entlang der GTFS-Fahrplanstrecke geschätzt. Das ist keine GPS-Meldung und keine Bestätigung des tatsächlich benutzten Gleises. Lokaler Stadtverkehr und die Streckendichte bleiben separat.

Die Karte liest nur `./rail-live-de.json`, nicht direkt den nationalen Rohfeed. Ein zentraler Job (Python 3.10+; keine zusätzlichen Bibliotheken) baut den Tagesindex einmal aus den aktuellen [regionalen](https://gtfs.de/de/feeds/de_rv_shapes/) und [Fernverkehrs-](https://gtfs.de/de/feeds/de_fv_shapes/)GTFS-Shapes und schreibt einen kompakten JSON-Snapshot atomar. Nicht gleichzeitig pollende Browser, sondern ein Job sollte alle 45–60 Sekunden den [veröffentlichten GTFS-RT-Feed](https://gtfs.de/de/realtime/) abrufen. Den Job nach Kalenderdatum täglich mit beiden konsistenten Fahrplantabellen starten; keine Server-Automation/Produktionsveröffentlichung ist in diesem Pilot eingerichtet.

```sh
python3 scripts/de_live_rail.py index --regional rv-shapes.zip --fern fv-shapes.zip --index daily.sqlite
python3 scripts/de_live_rail.py snapshot --index daily.sqlite --output rail-live-de.json
```

Der zweite Befehl kann für einen reproduzierbaren Test `--rt sample.pb` annehmen; der Index braucht dann `--date YYYY-MM-DD` passend zum Feed-Zeitstempel. Nach drei Minuten wird ein Snapshot als Archiv gekennzeichnet. Ein Archiv kann für eine einmalige private Vorschau direkt in das HTML eingebettet werden; es ist **keine Live-Datenverbindung**:

```sh
npm ci
RAIL_LIVE_DE_ARCHIVE=rail-live-de.json RAIL_LIVE_DE_OUTPUT=Deutschland-Live-Archiv.html npm run build
```

Sicherheitsnetz für Geometrie: keine Gerade zwischen Halten. Nur aufsteigende Shape-Distanzen mit höchstens 120 m Abstand je Fahrplanhalt, keine Interpolation über eine Shape-Lücke >7 km. Die ausgeblendeten Kandidaten werden separat gezählt. Realtime wird nur bei passender Fahrt-ID und Betriebstag verwendet; unbekannte oder unbrauchbare Zeitänderungen werden nicht als Echtzeit gezählt. Doppelte widersprüchliche Meldungen werden nicht geraten, ausdrücklich gestrichene Fahrten werden entfernt. Die Landesbox kann angrenzende Grenzabschnitte enthalten. Keine vollständige Deutschland-Abdeckungsquote, keine Bus-, Tram- oder U-Bahn-Daten aus dem nationalen Pilot.
