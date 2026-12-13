---
name: wordpress-entwicklung
description: Arbeitsweise der Agentur für individuelle WordPress-Entwicklung. Gilt für eigene Plugins (PHP), Block-Themes und Child-Themes, eigene Gutenberg-Blöcke (block.json, React), theme.json, Elementor-Erweiterungen, WooCommerce-Anpassungen per Hooks, REST-API-Endpunkte, WP-CLI, Updates, Migrationen und Härtung, mit WordPress Coding Standards und sicherem Code. Nutze den Skill immer, wenn in WordPress oder WooCommerce Code geschrieben, geprüft, aktualisiert oder migriert wird, auch wenn nur „Plugin anpassen“, „Funktion in WordPress einbauen“, „Seite umziehen“ oder „Woo-Checkout ändern“ gesagt wird.
license: Eigener Entwurf der Agentur (Personalleiter, 12.12.2026), kostenlos, interne Nutzung
---

# WordPress-Entwicklung

Ziel: WordPress-Seiten der Kunden bleiben jahrelang updatefähig, sicher und für andere Entwickler verständlich. Individueller Code ist bei WordPress der größte Wartungsfaktor. Deshalb gilt: so wenig Code wie nötig, sauber gekapselt und dokumentiert.

## 1. Entscheidungsreihenfolge
1. **Bordmittel und Einstellungen** (Core-Blöcke, Block-Patterns, theme.json, Elementor-Bordmittel)
2. **Gepflegtes Plugin** aus wordpress.org: Letzte Aktualisierung höchstens 6 Monate alt, mit der aktuellen WP-Version getestet, aktive Installationen nennen, Lizenz GPL-kompatibel. Kostenpflichtige Plugins nur vorschlagen, nie kaufen.
3. **Eigener Code** als eigenes Plugin (Funktionen) oder Child-/Block-Theme (Darstellung). Nie den Core, nie fremde Plugins oder das Eltern-Theme direkt ändern, denn das nächste Update überschreibt es.
- Faustregel: Funktionen, die einen Theme-Wechsel überleben müssen (Custom Post Types, Shortcodes, REST-Endpunkte), gehören in ein Plugin, nicht in die `functions.php`.

## 2. Code-Regeln
- WordPress Coding Standards (WPCS). Prüfung mit `phpcs --standard=WordPress`, falls installiert, sonst melden.
- Präfix für alles Globale (Funktionen, Optionen, Hooks, Handles), z. B. `itk_`, oder PHP-Namespaces.
- Mindestversionen im Plugin-Header (`Requires at least`, `Requires PHP`) und Textdomain für Übersetzungen (`__()`, `esc_html__()`). Die Agentur arbeitet in Deutsch, Englisch und Arabisch, also RTL bei Themes beachten.
- Skripte und Styles nur über `wp_enqueue_script/style` und nur auf Seiten, die sie brauchen.
- Datenbank nur über `$wpdb->prepare()` oder WP-APIs (Options, Post Meta, Custom Tables nur mit Begründung). Größere eigene Tabellen und Datenmigrationen stimmst du mit dem `datenbank-experte` ab.

## 3. Sicherheit (Pflicht in jedem Code)
- **Eingaben bereinigen:** `sanitize_text_field`, `absint`, `sanitize_email` usw.
- **Ausgaben escapen:** `esc_html`, `esc_attr`, `esc_url`, `wp_kses_post`, direkt bei der Ausgabe.
- **Nonces** bei Formularen und AJAX (`wp_nonce_field`, `check_admin_referer`, `check_ajax_referer`).
- **Rechte prüfen:** `current_user_can()` vor jeder Aktion. REST-Routen immer mit `permission_callback` (nie `__return_true` bei schreibenden Routen).
- Kein `eval`, keine Datei-Uploads ohne Typprüfung, keine Zugangsdaten im Code (`wp-config.php` oder Umgebungsvariablen).
- Härtung als Empfehlung: `DISALLOW_FILE_EDIT`, Login-Schutz, 2FA für Admins, minimale Rollen. Danach Übergabe an `security-tester`.

## 4. Blöcke und Themes
- Neue Themes als Block-Theme mit `theme.json` (Farben, Schriften, Abstände als Design-Tokens vom `ui-designer`). Bestehende klassische oder Elementor-Seiten nicht ohne Auftrag umbauen.
- Eigene Blöcke mit `block.json` und `@wordpress/scripts`. Möglichst dynamische Blöcke (Ausgabe in PHP), wenn sich das Markup später ändern kann.
- Barrierefreiheit (WCAG 2.2 AA, Skill `barrierefreiheit-wcag`): semantisches HTML, Tastaturbedienung, Kontraste aus theme.json prüfen.

## 5. WooCommerce
- Anpassungen nur per Hooks und Filter oder Template-Overrides im Child-Theme (`woocommerce/`-Ordner). Overrides dokumentieren, weil sie bei Woo-Updates veralten.
- HPOS-Kompatibilität (High-Performance Order Storage) deklarieren und Bestellungen nur über `wc_get_order()` lesen, nie direkt aus `wp_posts`.
- Preise, Steuern und rechtliche Pflichtangaben (Button „zahlungspflichtig bestellen“, Widerruf) ändern nur nach Rücksprache. Rechtliches geht an den `rechtstexte-assistent`.

## 6. Umgebungen, Updates, Migration
- Gearbeitet wird nur lokal oder auf einer Staging-Kopie unter `projekte/<projekt>/`. Live-Seiten, Plesk/IONOS-Zugänge und Produktivdatenbanken fasst du nicht an. Deployment macht der Inhaber bzw. der `devops-engineer` nach Freigabe.
- Vor Updates oder Migration: Backup vorhanden? (Beim Inhaber erfragen, nicht selbst anlegen auf Live.) Update-Reihenfolge und Testliste schreiben.
- Umzug/Domainwechsel: `wp search-replace` (serialisierte Daten!) nur auf der Kopie, mit `--dry-run` zuerst.
- Personenbezogene Daten (Kunden, Bestellungen, Formulareinträge) in Datenbank-Kopien nur mit Freigabe des Inhabers. Sonst anonymisierte Testdaten.

## 7. Ergebnis und Doku
- Code unter `projekte/<projekt>/wordpress/` (Plugin- bzw. Theme-Ordner).
- `arbeit/<projekt>/wordpress.md`: Aufbau (Theme, Plugins mit Version und Grund), eigene Hooks und Einstellungen, Update- und Pflegehinweise für den Kunden, offene Punkte.
- Testhinweise für den `qa-tester` (Seiten, Rollen, Bestellablauf) und danach Übergabe an `security-tester`.
