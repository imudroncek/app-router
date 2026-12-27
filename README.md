# App Router

A small responsive application launcher for a self-hosted website. Built with
Vite, TypeScript and Preact stateful class components. It is not a PWA.

## Local development

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

The development build uses the example catalogue in public/apps.json unless a
remote source is configured. The example app names, paths and icon locations
are illustrative and must be checked before production use.

## GitHub catalogue

Host the JSON file in a public GitHub repository. Copy .env.example to .env and
set VITE_APP_CATALOG_URL to the raw GitHub URL (not the github.com/blob HTML
page). The value is embedded at build time; subsequent edits to the JSON
itself do **not** require a router rebuild.

```json
{
  "apps": [
    {
      "name": "Astroprisma Companion",
      "description": "A solo space exploration companion.",
      "path": "/apc/",
      "icon": "assets/icon.svg"
    }
  ]
}
```

The name, description, path and icon fields are required. The path is relative
to the website root and
must describe the live application. The icon is relative to the application
directory, without a leading slash. The router fetches the JSON when the page
loads; GitHub or browser/network caching may delay changes briefly. The page
shows initials if an icon cannot be loaded.

| Mode | Application link | Icon |
| --- | --- | --- |
| Live | /apc/ | /apc/assets/icon.svg |
| Preview | /preview/apc/ | /preview/apc/assets/icon.svg |

The Settings section remembers preview mode and appearance in localStorage.
Choose System (default), Light, or Dark. In landscape, applications and
settings appear side by side; in portrait, settings appear below the cards.
The preview switch changes URLs, not the catalogue or application state.

## Card hover colors

Each card fetches the selected build's HTML in the background when it approaches the viewport
and reads its static meta name="theme-color" value. If no valid solid hex color
(#RGB or #RRGGBB) is present, it reads background_color from the linked PWA
manifest in the same application directory. No color belongs in the catalogue.
If either build is missing or declares no supported color, the router uses
its normal theme hover color. Text contrast is selected automatically.

Preview mode requests the preview HTML and its own manifest. Application
scripts are never executed, so colors changed dynamically by app scripts
are not read. The grid remains usable while requests finish. Cards reserve space for their
icons and version labels before loading. Live and preview use separate in-memory
metadata and icon caches, so switching back shows the previously loaded build
immediately while refreshing its metadata. Offscreen cards do not request new
builds until they approach the viewport; the linked applications are never
executed by the launcher. Browsers without IntersectionObserver load eagerly.
When direct installation is unsupported and the HTML provides a color, no
manifest request is needed.

## PWA installation and version metadata

In a browser supporting the Web Install API (navigator.install), clicking
a card's app icon opens the native installation prompt. Clicking the rest
of the card navigates to the app. In unsupported browsers or when the
manifest cannot be validated, the whole card remains a normal link.

The launcher discovers the manifest link in the selected build's HTML. Its
start_url and effective ID must belong to that build's directory. An
explicit ID is resolved relative to the origin, not the manifest directory,
so id "./" is not suitable for multiple apps sharing an origin. Omit id to
use the resolved start_url, or supply a unique build-specific absolute path.
Changing an existing installed app's ID can create a separate PWA identity.

To display the selected build's version, have the companion app generate a
meta tag in its deployed HTML at build time, using its package.json version:

```html
<meta name="app-version" content="1.2.3">
```

Versions are never guessed from GitHub or stored in the catalogue. If the
tag is missing or not a valid version, no version is shown.

## Deployment

Set the catalogue URL before building, verify the paths and icons in the
catalogue, then upload the contents of dist/ to the website. Vite uses a
relative base path, while cards intentionally point to the website root.
No service worker or backend is required. The catalogue must be public and
accessible from the browser (CORS). Do not embed GitHub access tokens.

## Source structure

- src/main.tsx — bootstrap and catalogue source.
- src/App.tsx — catalogue loading, preview state, retry and grid.
- src/components/AppCard.tsx — card and missing-icon fallback.
- src/catalog.ts — JSON validation and URL resolution.
- src/appTheme.ts — color, version and PWA metadata from HTML and manifests.
- src/install.ts — feature detection and direct installation.
- src/theme.ts — appearance preference validation.
- src/colors.ts — validated hex colors and readable text contrast.
- src/style.css — responsive layout and theme variables.
- tests/catalog.test.ts — catalogue and URL tests.

## Versions and changes

Initial version: 0.1.0. Follow AGENTS.md for semantic versioning, pull requests
and version tags. The workflow tags the exact commit pushed to master.
