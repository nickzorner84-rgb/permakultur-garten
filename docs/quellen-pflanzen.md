# Quellen der Pflanzendaten

Stand: US-2.2, Sprint 2, abgerufen am 13.12.2026.

| Quelle | Herausgeber | Belegt | Einträge |
| --- | --- | --- | --- |
| [Tabelle Aussaat- und Pflanzzeiten](https://www.bzfe.de/fileadmin/resources/Bildung/Tabelle_Aussaat_und_Pflanzzeiten.pdf) (aus „Von Apfel bis Zucchini – Das Jahr im Garten“, J. Planer) | aid infodienst / BZfE | Pflanzabstand, Aussaat-, Pflanz- und Erntemonate | 29 von 30 |
| [Gemüse und Kräuter – Täglich frisch genießen](https://lwg.bayern.de/mam/cms06/landespflege/dateien/merkblatt_gemuese_in.pdf) | LWG Bayern, 2020 | Pflanzabstand, Monate | Rettich, Kartoffel (zusätzlich) |
| [Merkblatt 2202 Düngung im Gemüsegarten](https://www.lwg.bayern.de/mam/cms06/gartenakademie/dateien/infoschrift_duengung_leicht_gemacht.pdf) | LWG Bayern, Bayerische Gartenakademie, 2020 | Nährstoffbedarf (gering/mittel/hoch → Schwach-/Mittel-/Starkzehrer) | 16 Gemüse |

## So wurden die Werte übernommen

- Abstände „Reihe × Pflanze“ → `spacingCm.betweenRows` × `spacingCm.inRow`.
- Monatsangaben wie „M. Mär – A. Apr“ → alle berührten Monate (3, 4). Angaben wie „ab Anfang Juli“ oder „nach 2–3 Monaten“ sind in Monate umgerechnet; das steht dann in der `note` des Eintrags.
- Gab es mehrere Sätze (früh/spät, Sommer/Herbst), ist der Satz genannt, der übernommen wurde.

## Erfahrungswerte

Familie, Lebensdauer, Licht, Boden, pH-Wert, Wasserbedarf, Winterhärte und Wuchsmaße sind in keiner der drei Quellen tabelliert. Sie sind derzeit allgemeines Gartenwissen und in der App als **Erfahrungswert** gekennzeichnet. Beim Nährstoffbedarf gilt das für Arten, die das LWG-Merkblatt nicht nennt (Paprika, Zucchini, Kürbis, Mangold, Kohlrabi, Kartoffel, Pastinake und alle Kräuter).

## Lizenz

Keine der Quellen nennt eine freie Lizenz. Übernommen sind einzelne Fakten (Abstände, Monate, Einstufungen) in eigener Struktur mit Quellenangabe, keine Texte oder Tabellen als Ganzes. Eine Quelle mit klarer Lizenz für die übrigen Felder ist noch offen (Aufgabe Scrum Master).

## Für den Tester

Bitte 10 zufällige Einträge gegen die Quelle prüfen. Die PDF-Tabellen wurden maschinell ausgelesen; bei Bohnen, Kohlrabi und Zwiebeln war die Spaltenzuordnung im Original nicht ganz eindeutig.
