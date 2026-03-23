SHELL := /bin/bash

APP_NAME := online-quiz-system
MYSQL_HOST ?= 127.0.0.1
MYSQL_PORT ?= 3306
MYSQL_USER ?= quiz_user
MYSQL_PASSWORD ?= quiz_pass_123
MYSQL_DATABASE ?= online_quiz_system
MYSQL_ROOT_USER ?= root
MYSQL_ROOT_PASSWORD ?=

.PHONY: help bootstrap deps env mysql backend frontend dev clean

help:
	@echo ""
	@echo "=== $(APP_NAME) Make Targets ==="
	@echo "make bootstrap   -> Install deps, prepare .env, create MySQL DB/user"
	@echo "make deps        -> Install npm dependencies"
	@echo "make env         -> Create .env if missing"
	@echo "make mysql       -> Create database + app user"
	@echo "make backend     -> Run backend only"
	@echo "make frontend    -> Run frontend only"
	@echo "make dev         -> Run frontend + backend"
	@echo "make clean       -> Remove node_modules and lock cache (safe clean)"
	@echo ""
	@echo "Optional variables:"
	@echo "MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE"
	@echo "MYSQL_ROOT_USER, MYSQL_ROOT_PASSWORD"
	@echo ""

bootstrap: deps env mysql
	@echo ""
	@echo "Bootstrap complete."
	@echo "Run: make dev"

deps:
	@echo "Installing npm dependencies..."
	@npm install

env:
	@if [ ! -f .env ]; then \
		echo "Creating .env from .env.example"; \
		cp .env.example .env; \
	fi
	@python3 - <<'PY'
from pathlib import Path
path = Path(".env")
text = path.read_text() if path.exists() else ""
pairs = {
    "MYSQL_HOST": "$(MYSQL_HOST)",
    "MYSQL_PORT": "$(MYSQL_PORT)",
    "MYSQL_USER": "$(MYSQL_USER)",
    "MYSQL_PASSWORD": "$(MYSQL_PASSWORD)",
    "MYSQL_DATABASE": "$(MYSQL_DATABASE)",
}
lines = [l for l in text.splitlines() if l.strip()]
data = {}
for line in lines:
    if "=" in line:
        k, v = line.split("=", 1)
        data[k.strip()] = v.strip()
for k, v in pairs.items():
    data[k] = v
out = "\n".join(f"{k}={v}" for k, v in data.items()) + "\n"
path.write_text(out)
print("Updated .env with MySQL values.")
PY

mysql:
	@command -v mysql >/dev/null 2>&1 || { echo "mysql CLI not found. Install MySQL first."; exit 1; }
	@echo "Creating MySQL database and user..."
	@mysql -h "$(MYSQL_HOST)" -P "$(MYSQL_PORT)" -u "$(MYSQL_ROOT_USER)" $(if $(MYSQL_ROOT_PASSWORD),-p$(MYSQL_ROOT_PASSWORD),) -e "CREATE DATABASE IF NOT EXISTS \`$(MYSQL_DATABASE)\`; CREATE USER IF NOT EXISTS '$(MYSQL_USER)'@'localhost' IDENTIFIED BY '$(MYSQL_PASSWORD)'; GRANT ALL PRIVILEGES ON \`$(MYSQL_DATABASE)\`.* TO '$(MYSQL_USER)'@'localhost'; FLUSH PRIVILEGES;"
	@echo "MySQL setup complete."

backend:
	@npm run server

frontend:
	@npm run dev

dev:
	@npm run dev:full

clean:
	@rm -rf node_modules
	@echo "Cleaned node_modules"
