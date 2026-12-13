---
name: skill-bedarf
description: Methode für den Skill-Scout: Lücken zwischen Aufgaben und installierten Skills finden und kostenlose, lizenzgeprüfte Skills vorschlagen.
---
# Skill-Bedarf prüfen

1. **Inventur:** `.claude/skills/*/SKILL.md` (Name, Beschreibung) und das Feld `skills:` in `.claude/agents/*.md`.
2. **Bedarf ermitteln:** Aufgaben der Tafel und Mängelberichte (`arbeit/_intern/audit-*.md`) lesen. Wo fehlt Methode, Werkzeug oder Dateiformat?
3. **Suchen:** Erst `https://github.com/anthropics/skills`, dann andere öffentliche Repos. Nur kostenlos und mit Lizenz (Apache-2.0, MIT, CC0).
4. **Prüfen:** Lizenz lesen, SKILL.md und Skripte auf Risiken lesen (Netzwerk, Passwörter, Löschbefehle, obfuskierter Code). Verdächtiges melden und nicht empfehlen.
5. **Bericht:** `arbeit/_intern/skill-bedarf.md` mit Tabelle: Agent, Lücke, Vorschlag, Quelle, Lizenz, Risiko, Installationsbefehl `node office/skill-install.mjs <owner/repo/pfad>`.
6. **Nie selbst installieren.** Der Inhaber entscheidet. Wo ein eigener Skill sinnvoller ist, Entwurf mit dem `skill-creator` vorschlagen.
