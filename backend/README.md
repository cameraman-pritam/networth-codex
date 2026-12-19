# NetWorth Deterministic Backend (C++20 + Emscripten WASM)

Deterministic financial, behavioral, and PII-scrubbing engine based on [../notes/algorithm.md](../notes/algorithm.md).  
All builds, tests, and WebAssembly exports run **exclusively through Docker**.

## Prerequisites

- Docker & Docker Compose (`docker compose`)

## Quick Start (Docker Only)

Run all commands from the `backend/` directory:

```bash
cd backend
```

### 1. Run the Native C++ Demo CLI

```bash
docker compose run --rm networth-cpp
```

### 2. Run the C++ Unit Test Suite

```bash
docker compose --profile test run --rm networth-test
```

### 3. Build & Export the Emscripten WASM Bundle

Compiles the C++20 engine to WebAssembly, runs the Node.js ES-module smoke test (`tests/wasm_smoke.mjs`), and writes the browser-ready artifacts to `backend/dist/`:

```bash
docker compose --profile wasm run --rm networth-wasm
```

Generated artifacts in `backend/dist/`:
- `networth_wasm.js` (ES6 module loader)
- `networth_wasm.wasm` (WebAssembly binary)

### Rebuilding After Code Changes

Pass `--build` when C++ source files, tests, or `CMakeLists.txt` change:

```bash
docker compose up --build --abort-on-container-exit
docker compose --profile wasm up --build --abort-on-container-exit
```

## Browser / Frontend Usage

Serve or import `dist/networth_wasm.js` alongside `dist/networth_wasm.wasm` in the frontend:

```js
import createNetWorthEngine from "./networth_wasm.js";

const engine = await createNetWorthEngine();

const scrubbed = engine.scrubPii("Paid rahul@okaxis from 9876543210");
console.log(scrubbed.scrubbed_text, scrubbed.pii_leaks_remaining);

const firewall = engine.evaluateIntentFirewall({
  candidate_amount_minor: 38000,
  is_discretionary: true,
  daily_pace_remaining_minor: 30000,
  tx_count_window: 1,
  velocity_limit: 3,
  local_hour: 23,
  quiet_start_h: 23,
  quiet_end_h: 6,
  snoozes_today: 0,
  max_snoozes: 2,
  opportunity_vault_gap_minor: 480000,
  gig_rate_minor_per_hr: 30000,
});
console.log(firewall);
```

> **Note:** When using Embind `Vector*` helpers (e.g., `new engine.VectorTransaction()`), call `.delete()` after passing them to free WASM heap memory.

## Browser Resource Profile

The Emscripten build (`CMakeLists.txt`) is tuned for minimal browser overhead:
- `-Oz -flto -fno-exceptions` (small binary, no `std::regex` or `iostream` in core)
- `-sFILESYSTEM=0` (no virtual filesystem overhead)
- `-sINITIAL_MEMORY=1048576` (1 MB initial heap) with `-sMAXIMUM_MEMORY=16777216` (16 MB cap) and `-sSTACK_SIZE=65536` (64 KB stack)
- Single-threaded synchronous calls (no `SharedArrayBuffer` / COOP-COEP header requirements)

## Project Structure

- `src/engine.hpp`, `src/engine.cpp` — Deterministic integer-paise algorithms & adaptive closed-loop updates
- `src/wasm_bindings.cpp` — Emscripten Embind JS/ES6 bindings
- `src/main.cpp` — Native CLI demo
- `tests/test_engine.cpp` — C++ unit tests (`ctest`)
- `tests/wasm_smoke.mjs` — Node.js WASM ES-module smoke test
- `Dockerfile`, `compose.yaml`, `CMakeLists.txt` — Docker-only native & Emscripten build configuration
