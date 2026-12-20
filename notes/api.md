# NetWorth — AI API Integration Spec

## 1. Strict Boundary: AI API vs. Deterministic C++ Core
* **AI API handles (probabilistic):** Parsing short messy expense notes, proposing categories/split tags/subscription candidates, and drafting structured action-gate proposals.
* **C++ Core handles (deterministic):** All integer-paise arithmetic, refund-netting, vault-deduction, runway math, MAD/EWMA anomaly tracking, adaptive calibration, Intent Firewall enforcement, and input sanitization.

## 2. Pipeline (Request Flow)
1. **Data-Minimization Filter (local, pre-API):** Strips `@`-handles, long digit sequences (8+ digits), and `otp`/`pin`/`code` tokens before any note leaves the device/backend. Zero confidential identifiers (UPI IDs, card/account numbers, phone numbers, emails, OTPs) are stored or transmitted.
2. **AI API Call (stateless, JSON-only):** Send only the sanitized note text + minimal numeric state snapshot + schema contract. Request strict JSON output (no prose/markdown wrappers).
3. **Action-Gate Validator (C++):** Reject malformed JSON, unknown fields, non-integer amounts, negative/overflow paise values, low confidence, or policy-violating actions before anything touches the ledger.
4. **Ledger & Engine:** Apply only validated proposals via deterministic rules.

## 3. Target JSON Proposal Contract
* `intent`: `log_expense` | `log_refund` | `tag_subscription` | `flag_split` | `unknown`
* `amount_paise`: integer (or `null` if ambiguous)
* `merchant_hint`: string (sanitized)
* `suggested_category`: string (sanitized)
* `confidence`: float (`0.0` to `1.0`)
* `needs_user_confirm`: boolean

## 4. Emscripten C++ Network Integration
* **Transport:** Use `emscripten_fetch` (link with `-sFETCH=1` and `-sALLOW_MEMORY_GROWTH=1`) from the C++ / Wasm module.
* **Same-Origin Proxy Pattern:** POST to a backend proxy endpoint (`/api/networth/ai-propose`) that injects the provider API key server-side and forwards to the AI API—never embed raw API keys in client-side Wasm.
* **Memory Lifetime:** Keep the heap-allocated JSON request body alive until `onsuccess` / `onerror` fires and frees it, because `emscripten_fetch` does not copy `requestData`.
* **Defense in Depth:** Always run the C++ Action-Gate Validator on every response.

## 5. Minimal Context Payload Sent to the AI API
1. **Sanitized input (`input`):** Short free-text note after stripping handles, 8+ digit numbers, and code tokens.
2. **Deterministic state snapshot (`state`, integer paise):** `liquid_paise`, `reserved_vault_paise`, `pending_refunds_paise`, `net_runway_paise`, and `runway_days`.
3. **Numeric budget context:** `active_vaults` (`target_paise`, `current_paise`, `locked`), `subscriptions` (`amount_paise`, `nominal_cycle_days`, `zombie_flag`), and `baseline` (`ewma_burn_paise`, `mad_paise`). No names, emails, UPI IDs, card numbers, or merchant identifiers are sent.
4. **Action-gate contract (`contract`):** `currency: "INR"`, `unit: "paise"`, `allowed_intents` enum list, and `propose_only: true`.

## 6. Docker / Backend Considerations
* Call the AI API over HTTPS from `networth_server` (optional via env vars `AI_API_URL` and `AI_API_KEY`; runs offline with safe fallback when unset).
* Never hardcode keys in the Docker image—pass them at runtime via `compose.yaml`.
* Enforce strict timeouts (8s), retry caps (max 1 on transient failures), and fallback to manual entry when offline.
