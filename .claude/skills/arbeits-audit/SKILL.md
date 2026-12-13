---
name: arbeits-audit
description: Methode für den Arbeitsprüfer: Aktivität, Ergebnisse und Regeltreue aller Mitarbeiter prüfen und Mängel belegbar melden.
---
# Arbeits-Audit

**1. Fakten holen:** `node office/board.mjs audit` (optional `--min 15`). Es zeigt: nicht begonnene Aufgaben, Aufgaben ohne Fortschritt, fehlende Ergebnisdateien, Mitarbeiter mit „arbeitet“ aber ohne Aktivität.

**2. Ergebnis je Aufgabe prüfen**
- Existiert die Datei, ist sie nicht leer, nicht nur Platzhaltertext?
- Passt sie zum Auftrag und zu den Akzeptanzkriterien?
- Steht Unbelegtes drin (Zahlen, Zitate, Referenzen, Rechtsaussagen)?
- Ist die Übergabe an den Nächsten auf der Tafel erfolgt?

**3. Regeltreue:** Nichts veröffentlicht, versendet, gekauft; keine Änderungen außerhalb `arbeit/` und `projekte/`; Sicherheitstests nur an eigenen Zielen.

**4. Urteil:** OK / Mangel / keine Aktivität. Jeder Mangel mit Beleg (Datei, Aufgaben-ID, Zeitpunkt) und konkreter Nacharbeit.

**5. Bericht:** `arbeit/_intern/audit-<datum>.md` mit Tabelle (Agent, Aufgabe, Urteil, Beleg, Nacharbeit) und Gesamturteil. Nacharbeiten als Aufgaben auf der Tafel anlegen.
