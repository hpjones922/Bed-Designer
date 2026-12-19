# Bed Designer

Offline, installable landscape bed designer (GitHub Pages PWA). Photograph a bed, trace it, set size, sun, soil and style, and it lays out zone 7b plants over the photo and on a scaled plan. Jobs save on the device.

- `plants.js` plant library and styles (edit to add plants or tune styles)
- `engine.js` layout rules and scoring (numbers to tune are in `RULES`)
- `app.js` screens, photo tracing, saved jobs (IndexedDB), export and import
- `sw.js` offline cache (bump `CACHE` on each release)
