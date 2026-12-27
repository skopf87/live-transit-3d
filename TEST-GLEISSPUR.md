# Gleisspur: bounded check around stops

The previous implementation copied the shape points exactly. A bounded Berlin
Transitous sample showed positions at several stops where two short segments
point almost exactly in opposite directions. The app uses that shape for both
the train and the orange estimated trail. No exact trip or track was identifiable
from the user's screenshot; Westkreuz is the destination label, not a location.
The two captured Charlottenburg–Westkreuz legs were not anomalous.

The correction only considers single penultimate or second vertices, preserves
both stop endpoints, and requires a short connected-looking chord supported by
a consistently oriented mapped rail line in the already-loaded OpenFreeMap tile.
Where a rail cannot be corroborated, the original is used; there is no new tile
request or straightening of regular bends. We do not change platform routing.
A separate fix compares encoded bytes rather than their string length when
reusing a route.

## Checks

- `node tests/gleisspur.cjs`: synthetic injection in all 40 configured city
  projections, endpoint and route-curve preservation, no rail evidence,
  perpendicular/off-corridor rail evidence, legitimate reversal between legs,
  bus unchanged and equal-length changed data cache.
- Additional one-time regression on 1,701 real Berlin segments. The conservative
  geometry flagged 9 candidates. With three actual z14 OpenFreeMap tiles, exactly
  three loaded segments were corrected: S5 Tiergarten→Bellevue (about 27 m),
  S5 Friedrichstraße→Hackescher Markt (about 69 m) and the shared S7
  Tiergarten→Bellevue section. The sharp but ambiguous portions at Warschauer
  Straße and Ostkreuz remained unchanged. This is not a nationwide live-track audit.
- Use `npm run build` and the existing model, detail and density tests.

Sources: [Transitous source list](https://transitous.org/sources/),
[OpenFreeMap](https://openfreemap.org/), © OpenStreetMap contributors.
Captured live data and tile files are not included in this package.
