---
name: performance-cwv
description: Optimiert Ladezeit und Core Web Vitals (LCP, INP, CLS): Bilder, Fonts, Caching, JavaScript-Größe.
---
# Performance & Core Web Vitals

Ziele: LCP unter 2,5 s, INP unter 200 ms, CLS unter 0,1 (Mobil).

1. **Messen zuerst:** Lighthouse oder Playwright-Trace lokal, Ergebnisse notieren (vorher/nachher).
2. **Bilder:** AVIF/WebP, `width`/`height` setzen, `srcset`, Lazy-Loading außer dem LCP-Bild (dort `fetchpriority="high"`).
3. **Fonts:** Selbst hosten, `font-display: swap`, nur benötigte Schnitte, Preload der Hauptschrift.
4. **JavaScript:** Bundle analysieren, Code-Splitting, Drittanbieter-Skripte verzögern, lange Tasks teilen.
5. **CSS:** Kritisches CSS inline, Rest laden ohne Blockade, ungenutztes entfernen.
6. **Layout-Sprünge:** Platz für Bilder, Werbung, Einbettungen reservieren.
7. **Caching & Netz:** Lange Cache-Zeiten mit Hash im Dateinamen, Kompression (Brotli), HTTP/2 oder 3.
8. **Bericht:** `arbeit/<projekt>/performance.md`, Maßnahmen nach Wirkung sortiert.
