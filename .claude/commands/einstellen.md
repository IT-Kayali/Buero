---
description: Personalantrag umsetzen – neue Mitarbeiter, Abteilungen und Skills anlegen (nach Freigabe durch den Inhaber)
argument-hint: <antrag.json>  (ohne Angabe: Anträge auflisten)
---
Der Inhaber gibt den Personalantrag frei: $ARGUMENTS

1. Ohne Dateiangabe: `node office/personal.mjs list` und die Anträge kurz vorstellen.
2. Mit Datei: zuerst `node office/personal.mjs check <datei>` und das Ergebnis dem Inhaber erklären. Dann `node office/personal.mjs apply <datei>` ausführen (Claude Code fragt den Inhaber vorher um Erlaubnis).
3. Danach sagen: `claude` neu starten und den Büro-Server neu starten, damit die neuen Mitarbeiter erscheinen.
