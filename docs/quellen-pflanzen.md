# Quellen der Pflanzendaten

Stand: US-2.8, Sprint 3, abgerufen am 13.12.2026.

| Quelle | Herausgeber | Belegt | Einträge |
| --- | --- | --- | --- |
| [Tabelle Aussaat- und Pflanzzeiten](https://www.bzfe.de/fileadmin/resources/Bildung/Tabelle_Aussaat_und_Pflanzzeiten.pdf) (aus „Von Apfel bis Zucchini – Das Jahr im Garten“, J. Planer) | aid infodienst / BZfE | Pflanzabstand, Aussaat-, Pflanz- und Erntemonate | alle 30 |
| [Gemüse und Kräuter – Täglich frisch genießen](https://lwg.bayern.de/mam/cms06/landespflege/dateien/merkblatt_gemuese_in.pdf) | LWG Bayern, 2020 | Pflanzabstand, Monate (Kartoffel); Frost („frostempfindlich, ab Mitte Mai“ / „frostfest, ab März“); Wasser („etwas trockener“ für Salbei, Thymian) | 13 |
| [Merkblatt 2166 Kräuter zum Frischverzehr](https://www.lwg.bayern.de/mam/cms06/gartenakademie/dateien/2166-2016.pdf) | LWG, Bayerische Gartenakademie, 2016 | Licht (○ sonnig, ◑ halbschattig), Winterhärte | 7 Kräuter |
| [Merkblatt 2105 Balkongemüse](https://www.lwg.bayern.de/mam/cms06/gartenakademie/dateien/2105-2016.pdf) | LWG, Bayerische Gartenakademie, 2016 | Licht (Tomate, Paprika „sonnig“), Frost (Basilikum) | 3 |
| [Merkblatt 2103 Gemüsesorten für den Freizeitgärtner](https://www.lwg.bayern.de/mam/cms06/gartenakademie/dateien/2103.pdf) | LWG, Bayerische Gartenakademie, 2016 | Winterhärte (Feldsalat, Spinat, Porree) | 3 |
| [Merkblatt 2155 Mangold](https://www.lwg.bayern.de/mam/cms06/gartenakademie/dateien/2155-2016.pdf) und [Faltblatt Bunter Krautstiel](https://www.lwg.bayern.de/mam/cms06/landespflege/dateien/lwg_kwg_mangold_flyer_bf.pdf) | LWG | Winterhärte, Licht („sonnig bis halbschattig“) | Mangold |
| [Kiste, Kübel & Sack](https://www.lwg.bayern.de/mam/cms06/landespflege/dateien/lwg_mobil_gaertnern_bf.pdf) | LWG, 2021 | Winterhärte (Salbei, Thymian „winterhart“) | 2 |
| [Merkblatt 2202 Düngung im Gemüsegarten](https://www.lwg.bayern.de/mam/cms06/gartenakademie/dateien/infoschrift_duengung_leicht_gemacht.pdf) | LWG Bayern, Bayerische Gartenakademie, 2020 | Nährstoffbedarf (gering/mittel/hoch → Schwach-/Mittel-/Starkzehrer) | 16 Gemüse |

## So wurden die Werte übernommen

- Abstände „Reihe × Pflanze“ → `spacingCm.betweenRows` × `spacingCm.inRow`.
- Monatsangaben wie „M. Mär – A. Apr“ → alle berührten Monate (3, 4). Angaben wie „ab Anfang Juli“ oder „nach 2–3 Monaten“ sind in Monate umgerechnet; das steht dann in der `note` des Eintrags.
- Gab es mehrere Sätze (früh/spät, Sommer/Herbst), ist der Satz genannt, der übernommen wurde.

## Standortwerte (US-2.8)

Hauptquelle sind die Infoschriften der Bayerischen Gartenakademie (LWG). Übernommen ist nur, was dort **für die einzelne Art** steht. Allgemeine Sätze („Gemüse braucht volle Sonne“, „humusreiche, sandige Lehmböden“) gelten nicht als Beleg für eine bestimmte Art.

So wurden die Angaben umgesetzt:

- ○ sonnig → `sonne`, ○–◑ → `sonne`, `halbschatten`; „sonnig bis halbschattig“ ebenso.
- „frostempfindlich, erst ab Mitte Mai“ → `hardinessC` über 0 °C (Pflanze verträgt keinen Frost). Die genaue Zahl (+2 °C, Basilikum +5 °C) ist Erfahrungswert, die Einstufung ist belegt.
- „frostfest“, „frosthart“, „winterhart“, Ernte im Winter → `hardinessC` unter 0 °C. Auch hier ist nur die Einstufung belegt.
- „frostempfindlich, als Kübelpflanze überwintern“ (Rosmarin) → −10 °C, also über dem üblichen Wintertief in Bayern (etwa −15 bis −20 °C).
- „etwas trockener halten“ → `water: gering`.

Durch die LWG geänderte Werte: Dill jetzt Sonne und Halbschatten (vorher nur Sonne), Schnittlauch nur Sonne (vorher auch Halbschatten), Mangold bis −5 °C (vorher −8 °C; LWG: „verträgt leichte Fröste“, „nicht zuverlässig frosthart“).

Nicht übernommen: Die Mischpflanzung „Mediterrane Mischung“ im LWG-Merkblatt nennt auch Schnittlauch „etwas trockener“. Das ist ein Hinweis für das gemeinsame Gefäß, nicht für die Art; Schnittlauch bleibt bei Wasser „mittel“.

### pH-Wert

Keine der gesichteten LWG-Infoschriften nennt pH-Werte je Gemüse- oder Kräuterart. Die LWG-Düngungsbroschüre (Bericht 2 der Bayerischen Gartenakademie, Tabelle 5 nach VDLUFA 2002) nennt nur den anzustrebenden pH-Bereich je **Bodenart**: Sand 5,5–6,5, Lehm 6,0–7,0, Ton 6,5–7,5 (bei Humus unter 4 %). Die pH-Werte der Arten bleiben deshalb Erfahrungswert.

### Gegenprüfung

Geplant war die USDA PLANTS Database. Sie führt für die 30 Arten aber **keine Standortmerkmale**: Bei allen geprüften Arten (z. B. Tomate, Möhre, Pastinake, Erbse, Bohne, Radieschen, Spinat, Schnittlauch, Thymian) steht im Datensatz `HasCharacteristics: false`. Eine Umrechnung von °F in °C war damit nicht nötig.

Ersatz ist die Datenbank **EcoCrop der FAO** (Datensatz aus dem R-Paket dismo, 1710 Kulturen). Verglichen wurden pH-Optimum, Lichtbereich und bei Einjährigen die tödliche Temperatur. EcoCrop zählt nicht als Beleg, weil sie für Feldkulturen weltweit gedacht ist und Licht als Himmelshelligkeit (sehr hell, klar, bewölkt, lichter Schatten) angibt, nicht als Sonnenstunden im Garten. Abweichungen stehen im Steckbrief unter „Quellen“ und in `plants.json` unter `deviations`.

Regel für „Abweichung“: pH-Grenze mehr als 0,5 vom EcoCrop-Optimum entfernt; Halbschatten bei uns, aber EcoCrop höchstens „bewölkt“ (oder umgekehrt); Frostgrenze mehr als 3 °C anders (nur Einjährige, weil EcoCrop die Frostgrenze in der Wachstumszeit meint).

Ergebnis: 11 Arten ohne Abweichung, 18 mit Abweichung, Feldsalat ist nicht in EcoCrop. Auffällig:

- **Thymian, Salbei, Rosmarin**: EcoCrop sieht das pH-Optimum bei 5,5–6,5, 5–6,5 bzw. 6–7,5. In deutschen Gartenbüchern gelten sie als kalkverträglich. Testentscheidung (Sprint 3): Untergrenze von 6,5 auf 6 gesenkt, Obergrenze 8 bleibt, weiter Erfahrungswert. So passt ein üblicher, leicht saurer Gartenboden (pH 6) und kalkhaltige Böden bleiben möglich.
- **Salate, Spinat, Radieschen, Erbse, Pastinake, Kohlrabi**: EcoCrop nennt keinen lichten Schatten; in mitteleuropäischen Gärten gelten sie als halbschattenverträglich.
- **Kohl, Porree, Mangold, Möhre, Rote Bete, Schnittlauch, Zucchini**: EcoCrop-Optimum endet bei pH 6,5–6,8, wir lassen bis 7,5 zu.

## Beerensträucher (US-2.5)

13 Sträucher: Rote und Schwarze Johannisbeere, Stachelbeere, Jostabeere, Himbeere, Brombeere, Kulturheidelbeere, Aronia, Haskap, Felsenbirne, Schwarzer Holunder, Kiwibeere, Sanddorn.

| Quelle | Belegt |
| --- | --- |
| LWG-Merkblätter 3161/a und 3161/b (Beerenobst-Sorten) | Erntemonate, bei Himbeere und Brombeere auch Boden („nicht auf schweren, verdichteten Böden“), Brombeere Abstand 1,5 m und Rutenlänge |
| LWG 3165, 3167 (Schnitt Johannis-, Stachelbeere) | Pflanzzeit Frühjahr |
| LWG 3174 (Spindel und Hecke) | Abstände Johannis-, Stachel-, Jostabeere (3-Ast-Hecke 1,5 m, Reihen 1,5–2 m) |
| LWG 3168 (Himbeere) | Reihen 1–1,5 m, 2 Ruten je Meter, Bestandsbreite 50–60 cm, Pflanzzeit Herbst/Frühjahr |
| LWG 3171 (Brombeere) | Frost: junge Ruten erfrieren unter −15 °C; Pflanzzeit Frühjahr |
| LWG 3163 (Kulturheidelbeeren) | vollsonnig, sauer-humos-durchlässig, pH 4–5, mannshoch, Abstand 1,5 m, Ernte Ende Juni–Ende August |
| LWG 3156 a (Aronia) | sonnig bis lichter Schatten, locker/durchlässig, frosthart, Ernte August–September |
| LWG 3157 (Holunder) | tiefgründig, nährstoffreich, gute Wasserversorgung, 3–6 m hoch, Pflanzung Frühjahr, Ernte Mitte August–Oktober |
| LWG 3170 (Kiwibeere) | humos, locker, leicht sauer (→ pH 5,5–6,5), winterhart, Austrieb im April spätfrostgefährdet, Ernte ab Anfang Oktober |
| LLG Sachsen-Anhalt, Haskap-Faltblatt 2023 | sonnig bis halbschattig, hohe Frosthärte, Ernte Ende Mai–Anfang Juni |
| Freistaat Sachsen, „Sanddorn im Erwerbsanbau“ | lichtliebend, Sandböden, humusmeidend, pH schwach sauer bis schwach alkalisch, sehr frosthart, Abstand 4 m × 1,2–1,5 m |

Für Haskap und Sanddorn gibt es keine LWG-Infoschrift; die Belege stammen von Landesanstalten anderer Länder. Für die **Felsenbirne** (Fruchtsorten von *Amelanchier alnifolia*) fand sich keine deutsche Infoschrift: alle Werte sind Erfahrungswert.

Pflanzmonate ohne Beleg (Aronia, Haskap, Felsenbirne, Heidelbeere, Kiwibeere, Sanddorn) sind März/April und Oktober/November als Erfahrungswert; das steht in der Notiz des Eintrags.

**Gegenprüfung mit USDA PLANTS** (Merkmale, gemeinfrei/CC0): Für Sträucher gibt es dort Werte, °F in °C umgerechnet. Geprüft: Kulturheidelbeere, Aronia, Himbeere, Felsenbirne. Auffällig: USDA nennt für Aronia 24 °F (−4 °C) als tiefste Temperatur; die LWG nennt Aronia frosthart, das ist vermutlich ein Datenfehler bei USDA. Für Heidelbeere nennt USDA pH 4,7–7,5, die LWG 4–5; wir folgen der LWG. Johannisbeeren, Stachelbeere, Brombeere, Sanddorn sind mit EcoCrop gegengeprüft. Ohne Gegenprüfung: Jostabeere, Haskap, Holunder (*S. nigra*) und Kiwibeere (*A. arguta*), weil beide Datenbanken nur verwandte Arten führen.

## Erfahrungswerte

Familie, Lebensdauer, Boden, pH-Wert und Wuchsmaße sind in keiner der Quellen je Art genannt und in der App als **Erfahrungswert** gekennzeichnet. Licht ist für Gemüse außer Tomate, Paprika und Mangold Erfahrungswert, Winterhärte für Kürbis, Möhre, Rettich, Rote Bete, Kohl, Zwiebel, Kartoffel, Pastinake, Petersilie und Dill, Wasser für alle außer Salbei und Thymian. Beim Nährstoffbedarf gilt das für Arten, die das LWG-Merkblatt 2202 nicht nennt (Paprika, Zucchini, Kürbis, Mangold, Kohlrabi, Kartoffel, Pastinake und alle Kräuter). Der Steckbrief zeigt bei jedem Wert, ob er belegt ist.

## Lizenz

Keine der Quellen nennt eine freie Lizenz. Übernommen sind einzelne Fakten (Abstände, Monate, Einstufungen) in eigener Struktur mit Quellenangabe, keine Texte oder Tabellen als Ganzes. Eine Quelle mit klarer Lizenz für die übrigen Felder ist noch offen (Aufgabe Scrum Master).

## Für den Tester

Bitte 10 Arten gegen beide Quellen prüfen (LWG-Merkblatt und EcoCrop), z. B. Tomate, Paprika, Mangold, Spinat, Feldsalat, Porree, Basilikum, Dill, Thymian, Rosmarin. Außerdem 10 zufällige Einträge gegen die BZfE-Tabelle. Die PDF-Tabellen wurden maschinell ausgelesen; bei Bohnen, Kohlrabi und Zwiebeln war die Spaltenzuordnung im Original nicht ganz eindeutig.
