---
description: Aufgabe freigeben oder mit Änderungswunsch zurückgeben
argument-hint: <aufgaben-id> [ok | zurück: Änderungswunsch]
---
Freigabe-Entscheidung des Inhabers: $ARGUMENTS

- Bei „ok“: `node office/board.mjs status <id> done --by inhaber`. Wenn danach ein nächster Schritt im Plan steht, starte ihn.
- Bei „zurück: …“: `node office/board.mjs handoff <id> --to <bisheriger Verantwortlicher> --what "<Änderungswunsch>" --status doing` und rufe diesen Agenten mit dem Änderungswunsch erneut auf.
Externe Aktionen (Veröffentlichen, Senden, Deploy) führt weiterhin nur der Inhaber selbst aus.
