SHELL := /bin/bash

APP_NAME := online-quiz-system

.PHONY: help bootstrap deps env backend frontend dev clean

help:
	@echo ""
	@echo "=== $(APP_NAME) Make Targets ==="
	@echo "make bootstrap   -> Install deps and create .env from template"
	@echo "make deps        -> Install npm dependencies"
	@echo "make env         -> Create .env if missing"
	@echo "make backend     -> Run backend only"
	@echo "make frontend    -> Run frontend only"
	@echo "make dev         -> Run frontend + backend"
	@echo "make clean       -> Remove node_modules"
	@echo ""

bootstrap: deps env
	@echo ""
	@echo "Bootstrap complete."
	@echo "Add your Neon DATABASE_URL to .env, then run: make dev"

deps:
	@echo "Installing npm dependencies..."
	@npm install

env:
	@if [ ! -f .env ]; then \
		echo "Creating .env from .env.example"; \
		cp .env.example .env; \
	fi

backend:
	@npm run server

frontend:
	@npm run dev

dev:
	@npm run dev:full

clean:
	@rm -rf node_modules
	@echo "Cleaned node_modules"
