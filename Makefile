.DEFAULT_GOAL := help

API_DIR := apps/api
WEB_DIR := apps/web
COMPOSE_LOCAL := docker compose --env-file .env -f infra/compose/compose.yaml -f infra/compose/compose.rustfs.yaml
COMPOSE_PROD := docker compose --env-file .env -f compose.yaml

.PHONY: help up down logs up-prod down-prod build-prod dev-web check lint lint-api lint-web format format-api test audit

help: ## Show available targets
	@awk 'BEGIN { FS = ":.*## " } \
		/^[a-z-]+:.*## / { printf "  %-14s %s\n", $$1, $$2 }' $(MAKEFILE_LIST)

up: ## Start local stack (gateway :8180 + RustFS)
	$(COMPOSE_LOCAL) up -d --build --wait

down: ## Stop local stack
	$(COMPOSE_LOCAL) down

logs: ## Tail gateway and API logs (local)
	$(COMPOSE_LOCAL) logs -f gateway api

up-prod: ## Build/run production-shaped compose (gateway :8080)
	$(COMPOSE_PROD) up -d --build --wait

down-prod: ## Stop production-shaped compose
	$(COMPOSE_PROD) down

build-prod: ## Build production images only
	$(COMPOSE_PROD) build

dev-web: ## Run Astro dev server with hot reload against local gateway
	API_ORIGIN=http://127.0.0.1:8180 pnpm --dir $(WEB_DIR) run dev -- --host 127.0.0.1 --port 5173

check: lint test ## Run all linters, type checks, architecture contracts and unit tests

lint: lint-api lint-web ## Check API and web code quality

lint-api: ## Run ruff, ty and import-linter on API
	cd $(API_DIR) && uv run ruff check .
	cd $(API_DIR) && uv run ruff format --check .
	cd $(API_DIR) && uv run ty check
	cd $(API_DIR) && uv run lint-imports

lint-web: ## Run astro check and production build check
	pnpm --dir $(WEB_DIR) run check
	pnpm --dir $(WEB_DIR) run build

format: format-api ## Auto-format API code

format-api: ## Format and auto-fix API lint issues
	cd $(API_DIR) && uv run ruff check --fix .
	cd $(API_DIR) && uv run ruff format .

test: ## Run API unit tests
	cd $(API_DIR) && uv run pytest -q

audit: ## Check pnpm dependencies for known advisories
	pnpm --dir $(WEB_DIR) audit --audit-level=high
