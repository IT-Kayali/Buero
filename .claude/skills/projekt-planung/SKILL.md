---
name: projekt-planung
description: Zerlegt Webprojekte in Aufgaben mit Verantwortlichen, Reihenfolge, Aufwand und Risiken; erstellt Projektplan und Abnahmekriterien. Bei neuen Projekten oder unklaren Aufträgen nutzen.
---
# Projektplanung für Web- und Softwareprojekte

1. **Ziel klären:** Wer ist die Zielgruppe, was ist der Erfolg (messbar), was gehört nicht dazu? Offene Fragen sammeln, nicht raten.
2. **Aufgaben schneiden:** Jede Aufgabe hat genau einen Verantwortlichen (Slug aus `office/team.json`), ein prüfbares Ergebnis mit Dateipfad und eine Frist.
3. **Reihenfolge:** Anforderungen → UX → Marke/UI → Architektur → Entwicklung → QA, Security, Barrierefreiheit, Performance → Abnahme durch den Inhaber. Unabhängiges (SEO, Texte, Rechtstexte) läuft parallel.
4. **Aufwand:** Schätze in Stunden mit Bandbreite (optimistisch/realistisch/pessimistisch). Kennzeichne Schätzungen als Schätzung.
5. **Risiken:** Top 5 mit Gegenmaßnahme (fehlende Inhalte, unklare Freigaben, Drittanbieter, Rechtliches).
6. **Abnahmekriterien:** Pro Aufgabe 2–5 überprüfbare Sätze („Seite lädt auf Mobil unter 2,5 s LCP“).
7. **Ablage:** `arbeit/<projekt>/plan.md` mit Tabelle: ID, Aufgabe, Verantwortlich, Abhängig von, Aufwand, Frist, Ergebnisdatei.
