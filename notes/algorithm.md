# NetWorth — EC1 Student Budget Coach (Consolidated Project Spec)

> **Subtitle:** *No-Ask Runway & Trip Vaults*
> **Core Rule:** Deterministic algorithms own the ledger, gates, and self-calibration; the LLM only handles messy text parsing and human framing.

---

## 1. Overview & Hackathon Funnel Strategy

* **Track / Prompt:** Economics — EC1: Student Budget Coach (students overspend on small recurring expenses and lack savings habits; build a coach for categorization, savings goals, and weekly reminders).
* **Target Audience:** College students funding trips, fests, outings, and hobbies without asking parents.
* **AI Screening (2,000 → 200):** Lead with typed contracts, deterministic math, pre-call PII redaction, explicit `MOCKED` provenance labels, and an evaluation/latency strip.
* **Human Judges (200 → 15):** Lead with a 30-second behavioral *"aha"* moment (e.g., *"This ₹380 late-night order is 7.9% of your Goa Vault gap, or 1.3 hrs of tutoring—and 3 of your last 4 similar orders were marked Regret"*), grounded student economics, and a deterministic replay demo.

---

## 2. Architecture: Algorithm vs. AI Split

| Layer | Owns | Never Touches |
| --- | --- | --- |
| **Deterministic Code** | Balances, integer paise math, runway, vault locks, Intent Firewall triggers, zombie cadence, PII scrubbing, adaptive parameter updates | Free-form empathy, ambiguous slang parsing |
| **LLM / AI Layer** | Slangy SMS/receipt entity extraction, nuanced Need/Want fallback, coaching explanations, Micro-Earn pitches, polite opt-down scripts | Mutating balances, unlocking vaults, overriding hard invariants |

**Action-Gate Contract:** Every LLM output returns a proposed action (`type`, `target_id`, `delta_minor`, `confidence`) that deterministic code accepts or rejects.

---

## 3. Global Units, Conventions & Provenance

* **Currency:** Integer minor units (`paise` for `INR`, `cents` for `USD`). Never floating-point money.
* **Time:** Unix epoch seconds (`s`) / ISO-8601 UTC, paired with explicit IANA timezone (`TZ`) and replay clock (`as_of_ts`).
* **Ratios & Weights:** Dimensionless decimals in `[0, 1]` or basis points (`bps`, `100 bps = 1%`).
* **Provenance:** Every record carries `source_provenance` (`LIVE | CSV | MOCKED`) so synthetic demos never mix with real runs.
* **Statistical Anchors:** **Median Absolute Deviation (MAD)** for outlier-resistant spikes; **EWMA** for pacing.

---

## 4. Deterministic Algorithm Specification (No Code)

### 4.1 Core Ledger & Net Balance Engine

* **Arguments:** `opening_balance` (minor), `tx_amount[i]` (minor), `tx_dedupe_key[i]` (opaque), `tx_channel[i]` (`DIGITAL | CASH | SPLIT | REFUND`), `tx_status[i]` (`SETTLED | PENDING | REVERSED`), `refund_parent_id[i]`, `vault_balance[v]` (minor), `include_pending` (bool).
* **Operations:**
1. Deduplicate by opaque `dedupe_key`; drop `REVERSED` (and `PENDING` if `include_pending = false`). No bank refs, UPI IDs, card numbers, or contact info are stored.
2. Cap linked refunds at `min(refund_amount, remaining_unrefunded(parent_debit))`. Track linked refunds separately from *income* so analytics charts show clean *net spend*.
3. `net_worth_cash = opening_balance + total_inflows - net_spend`
4. `liquid_spendable = net_worth_cash - sum(vault_balance[v])`


* **Used For:** Sticky header `tabular-nums` balance, `/dashboard` KPI strip, and negative-balance protection.

### 4.2 Parent-Independence Runway & Micro-Earn Bridge

* **Arguments:** `liquid_spendable` (minor), `fixed_obligations_period` (minor/window), `daily_outflows[d]` (minor/day), `ewma_alpha` `(0,1]`, `window_days` (`d`), `target_runway_days` (`d`), `scheduled_incomes[k]` (minor at `t_k`), `scheduled_vault_alloc` (minor/week), `gig_rate[g]` (minor/hr), `gig_max_hours[g]` (hrs/week).
* **Operations:**
1. `B_t = ewma_alpha * spend_t + (1 - ewma_alpha) * B_{t-1}` (initialized to `median(daily_outflows)`).
2. `burn_eff = max(B_t, fixed_obligations_period / window_days, 1)`.
3. Simulate forward day-by-day: add `scheduled_incomes[k]` on `t_k`, subtract `burn_eff` **and** `scheduled_vault_alloc / 7` until `cash < 0` → `R_days`.
4. `gap_days = max(0, target_runway_days - R_days)`; `shortfall = gap_days * burn_eff`; `required_gig_hours = ceil(shortfall / gig_rate[g])`.


* **Used For:** Header **Runway Pill**, "No-Ask" countdown, and `/goals` Micro-Earn Bridge cards.

### 4.3 Sinking-Fund Compiler & Anti-Raid Lock

* **Arguments:** `target_amount` (minor), `current_amount` (minor), `deadline_ts - now_ts` (`s`), `period_rate` (decimal/period), `weekly_cap` (minor/week), `cooldown_hours` (`h`), `max_raids_per_term`, `raids_used`, `penalty_bps`.
* **Operations:**
1. `weeks_left = max(1, ceil((deadline_ts - now_ts) / 604800))`; `deficit = max(0, target_amount - current_amount)`.
2. If `period_rate == 0`: `contrib = deficit / weeks_left`. Else: `contrib = deficit * period_rate / ((1 + period_rate)^weeks_left - 1)`.
3. `scheduled_alloc = min(contrib, weekly_cap)`.
4. `raid_allowed = (raids_used < max_raids_per_term) AND (elapsed_since_request_h >= cooldown_hours)`.
5. `raid_penalty = current_amount * (penalty_bps / 10000)`.


* **Used For:** Trip Vault micro-allocations and un-bypassable anti-raid locks on `/goals`.

### 4.4 Intent Firewall (Pre-Spend Friction Lock)

* **Arguments:** `candidate_amount` (minor), `is_discretionary` (bool), `daily_pace_remaining` (minor), `tx_count_window`, `local_hour` `[0,23]`, `quiet_start_h / quiet_end_h`, `snoozes_today`, `max_snoozes`, `opportunity_vault_gap` (minor), `gig_rate` (minor/hr).
* **Operations:**
1. `pace_ratio = candidate_amount / max(daily_pace_remaining, 1)`.
2. `velocity_breach = (tx_count_window >= velocity_limit)`.
3. `in_quiet_hours` handles midnight wrap-around (`quiet_start_h > quiet_end_h` → `local_hour >= start OR local_hour < end`).
4. If `is_discretionary` AND (`pace_ratio > 1.0` OR `velocity_breach` OR `in_quiet_hours`): return `BLOCK_OR_FRICTION` if `snoozes_today >= max_snoozes`, else `WARN_WITH_SNOOZE`.
5. **Effort-Price & Impact:** `effort_hours = candidate_amount / gig_rate`; `goal_impact_pct = min(100, (candidate_amount / max(opportunity_vault_gap, 1)) * 100)`.


* **Used For:** Pre-commit modal in `/tracker` before posting non-essential spends.

### 4.5 Timetable-Aware Cashflow & Exam Spike Detector

* **Arguments:** `event_window_days` (`d`), `event_weight` (multiplier), `category_baseline[c]` (minor/day), `mad_c` (minor/day), `spike_k` (typically `3.0–5.0`).
* **Operations:**
1. `expected_c = category_baseline[c] * (1 + overlap_share * (event_weight - 1))`.
2. `z_mod = 0.6745 * (observed_c - expected_c) / max(mad_c, 1)`.
3. `is_spike = (z_mod > spike_k) AND NOT during_declared_FEST_or_TRIP`.


* **Used For:** Adjusting `/analytics` expectations during exams without false guilt alerts.

### 4.6 Social FOMO / Group-Spend Guardrail

* **Arguments:** `bill_total` (minor), `my_paid` (minor), `fair_share` (minor), `cum_subsidy_delta` (minor), `is_weekend` (bool), `drift_threshold_pct` (`%`).
* **Operations:**
1. `delta_t = my_paid - fair_share`; `drift_pct = (cum_subsidy_delta / max(abs(fair_share_sum), 1)) * 100`.
2. `fomo_alert = (delta_t > 0 AND is_weekend AND drift_pct > drift_threshold_pct)`.


* **Used For:** Highlighting silent over-subsidizing in `/challenges` & triggering opt-down scripts.

### 4.7 Zombie Subscription Radar

* **Arguments:** `interval_days[k]` (`d`), `nominal_cycle` (`7|30|90|365`), `tolerance_days` (`±3`), `amount_delta_pct` (`%`), `last_used_days` (`d`).
* **Operations:**
1. `cadence_ok = |interval_days[k] - nominal_cycle| <= tolerance_days`; `price_hike = amount_delta_pct > 5.0`.
2. `zombie_flag = (count_matches >= 2) AND (last_used_days >= 30)`.
3. `annual_drag = latest_amount * (365 / nominal_cycle)`.


* **Used For:** Surfacing recurring micro-charges and annualized drag in `/analytics`.

### 4.8 Data-Minimization Note Gate & Eval Harness

* **Arguments:** `raw_text` (UTF-8), `latency_ms`, `latency_budget_ms`, `schema_valid` (bool), `unsafe_found` (count).
* **Operations:** Deterministic token filter strips any `@`-handle, digit run of 8+ digits, and `otp`/`pin`/`code` secrets before any note enters storage or leaves for the AI API (no confidential data types are retained or counted individually). Assert `unsafe_found == 0`; log `pass_rate` and `p95_latency_ms`.
* **Used For:** Gating every outbound AI request and powering the `/analytics` eval strip.

---

## 5. Closed-Loop Adaptive Layer ("Grows With the User" — Pure Algorithms)

Instead of static constants that cause alert fatigue, NetWorth calibrates itself using four auditable online updates:

1. **Adaptive Threshold Calibration (Bounded Hysteresis):** Track `heeded` (`1` = snoozed/redirected, `0` = overridden). If a user overrides `>= 3` consecutive alerts on a category/hour *and* marks them `"Worth it"`, loosen `spike_k ← min(k_max, k + δ)`. If overridden *and* marked `"Regret"`, tighten `spike_k ← max(k_min, k - δ)`.
2. **Beta-Binomial Regret Estimator (14-Day Replay):** Maintain two integers `(α, β)` initialized to `(1, 1)` per `(merchant_norm, hour_bucket)`. After a 14-day binary check: `"Regret"` → `α ← α + 1`; `"Worth it"` → `β ← β + 1`. Expected regret probability is `P(regret) = α / (α + β)` with optional gentle decay `γ ∈ [0.95, 0.99]` so old semester habits fade.
3. **Contextual Multi-Armed Bandit for Nudge Framing (UCB1):** Treat each Intent Firewall framing angle as an arm — **Arm A:** *Effort-Price*, **Arm B:** *Vault Delay*, **Arm C:** *Past-Self Regret*, **Arm D:** *Runway Hit*. Per context (`late_night`, `weekend_food`, `group_split`), pick the arm maximizing `UCB_i = mean_i + c * sqrt(ln(N) / n_i)`.
4. **Dual-Speed Baseline Drift (Semester-Aware EWMA):** Maintain `B_fast` (`α = 0.30`) and `B_slow` (`α = 0.05`). If `|B_fast - B_slow| / B_slow > 0.25` for `>= 10` consecutive non-exam/non-fest days, detect a permanent lifecycle shift (e.g., new stipend/hostel) and snap `B_slow ← B_fast` with user confirmation.

```text
Transaction / Firewall Event
  → (1) UCB1 Bandit picks framing arm (Effort / Vault / Regret / Runway)
  → (2) User acts (Heed or Override)
  → (3) 14 days later: Binary check ("Worth it" / "Regret")
  → (4) Deterministic updates: (α, β), threshold δ, Bandit (s, n), Dual-EWMA

```

---

## 6. Signature Differentiators

* **Inspect Math & Scrubbed Payload Toggle:** Clickable drawer on any KPI or alert exposing exact integer paise inputs, formula, `source_provenance`, and side-by-side raw vs. PII-redacted text.
* **Effort-Price Translator:** Shows hours of tutoring/gig labor alongside currency inside the Intent Firewall.
* **Regret-Replay Ledger:** Turns the user's own past verdicts into personalized friction without an LLM guessing.
* **Campus Economy Arbitrage:** Translates shortfalls into college-native trade-offs (e.g., mess vs. delivery, selling old semester books).
* **Vault Witness (Optional Peer Pact):** Adds mild social friction before breaking an anti-raid lock.

---

## 7. MVP Scope & Routes (Trimmed for Demo Velocity)

* **3-Screen Hero Loop (Must-Ship):**
1. `/tracker` — Quick UPI/SMS paste, PII scrubber preview, ledger, **Intent Firewall** modal.
2. `/goals` — Trip Vaults, anti-raid lock, **Micro-Earn Bridge**, updated Runway Pill.
3. `/analytics` — Eval & Redaction strip, zombie subscriptions, exam-adjusted bands, regret heatmap.


* **Supporting Routes (Thin/Stubbed if Time Is Tight):** `/` (Landing), `/auth` (email/OTP, allowance setup, demo-data button), `/dashboard` (KPI strip & coach drawer), `/challenges` (streaks & FOMO guardrails), `/settings` (scrubber rules, live/mocked toggles, CSV/JSON export).
* **UI System:** Default Dark mode (toggleable Light), WCAG AA contrast, `tabular-nums` for all numeric alignment, sticky header with `NetWorth` brand + runway pill, skeletons, empty states, inline validation, and explicit deterministic-ledger badges.

---

## 8. Template Audit (`feane-v1.0.0.zip`)

* **Note:** Use `feane-v1.0.0.zip` (~2.75 MB compressed, 36 entries, static Bootstrap 4: `index.html`, `menu.html`, `book.html`, `about.html`, `css/style.scss`, `js/custom.js`) as a **visual/mood reference** rather than forcing strict DOM inheritance across all 8 routes.

---

## 9. Master Google Stitch Prompt

*(Ready to draft next as batched per-route prompts.)*