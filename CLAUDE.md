# gabriel-navarro-bio

Personal biography, CV, and technical blog built with **SvelteKit 3.0** (`@sveltejs/adapter-static`), **Svelte 5**, **Tailwind CSS v4**, and **TypeScript 6**, served via `nginx:1.27-alpine` on Google Cloud Run.

## Stack & SvelteKit 3.0 Conventions

- **No `svelte.config.js`**: SvelteKit 3 removed `svelte.config.js`. All SvelteKit configuration (including `adapter` and `compilerOptions`) lives inside `sveltekit({ ... })` in `vite.config.ts`.
- **Vite 8**: `vite.config.ts` orders `tailwindcss()` before `sveltekit(...)` and configures Vitest `projects`.
- **Subpath imports (`#lib`, NOT `$lib`)**: `package.json` defines `"imports": { "#lib": "./src/lib/index.js", "#lib/*": "./src/lib/*" }`. Import `.ts` modules with `.js` extensions (e.g., `import { SITE_URL } from '#lib/data/site.js'`) and `.svelte` files with `.svelte`.
- **SvelteKit 3 state/env**: Use `page` from `$app/state` (no `$` store prefix) and `browser`/`dev` from `$app/env`. Use `error(404, 'Post not found')` with a string message.
- **Svelte 5 runes**: Use `$props()`, `$state()`, `$derived()`, `$effect()`, `{@render children()}`, `onclick={...}`.
- **Prerendering rule**: Never read `page.url.searchParams` during SSR/prerender; guard browser query-param reads with `browser` from `$app/env`.
- **Blog content**: Sourced at build time from `assets/blogs/*.md` (parsed in `src/lib/server/blog-frontmatter.ts`, linted/rendered with `marked` + `shiki` + `katex` in `src/lib/server/blog-markdown.ts`).

## Setup / Dev Loop

- **Install**: `npm ci` (or `npm install`)
- **Dev**: `npm run dev`
- **Check**: `npm run check` (`svelte-kit sync && svelte-check`)
- **Lint**: `npm run lint` (`prettier --check . && eslint .`)
- **Test**: `npm test` (`vitest --run`)
- **Build**: `npm run build` (outputs static bundle to `build/`)
- **Docker**: `docker build -f assets/build/Dockerfile.prod -t gnbio:local .`

## Layout & CSS Conventions

- Factory dark theme (`#000000` bg, `#ef6f2e` accent) lives in `src/lib/styles/{base,layout,components,pages}.css` imported by `src/routes/layout.css`.
- `html` uses `overflow-x: hidden; overflow-x: clip;` so `position: sticky` navbar works without horizontal scroll.
- Keep `alt` attributes on all `<img>` tags and `<title>` + `<desc>` + `role="img"` on inline SVGs.

## Git Workflow

- Issue -> branch (`feat/...`) -> commit -> PR -> CI green -> merge.
- Conventional commits (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`, `ci:`, `build:`).
- Never `--amend`, never push directly to `main`, never `--no-verify`.
- Merging to `main` triggers `.github/workflows/deploy.yml` (WIF auth -> Artifact Registry -> Cloud Run `gnbio` in `us-central1` on `gen1`, `128Mi`, `min-instances=0`).
