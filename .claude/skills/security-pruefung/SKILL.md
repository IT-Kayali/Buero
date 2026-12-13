---
name: security-pruefung
description: Defensive Sicherheitsprüfung eigener Projekte nach OWASP Top 10: Code-Review, Konfiguration, Abhängigkeiten, Header, Secrets. Nur eigene Systeme oder mit schriftlicher Freigabe.
---
# Sicherheitsprüfung (nur defensiv, nur eigene Projekte)

**Grenze:** Nur Projekte der eigenen Firma im Ordner `projekte/`. Fremde oder Live-Systeme nur mit schriftlicher Freigabe des Inhabers für genau dieses Ziel. Keine Exploits, keine Scans fremder Server.

**Checkliste**
1. Zugriffskontrolle: Rechte serverseitig geprüft, keine Prüfung nur im Browser.
2. Eingaben: Validierung, parametrisierte Datenbankabfragen, Ausgabe-Escaping (XSS), Datei-Upload begrenzt.
3. Authentifizierung: Passwörter gehasht (bcrypt/argon2), Sitzungen mit Secure/HttpOnly/SameSite, Ratenbegrenzung, keine Standardpasswörter.
4. Secrets: Keine Schlüssel im Code oder Git-Verlauf, `.env` ignoriert.
5. Abhängigkeiten: Veraltete oder bekannte verwundbare Pakete (`npm audit`, `pip-audit`, nur wenn freigegeben).
6. Header: CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Frame-Schutz; CORS nicht auf `*` bei Anmeldung.
7. Fehlerseiten ohne Interna; Logs ohne Passwörter und Tokens.
8. DSGVO: Datenminimierung, Speicherorte, Löschkonzept.

**Bericht:** `arbeit/<projekt>/security/bericht.md` mit Befund, Risiko (kritisch/hoch/mittel/niedrig), Fundstelle (Datei:Zeile) und konkreter Behebung.
