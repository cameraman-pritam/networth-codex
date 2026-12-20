# NetWorth Cloudflare Worker (`networth-api`)

Serverless edge API proxy running on Cloudflare Workers with the Emscripten-compiled C++20 WASM engine (`src/wasm/networth_wasm_worker.{js,wasm}`).

Live endpoint: `https://networth-api.networth-codex.workers.dev`

## Endpoints

- `GET /health` — Reports `wasm_loaded`, `ai_configured`, and `turnstile_configured`
- `POST /api/auth/verify-turnstile` — Verifies Cloudflare Turnstile tokens server-side
- `POST /api/networth/sanitize` — Runs C++20 WASM PII sanitization on input text
- `POST /api/networth/ai-propose` — Scrubs note in C++ WASM, queries Gemini, and validates the proposal JSON
- `POST /api/networth/chat` — Powers **Manny** (AI assistant) with C++ WASM scrubbing + Gemini structured actions

## First-Time Cloudflare Setup

Run from `worker/`:

```bash
cd worker
bunx wrangler login
bunx wrangler secret put TURNSTILE_SECRET_KEY
bunx wrangler secret put AI_API_KEY
```

For local testing with `bunx wrangler dev`, copy `.dev.vars.example` to `.dev.vars` (gitignored) and add your two secrets.

## Push / Deploy the Worker

```bash
cd worker
bunx wrangler deploy
```

> **Note:** After changing C++ code in `backend/`, rebuild and export the Worker WASM bundle first (see `backend/README.md`), then run `bunx wrangler deploy`.
