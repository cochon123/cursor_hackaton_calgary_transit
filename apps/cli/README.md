# Calgary Transit CLI

Agent-first CLI for the Calgary Transit Agent Design Tool. Wraps the FastAPI backend at `http://localhost:8000`.

## Install

```bash
cd apps/cli
pip install -e .
```

## Usage

See project root `README.md` and `docs/ARCHITECTURE.md` for full command reference.

```bash
ct init
ct route list --json
ct scenario apply --scenario SCENARIO_ID --patch ../../patches/sample-frequency-boost.json --dry-run
```

## Environment

- `CT_API_URL` — override API base URL (default `http://localhost:8000`)

## Exit codes

| Code | Meaning |
|------|---------|
| 0 | Success |
| 1 | User error (bad args, not found, validation) |
| 2 | System error (API down, server error) |
