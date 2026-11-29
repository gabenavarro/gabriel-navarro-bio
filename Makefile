.PHONY: dev build preview check lint format test docker-prod docker-run help

PORT ?= 8080
IMAGE ?= us-central1-docker.pkg.dev/noble-office-299208/mercy-of-toren/gnbio:prod

help:  ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?##' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-15s\033[0m %s\n", $$1, $$2}'

dev:  ## Run the Vite dev server on port 5173
	npm run dev

build:  ## Build the static SvelteKit site into build/
	npm run build

preview:  ## Preview the built site locally
	npm run preview

check:  ## Run svelte-kit sync + svelte-check
	npm run check

lint:  ## Run Prettier + ESLint checks
	npm run lint

format:  ## Format code with Prettier
	npm run format

test:  ## Run Vitest suite
	npm test

docker-prod:  ## Build the production Nginx Docker image
	docker build -f assets/build/Dockerfile.prod -t $(IMAGE) .

docker-run:  ## Run the production Nginx Docker image locally on $(PORT)
	docker run --rm -p $(PORT):8080 -e PORT=8080 $(IMAGE)
