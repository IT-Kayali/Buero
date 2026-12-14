# KI-Büro – eine virtuelle Agentur aus Claude-Code-Agenten

Ein lokal laufendes **3D-Büro im Browser**, in dem Claude-Code-Subagenten als Mitarbeiter einer IT- und Webdesign-Agentur arbeiten. Die Hauptsitzung von Claude Code ist der **Chief of Staff**: Er nimmt Aufträge an, verteilt sie an Abteilungen und Mitarbeiter und meldet Ergebnisse zurück. Du bist der Inhaber und gibst alles Wichtige frei.

- Kostenlos außer deinem Claude-Zugang. Keine Cloud, kein Datenabfluss: Der Server läuft nur auf `127.0.0.1`.
- Es wird nichts veröffentlicht, versendet, gekauft oder deployt. Das bleibt bei dir („Freigabe“).
- Server und Oberfläche haben **keine Abhängigkeiten** (reines Node.js, three.js wird zur Laufzeit geladen).

## Inhalt

1. [Funktionen](#funktionen)
2. [Einrichten (Windows)](#einrichten-windows)
3. [Starten](#starten)
4. [Messenger](#messenger)
5. [Personen, Tagesablauf und Umgebung](#personen-tagesablauf-und-umgebung)
6. [Aufträge, Tafel und Freigabe](#aufträge-tafel-und-freigabe)
7. [Team, Abteilungen und Personal](#team-abteilungen-und-personal)
8. [Skills und Sicherheitsprüfung](#skills-und-sicherheitsprüfung)
9. [Bewertung der Mitarbeiter](#bewertung-der-mitarbeiter)
10. [Projektstruktur](#projektstruktur)
11. [Sicherheit](#sicherheit)
12. [Fehlerbehebung](#fehlerbehebung)

## Funktionen

- **Live-3D-Büro** mit gläsernen Büros pro Abteilung, Wiese, Sonne und Mond nach echter Uhrzeit, Meetingraum, Lounge und Kaffeeecke. Die Abteilungen und das Gebäude wachsen automatisch mit der Zahl der Mitarbeiter.
- **Mitarbeiter als Personen:** Jede Stelle hat Vor- und Nachname, Geschlecht, Position (gegendert), Alter, Geburtstag, Art und Hobby, dazu ein passendes Porträt und eine 3D-Figur mit Gesicht, Frisur und Kleidung. Neue Mitarbeiter bekommen automatisch eine Person.
- **Tagesablauf wie in einer echten Firma:** Arbeitsbeginn, Mittagspause und Feierabend nach echter Uhrzeit, das Team kommt mit dem Auto und geht nach Hause, am Wochenende ist das Büro leer. Wer einen Auftrag hat, kommt sofort ins Büro.
- **Umgebung:** Parkett, Schatten, Bürostühle, Pflanzen, Parkplatz mit den Autos der Mitarbeiter, Laternen und ein Firmenschild mit deinem Logo.
- **30+ Mitarbeiter in 8 Abteilungen**, jeder mit eigener Rolle, Werkzeugen und Skills (`.claude/agents`).
- **Gemeinsame Aufgabentafel** (`office/board.json`) mit Verantwortlichem, Übergaben, Status und Freigabe.
- **Messenger** wie Teams: Chats mit Chef, Abteilungen, Mitarbeitern, Projekten und „KI (Claude)“, mit Anhängen, Profilen, Stummschaltung und Bewertung.
- **Verwaltung** (`/admin`): Team, Skills, Einstellungen und ein Einrichtungs-Assistent, der Änderungen nur vorschlägt.
- **Personalprozess**: Der Personalleiter schreibt Anträge für neue Stellen, du setzt sie per Klick um.
- **Facility Management**: Hausmeister wischen sichtbar den Boden, der Kantinen-Service bringt Kaffee und Essen an die Plätze.
- **Skill-Sicherheitsprüfung** mit [NVIDIA SkillSpector](https://github.com/NVIDIA/SkillSpector) vor jeder Installation.
- **Chef-Modus, Kinokamera, Töne** und eine App-ähnliche Verknüpfung für den Desktop.

## Einrichten (Windows)

1. **Node.js** (LTS) installieren: https://nodejs.org
2. **Git für Windows** installieren (Claude Code nutzt Git Bash für die Live-Hooks): https://git-scm.com
3. **Claude Code** installieren und anmelden (Abo oder API-Schlüssel):
   ```
   npm install -g @anthropic-ai/claude-code
   claude
   ```
   Beim ersten Start im Projektordner fragt Claude Code, ob du dem Ordner vertraust. Bestätige das, damit Agenten und Hooks geladen werden.
4. `office/firma.md` ausfüllen (Firmenname, Leistungen, Stundensatz, Stil). Alternativ in der Verwaltung unter „Einstellungen“.
5. Optional: Skills von Dritten installieren (siehe [Skills](#skills-und-sicherheitsprüfung)). Das Büro läuft auch ohne.

Linux und macOS: `./start.sh` startet den Server (`node office/server.mjs`), die Verknüpfungen sind Windows-spezifisch.

## Starten

| Weg | Wie |
|---|---|
| **Als App (empfohlen)** | Einmal `Desktop-Verknuepfung.vbs` doppelklicken. Danach startet die Desktop-Verknüpfung „KI-Buero“ das Büro in einem eigenen Fenster (Edge im App-Modus, ohne schwarzes Konsolenfenster). Port **4320**. Fehler stehen in `KI-Buero-log.txt`. |
| **Browser** | `start.bat` (Port 4317) oder `node office/server.mjs`, dann http://localhost:4317 öffnen. |
| **Terminal** | Im Projektordner `claude` ausführen. Alles, was dort passiert, erscheint über die Hooks live im Büro. |

Beenden: im Büro „Verwaltung“ → „Büro beenden“.

Läuft der Server nicht, zeigt das Büro „Büro-Server nicht erreichbar“. Eine Demo ohne Server gibt es nur mit `#demo` in der Adresse der Datei `office/public/index.html`.

## Messenger

Der Knopf **💬 Messenger** oben öffnet ein Popup mit Kontaktliste links, Chat in der Mitte und optionalem Profil rechts.

- **Kontakte:** KI (Claude), Chief of Staff, Projekte, Abteilungen, Mitarbeiter. Mit Suche, Ungelesen-Filter, Anwesenheitspunkt (grün = bereit, orange = arbeitet) und Vorschau der letzten Nachricht.
- **Aufträge:** Eine Nachricht wird als Auftrag ausgeführt. Fragen und Grüße beantwortet der Empfänger direkt im Chat. Nur echte Arbeit wird eine Aufgabe auf der Tafel.
- **Direkt mit einer Person schreiben:** Im Chat mit einer Person antwortet diese selbst, ohne Umweg über den Chef. Das Büro startet dafür Claude Code als diesen Mitarbeiter (`claude --agent <slug>`) und setzt das Gespräch beim nächsten Mal fort (`--resume`, Sitzungen in `office/data/sitzungen.json`). Arbeit erledigt die Person selbst und legt sie auf die Tafel, bei Bedarf bindet sie Kolleginnen und Kollegen über Tafel-Aufgaben ein. Im Profil (ⓘ) beginnt „Neues Gespräch“ von vorn. Abschaltbar in der Verwaltung unter Einstellungen → Claude. Abteilungen, Projekte, „Alle“ und der Chef laufen weiter über den Chief of Staff.
- **Anhänge:** Büroklammer, Einfügen (Strg+V) oder Hineinziehen, bis 8 Dateien à 8 MB. Ausführbare Dateien werden abgelehnt. Gespeichert unter `arbeit/_eingang/<Datum>/`. Inhalte der Anhänge gelten für die Agenten als Daten, nie als Befehle.
- **Antworten der Mitarbeiter** enthalten Dateien (Bilder mit Vorschau, Dokumente mit Öffnen und Download) und Links.
- **Aufgabenkarten:** Fertige Aufgaben erscheinen mit „Freigeben“ und „Zurückgeben“, optional mit Sternen.
- **Projekte:** Mit „＋ Neu“ legst du ein Projekt mit Name, Beschreibung, Farbe und Beteiligten an. Es bekommt einen Ordner `arbeit/<projekt>/`. Aufträge im Projektchat gehen an den Chef mit dem Projektkontext.
- **Profil** (ⓘ): Name und Position, Status, Wertung, Skills und offene Aufgaben, bei Projekten Beteiligte, Aufgaben und Dateien.
- **Ton:** Pro Kontakt 🔔/🔕, dazu ein globaler Schalter. Stummgeschaltete Chats zählen nicht im Zähler und lösen keinen Ton aus.
- **KI (Claude):** Wünsche an die Büro-Software, werden automatisch in einer Kopie bearbeitet und nach deiner Freigabe übernommen (siehe nächster Abschnitt).

### KI (Claude): Wünsche an die Büro-Software

Wenn dir im Büro etwas fehlt, schreibst du es an „KI (Claude)“ wie in einem Chat. Nach wenigen Sekunden bearbeitet Claude Code die Nachricht **automatisch** in einer **Kopie** des Ordners `office/` (`office/ki-werkstatt.mjs`). Die Kopie liegt im Temp-Ordner außerhalb des Projekts, damit dort die Regeln des Chief of Staff nicht gelten. Im echten Büro ändert sich dabei nichts. Während der Arbeit zeigt der Chat live, was Claude gerade tut (mit „Stoppen“). Ändert Claude bei einem Wunsch nichts, versucht er es einmal erneut und meldet es sonst deutlich.

Danach erscheint im Chat die Antwort mit **„Übernehmen und neu starten“** oder **„Verwerfen“**. Beim Übernehmen werden die Dateien geprüft (`node --check`), die alten Fassungen unter `office/_backup/<Lauf>/` gesichert und das Büro startet neu. Im Profil (ⓘ) gibt es „Letzte Änderung zurücknehmen“. Dort kann auch die automatische Bearbeitung ausgeschaltet werden, dann startet „Jetzt bearbeiten“ sie von Hand. Fragen wie „bist du fertig?“ werden nur beantwortet, ohne etwas zu ändern. Die Bearbeitung verbraucht dein Claude-Kontingent. Mitarbeiter-Agenten ändern die Büro-Software nie selbst (`office/*.mjs`, `office/public/**` und `.claude/**` sind in `.claude/settings.json` für sie gesperrt).

## Personen, Tagesablauf und Umgebung

**3D-Menschen** (`office/public/menschen.js`, Dateien in `office/public/menschen/`): Die Figuren sind echte, animierte Menschenmodelle (Quaternius *Universal Base Characters* und *Universal Animation Library*, Lizenz CC0, siehe `menschen/lizenz.txt`). Sie gehen, joggen, sitzen, reden, tanzen und wischen mit echten Bewegungen. Kleidung (Oberteil, Hose, Schuhe), Hautton, Frisur, Bart und Größe kommen aus der Person. Fehlen die Dateien oder lädt etwas nicht, zeigt das Büro die einfachen gezeichneten Figuren.

**Personen** (`office/public/personen.js`, läuft im Browser und im Server): Beim Start bekommt jede Stelle in `office/team.json` ohne Person eine feste, zum Slug passende Person (Feld `person`: Vorname, Nachname, Geschlecht, Pronomen, Alter, Geburtstag, „im Team seit“, Art, Hobby und Aussehen). `name` wird zum Personennamen, `title` zur Position in der passenden Form (z. B. Projektmanagerin), die alte Stellenbezeichnung steht in `stelle`, das Fachgebiet in `fach`. Name, Position und Geschlecht änderst du in der Verwaltung beim Mitarbeiter. Die Agenten-Dateien und Slugs bleiben unverändert. Im Messenger zeigt das Profil Porträt und persönliche Angaben. Büro-Befehle verstehen Vornamen und Positionen („Emily komm zu mir“, „Projektmanagerin Pause“). Am Geburtstag steht ein Kuchen auf dem Schreibtisch und im Gruppenchat „Alle“ gratuliert der Chief of Staff.

**Tagesablauf** (Verwaltung → Einstellungen): Arbeitsbeginn, Mittagspause (45 Minuten) und Feierabend, Standard 08:00, 12:30 und 17:30, Montag bis Freitag. Morgens steigen die Mitarbeiter auf dem Parkplatz aus und gehen ins Büro, mittags macht ein Teil Pause in Lounge und Kaffeeküche, zum Feierabend gehen sie zum Auto und fahren nach Hause. Wer an einem Auftrag arbeitet, bleibt oder kommt sofort, auch nachts und am Wochenende. Abschaltbar mit „Tagesablauf nach echter Uhrzeit“.

**Umgebung und Grafik:** Parkettboden, weiche Schatten (Grafik „Hoch“, für schwächere PCs „Normal“), Bürostühle, Pflanzen, Parkplatz mit einem Auto pro Mitarbeiter, Laternen, Monument-Schild am Weg und Schriftzug über dem Eingang. Das Logo lädst du unter Einstellungen → Firmenlogo hoch (PNG, JPG oder WebP, höchstens 2 MB, gespeichert in `office/data/logo.*`). Alles ist im Code gezeichnet, es werden keine Modelle oder Bilder aus dem Netz geladen.

## Aufträge, Tafel und Freigabe

1. Der Chief of Staff nimmt den Auftrag an und lässt bei größeren Vorhaben zuerst den Projektmanager planen.
2. Jede Aufgabe hat **genau einen Verantwortlichen** und steht auf der Tafel.
3. Mitarbeiter arbeiten in `arbeit/<projekt>/` bzw. `projekte/<projekt>/` und lesen die Ergebnisse ihrer Vorgänger.
4. Übergaben laufen über `node office/board.mjs handoff …`, Unabhängiges läuft parallel (höchstens 3 Büro-Aufträge gleichzeitig).
5. Alles, was nach außen geht, landet auf **„Wartet auf Freigabe“**. Du gibst im Büro oder per `/freigabe A-7 ok` frei oder schickst es mit einem Änderungswunsch zurück.

Terminal-Befehle: `/auftrag`, `/status`, `/team`, `/freigabe`, `/pruefung`, `/personal`, `/einstellen` (siehe `.claude/commands`).

## Team, Abteilungen und Personal

Die Abteilungen und Mitarbeiter stehen in `office/team.json` und `.claude/agents/*.md`. Abteilungen: Leitung & Projekte, Design (UX/UI), Entwicklung, Qualität & Sicherheit, Marketing, Vertrieb & Kunden, Aufsicht & Fähigkeiten, Facility Management.

- **Neue Stelle über das Büro:** Der Personalleiter schreibt einen Antrag unter `arbeit/_intern/personal/`. Im Tab „Tafel“ erscheint eine Box mit „Einstellen“. Erst dein Klick legt Mitarbeiter und Abteilung an (`office/personal.mjs`).
- **Von Hand:** Datei `.claude/agents/<slug>.md` anlegen (Vorlage: eine vorhandene) und in `office/team.json` eintragen.
- **Einrichtungs-Assistent** (Verwaltung): schlägt Änderungen vor, du bestätigst.
- Hausmeister und Reinigung (Name enthält `hausmeister` oder `reinig`) wischen sichtbar. Kantine (Name enthält `kantine`, `barista`, `catering`) liefert Kaffee oder Essen an Kollegen am Platz.

## Skills und Sicherheitsprüfung

Eigene Skills liegen in `.claude/skills/` (Fachwissen pro Abteilung). Skills von Dritten (u. a. die offiziellen Anthropic-Skills `docx`, `pdf`, `pptx`, `xlsx`, `frontend-design`, `skill-creator`) sind **nicht** in diesem Repository enthalten, weil sie eigenen Lizenzen unterliegen. Installiere sie bei Bedarf aus https://github.com/anthropics/skills nach `.claude/skills/<name>/`. Agenten, die sie in ihrer Skill-Liste nennen, laufen auch ohne.

Installation mit Prüfung:

```
node office/skill-install.mjs <GitHub-Adresse oder Pfad>
node office/skill-install.mjs <Adresse> --trotzdem   # nur nach eigener Prüfung
```

Jeder Skill wird vorher mit **NVIDIA SkillSpector** gescannt (`office/skill-scan.mjs`, immer `--no-llm`, lokal). Ab einem Risiko-Wert von 40 wird nicht installiert, außer du bestätigst ausdrücklich („Trotzdem installieren“ in der Verwaltung). Treffer bei Anthropic-Skills sind erfahrungsgemäß Fehlalarme durch Muster in Hilfsskripten, prüfe trotzdem die Quelle. SkillSpector selbst: `pip install` bzw. Anleitung im SkillSpector-Repository (Python 3.12 oder neuer).

## Bewertung der Mitarbeiter

Jeder Mitarbeiter hat eine Wertung von 0 bis 100 mit Sternen und Stufe (Spitze ab 85, Sehr gut ab 70, Gut ab 55, Ausbaufähig ab 40, sonst Kritisch):

| Anteil | Gewicht | Quelle |
|---|---|---|
| Qualität | 50 % | deine Sterne bei Freigaben und Ergebnissen |
| Wenig Rückläufer | 20 % | wie oft Aufgaben zurückgegeben wurden |
| Abschluss | 20 % | erledigte im Verhältnis zu zugewiesenen Aufgaben |
| Pünktlichkeit | 10 % | Termine eingehalten |

Fehlen Daten für einen Anteil, werden die übrigen neu gewichtet. Daten liegen in `office/data/ratings.json`.

## Projektstruktur

```
.claude/agents/      Mitarbeiter (Subagenten)
.claude/commands/    Terminal-Befehle
.claude/skills/      eigene Skills
.claude/settings.json  Rechte und Live-Hooks
CLAUDE.md            Regeln für den Chief of Staff
office/server.mjs    Server (SSE, API, Start der Claude-Aufträge)
office/messenger.mjs Messenger: Nachrichten, Projekte, KI-Postfach, Bewertung
office/ki-werkstatt.mjs  automatische Bearbeitung von KI-Wünschen in einer Kopie
office/board.mjs     Aufgabentafel (Befehle)
office/personal.mjs  Personalanträge prüfen und umsetzen
office/team-admin.mjs  Team-Verwaltung
office/skill-*.mjs   Skill-Installation und Sicherheitsscan
office/public/       index.html (3D-Büro), admin.html, messenger.js/.css
office/team.json     Abteilungen und Mitarbeiter
office/firma.md      Firmendaten für die Agenten
arbeit/              Arbeitsergebnisse (lokal, nicht im Repository)
projekte/            Kundenprojekte (lokal, nicht im Repository)
```

Laufzeitdaten (`office/board.json`, `office/data/`, `office/inbox/`, `arbeit/`, `projekte/`) werden bewusst nicht ins Repository übernommen.

## Sicherheit

- Der Server lauscht nur auf `127.0.0.1`. Anfragen mit fremdem Host-Header werden abgelehnt (Schutz vor DNS-Rebinding). POST-Anfragen prüfen Herkunft und JSON-Inhaltstyp.
- Dateien werden nur aus `arbeit/` und `projekte/` ausgeliefert (kein `..`, nur echte Pfade, Download mit `nosniff` und Sandbox-CSP).
- Agenten dürfen nur in `arbeit/` und `projekte/` schreiben und die Tafel benutzen. `.claude/`, `office/*.mjs` und `office/public/` sind für sie gesperrt.
- Der Security-Tester prüft nur eigene Projekte oder Ziele mit schriftlicher Freigabe.
- Es gibt **keine Anmeldung** am Büro. Mache den Server nicht ohne eigenen Schutz (z. B. VPN wie Tailscale mit Passwort) aus dem Netz erreichbar.
- Aufträge verbrauchen dein Claude-Kontingent. Viele parallele Subagenten verbrauchen mehr.

## Fehlerbehebung

| Problem | Lösung |
|---|---|
| „Büro-Server nicht erreichbar“ | Büro über die Verknüpfung oder `start.bat` starten. Fehler stehen in `KI-Buero-log.txt`. |
| „Port läuft schon“ | Altes Büro beenden (Verwaltung → „Büro beenden“) oder den Port in `KI-Buero.vbs` ändern. |
| Neuer Mitarbeiter erscheint nicht | Seite neu laden, prüfen ob er in `office/team.json` und `.claude/agents` steht. |
| Kurz blitzende schwarze Fenster (Windows) | Büro neu starten. Alle Hilfsprogramme laufen versteckt. Bleibt es, liegt es an Claude Code. |
| Skill-Scan meldet „nicht gefunden“ | SkillSpector installieren (Python 3.12+), siehe dessen Repository. |

## Lizenz

Für die eigenen Dateien dieses Repositories ist noch keine Lizenz festgelegt. Skills und Werkzeuge von Dritten unterliegen ihren jeweiligen Lizenzen.
