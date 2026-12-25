# Nahverkehr live in 3D

Eine 3D-Karte mit Straßenbahnen, Bussen, S-Bahnen, Zügen und Fähren in Sachsen, gespeist aus offenen Fahrplan- und Echtzeitdaten. Testversion mit Dresden, Leipzig, Chemnitz, Zwickau, Plauen und Görlitz.

**Ansehen:** https://skopf87.github.io/nahverkehr-live-3d/

Die Idee stammt von [OVNL](https://ovnl.matttimmermans.com/) von Matt Timmermans für die Niederlande. Code, Modelle und Gestaltung hier sind eigenständig.

## Was geht

- Mitfahren hinterher, in Fahrersicht oder von oben
- Abfahrten mit Verspätung, Suche nach Haltestelle und Linie
- Schilder nach Linie, Verkehrsmittel oder Verspätung färben
- Meldungen des Verkehrsverbunds Oberelbe (nur Dresden) und der Autobahn GmbH
- Licht nach echtem Sonnenstand oder per Regler

## Wie genau ist das?

Die genutzten Daten enthalten Verspätungen, aber keine GPS-Positionen. Der Ort wird zwischen zwei Halten berechnet, die Zeiten sind auf ganze Minuten gerundet. Tempo, Haltezeit, Fahrzeugtyp und Länge sind geschätzt. Tunnel werden an der Oberfläche gezeigt.

## Neue Stadt eintragen

Ein Eintrag in `REGIONEN` in `src/1-daten.js` genügt:

```js
bremen: {name:'Bremen', c:[8.807,53.076], z:13, bb:[53.02,8.65,53.16,8.95], ab:['A1','A27'], farben:{}, gelenk:/^$/},
```

`c` ist der Mittelpunkt (Länge, Breite), `bb` der Rahmen (Süd, West, Nord, Ost), `ab` die Autobahnen für Staumeldungen. Wie viel davon live ist, hängt von den Echtzeitdaten der jeweiligen Stadt ab.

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
| Meldungen Dresden | [Verkehrsverbund Oberelbe](https://www.vvo-online.de) |
| Autobahn | [Autobahn GmbH des Bundes](https://verkehr.autobahn.de) |

Transitous wird ehrenamtlich betrieben und ist nur für freie, nicht kommerzielle Projekte gedacht. Bitte die [Nutzungsregeln](https://transitous.org/api/) beachten, wenn du eine eigene Fassung veröffentlichst, und dort eine eigene Kontaktangabe eintragen.

## Lizenz

Code: [MIT](LICENSE). Kartenbibliothek: [MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js) (BSD-3-Clause). Eingebettete Schrift: [Barlow](https://github.com/jpt/barlow) (SIL Open Font License 1.1). Für die Daten gelten die Bedingungen der jeweiligen Quellen.
