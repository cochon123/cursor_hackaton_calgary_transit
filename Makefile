.PHONY: init process serve dev

PYTHON := .venv/bin/python
PIP := .venv/bin/pip
UVICORN := .venv/bin/uvicorn

init:
	python3 -m venv .venv
	$(PIP) install -r scripts/requirements.txt
	$(PIP) install -e packages/core -e apps/api -e apps/cli
	@echo "init complete — run 'make process' then 'make serve'"

process:
	$(PYTHON) scripts/process_gtfs.py

serve:
	@if [ ! -d apps/api ]; then echo "apps/api not found — build the API app first"; exit 1; fi
	$(UVICORN) ct_api.main:app --reload --port $${API_PORT:-8000}

dev:
	@if [ ! -d apps/api ] || [ ! -d apps/web ]; then echo "apps/api and apps/web required for dev"; exit 1; fi
	@trap 'kill 0' EXIT; \
	$(MAKE) serve & \
	cd apps/web && npm run dev & \
	wait
