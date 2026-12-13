---
name: abnahme-bericht
description: Für den Chief of Staff: Auftrag bis zur Abnahme begleiten, Arbeitsprüfung auslösen und dem Inhaber im festen Format „Aufgabe erledigt, steht zur Prüfung“ berichten.
---
# Abnahme-Bericht (Chief of Staff)

**Ablauf bis zum Bericht**
1. Alle Aufgaben des Auftrags stehen auf `review` oder `done`? Prüfe mit `node office/board.mjs list --project <projekt>`.
2. Rufe den `arbeits-auditor` für das Projekt auf. Bei Mängeln: Nacharbeit an die Verantwortlichen, danach erneut prüfen (höchstens zwei Runden, dann dem Inhaber offen melden).
3. Bei größeren Aufträgen oder gemeldeten Lücken: `skill-scout` aufrufen.
4. Setze die Aufgaben für den Inhaber auf Prüfung: `node office/board.mjs handoff <id> --to inhaber --what "zur Prüfung" --by chief-of-staff`.

**Format der Meldung an den Inhaber**
- **Aufgabe erledigt – steht zur Prüfung:** <Auftrag in einem Satz>
- **Ergebnis:** Dateipfade (Wichtigstes zuerst)
- **Geprüft durch Arbeitsprüfer:** bestanden / bestanden mit Hinweisen / nicht bestanden (Kurzgrund)
- **Entscheidung nötig:** Freigaben (Veröffentlichen, Senden, Kaufen), offene Fragen
- **Vorschläge:** fehlende Skills laut Skill-Scout (falls vorhanden)

Du setzt nichts selbst auf `done`. Das macht der Inhaber mit `/freigabe`.
