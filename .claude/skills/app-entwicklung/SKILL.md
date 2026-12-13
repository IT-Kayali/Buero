---
name: app-entwicklung
description: Arbeitsweise der Agentur für native und plattformübergreifende Mobile-Apps (iOS mit Swift/SwiftUI, Android mit Kotlin/Jetpack Compose, React Native mit Expo, Flutter/Dart). Enthält Technologiewahl, Projektaufbau, Datenschutz und Berechtigungen, Barrierefreiheit, App-Tests auf Emulatoren und Geräten sowie die Vorbereitung (nicht Durchführung) von Store-Einreichungen. Nutze den Skill immer, wenn eine App für Smartphone oder Tablet geplant, gebaut, getestet oder für App Store bzw. Google Play vorbereitet wird, auch wenn nur „mach daraus eine App“, „Android-Version“ oder „Push-Benachrichtigungen“ gesagt wird.
license: Eigener Entwurf der Agentur (Personalleiter, 12.12.2026), kostenlos, interne Nutzung
---

# App-Entwicklung (nativ und plattformübergreifend)

Ziel: Kunden bekommen eine App, die zum Budget passt, in beiden Stores zugelassen werden kann und sich warten lässt. Die teuerste Fehlentscheidung ist die falsche Technologie. Deshalb steht die Technologiewahl am Anfang und wird begründet.

## 1. Erst prüfen: Braucht es wirklich eine App?
Reicht eine responsive Website oder PWA (Offline, Startbildschirm, Web-Push), ist das günstiger. Dann zurück an `software-architekt` und `frontend-entwickler`. Eine echte App lohnt sich bei Store-Präsenz, intensiver Gerätenutzung (Kamera, Bluetooth, NFC, Hintergrundortung), Offline-Daten oder In-App-Käufen.

## 2. Technologiewahl (Empfehlung mit Begründung in `arbeit/<projekt>/app/technik.md`)
| Option | Gut wenn | Beachten |
|---|---|---|
| React Native + Expo | Team kennt JavaScript/React, eine Codebasis, Web-Know-how der Agentur nutzbar | Native Module für Spezialfunktionen nötig |
| Flutter | einheitliches Design auf beiden Plattformen, viel eigene UI | Dart als zusätzliche Sprache |
| Swift/SwiftUI bzw. Kotlin/Compose | maximale Leistung, neueste Plattformfunktionen, nur eine Plattform | zwei Codebasen = etwa doppelter Aufwand |
Standard für KMU-Kunden der Agentur ist eine plattformübergreifende Lösung, außer es gibt einen klaren Grund dagegen. Entscheidung trifft der `software-architekt` mit dir, der Inhaber gibt frei.

## 3. Werkzeuge und Grenzen der Arbeitsumgebung
- Prüfe zuerst, was installiert ist (`node -v`, `npx expo --version`, `flutter --version`, `java -version`, Android SDK). Fehlt etwas, melde es dem Chief of Staff, statt global Software zu installieren.
- **iOS-Builds brauchen macOS mit Xcode.** Auf Windows kannst du iOS-Code schreiben, aber nicht bauen oder signieren. Lösungen (Mac, Cloud-Build wie EAS Build oder Codemagic) schlägst du nur vor. Konten und Kosten entscheidet der Inhaber.
- Store-Konten (Apple Developer, Google Play Console), Signierschlüssel, Zertifikate und API-Schlüssel nimmst du nicht entgegen und legst sie nie im Repository ab. Platzhalter und `.env.example` sind in Ordnung.

## 4. Projektaufbau
- Code unter `projekte/<projekt>/app/`. TypeScript bei React Native, strikte Lints, Ordner nach Funktionen (features/), nicht nach Dateityp.
- Daten kommen über die API des `backend-entwickler`. Die App enthält keine Geschäftslogik, die nur serverseitig sicher ist (Preise, Rechte).
- Offline: lokale Speicherung bewusst wählen (SQLite, MMKV, Room, Core Data) und Synchronisationskonflikte beschreiben.
- Sensible Daten (Tokens) nur im sicheren Speicher (Keychain / Android Keystore, z. B. `expo-secure-store`), nie in AsyncStorage oder SharedPreferences im Klartext.
- Mehrsprachigkeit von Anfang an (Deutsch, Englisch, Arabisch mit RTL-Layout).

## 5. Datenschutz und Berechtigungen
- Nur Berechtigungen anfordern, die eine Funktion wirklich braucht, und erst in dem Moment, in dem sie gebraucht wird, mit verständlichem Begründungstext (iOS `Info.plist` Usage Descriptions, Android Runtime Permissions).
- Analytics, Crash-Reporting und Werbe-IDs nur nach Einwilligung (DSGVO, § 25 TDDDG). Eingesetzte SDKs mit Datenflüssen auflisten, weil Apple (Privacy Nutrition Label, Privacy Manifest) und Google (Data Safety) das verlangen. Rechtliche Texte und die App-Datenschutzerklärung macht der `rechtstexte-assistent`.

## 6. Barrierefreiheit
WCAG 2.2 AA gilt sinngemäß auch für Apps (BFSG, EN 301 549). Prüfe: Beschriftungen für Screenreader (VoiceOver, TalkBack: `accessibilityLabel`, `contentDescription`, `Semantics`), Touch-Ziele mindestens 44×44 pt bzw. 48×48 dp, dynamische Schriftgröße, Kontraste, keine reine Farbcodierung. Details im Skill `barrierefreiheit-wcag`.

## 7. Testen (auch für den `qa-tester`)
- Unit-Tests (Jest, flutter_test, XCTest, JUnit) für Logik. UI- bzw. End-to-End-Tests mit Maestro, Detox, Espresso oder XCUITest, je nach Stack.
- Testmatrix in `arbeit/<projekt>/app/testplan.md`: mindestens ein kleines und ein großes Display, aktuelle und vorletzte Betriebssystemversion, Hoch- und Querformat, Dunkelmodus, große Schrift, Offline/schwaches Netz, Berechtigung verweigert, App aus dem Hintergrund fortsetzen.
- Emulator/Simulator reicht für die Entwicklung. Vor einer Freigabe auf echten Geräten testen lassen (Inhaber oder Kunde), Ergebnis dokumentieren.

## 8. Store-Vorbereitung (nie selbst einreichen)
In `arbeit/<projekt>/app/store.md` vorbereiten: App-Name, Kurz- und Langbeschreibung (Texte vom `content-texter`), Screenshot-Liste, Altersfreigabe-Fragebogen, Datenschutz-Angaben, Versionsnummer und Build-Nummer, Prüfliste der Store-Richtlinien (z. B. Login mit Apple bei Drittanbieter-Login, Kontolöschung in der App, kein Verweis auf externe Bezahlung bei digitalen Gütern). Einreichen, Veröffentlichen und Bezahlen der Entwicklerkonten macht nur der Inhaber.

## 9. Ergebnis
- Code: `projekte/<projekt>/app/` mit README (Start, Build, Umgebungsvariablen).
- Doku: `arbeit/<projekt>/app/` mit technik.md, testplan.md, store.md und offenen Punkten.
- Übergabe an `qa-tester`, danach `security-tester` (Speicherung, Netzwerk, Zertifikate) und `barrierefreiheit-pruefer`.
