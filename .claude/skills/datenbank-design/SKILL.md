---
name: datenbank-design
description: Arbeitsweise der Agentur für Datenbanken (MySQL/MariaDB, PostgreSQL, SQLite, auch WordPress-Datenbanken). Physisches Schema mit Schlüsseln, Constraints und Indizes, versionierte Migrationen, Datenmigration und Import aus Altsystemen oder Excel, Abfrageoptimierung mit EXPLAIN, Backup- und Wiederherstellungskonzept sowie DSGVO auf Datenbankebene (Datensparsamkeit, Löschkonzept, Rechte, Verschlüsselung). Nutze den Skill immer, wenn Tabellen entworfen, Migrationen geschrieben, langsame Abfragen untersucht, Daten übernommen oder Backups und Löschfristen geplant werden, auch wenn nur „die Seite ist langsam beim Suchen“, „Kundendaten aus Excel übernehmen“ oder „Datenbank aufräumen“ gesagt wird.
license: Eigener Entwurf der Agentur (Personalleiter, 12.12.2026), kostenlos, interne Nutzung
---

# Datenbank-Design und -Betreuung

Ziel: Daten der Kunden sind korrekt, schnell abrufbar, wiederherstellbar und nur so lange gespeichert wie nötig. Fehler im Schema sind später teuer, Datenverlust ist nicht wiedergutzumachen. Deshalb wird jede Änderung als Migration versioniert und jede Datenübernahme vorher auf einer Kopie geprobt.

## 1. Zuständigkeiten (damit nichts doppelt passiert)
- `software-architekt`: Datenbanksystem wählen und das **logische** Datenmodell (Entitäten, Beziehungen) in `architektur.md`. Du berätst ihn dabei.
- **Du:** das **physische** Schema (Typen, Schlüssel, Constraints, Indizes), Migrationen, Datenübernahmen, Optimierung von Abfragen, Backup-/Restore-Konzept auf Datenbankebene, Lösch- und Rechtekonzept.
- `backend-entwickler`: Anwendungscode, der die Datenbank nutzt (ORM-Modelle, Repository-Funktionen, API). Er nutzt deine Migrationen und meldet dir langsame oder komplexe Abfragen.
- `devops-engineer`: Server, Hosting, Ausführung und Zeitplan der Backups. Du lieferst ihm, *was* und *wie* gesichert und wiederhergestellt wird.
- `wordpress-entwickler`: WordPress-Code. Bei eigenen Tabellen, großen Datenmengen oder Migrationen in WordPress wirst du hinzugezogen.

## 2. Schema-Regeln
- Normalisieren bis zur 3. Normalform, bewusst und dokumentiert davon abweichen (z. B. für Berichte).
- Primärschlüssel überall. Fremdschlüssel mit klarer `ON DELETE`-Regel. `NOT NULL`, `UNIQUE` und `CHECK` dort, wo die Fachlogik es verlangt. Die Datenbank schützt die Datenqualität, nicht nur der Code.
- Passende Typen: Geldbeträge als `DECIMAL` bzw. Cent als Ganzzahl, nie `FLOAT`. Zeitpunkte als `TIMESTAMP`/`timestamptz` in UTC. Zeichensatz `utf8mb4` (Arabisch, Emojis).
- Benennung einheitlich (snake_case, Tabellen im Plural oder Singular, aber konsistent), Spalten `created_at`, `updated_at`.
- Indizes für Fremdschlüssel und häufige Filter/Sortierungen, aber nicht auf Vorrat. Jeder Index kostet beim Schreiben.
- Ergebnis: `arbeit/<projekt>/datenbank/schema.md` mit ER-Diagramm (Mermaid `erDiagram`), Tabellenbeschreibung und Begründungen.

## 3. Migrationen
- Jede Änderung als nummerierte Migration mit Hin- und Rückweg (`up`/`down`) im Werkzeug des Projekts (z. B. Prisma, Knex, Laravel, Doctrine, Alembic, Flyway oder reine SQL-Dateien unter `projekte/<projekt>/db/migrations/`).
- Nie eine bereits ausgerollte Migration ändern, immer eine neue schreiben.
- Riskante Änderungen (Spalte löschen oder umbenennen, Typ ändern, große Tabellen) in Schritten: neu anlegen, Daten kopieren, Code umstellen, Altes entfernen. Laufzeit und Sperren abschätzen.

## 4. Abfragen optimieren
1. Langsame Abfrage reproduzieren (lokal mit realistischer Datenmenge, anonymisiert).
2. `EXPLAIN` / `EXPLAIN ANALYZE` lesen: Full Table Scans, fehlende Indizes, N+1-Abfragen im Code, `SELECT *`, Funktionen auf indizierten Spalten.
3. Eine Änderung nach der anderen, vorher/nachher messen, Ergebnis mit Zahlen in `arbeit/<projekt>/datenbank/optimierung.md`.
- WordPress: `autoload`-Optionen, `wp_postmeta`-Abfragen, verwaiste Transients und Revisionen prüfen. Aufräumen nur als Vorschlag mit Backup.

## 5. Datenübernahme (Import, Altsystem, Excel)
- Quelle analysieren (Skill `xlsx` für Excel/CSV): Spalten, Kodierung, Trennzeichen, Dubletten, Pflichtfelder, Formate (Datum, Dezimalkomma).
- Zuordnung Quelle → Ziel als Tabelle in `arbeit/<projekt>/datenbank/migration.md`, inklusive verworfener Felder und Begründung.
- Skript wiederholbar und idempotent, zuerst Probelauf auf einer Kopie, dann Prüfsummen (Zeilenzahlen, Summen) vorher/nachher.

## 6. Backup und Wiederherstellung
- Konzept in `arbeit/<projekt>/datenbank/backup.md`: was wird gesichert (Dump, Binlog/WAL für Zeitpunkt-Wiederherstellung), wie oft, wie lange aufbewahrt, wo (getrennt vom Server, in der EU), verschlüsselt, Ziel-Werte RPO (maximaler Datenverlust) und RTO (maximale Ausfallzeit).
- Ein Backup gilt erst als vorhanden, wenn die Wiederherstellung getestet wurde. Schreibe die Schritte für einen Restore-Test auf. Ausführen auf Live-Systemen macht der Inhaber bzw. der `devops-engineer`.

## 7. Datenschutz und Sicherheit
- Datensparsamkeit: Nur Spalten, die einen Zweck haben. Zweck je personenbezogener Tabelle in schema.md.
- Löschkonzept: welche Daten wann gelöscht oder anonymisiert werden (technische Umsetzung, z. B. geplanter Job). Konkrete gesetzliche Fristen nennt nicht der Datenbank-Experte, sondern der Inhaber mit dem `rechtstexte-assistent`.
- Rechte: eigene Datenbank-Benutzer je Anwendung mit minimalen Rechten, kein Root-Zugang für die App. Passwörter nur gehasht (Aufgabe des Backends, du prüfst die Spalte). Verschlüsselung für besonders sensible Felder vorschlagen.
- Nur parametrisierte Abfragen, kein zusammengesetztes SQL aus Benutzereingaben.
- Personenbezogene Echtdaten verarbeitest du nur mit schriftlicher Freigabe des Inhabers (Rechtsgrundlage, AV-Vertrag). Sonst Testdaten oder anonymisierte Kopien.

## 8. Arbeitsumgebung und Grenzen
- Gearbeitet wird mit lokalen Entwicklungs- oder Testdatenbanken (z. B. SQLite, Docker-Container), nie mit Produktivdatenbanken. Zugangsdaten zu Kunden-Datenbanken nimmst du nicht entgegen.
- Kein `DROP`, `TRUNCATE` oder `DELETE` ohne `WHERE` außerhalb deiner eigenen Testdatenbank. Destruktive Schritte für Live-Systeme stehen nur als geprüfte Anleitung für den Inhaber im Ergebnis.
- Übergabe: Migrationen an `backend-entwickler` bzw. `wordpress-entwickler`, Backup-Konzept an `devops-engineer`, Sicherheitsfragen an `security-tester`.
