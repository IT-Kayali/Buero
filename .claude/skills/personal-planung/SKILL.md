---
name: personal-planung
description: Methode für den Personalleiter: Bedarf an Mitarbeitern, Abteilungen und Skills erkennen und einen Einstellungsantrag als JSON für `office/personal.mjs` schreiben.
---
# Personalplanung

**1. Bedarf erkennen**
- Aufgaben ohne passenden Verantwortlichen oder mit Notlösung (Tafel, Berichte des Arbeitsprüfers).
- Dauerhaft überlastete Rollen (viele offene Aufgaben bei einem Agenten).
- Wiederkehrende Fachthemen, die niemand abdeckt (z. B. Datenanalyse, Video, Buchhaltung, Übersetzung, E-Commerce, App-Entwicklung).
- Abteilungen, deren Aufgaben Skills brauchen, die kein Mitglied lädt.

**2. Reihenfolge der Lösungen:** Skills ergänzen → neuer Mitarbeiter in bestehender Abteilung → neue Abteilung. Doppelte Rollen vermeiden. Jeder neue Agent kostet Kontingent, also nur bei echtem Bedarf.

**3. Stellenprofil:** Slug (klein, Bindestriche), Name, Titel, Abteilung, Zuständigkeit in einem Satz (wann nutzen), Werkzeuge nur so viele wie nötig (`Read, Glob, Grep, Write, Edit, Bash, WebSearch, WebFetch`), Skills, Arbeitsanweisung mit Ergebnisordner und Grenzen. Nichts veröffentlichen, senden, kaufen.

**4. Antrag** `arbeit/_intern/personal/antrag-<datum>.json`:
```json
{
  "begruendung": "Kurz, mit Bezug auf Aufgaben-IDs",
  "abteilungen": [{"id": "daten", "name": "Daten & Analyse", "color": "#0e7490"}],
  "einstellen": [{
    "slug": "datenanalyst", "name": "Datenanalyst", "title": "Auswertungen & Berichte",
    "dept": "daten", "lead": true, "model": "inherit",
    "tools": "Read, Write, Edit, Glob, Grep, Bash",
    "description": "Wertet Daten aus ... Nutzen, wenn ...",
    "role": "Du ...\n- Ergebnisse unter `arbeit/<projekt>/daten/` ...",
    "skills": ["xlsx", "dataviz-grundlagen"]
  }],
  "skills_erweitern": [{"agent": "seo-spezialist", "skills": ["webapp-testing"]}]
}
```
- `abteilungen` nur wenn neu; `dept` verweist auf eine bestehende oder neue Abteilung.
- Neue Skills als Ordner `arbeit/_intern/personal/skills/<name>/SKILL.md` ablegen. Sie werden beim Einstellen nach `.claude/skills/` kopiert.
- Bestehende Skills stehen in `.claude/skills/`.

**5. Übergabe:** Antrag + `.md`-Begründung an den Chief of Staff. Der Inhaber startet mit `/einstellen`.
