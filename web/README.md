# Schwarmwelt I · Browsermodell

Interaktive Präsentationsfassung des Schwarmwelt-I-Labors (Referenz: [74df9d5a](https://github.com/Rororo-Fuchs/schwarmwelt/tree/74df9d5a969d4651c730125905a2a4b861125f62/lab/0.1.0)). Sie gehört zur künstlerischen Werkreihe UNW – Galerie der Unwahrscheinlichkeiten und ist keine neue Forschungsreihe.

## Vermittlung und Werktext

Die Web-App ist als Galeriewerk mit einer Einführung von Nayla El Hadid aufgebaut: von der Frage nach Qualia und Valenz zum Austausch von Zeichen, dann zur gemeinsamen Praxis und Überlieferung. Die anschauliche Beobachtungsanleitung steht direkt beim Modell; die fünf Versuchsanordnungen, sechs Teile des Modells und die Entstehungsgeschichte werden darunter erläutert. Technische Provenienz und Grenzen stehen in einem eigenen aufklappbaren Archivhinweis. Der [sprechbare Werktext für die Galerie](WERKTEXT-NAYLA.md) ist eine redaktionelle Fassung zur Abnahme und basiert auf dem öffentlichen historischen I-Archiv. Es handelt sich nicht um ein historisch vorliegendes Zitat.

Diese Überarbeitung vom 27.12.2026 betrifft ausschließlich Text, Layout und allgemeinverständliche Bedienbeschriftung bzw. Variantenbeschreibungen in der Oberfläche. Der Simulationskern `model.mjs`, die Szenarien und Lernregeln sind unverändert. Alle zehn bestehenden Node-Tests erneut bestanden; HTML-Struktur/IDs, interne Anker, Label-Zuordnungen und Anzahl der erklärten Szenarien geprüft. Tatsächliche Browser-/Layout- und künstlerische Abnahme weiter offen. Keine Veröffentlichung der Website.

## Lokal starten

Aus dem Repository-Stammverzeichnis:
```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory web
```
Im Browser http://127.0.0.1:8000 öffnen. Die Anwendung selbst benötigt nur einen modernen Browser, keinen Python-Laufzeitdienst; der Befehl stellt lediglich die statischen Dateien bereit. Jeder beliebige statische HTTP(S)-Host funktioniert äquivalent, auch ein Unterpfad. `file://` wird wegen ES-Modulen nicht vorausgesetzt. Auf dem Host reichen `index.html`, `style.css`, `app.mjs`, `model.mjs` und `LICENSE`. Keine CDN-Abhängigkeit, kein Build-Schritt, keine externe API, keine Übermittlung. Keine öffentliche Website aktiviert; nach Freigabe den Ordner als statische Site bereitstellen (z. B. aus einem freigegebenen Pages-Deployment oder auf dem Galerie-Host).

## Beobachten

Welt beginnt pausiert mit 48 Agenten in vier Zonen. Start/Pause, Ein Tick, Tempo 1/4/12×, Seed, Szenarien und Reset. Im Basis-Tempo werden acht Einzelpulse der letzten berechneten Begegnung über 720 ms nacheinander sichtbar; schnelleres Tempo zeigt nur den jeweils letzten berechneten Tick/Puls. Agent anklicken oder aus Liste wählen, die Ansicht zeigt beide tatsächlich ausgesendeten Zeichenfolgen aus der letzten Begegnung im aktuellen Leben. Spur eines vorherigen Lebens wird nach Turnover nicht als aktuelles Verhalten gezeigt. In der Diagnose numerische Valenz, Decoy und private Zustandsschätzung; in Galeriemodus reduzierte Darstellung. Tastatur: Leertaste Start/Pause, N Schritt, D Diagnose (nicht beim Bedienen von Eingabefeldern). Pausiert automatisch bei verdeckter Browserseite. 

Linien sind tatsächliche zufällig gebildete Paare innerhalb einer Zone, keine aus nahe beieinanderliegenden Punkten abgeleitete Interaktion. Der Python-Snapshot zeigt eine beschränkte Auswahl; der Browser visualisiert alle Begegnungen des letzten Ticks, außer Paarungen mit unmittelbar beim Turnover neu besetzten Slots (Position und Person sind bereits gewechselt). Die Pulse sind Elemente des Modells, keine semantisch interpretierten Zeichen. 

## Modellbezug und Abweichungen

`model.mjs` adaptiert die veröffentlichten Python-Module (intrinsic_2d, porous_zones, random_state_asymmetry, pair_hmm, compact_ritual, none/distributed_trace) und `SimulationEngine`: endogene zweidimensionale Valenz, unabhängiger Decoy, zufällige zonale Paarbildung, acht Pulse, private Schätzungen, Episodenlernen und optionale lokale Spuren. Die fünf Szenarien entsprechen den JSON-Konfigurationen im originären Labor. Turnover alle 1200 Ticks, sechs Plätze. Beim Mischen ist die Durchlässigkeit der Zonengrenze 1, wie im Original, nicht sofortige vollständige Randomisierung.

Die Implementierung nutzt Mulberry32 und Box-Muller statt Python Random, die numerische Auswertungsreihenfolge kann abweichen; daher keine identischen Seed-Trajektorien oder validierten Replikationsansprüche. Innerhalb der eigenen Implementierung reproduzierbar. Auch das ursprüngliche Python-Labor ist kein validierter Ersatz des älteren Batchmodells. Kein Wertescore, keine Aussagen über Sprache/Kultur/Bewusstsein. Es werden keine Holdout-Daten und keine historischen Rohläufe verwendet. Die UI zeichnet nicht auf und verändert die Modellentwicklung nicht; sie dient der Beobachtung. Keine Bearbeitung der geschlossenen historischen Versuchsartefakte.

## Technische Prüfung

```sh
node --test web/tests/*.test.mjs
```

10 Tests bestanden (Node 24.24.0): deterministischer Modellvergleich, fünf Szenarien, 48 Agenten, gültige und disjunkte zonale Paare, je acht Pulse, normalisierte Schätzungen, Turnover und Reset, unterschiedliche Kontrollzustände und nicht-mutierende Snapshots. UI-Smoke-Test mit simuliertem DOM/Canvas für Start, Pause, Einzelschritt, Geschwindigkeit, Reset, Szenarienwechsel, Auswahl, Diagnose und Galerie. Syntaxprüfung beider ES-Module. Browserlayout/Touch und echte Canvas-Darstellung müssen vor öffentlichem Hosting im tatsächlichen Desktop- und Mobilbrowser geprüft werden: In der Arbeitsumgebung war der Chromium-Launcher vorhanden, aber das Browserbinary fehlte. Kein vorgetäuschter Browser- oder Praxisabnahmestatus. Keine numerische Validierung gegen frühere wissenschaftliche Kontrollserien.

## Lizenz

MIT, Copyright © 2026 UNW – Galerie der Unwahrscheinlichkeiten. Siehe LICENSE. 
