# Calgary Transit Agent Design Tool — Web Dashboard

Next.js 15 visualization dashboard for the Calgary Transit Agent Design Tool hackathon demo.

## Features

- **Live Transit Pulse Map** — GTFS-RT vehicles on a dark MapLibre basemap (deck.gl scatter + delay halos)
- **Scenario before/after split view** — baseline vs agent-proposed network with diff overlay
- **Frequency heatmap** — 24-hour headway grid with hour slider
- **WebSocket sync** — refetches layers on `LAYER_REFRESH` from `ws://localhost:8000/ws/events`
- **Stats sidebar** — network summary from `/api/v1/network/summary`

## Prerequisites

- Node.js 18+
- FastAPI backend running on port 8000 (`apps/api`)

## Setup

```bash
cd apps/web
npm install
cp .env.local.example .env.local   # optional
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Troubleshooting: file watch limit (ENOSPC / Turbopack panic)

Linux caps inotify watchers (often 65536). Cursor + monorepo GTFS data can exhaust this limit.

**Default fix (already in `npm run dev`):** polling mode via `WATCHPACK_POLLING=true` — no sudo required.

**Optional permanent system fix:**

```bash
echo fs.inotify.max_user_watches=524288 | sudo tee -a /etc/sysctl.conf
sudo sysctl -p
```

**No hot-reload needed for demo:**

```bash
npm run dev:prod   # build once, serve on :3000
```

Avoid `npm run dev:turbo` unless you've raised the watch limit — Turbopack is heavier on watchers.

## Environment

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_API_URL` | _(empty — uses Next.js proxy)_ | Backend base URL, e.g. `http://localhost:8000` |
| `NEXT_PUBLIC_WS_URL` | derived from API URL or `ws://localhost:8000/ws/events` | WebSocket events endpoint |

When `NEXT_PUBLIC_API_URL` is unset, `next.config.ts` rewrites `/api/v1/*` → `http://localhost:8000/api/v1/*`.

WebSocket connections always go directly to the backend (not proxied).

## Demo flow

1. Start API: `cd apps/api && uvicorn ct_api.main:app --reload --port 8000`
2. Start web: `cd apps/web && npm run dev`
3. Toggle **Live Pulse** to see vehicles animate
4. Select an agent scenario → **Split View** shows before/after
5. Enable **Frequency heatmap** and scrub the hour slider (5am–11pm)

## Stack

- Next.js 15 App Router, TypeScript, Tailwind CSS v4
- MapLibre GL JS (Carto dark basemap, centered on Calgary)
- deck.gl PathLayer, ScatterplotLayer, HexagonLayer
- Calgary Transit accent `#C8102E`

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Dev server with Turbopack (port 3000) |
| `npm run build` | Production build |
| `npm run start` | Serve production build |
| `npm run lint` | ESLint |
