.DEFAULT_GOAL := help

API_DIR := apps/api
WEB_DIR := apps/web
COMPOSE := docker compose --env-file .env -f infra/compose/compose.yaml -f infra/compose/compose.rustfs.yaml

.PHONY: help up down logs dev-web check lint lint-api lint-web format format-api test audit

help: ## Show available targets
	@awk 'BEGIN { FS = ":.*## " } \
		/^[a-z-]+:.*## / { printf "  %-14s %s\n", $$1, $$2 }' $(MAKEFILE_LIST)

up: ## Start Salda gateway, API, web and RustFS
	$(COMPOSE) up -d --build --wait

down: ## Stop all containers
	$(COMPOSE) down

logs: ## Tail gateway and API logs
	$(COMPOSE) logs -f gateway api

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
