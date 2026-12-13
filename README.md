# Permakulturgarten-Planer

PWA zur Planung naturnaher Gärten in Süddeutschland: Gartenplan, Licht und Boden je Beet, Pflanzenlexikon und Glossar.

## Entwicklung

```bash
npm install
npm run dev        # lokaler Entwicklungsserver
npm test           # automatische Tests (Vitest)
npm run typecheck  # TypeScript prüfen
npm run build      # Produktions-Build nach dist/
```

## Technik

- React 19, TypeScript, Vite
- PWA über `vite-plugin-pwa` (Manifest, Service Worker, offline)
- Hash-Routing (`#/plan`, `#/pflanzen`, `#/standort`, `#/glossar`), damit die App auf GitHub Pages und offline ohne Server-Regeln läuft
- Tests mit Vitest und Testing Library

## Automatik

- **CI** (`.github/workflows/ci.yml`): bei jedem Pull Request und jedem Push auf `main` laufen Typprüfung, Tests und Build.
- **Deploy** (`.github/workflows/deploy.yml`): jeder Push auf `main` wird auf GitHub Pages veröffentlicht.

### Einmalig einrichten

In den Repository-Einstellungen unter **Settings → Pages → Build and deployment → Source** „GitHub Actions“ wählen.
GitHub Pages für private Repositories setzt einen kostenpflichtigen GitHub-Plan (z. B. GitHub Pro) voraus; bei einem öffentlichen Repository ist es kostenlos.
