# gabriel-navarro-bio

Personal biography, CV, technical blog, and Spotlight portal for Gabriel Navarro, PhD — built with **SvelteKit 3.7** (`@sveltejs/adapter-node`), **Svelte 5**, **Tailwind CSS v4**, **Vite 8**, and **TypeScript 6**, running on **Node 24** on Google Cloud Run.

## Tech Stack

- **Framework**: SvelteKit 3.x (`@sveltejs/kit` + `@sveltejs/adapter-node`) & Svelte 5 (runes)
- **Bundler & CSS**: Vite 8 + Tailwind CSS v4 (`@tailwindcss/vite`) + Warm Paper / Obsidian editorial theme (`Newsreader` + `Geist Sans` + `Geist Mono`)
- **Blog Pipeline**: Markdown compilation from `assets/blogs/*.md` using `marked`, `shiki`, `katex`, and SVG safety linting/validation
- **Auth, Engagement & Newsletter**: Google OAuth 2.1 + PKCE (`S256`) + GitHub OAuth (comments), HMAC-signed `__Host-` session cookies, strict CSRF, Firestore (with in-memory dev/staging fallback), Gmail SMTP double opt-in (RFC 8058)
- **Runtime**: `node:24-alpine` (`assets/build/server.mjs` wrapping `@sveltejs/adapter-node`, `8s` SIGTERM shutdown, `512Mi` Cloud Run)
- **Hosting & CI/CD**: Google Cloud Run (`us-central1`) via GitHub Actions + Workload Identity Federation

## Getting Started

```bash
npm ci
cp .env.example .env
npm run dev
```

### Common Commands

```bash
npm run check   # TypeScript + Svelte type check
npm run lint    # Prettier + ESLint
npm test        # Vitest unit & pipeline tests
npm run build   # Production build into build/
npm run preview # Preview built site locally
```

### Local Docker Verification

```bash
docker build -f assets/build/Dockerfile.prod -t spotlight-web:local .
docker run --rm -p 8080:8080 -e PORT=8080 -e ORIGIN=http://localhost:8080 spotlight-web:local
```

## Public Repository Notice

This repository (`gabenavarro/gabriel-navarro-bio`) is **public**. Unpublished project copy, captions, metrics, and media belong in private sibling repos and the private GCS bucket, never hardcoded in this repo.
