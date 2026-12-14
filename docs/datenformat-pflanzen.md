# Datenformat Pflanzensteckbrief

Stand: US-2.1, Sprint 1. Typdefinition: [`src/plants/types.ts`](../src/plants/types.ts), Prüfung: [`src/plants/validate.ts`](../src/plants/validate.ts).

Alle Pflanzen liegen als JSON-Liste in [`src/data/plants.json`](../src/data/plants.json). Ein automatischer Test prüft bei jeder Änderung jeden Eintrag gegen dieses Format; ein fehlerhafter Eintrag lässt die CI fehlschlagen.

## Felder

| Feld | Pflicht | Typ / erlaubte Werte | Beispiel |
| --- | --- | --- | --- |
| `id` | ja | Kleinbuchstaben, Ziffern, `-`; eindeutig und stabil | `"tomate"` |
| `nameDe` | ja | Text | `"Tomate"` |
| `synonyms` | nein | Liste von Texten (für die Suche) | `["Paradeiser"]` |
| `nameBotanical` | ja | Text | `"Solanum lycopersicum"` |
| `family` | ja | Pflanzenfamilie, botanisch (für Fruchtfolge) | `"Solanaceae"` |
| `category` | ja | `gemuese`, `kraeuter`, `beerenstrauch`, `obstbaum`, `nussbaum`, `gruenduengung`, `begleitpflanze` | `"gemuese"` |
| `lifecycle` | ja | `einjaehrig`, `zweijaehrig`, `mehrjaehrig` | `"einjaehrig"` |
| `light` | ja | Liste aus `sonne`, `halbschatten`, `schatten` | `["sonne"]` |
| `soil.types` | ja | Liste aus `sandig`, `lehmig`, `tonig` | `["lehmig"]` |
| `soil.humus` | ja | Humusanspruch: `gering`, `mittel`, `hoch` | `"hoch"` |
| `ph` | ja | `{ min, max }`, 3 bis 9 | `{ "min": 6, "max": 7 }` |
| `water` | ja | Wasserbedarf: `gering`, `mittel`, `hoch` | `"hoch"` |
| `feeder` | ja | Nährstoffbedarf: `starkzehrer`, `mittelzehrer`, `schwachzehrer` | `"starkzehrer"` |
| `hardinessC` | ja | Winterhärte: tiefste verträgliche Temperatur in °C (−45 bis 15) | `-25` |
| `heightCm`, `widthCm` | ja | Wuchshöhe/-breite `{ min, max }` in cm | `{ "min": 80, "max": 200 }` |
| `spacingCm.inRow` | ja | Pflanzabstand in der Reihe, cm | `50` |
| `spacingCm.betweenRows` | nein | Reihenabstand, cm | `80` |
| `months.sowIndoor` | nein* | Vorkultur im Haus, Monate 1–12 | `[3, 4]` |
| `months.sowOutdoor` | nein* | Direktsaat, Monate 1–12 | `[4, 5]` |
| `months.plant` | nein* | Pflanzzeit, Monate 1–12 | `[5, 6]` |
| `months.harvest` | ja | Erntemonate 1–12 | `[7, 8, 9]` |
| `sources` | ja | mind. eine Quelle `{ title, url?, publisher?, accessed? }` | siehe unten |
| `note` | nein | Freitext | |

\* Mindestens eines von `sowIndoor`, `sowOutdoor` oder `plant` ist Pflicht.

Lichtwerte folgen der Definition aus US-4.1: **Sonne** mindestens 6 h direkte Sonne, **Halbschatten** 3 bis 6 h, **Schatten** unter 3 h.

## Quellen

Jeder Eintrag braucht mindestens eine Quelle (Definition of Done). `accessed` ist bei Webquellen das Abrufdatum im Format `YYYY-MM-DD`.

`fields` sagt, welche Felder die Quelle belegt. Erlaubt sind `family`, `lifecycle`, `light`, `soil`, `ph`, `water`, `feeder`, `hardinessC`, `heightCm`, `widthCm`, `spacingCm`, `months`. Fachliche Felder, die keine Quelle belegt, gelten als **Erfahrungswert** und werden in der App so gekennzeichnet (`unsourcedFields()` in `validate.ts`). Eine Quelle ohne `fields` belegt alle Felder.

`role` ist `beleg` (Standard) oder `gegenpruefung`. Eine Gegenprüfung belegt nichts: Ihre `fields` nennen die verglichenen Felder, `deviations` die gefundenen Abweichungen, je ein Satz. Siehe docs/quellen-pflanzen.md.

```json
"sources": [
  { "title": "Tabelle Aussaat- und Pflanzzeiten", "publisher": "BZfE", "url": "https://…", "accessed": "2026-12-13", "fields": ["spacingCm", "months"] }
]
```

Die verwendeten Quellen und ihr Umfang stehen in [quellen-pflanzen.md](quellen-pflanzen.md).

## Vollständiges Beispiel

```json
{
  "id": "tomate",
  "nameDe": "Tomate",
  "synonyms": ["Paradeiser"],
  "nameBotanical": "Solanum lycopersicum",
  "family": "Solanaceae",
  "category": "gemuese",
  "lifecycle": "einjaehrig",
  "light": ["sonne"],
  "soil": { "types": ["lehmig", "sandig"], "humus": "hoch" },
  "ph": { "min": 6, "max": 7 },
  "water": "hoch",
  "feeder": "starkzehrer",
  "hardinessC": 5,
  "heightCm": { "min": 80, "max": 200 },
  "widthCm": { "min": 40, "max": 60 },
  "spacingCm": { "inRow": 50, "betweenRows": 80 },
  "months": { "sowIndoor": [3, 4], "plant": [5, 6], "harvest": [7, 8, 9, 10] },
  "sources": [{ "title": "…" }]
}
```

Die Werte im Beispiel und in `src/plants/fixtures.ts` sind Testdaten zur Prüfung des Formats, nicht fachlich geprüft.

## Erweiterungen (geplant)

- US-2.6 Obstbäume: Unterlage/Wuchsform, Bestäubersorte nötig, Spätfrostgefährdung
- US-6.3 Mischkultur: gute und schlechte Nachbarn mit Quelle und Kennzeichnung „Erfahrungswert“
- US-7.1 Nutznießer: Werte 0–3 je Tiergruppe mit Quelle

Neue Felder kommen als optionale Felder dazu, damit bestehende Einträge gültig bleiben.
