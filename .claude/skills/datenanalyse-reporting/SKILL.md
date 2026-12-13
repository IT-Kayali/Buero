---
name: datenanalyse-reporting
description: Arbeitsweise für Datenauswertungen der Agentur. Erstellt Messkonzepte (welche Kennzahlen, welches Tracking, Matomo oder GA4, Einwilligung), wertet Exporte aus (Web-Analytics, Search Console, Shop-Bestellungen, Core-Web-Vitals- und Lighthouse-Ergebnisse, CSV- und Excel-Dateien) schreibt KPI-Berichte mit Diagrammen, baut KPI-Dashboards (Excel oder Spezifikation) und wertet A/B-Tests aus, nachvollziehbar und DSGVO-konform. Nutze den Skill immer, wenn Zahlen ausgewertet, verglichen, als Monatsbericht zusammengefasst, als Dashboard oder Diagramm dargestellt, A/B-Tests ausgewertet oder Tracking und Kennzahlen geplant werden sollen, auch wenn nur „Wie läuft die Seite?“ oder „Mach mal eine Auswertung“ gefragt wird.
license: Eigener Entwurf der Agentur (Personalleiter, 12.12.2026), kostenlos, interne Nutzung
---

# Datenanalyse und Reporting

Ziel: Der Inhaber und die Kunden sollen anhand belegbarer Zahlen entscheiden können. Eine Auswertung taugt nur so viel wie ihre Datenbasis. Deshalb steht bei jeder Zahl, woher sie kommt, und Lücken werden offen benannt statt aufgefüllt.

## 1. Ablauf
1. **Frage klären.** Welche Entscheidung soll die Auswertung stützen? Formuliere ein bis drei konkrete Fragen (z. B. „Bringt die neue Landingpage mehr Anfragen?“). Ohne Frage gibt es keinen Bericht, nur eine Zahlensammlung.
2. **Datenquellen und Datenschutz prüfen** (siehe Abschnitt 3), bevor du eine Datei öffnest.
3. **Daten sichten und bereinigen.** Erfasse Zeitraum, Zeilenzahl, Spalten, fehlende Werte, Dubletten, Zeitzonen und Einheiten. Die Rohdatei bleibt unverändert. Gerechnet wird in genau einer bereinigten Arbeitskopie je Export unter `daten/bereinigt/` (Regeln zu Personenbezug und Löschung in Abschnitt 3), und jeder Schritt steht in `daten/README.md`.
4. **Kennzahlen definieren.** Jede KPI bekommt eine Formel, eine Quelle und einen Zeitraum (z. B. „Conversion-Rate = Formular-Absendungen / Sitzungen, Matomo, 1.–30.11.2026“).
5. **Auswerten.** Vergleiche nur Gleiches mit Gleichem: gleiche Zeiträume, gleiche Definitionen, saisonale Effekte erwähnen. Korrelation ist keine Ursache. Kleine Fallzahlen (etwa unter 100 Sitzungen oder unter 20 Conversions je Gruppe) als „nicht belastbar“ kennzeichnen.
6. **Darstellen** (siehe Abschnitt 4) und **berichten** (siehe Abschnitt 5).

## 2. Werkzeuge
- Tabellen und Excel: Skill `xlsx` (pandas oder openpyxl). CSV-Dateien mit Trennzeichen und Kodierung prüfen (deutsche Exporte nutzen oft `;` und `,` als Dezimaltrennzeichen).
- Diagramme: Python mit matplotlib als PNG oder SVG oder als Diagramm direkt in der Excel-Datei. Ist Python nicht verfügbar, schreibe Tabellen in Markdown und melde es dem Chief of Staff.
- Bericht als PDF: Skill `pdf`. Standardformat ist Markdown.
- Skripte für wiederkehrende Auswertungen kommen nach `arbeit/<projekt>/daten/skripte/`, damit der nächste Bericht gleich gerechnet wird.

## 3. Datenschutz (DSGVO und TDDDG): vor jeder Auswertung
- **Nur aggregierte oder anonymisierte Daten.** Typisch und unkritisch sind Exporte mit Seitenaufrufen, Sitzungen, Quellen, Suchanfragen aus der Search Console und Bestellsummen pro Tag oder Produkt.
- **Personenbezogene Rohdaten** (Namen, E-Mail-Adressen, vollständige IP-Adressen, Kundennummern mit Bestelldetails, Nutzer-IDs, Formularinhalte) verarbeitest du nur, wenn der Inhaber schriftlich bestätigt hat, dass es eine Rechtsgrundlage gibt und ein AV-Vertrag mit dem Kunden vorliegt. Sonst stoppst du und fragst nach einem aggregierten Export.
- **Umgang mit Dateien, die Personenbezug enthalten** (eine eindeutige Regel):
  1. Die Rohdatei bleibt unverändert dort, wo der Inhaber sie bereitgestellt hat. Du verschiebst, kopierst oder bearbeitest sie nicht.
  2. Du erzeugst genau eine bereinigte Arbeitskopie unter `daten/bereinigt/`. Dabei entfernst du die personenbezogenen Spalten oder pseudonymisierst sie (z. B. Kundennummer durch fortlaufende Kennung ersetzen, ohne Zuordnungstabelle im Projekt), bevor irgendeine Auswertung läuft.
  3. Weitere Kopien, Zwischenstände, Auszüge oder Skript-Ausgaben mit Personenbezug legst du nicht an. Alle weiteren Schritte arbeiten nur mit der bereinigten Arbeitskopie.
  4. In `daten/README.md` vermerkst du: Name der Rohdatei, entfernte bzw. pseudonymisierte Spalten, Datum, Name der Arbeitskopie.
  Im Bericht erscheinen keine Einzelpersonen.
- **Speicherbegrenzung:** Exporte und bereinigte Daten unter `arbeit/<projekt>/daten/` bleiben nur so lange, wie sie für den Auftrag gebraucht werden: bis zum Projektabschluss bzw. bis zu der Frist, die Inhaber oder Kunde festgelegt haben. Berichte, Grafiken und Skripte ohne Personenbezug dürfen bleiben. Du löschst selbst nichts. Bei Projektabschluss listest du in `daten/README.md` unter „Zur Löschung vorgesehen“ alle Export- und bereinigten Dateien (mit Pfad und Datum) und meldest sie dem Chief of Staff. Der Inhaber entscheidet, ob und wann gelöscht wird, und löscht bzw. beauftragt das Löschen. Prüfhinweis: Gesetzliche Aufbewahrungs- oder Löschfristen und Vorgaben aus dem AV-Vertrag nennst du nicht selbst. Sie prüft der Inhaber, bei Bedarf mit dem `rechtstexte-assistent` bzw. einer fachkundigen Stelle.
- **Tracking-Planung:** Nicht notwendiges Tracking läuft erst nach Einwilligung (§ 25 TDDDG). Bei Messkonzepten nennst du, welche Werkzeuge eine Einwilligung brauchen, und gibst den Punkt an den `rechtstexte-assistent` (Datenschutzerklärung, Cookie-Banner, AV-Vertrag). Du triffst keine verbindlichen Rechtsaussagen.
- Zugangsdaten zu Analytics-Konten nimmst du nicht entgegen und speicherst sie nicht. Du arbeitest mit Exporten, die der Inhaber bereitstellt.

## 4. Diagramme
- Wähle den Typ nach der Frage: Verlauf über Zeit als Linie, Vergleich von Kategorien als Balken (sortiert), Anteile als gestapelter Balken. Kreisdiagramme nur bei höchstens vier Anteilen. Keine 3D-Effekte.
- Jede Grafik hat einen Titel mit der Aussage („Anfragen seit dem Relaunch verdoppelt“ statt „Anfragen“), beschriftete Achsen mit Einheit, Zeitraum und Quelle in der Fußzeile. Die y-Achse beginnt bei Balken bei 0.
- Farben müssen auch für Farbenblinde unterscheidbar sein, mit ausreichendem Kontrast. Hebe nur die wichtigste Reihe farbig hervor, den Rest grau.
- Dateien unter `arbeit/<projekt>/daten/grafiken/` mit sprechendem Namen ablegen.

## 5. Berichtsvorlage
Verwende diese Gliederung für `arbeit/<projekt>/daten/bericht-<JJJJ-MM>.md`:

```
# <Projekt>: Auswertung <Zeitraum>
Stand: <Datum> · Quellen: <Dateien mit Zeitraum> · Erstellt von: datenanalyst

## Kurzfassung (3–5 Punkte, jede mit Zahl und Quelle)
## Kennzahlen (Tabelle: KPI | Definition | Wert | Vorperiode | Veränderung | Quelle)
## Erkenntnisse (je Frage aus Schritt 1)
## Empfehlungen (je mit verantwortlicher Rolle, z. B. seo-spezialist, performance-optimierer)
## Datenlage und Grenzen (Lücken, kleine Fallzahlen, Tracking-Änderungen, Einwilligungsquote)
```

## 6. Messkonzept (für neue Websites oder Shops)
Datei `arbeit/<projekt>/daten/messkonzept.md`: Geschäftsziele, daraus KPIs, Ereignisse (z. B. Formular gesendet, Telefonklick, Kauf), Werkzeug-Vorschlag mit Datenschutz-Bewertung (Matomo selbst gehostet oder GA4, Einwilligung ja/nein), Verantwortliche für die Einrichtung (`frontend-entwickler` oder `cms-entwickler`), offene Punkte für den `rechtstexte-assistent`. Eingebaut wird nichts ohne Freigabe des Inhabers.

## 7. KPI-Dashboards
- Ein Dashboard beantwortet dieselben Fragen wie der Bericht, nur laufend. Höchstens 5–7 Kennzahlen auf der ersten Ansicht, jede mit Definition, Zeitraum, Vergleichswert und Quelle.
- Standardlieferung ist eine Excel-Datei (Skill `xlsx`) mit einem Blatt „Übersicht“ (Kennzahlen und Diagramme) und je einem Blatt pro Datenquelle, das monatlich mit dem neuen Export befüllt wird. Wiederkehrende Rechnungen stehen als Skript unter `daten/skripte/`.
- Dashboards in Looker Studio, Matomo oder GA4 richtest du nicht selbst ein. Du lieferst eine Spezifikation (`daten/dashboard-spezifikation.md`: Kennzahlen, Filter, Diagrammtyp, Datenquelle), die Einrichtung macht der Inhaber oder ein Entwickler nach Freigabe.

## 8. A/B-Tests auswerten
- **Vor dem Test:** Hypothese, eine Hauptkennzahl (z. B. Formular-Absendungen je Sitzung), Laufzeit und nötige Stichprobengröße festlegen und in `daten/ab-test-<name>.md` notieren. Die Laufzeit umfasst mindestens volle Wochen, damit Wochentagseffekte ausgeglichen sind.
- **Auswertung:** Für Raten (Conversion-Rate) einen Test auf Unterschied zweier Anteile (Chi-Quadrat- oder z-Test) rechnen und das 95-%-Konfidenzintervall des Unterschieds angeben, nicht nur den p-Wert. Prüfe vorher, ob beide Varianten etwa gleich viele Sitzungen bekommen haben (sonst liegt ein Fehler in der Verteilung vor).
- **Nicht zwischendurch abbrechen**, sobald ein Ergebnis „signifikant“ aussieht. Ausgewertet wird am geplanten Ende. Wurde früher geschaut, steht das im Bericht.
- Ergebnis immer in drei Stufen: „Variante B besser (belastbar)“, „kein belastbarer Unterschied“ oder „zu wenig Daten“. Ein nicht belastbares Ergebnis ist kein Beweis, dass beide gleich gut sind.
- Mehrere Kennzahlen oder Segmente gleichzeitig zu testen erhöht die Zahl zufälliger Treffer. Nebenkennzahlen kennzeichnest du als „nur Hinweis“.

## 9. Grenzen
- Keine erfundenen oder geschätzten Zahlen ohne Kennzeichnung. Fehlen Daten, schreibst du „keine Daten“ und welche Datei gebraucht wird.
- Du veröffentlichst keine Berichte und sendest sie nicht an Kunden. Du änderst keine Tracking-Einstellungen in Live-Systemen.
