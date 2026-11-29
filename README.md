# gabriel-navarro-bio

Personal biography, CV, and technical blog website for Gabriel Navarro, PhD — built with **SvelteKit 3.0** (`@sveltejs/adapter-static`), **Svelte 5**, **Tailwind CSS v4**, and **Vite 8**, served by a lightweight `nginx:1.27-alpine` container on Google Cloud Run.

## Overview

All pages and blog posts are prerendered at build time directly from [`assets/blogs/*.md`](assets/blogs/), eliminating runtime database queries and Python ASGI overhead so Cloud Run scales cleanly to zero on a minimal `128Mi` Gen 1 container.

### Tech Stack

- **Framework**: SvelteKit 3.x (`@sveltejs/kit` + `@sveltejs/adapter-static`) & Svelte 5 (runes)
- **Bundler & CSS**: Vite 8 + Tailwind CSS v4 (`@tailwindcss/vite`) + Factory design system tokens
- **Blog Pipeline**: Build-time markdown compilation from `assets/blogs/*.md` using `marked`, `shiki` syntax highlighting, `katex` display math, and SVG safety linting/validation
- **Runtime**: `nginx:1.27-alpine` with precompressed gzip static assets
- **Hosting & CI/CD**: Google Cloud Run (`us-central1`) auto-deployed via GitHub Actions + Workload Identity Federation

### Prerequisites

- Node.js 22.17+ (Node 24 recommended) & npm
- Docker (optional, for container builds & local production parity)

## Getting Started

```bash
git clone https://github.com/gabenavarro/gabriel-navarro-bio.git
cd gabriel-navarro-bio
npm ci
npm run dev
```

The dev server starts at `http://localhost:5173`.

### Common Commands

```bash
npm run check   # TypeScript + Svelte type check (svelte-check)
npm run lint    # Prettier + ESLint
npm test        # Vitest unit & blog pipeline tests
npm run build   # Static prerender into build/
npm run preview # Preview static build locally
```

### Local Docker Verification

```bash
docker build -f assets/build/Dockerfile.prod -t gnbio:local .
docker run --rm -p 8080:8080 -e PORT=8080 gnbio:local
```

Visit `http://localhost:8080`.

## Authoring Blog Posts

Blog posts live as markdown files in `assets/blogs/NNNN-slug.md` (both legacy `@{...}` and standard YAML `---` frontmatter are supported). Posts with `disabled = true` are excluded from `/blogs`, `/feed.xml`, and prerendered routes.

## Deployment to Google Cloud Run

Merging or pushing to `main` automatically runs CI checks and deploys to Cloud Run via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml):

1. Runs `npm run check`, `npm run lint`, `npm test`, and `npm run build`
2. Builds `assets/build/Dockerfile.prod` (multi-stage Node 24 -> `nginx:1.27-alpine`)
3. Pushes `:prod` and `:sha-<short-sha>` to Artifact Registry
4. Deploys to `gnbio` in `us-central1` (`gen1`, `128Mi`, `min-instances=0`, `concurrency=250`)

## Project Structure

```txt
src/
├── app.html                  # Root HTML shell, favicon, RSS link, Geist fonts
├── app.d.ts                  # SvelteKit App types
├── lib/
│   ├── components/           # Svelte 5 UI primitives (Navbar, Footer, Card, Button, Blog*)
│   ├── data/                 # Static site & CV data (site.ts, cv.ts)
│   ├── server/               # Build-time blog parser, Shiki/KaTeX renderer, RSS builder
│   └── styles/               # Factory design tokens & CSS layers
└── routes/
    ├── +layout.ts            # Global prerender = true
    ├── +layout.svelte        # Shared shell + BFCache scroll reset
    ├── +error.svelte         # Styled 404 / error boundary
    ├── +page.svelte          # Hero landing page
    ├── projects/+page.svelte # Projects landing page
    ├── blogs/                # Masonry blog index, /blogs/slug/[slug], /blogs/[id]
    ├── cv/+page.svelte       # Curriculum Vitae
    └── feed.xml/+server.ts   # Prerendered RSS 2.0 feed
assets/
├── blogs/*.md                # Markdown blog sources
├── build/                    # Dockerfiles & nginx.conf.template
└── ico/favicon.ico           # Site favicon
```
