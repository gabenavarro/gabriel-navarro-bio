# gabriel-navarro-bio

Personal biography, CV, technical blog, and Spotlight portal built with **SvelteKit 3.7** (`@sveltejs/adapter-node`), **Svelte 5**, **Tailwind CSS v4**, **Vite 8**, and **TypeScript 6**, running on **Node 24** (`node:24-alpine` + `assets/build/server.mjs`) on Google Cloud Run.

## Stack & SvelteKit 3.x Conventions

- **No `svelte.config.js`**: All SvelteKit configuration (`adapter`, `compilerOptions`, `csp`, `csrf`) lives inside `sveltekit({ ... })` in `vite.config.ts`.
- **Vite 8 & Node 24**: `.nvmrc` pins `24`; `package.json` enforces `"engines": { "node": ">=24" }`.
- **Subpath imports (`#lib/*`, NOT `$lib`)**: `package.json` defines `"imports": { "#lib/*": "./src/lib/*" }`. Import `.ts` modules with `.js` extensions (e.g., `import { SITE_URL } from '#lib/data/site.js'`) and `.svelte` files with `.svelte`.
- **Typed private env (`src/env.ts`)**: Optional env vars are declared via `defineEnvVars` from `@sveltejs/kit/env`. Every variable must declare a schema accepting `string | undefined`.
- **SvelteKit 3 state/env**: Use `page` from `$app/state` (no `$` store prefix) and `browser`/`dev` from `$app/env`. Use `error(404, 'Post not found')` with a string message.
- **Svelte 5 runes**: Use `$props()`, `$state()`, `$derived()`, `$effect()`, `{@render children()}`, `onclick={...}`.
- **CSP**: `vite.config.ts` uses `csp: { mode: 'auto' }` with external `static/theme-init.js` (do not switch to `mode: 'nonce'` while any route is prerendered).
- **Auth & CSRF**:
  - `isOwner` is used for public comment author badges; **`isVaultOwner`** is evaluated dynamically per request in `src/hooks.server.ts` exclusively for Google OAuth + PKCE (`S256`) + `email_verified` + `OWNER_EMAIL` (+ optional `OWNER_GOOGLE_SUB` + `SESSION_EPOCH`).
  - Prod HTTPS sessions use `__Host-gnbio_session`.
  - CSRF enforces `Origin === url.origin` and rejects `Sec-Fetch-Site: cross-site` across **all** mutating methods (including `application/json`), with the sole carve-out for token-authenticated RFC 8058 `POST /subscribe/unsubscribe`.
  - Setting `APP_MODE=studio` or `SITE_REQUIRE_OWNER_AUTH=true` gates the entire service fail-closed behind `isVaultOwner` and adds `X-Robots-Tag: noindex, nofollow, noarchive`.
- **Blog content**: Sourced from `assets/blogs/*.md` (parsed in `src/lib/server/blog-frontmatter.ts`, linted/rendered with `marked` + `shiki` + `katex` in `src/lib/server/blog-markdown.ts`).

## Setup / Dev Loop

- **Install**: `npm ci` (or `npm install`)
- **Dev**: `npm run dev`
- **Check**: `npm run check` (`svelte-kit sync && svelte-check --tsconfig ./tsconfig.json --fail-on-warnings`)
- **Lint**: `npm run lint` (`prettier --check . && eslint .`)
- **Test**: `npm test` (`vitest --run`)
- **Build**: `npm run build` (outputs Node server + client assets to `build/`)
- **Docker**: `docker build -f assets/build/Dockerfile.prod -t spotlight-web:local .`

## Layout & CSS Conventions

- Warm Editorial Paper (`light`) / Warm Obsidian (`dark`) themes (`#f7f5f2` / `#121110`, accent `#a84715` / `#ef6f2e`) paired with `Newsreader` + `Geist Sans` + `Geist Mono`.
- `html` uses `overflow-x: hidden; overflow-x: clip;` so `position: sticky` works without horizontal scroll.
- Keep `alt` attributes on all `<img>` tags and `<title>` + `<desc>` + `role="img"` on inline SVGs.

## Deployment & Git Workflow

- Issue -> branch (`feat/...`, `fix/...`, `chore/...`, `infra/...`, `ci/...`) -> commit -> PR -> CI green -> squash-merge.
- Conventional commits (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`, `ci:`, `build:`, `infra:`).
- Never `--amend`, never push directly to `main`, never `--no-verify`.
- Target GCP architecture (`gabriel-spotlight`, `us-central1`): `spotlight-web` (`gabriel.navarro.bio`), `spotlight-studio` (`studio.navarro.bio`), and `spotlight-web-staging` (`gabriel-staging.navarro.bio`), sharing one Docker image (`APP_MODE=web|studio`).
