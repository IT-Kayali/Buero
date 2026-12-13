---
name: barrierefreiheit-wcag
description: Prüft und baut Barrierefreiheit nach WCAG 2.2 AA und BFSG: Kontrast, Tastatur, Screenreader, Formulare, Alternativtexte.
---
# Barrierefreiheit (WCAG 2.2 AA)

- **Struktur:** Eine `h1`, logische Überschriften, Landmarks (`header`, `nav`, `main`, `footer`), Sprache im `lang`-Attribut.
- **Kontrast:** Text 4,5:1, großer Text und UI-Elemente 3:1. Information nie nur über Farbe.
- **Tastatur:** Alles bedienbar, sichtbarer Fokus, sinnvolle Reihenfolge, Skip-Link, keine Fokusfallen.
- **Bilder & Medien:** Aussagekräftige `alt`-Texte, dekorative leer; Videos mit Untertiteln.
- **Formulare:** Sichtbare Labels, Fehlermeldungen in Text mit Hinweis zur Lösung, `autocomplete`.
- **Zielgrößen:** Mindestens 24×24 px, besser 44 px. Bewegung respektiert `prefers-reduced-motion`.
- **ARIA nur wenn nötig;** natives HTML zuerst.
- **Prüfen:** Tastaturtest, Zoom 200 %, Screenreader-Stichprobe; automatisiert mit Playwright und axe-core, falls vorhanden.
- **Bericht:** `arbeit/<projekt>/a11y/bericht.md`: WCAG-Kriterium, Fundstelle, Problem, Lösung. Keine Rechtsberatung zum BFSG.
