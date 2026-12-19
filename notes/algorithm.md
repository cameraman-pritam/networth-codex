# NetWorth Deterministic Algorithm Specification

This document defines the exact deterministic mathematical model for **NetWorth** (*No-Ask Runway & Trip Vaults*). It contains no implementation code—only inputs, units, equations, decision rules, and downstream consumers.

---

## 0. Global Units, Conventions & Provenance Rules

* **Monetary amounts:** Integer minor units (`paise` for `INR`, `cents` for `USD`, etc.). Never floating-point currency.
* **Timestamps & durations:** Unix epoch seconds or ISO-8601 UTC (`s`), plus explicit IANA timezone offset (`TZ`) and replay clock (`as_of_ts`).
* **Ratios & weights:** Dimensionless decimals in `[0, 1]` (or basis points `bps`, where `100 bps = 1%`).
* **Provenance tag:** Every record carries `source_provenance` (`LIVE | CSV | MOCKED`) so deterministic math never mixes synthetic demo runs with verified telemetry.
* **Statistical anchors:** Outlier-resistant anomaly checks use **Median Absolute Deviation (MAD)** (`MAD = median(|X_i - median(X)|)`, with normal-distribution scale factor `1.4826` where needed), and short-horizon pacing uses **Exponentially Weighted Moving Average (EWMA)**.

---

## 1. Core Ledger & Net Balance Engine

### Arguments & Units

| Argument | Unit | Role |
| --- | --- | --- |
| `opening_balance` | minor units | Starting spendable cash before ledger window |
| `tx_amount[i]` | minor units | Signed or channel-typed amount of transaction `i` |
| `tx_channel[i]` | enum (`UPI`, `CASH`, `CARD`, `SPLIT`, `REFUND`) | Payment rail |
| `tx_status[i]` | enum (`SETTLED`, `PENDING`, `REVERSED`) | Settlement state |
| `refund_parent_id[i]` | identifier / null | Links refund to original debit |
| `vault_balance[v]` | minor units | Ring-fenced sinking-fund balance for vault `v` |
| `include_pending` | boolean / flag | Whether pending items reduce liquid cash |

### Mathematical Operations

1. **Deduplication & state filter:** Discard duplicate records sharing `(source, external_ref_or_hash)`; exclude `REVERSED` items; if `include_pending` is false, exclude `PENDING`.
2. **Refund cap:** For any refund linked to debit `D`, effective credit is `min(refund_amount, remaining_unrefunded(D))`.
3. **Gross cashflow:**
* `total_inflows = sum(inflow_amounts)` (minor units)
* `total_outflows = sum(outflow_amounts)` (minor units)


4. **Total & liquid balances:**
* `net_worth_cash = opening_balance + total_inflows - total_outflows` (minor units)
* `total_vaulted = sum(vault_balance[v])` (minor units)
* `liquid_spendable = net_worth_cash - total_vaulted` (minor units)



### How Outputs Are Used

* Feeds the sticky header `tabular-nums` balance readout and `/dashboard` KPI strip.
* Supplies `liquid_spendable` to the Runway Engine and blocks negative-balance commits in the Action Gate.

---

## 2. Parent-Independence Runway & Micro-Earn Bridge

### Arguments & Units

| Argument | Unit | Role |
| --- | --- | --- |
| `liquid_spendable` | minor units | Output from Section 1 |
| `fixed_obligations_period` | minor units / window | Mandatory rent, mess, transit, bills in window |
| `daily_outflows[d]` | minor units / day | Discretionary + recurring daily spend on day `d` |
| `ewma_alpha` | dimensionless `(0, 1]` | Smoothing weight for recent burn rate |
| `window_days` | days (`d`) | Lookback horizon (e.g., `14` or `30` days) |
| `target_runway_days` | days (`d`) | Student's "No-Ask" independence goal |
| `scheduled_incomes[k]` | minor units at `t_k` | Confirmed allowances, stipends, payouts |
| `gig_rate[g]` | minor units / hour | Micro-earn option `g` (tutoring, campus gig, resale) |
| `gig_max_hours[g]` | hours / week | Available capacity for gig `g` |

### Mathematical Operations

1. **Smoothed daily burn rate (EWMA):**
* Initialize `B_0 = median(daily_outflows over window_days)` (minor units/day).
* For each day `t`: `B_t = ewma_alpha * spend_t + (1 - ewma_alpha) * B_{t-1}` (minor units/day).


2. **Effective daily burn:** `burn_eff = max(B_t, fixed_obligations_period / window_days, 1)` (minor units/day).
3. **Runway days (simulated forward to `as_of_ts + horizon`):** Advance day-by-day adding `scheduled_incomes` on `t_k` and subtracting `burn_eff`; count days `R_days` until `cash < 0`.
4. **Runway gap & Micro-Earn Bridge:**
* `gap_days = max(0, target_runway_days - R_days)` (days)
* `shortfall = gap_days * burn_eff` (minor units)
* `required_gig_hours = ceil(shortfall / gig_rate[g])` (hours), feasible if `required_gig_hours <= gig_max_hours[g] * weeks_to_target`.



### How Outputs Are Used

* Drives the header **Runway Pill** and "No-Ask" countdown timer.
* Populates `/goals` Micro-Earn Bridge cards; AI only formats the pitch after `required_gig_hours` is computed.

---

## 3. Sinking-Fund Compiler & Anti-Raid Lock

### Arguments & Units

| Argument | Unit | Role |
| --- | --- | --- |
| `target_amount` | minor units | Goal cost (trip, fest, hardware) |
| `current_amount` | minor units | Current vault balance |
| `deadline_ts - now_ts` | seconds (`s`) | Time remaining until goal |
| `period_rate` | decimal / period | Expected interest/yield per contribution period (0 if cash vault) |
| `weekly_cap` | minor units / week | Maximum auto-allocation per week |
| `cooldown_hours` | hours (`h`) | Mandatory delay before vault raid executes |
| `max_raids_per_term` | count / term | Raid ceiling before hard block |
| `raids_used` | count | Raids already executed this term |
| `penalty_bps` | basis points | Simulated or contractual friction fee on early raid |

### Mathematical Operations

1. **Remaining horizon:** `weeks_left = max(1, ceil((deadline_ts - now_ts) / 604800))` (weeks).
2. **Deficit:** `deficit = max(0, target_amount - current_amount)` (minor units).
3. **Required periodic contribution (sinking-fund schedule):**
* If `period_rate == 0`: `contrib = deficit / weeks_left` (minor units/week).
* If `period_rate > 0`: `contrib = deficit * period_rate / ((1 + period_rate)^weeks_left - 1)` (minor units/week).


4. **Capped allocation:** `scheduled_alloc = min(contrib, weekly_cap)` (minor units/week).
5. **Raid eligibility gate:** `raid_allowed = (raids_used < max_raids_per_term) AND (elapsed_since_request_h >= cooldown_hours)`.
6. **Raid cost preview:** `raid_penalty = current_amount * (penalty_bps / 10000)` (minor units).

### How Outputs Are Used

* Schedules weekly micro-transfers from `liquid_spendable` into each vault.
* Enforces anti-raid locks on `/goals`; LLM cannot override `raid_allowed == false`.

---

## 4. Intent Firewall (Pre-Spend Friction Lock)

### Arguments & Units

| Argument | Unit | Role |
| --- | --- | --- |
| `candidate_amount` | minor units | Proposed discretionary spend |
| `is_discretionary` | boolean / flag | `true` for Wants, `false` for Needs |
| `daily_pace_remaining` | minor units | `(monthly_discretionary_budget - spent_mtd) / days_left - spent_today` |
| `tx_count_window` | count | Discretionary transactions in last `h_win` hours |
| `local_hour` | hour `[0, 23]` | Transaction time in user's `TZ` |
| `quiet_start_h`, `quiet_end_h` | hour `[0, 23]` | Late-night impulse window |
| `snoozes_today` | count | Firewall snoozes already used today |
| `max_snoozes` | count | Daily snooze cap |
| `opportunity_vault_gap` | minor units | Nearest vault's remaining `deficit` |

### Mathematical Operations

1. **Pace ratio:** `pace_ratio = candidate_amount / max(daily_pace_remaining, 1)` (dimensionless).
2. **Velocity flag:** `velocity_breach = (tx_count_window >= velocity_limit)`.
3. **Quiet-hours flag:** Handles wrap-around (`quiet_start_h > quiet_end_h` implies `local_hour >= quiet_start_h OR local_hour < quiet_end_h`).
4. **Firewall verdict:** If `is_discretionary` AND (`pace_ratio > 1.0` OR `velocity_breach` OR `in_quiet_hours`):
* `decision = BLOCK_OR_FRICTION` if `snoozes_today >= max_snoozes` else `WARN_WITH_SNOOZE`.


5. **Opportunity-cost ratio:** `goal_impact_pct = min(100, (candidate_amount / max(opportunity_vault_gap, 1)) * 100)` (`%`).

### How Outputs Are Used

* Intercepts non-essential entries in `/tracker` before posting to the ledger.
* Supplies `goal_impact_pct` to the LLM so coaching cites concrete vault delay rather than generic guilt.

---

## 5. Timetable-Aware Cashflow & Exam Spike Detector

### Arguments & Units

| Argument | Unit | Role |
| --- | --- | --- |
| `event_window_days` | days (`d`) | Overlap duration between calendar block (`EXAMS`, `LABS`, `FEST`, `TRIP`) and forecast horizon |
| `event_weight` | multiplier | Category-specific expected shift (e.g., `1.25` for food/coffee during exams) |
| `category_baseline[c]` | minor units / day | Historical median spend for category `c` |
| `mad_c` | minor units / day | MAD dispersion for category `c` |
| `spike_k` | dimensionless | Sensitivity multiplier (typically `3.0` to `5.0`) |

### Mathematical Operations

1. **Adjusted expectation:** `expected_c = category_baseline[c] * (1 + overlap_share * (event_weight - 1))` (minor units/day).
2. **Robust z-score (modified):** `z_mod = 0.6745 * (observed_c - expected_c) / max(mad_c, 1)` (dimensionless).
3. **Spike flag:** `is_spike = (z_mod > spike_k)` AND `NOT during_declared_FEST_or_TRIP`.

### How Outputs Are Used

* Adjusts `/analytics` budget bands during exam weeks so students aren't falsely penalized for late-night study snacks.
* Separates true anomalies from planned event spikes.

---

## 6. Social FOMO / Group-Spend Guardrail

### Arguments & Units

| Argument | Unit | Role |
| --- | --- | --- |
| `bill_total` | minor units | Total shared receipt/split |
| `my_paid` | minor units | Amount user actually covered |
| `fair_share` | minor units | Equal `bill_total / n_people` or itemized sum |
| `cum_subsidy_delta` | minor units | Running sum of `(my_paid - fair_share)` across splits |
| `is_weekend` | boolean / flag | Fri–Sun social window |
| `drift_threshold_pct` | percentage (`%`) | Allowed over-subsidy drift (e.g., `15%`) |

### Mathematical Operations

1. **Single-event subsidy:** `delta_t = my_paid - fair_share` (minor units).
2. **Drift ratio:** `drift_pct = (cum_subsidy_delta / max(abs(fair_share_sum), 1)) * 100` (`%`).
3. **Guardrail trigger:** `fomo_alert = (delta_t > 0 AND is_weekend AND drift_pct > drift_threshold_pct)`.

### How Outputs Are Used

* Surfaces silent over-subsidizing in `/challenges` and `/tracker`.
* Triggers LLM opt-down script generation calibrated to `drift_pct`.

---

## 7. Zombie Subscription Radar (Deterministic Pass)

### Arguments & Units

| Argument | Unit | Role |
| --- | --- | --- |
| `interval_days[k]` | days (`d`) | `t_{k} - t_{k-1}` between charges from same normalized merchant |
| `nominal_cycle` | days (`d`) | Target cadence (`7`, `30`, `90`, `365`) |
| `tolerance_days` | days (`d`) | Allowed jitter (e.g., `±3` days) |
| `amount_delta_pct` | percentage (`%`) | `((amt_k - amt_{k-1}) / max(amt_{k-1}, 1)) * 100` |
| `last_used_days` | days (`d`) | Days since user logged activity/Need tag for that merchant |

### Mathematical Operations

1. **Cadence match:** `cadence_ok = (|interval_days[k] - nominal_cycle| <= tolerance_days)`.
2. **Price-hike flag:** `price_hike = (amount_delta_pct > 5.0)`.
3. **Zombie score:** `zombie_flag = (count_matches >= 2) AND (last_used_days >= 30)`.
4. **Annualized drag:** `annual_drag = latest_amount * (365 / nominal_cycle)` (minor units/year).

### How Outputs Are Used

* Lists recurring micro-charges and upcoming renewal dates in `/analytics`.
* Computes `annual_drag` for the 30-second judge "aha" moment.

---

## 8. Pre-Call PII Scrubber & Eval Harness

### Arguments & Units

| Argument | Unit | Role |
| --- | --- | --- |
| `raw_payload` | UTF-8 text | SMS, receipt note, or chat message before LLM call |
| `ruleset_version` | semantic tag | Version of regex/checksum/allowlist rules |
| `latency_ms` | milliseconds (`ms`) | Wall-clock time of LLM + validation pass |
| `latency_budget_ms` | milliseconds (`ms`) | Screening SLA ceiling |
| `schema_valid` | boolean / flag | Whether LLM output passed strict structural checks |
| `pii_leaks_found` | count | Post-scrub detector matches (must be `0`) |

### Mathematical Operations

1. **Deterministic redaction:** Mask phone numbers, emails, UPI handles (`local@bank`), account numbers, and card/IMEI sequences passing **Luhn (mod-10)** verification into typed tokens (`[REDACTED_UPI]`, `[REDACTED_CARD]`).
2. **Leak assertion:** `pass_privacy = (pii_leaks_found == 0)`.
3. **Eval pass rate:** `pass_rate = (valid_and_safe_runs / total_runs) * 100` (`%`); track `p95_latency_ms` against `latency_budget_ms`.

### How Outputs Are Used

* Gates every outbound LLM call and feeds the `/analytics` eval strip for AI screening (2,000 → 200).