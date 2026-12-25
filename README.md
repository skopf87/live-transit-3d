# Nahverkehr live in 3D

Eine 3D-Karte mit Straßenbahnen, Bussen, S-Bahnen, Zügen und Fähren in 40 deutschen Städten, gespeist aus offenen Fahrplan- und Echtzeitdaten. Aufgenommen sind Städte, in denen die offenen Daten zum größten Teil live sind (Stand Dezember 2026).

**Ansehen:** https://skopf87.github.io/live-transit-3d/

Die Idee stammt von [OVNL](https://ovnl.matttimmermans.com/) von Matt Timmermans für die Niederlande. Code, Modelle und Gestaltung hier sind eigenständig.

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
