#include "engine.hpp"

#include <algorithm>
#include <cmath>
#include <unordered_map>
#include <unordered_set>

namespace networth {

namespace {

constexpr std::int32_t kMaxSimDays = 3650;
constexpr std::int64_t kWeekSecs = 604800;

[[nodiscard]] bool is_dig(char c) noexcept { return c >= '0' && c <= '9'; }

[[nodiscard]] bool is_sep(char c) noexcept {
  return c == ' ' || c == '\t' || c == '\n' || c == '\r' || c == ',' ||
         c == ';' || c == ':' || c == '(' || c == ')';
}

[[nodiscard]] bool eq_ci(std::string_view a, std::string_view b) noexcept {
  if (a.size() != b.size())
    return false;
  for (std::size_t idx = 0; idx < a.size(); ++idx) {
    char x = a[idx];
    if (x >= 'A' && x <= 'Z')
      x = static_cast<char>(x - 'A' + 'a');
    if (x != b[idx])
      return false;
  }
  return true;
}

[[nodiscard]] bool has_long_digits(std::string_view tok) noexcept {
  std::size_t cnt = 0;
  for (char c : tok) {
    if (is_dig(c)) {
      ++cnt;
      if (cnt >= 8)
        return true;
    } else if (c != '-' && c != '+') {
      cnt = 0;
    }
  }
  return false;
}

[[nodiscard]] bool is_secret_kw(std::string_view tok) noexcept {
  return eq_ci(tok, "otp") || eq_ci(tok, "pin") || eq_ci(tok, "code") ||
         eq_ci(tok, "cvv");
}

void filter_pass(std::string_view raw, std::string *out,
                 std::int32_t &dropped) noexcept {
  const std::size_t n = raw.size();
  std::size_t i = 0;
  bool skip_next_num = false;

  while (i < n) {
    if (is_sep(raw[i])) {
      if (out && !out->empty() && out->back() != ' ') {
        out->push_back(' ');
      }
      ++i;
      continue;
    }

    std::size_t j = i;
    while (j < n && !is_sep(raw[j])) {
      ++j;
    }
    std::string_view tok = raw.substr(i, j - i);

    const bool has_at = tok.find('@') != std::string_view::npos;
    const bool kw = is_secret_kw(tok);
    const bool num_tok =
        !tok.empty() && std::all_of(tok.begin(), tok.end(), is_dig);

    if (kw) {
      skip_next_num = true;
      ++dropped;
    } else if (skip_next_num && num_tok && tok.size() >= 4 && tok.size() <= 8) {
      skip_next_num = false;
      ++dropped;
    } else if (has_at || has_long_digits(tok)) {
      skip_next_num = false;
      ++dropped;
    } else {
      if (!num_tok) {
        skip_next_num = false;
      }
      if (out) {
        out->append(tok);
      }
    }

    i = j;
  }

  if (out) {
    while (!out->empty() && out->back() == ' ') {
      out->pop_back();
    }
  }
}

} // namespace

LedgerResult
compute_ledger(std::int64_t opening_balance_minor,
               const std::vector<Transaction> &transactions,
               const std::vector<std::int64_t> &vault_balances_minor,
               bool include_pending) noexcept {
  LedgerResult out{};

  std::unordered_set<std::string> seen;
  seen.reserve(transactions.size());

  std::vector<const Transaction *> kept;
  kept.reserve(transactions.size());

  for (const auto &tx : transactions) {
    if (!tx.dedupe_key.empty() && !seen.insert(tx.dedupe_key).second) {
      ++out.deduplicated_count;
      continue;
    }

    if (tx.status == TxStatus::REVERSED ||
        (!include_pending && tx.status == TxStatus::PENDING)) {
      ++out.dropped_count;
      continue;
    }

    kept.push_back(&tx);
  }

  out.accepted_count = static_cast<std::int32_t>(kept.size());

  std::unordered_map<std::string, std::int64_t> left;
  left.reserve(kept.size());

  for (const Transaction *tx : kept) {
    const std::int64_t amt = tx->amount_minor > 0 ? tx->amount_minor : 0;
    if (tx->channel == TxChannel::REFUND && !tx->refund_parent_id.empty()) {
      continue;
    }
    if (tx->is_inflow) {
      out.total_inflows_minor += amt;
    } else {
      out.total_outflows_minor += amt;
      if (!tx->id.empty()) {
        left[tx->id] += amt;
      }
    }
  }

  for (const Transaction *tx : kept) {
    if (!(tx->channel == TxChannel::REFUND && !tx->refund_parent_id.empty())) {
      continue;
    }
    const std::int64_t amt = tx->amount_minor > 0 ? tx->amount_minor : 0;
    auto it = left.find(tx->refund_parent_id);
    if (it != left.end() && it->second > 0 && amt > 0) {
      const std::int64_t cap = std::min(amt, it->second);
      it->second -= cap;
      out.linked_refunds_minor += cap;
    }
  }

  out.net_spend_minor = out.total_outflows_minor - out.linked_refunds_minor;
  out.net_worth_cash_minor =
      opening_balance_minor + out.total_inflows_minor - out.net_spend_minor;

  for (const std::int64_t v : vault_balances_minor) {
    if (v > 0) {
      out.total_vault_minor += v;
    }
  }
  out.liquid_spendable_minor = out.net_worth_cash_minor - out.total_vault_minor;
  return out;
}

std::int64_t compute_median_minor(std::vector<std::int64_t> values) noexcept {
  if (values.empty()) {
    return 0;
  }
  const std::size_t n = values.size();
  const std::size_t mid = n / 2;
  std::nth_element(values.begin(),
                   values.begin() + static_cast<std::ptrdiff_t>(mid),
                   values.end());
  const std::int64_t hi = values[mid];
  if (n % 2 == 1) {
    return hi;
  }
  const auto lo_it = std::max_element(
      values.begin(), values.begin() + static_cast<std::ptrdiff_t>(mid));
  return (*lo_it + hi) / 2;
}

std::int64_t
compute_ewma_burn(const std::vector<std::int64_t> &daily_outflows_minor,
                  double ewma_alpha) noexcept {
  if (daily_outflows_minor.empty()) {
    return 0;
  }
  const double a = std::clamp(ewma_alpha, 0.01, 1.0);
  double b = static_cast<double>(compute_median_minor(daily_outflows_minor));
  for (const std::int64_t x : daily_outflows_minor) {
    b = a * static_cast<double>(x) + (1.0 - a) * b;
  }
  const std::int64_t rounded = static_cast<std::int64_t>(std::llround(b));
  return rounded > 0 ? rounded : 0;
}

RunwayResult compute_runway_and_bridge(const RunwayInput &input) noexcept {
  RunwayResult res{};
  res.ewma_burn_minor =
      compute_ewma_burn(input.daily_outflows_minor, input.ewma_alpha);

  const std::int32_t win = input.window_days > 0 ? input.window_days : 30;
  const std::int64_t fixed_d = input.fixed_obligations_period_minor > 0
                                   ? input.fixed_obligations_period_minor / win
                                   : 0;

  res.burn_eff_minor =
      std::max<std::int64_t>({res.ewma_burn_minor, fixed_d, 1});

  std::unordered_map<std::int32_t, std::int64_t> inc_map;
  inc_map.reserve(input.scheduled_incomes.size());
  for (const auto &inc : input.scheduled_incomes) {
    if (inc.day_offset >= 0 && inc.amount_minor > 0) {
      inc_map[inc.day_offset] += inc.amount_minor;
    }
  }

  std::int64_t cash = input.liquid_spendable_minor;
  const std::int64_t wk_vault = input.scheduled_vault_alloc_weekly_minor > 0
                                    ? input.scheduled_vault_alloc_weekly_minor
                                    : 0;

  std::int32_t d = 0;
  while (d < kMaxSimDays) {
    if (const auto it = inc_map.find(d); it != inc_map.end()) {
      cash += it->second;
    }
    // bresenham-style split so 7 days sum to wk_vault without drift
    const std::int64_t v_day = ((d + 1) * wk_vault) / 7 - (d * wk_vault) / 7;
    cash -= (res.burn_eff_minor + v_day);
    if (cash < 0) {
      break;
    }
    ++d;
  }

  res.runway_days = d;
  res.gap_days = std::max<std::int32_t>(0, input.target_runway_days - d);
  res.shortfall_minor =
      static_cast<std::int64_t>(res.gap_days) * res.burn_eff_minor;

  if (res.shortfall_minor > 0 && input.gig_rate_minor_per_hr > 0) {
    res.required_gig_hours = static_cast<std::int32_t>(
        (res.shortfall_minor + input.gig_rate_minor_per_hr - 1) /
        input.gig_rate_minor_per_hr);
  } else {
    res.required_gig_hours = 0;
  }

  const double wks =
      std::max(1.0, static_cast<double>(input.target_runway_days) / 7.0);
  const double max_hrs = std::max(0.0, input.gig_max_hours_per_week) * wks;
  res.feasible_within_max_hours =
      static_cast<double>(res.required_gig_hours) <= max_hrs;

  return res;
}

SinkingFundResult compile_sinking_fund(const SinkingFundInput &input) noexcept {
  SinkingFundResult res{};
  const std::int64_t rem = input.deadline_ts - input.now_ts;
  const std::int64_t raw_w = rem > 0 ? (rem + kWeekSecs - 1) / kWeekSecs : 1;
  res.weeks_left = static_cast<std::int32_t>(std::max<std::int64_t>(1, raw_w));

  res.deficit_minor = std::max<std::int64_t>(0, input.target_amount_minor -
                                                    input.current_amount_minor);
  if (res.deficit_minor == 0) {
    return res;
  }

  if (input.period_rate <= 0.0) {
    res.required_contrib_minor =
        (res.deficit_minor + res.weeks_left - 1) / res.weeks_left;
  } else {
    const double r = input.period_rate;
    const double den =
        std::pow(1.0 + r, static_cast<double>(res.weeks_left)) - 1.0;
    if (den <= 0.0) {
      res.required_contrib_minor =
          (res.deficit_minor + res.weeks_left - 1) / res.weeks_left;
    } else {
      res.required_contrib_minor = static_cast<std::int64_t>(
          std::ceil(static_cast<double>(res.deficit_minor) * r / den));
    }
  }

  if (input.weekly_cap_minor > 0 &&
      res.required_contrib_minor > input.weekly_cap_minor) {
    res.scheduled_alloc_minor = input.weekly_cap_minor;
    res.capped = true;
  } else {
    res.scheduled_alloc_minor = res.required_contrib_minor;
    res.capped = false;
  }
  return res;
}

AntiRaidResult evaluate_anti_raid(const AntiRaidInput &input) noexcept {
  AntiRaidResult res{};
  res.raid_allowed = (input.raids_used < input.max_raids_per_term) &&
                     (input.elapsed_since_request_h >= input.cooldown_hours);
  const std::int64_t amt =
      input.current_amount_minor > 0 ? input.current_amount_minor : 0;
  const std::int64_t bps = input.penalty_bps > 0 ? input.penalty_bps : 0;
  res.raid_penalty_minor = (amt * bps) / 10000;
  return res;
}

IntentFirewallResult
evaluate_intent_firewall(const IntentFirewallInput &input) noexcept {
  IntentFirewallResult res{};
  const std::int64_t amt =
      input.candidate_amount_minor > 0 ? input.candidate_amount_minor : 0;
  const std::int64_t rem =
      std::max<std::int64_t>(1, input.daily_pace_remaining_minor);

  res.pace_ratio = static_cast<double>(amt) / static_cast<double>(rem);
  res.velocity_breach = (input.tx_count_window >= input.velocity_limit);

  if (input.quiet_start_h > input.quiet_end_h) {
    res.in_quiet_hours = (input.local_hour >= input.quiet_start_h ||
                          input.local_hour < input.quiet_end_h);
  } else if (input.quiet_start_h < input.quiet_end_h) {
    res.in_quiet_hours = (input.local_hour >= input.quiet_start_h &&
                          input.local_hour < input.quiet_end_h);
  } else {
    res.in_quiet_hours = false;
  }

  const bool hit =
      input.is_discretionary &&
      (res.pace_ratio > 1.0 || res.velocity_breach || res.in_quiet_hours);

  if (!hit) {
    res.decision = FirewallDecision::ALLOW;
  } else if (input.snoozes_today >= input.max_snoozes) {
    res.decision = FirewallDecision::BLOCK_OR_FRICTION;
  } else {
    res.decision = FirewallDecision::WARN_WITH_SNOOZE;
  }

  const std::int64_t rate =
      std::max<std::int64_t>(1, input.gig_rate_minor_per_hr);
  res.effort_hours = static_cast<double>(amt) / static_cast<double>(rate);

  const std::int64_t gap =
      std::max<std::int64_t>(1, input.opportunity_vault_gap_minor);
  res.goal_impact_pct = std::min(
      100.0, (static_cast<double>(amt) / static_cast<double>(gap)) * 100.0);
  return res;
}

MadStats compute_median_and_mad(
    const std::vector<std::int64_t> &samples_minor) noexcept {
  MadStats out{};
  if (samples_minor.empty()) {
    return out;
  }
  out.median_minor = compute_median_minor(samples_minor);
  std::vector<std::int64_t> devs;
  devs.reserve(samples_minor.size());
  for (const std::int64_t x : samples_minor) {
    devs.push_back(std::abs(x - out.median_minor));
  }
  out.mad_minor = compute_median_minor(std::move(devs));
  return out;
}

ExamSpikeResult detect_exam_spike(const ExamSpikeInput &input) noexcept {
  ExamSpikeResult res{};
  const double ov = std::clamp(input.overlap_share, 0.0, 1.0);
  const double exp_d = static_cast<double>(input.category_baseline_minor) *
                       (1.0 + ov * (input.event_weight - 1.0));
  res.expected_minor = static_cast<std::int64_t>(std::llround(exp_d));

  const double m =
      static_cast<double>(std::max<std::int64_t>(1, input.mad_minor));
  res.z_mod = 0.6745 *
              static_cast<double>(input.observed_minor - res.expected_minor) /
              m;
  res.is_spike =
      (res.z_mod > input.spike_k) && !input.during_declared_fest_or_trip;
  return res;
}

FomoGuardrailResult
evaluate_fomo_guardrail(const FomoGuardrailInput &input) noexcept {
  FomoGuardrailResult res{};
  res.delta_t_minor = input.my_paid_minor - input.fair_share_minor;
  res.updated_cum_subsidy_delta_minor =
      input.cum_subsidy_delta_minor + res.delta_t_minor;
  res.updated_fair_share_sum_minor =
      input.fair_share_sum_minor + std::abs(input.fair_share_minor);

  const std::int64_t den =
      std::max<std::int64_t>(1, std::abs(res.updated_fair_share_sum_minor));
  res.drift_pct = (static_cast<double>(res.updated_cum_subsidy_delta_minor) /
                   static_cast<double>(den)) *
                  100.0;
  res.fomo_alert = (res.delta_t_minor > 0 && input.is_weekend &&
                    res.drift_pct > input.drift_threshold_pct);
  return res;
}

ZombieRadarResult
detect_zombie_subscription(const ZombieRadarInput &input) noexcept {
  ZombieRadarResult res{};
  for (const std::int32_t d : input.interval_days) {
    if (std::abs(d - input.nominal_cycle_days) <= input.tolerance_days) {
      ++res.cadence_match_count;
    }
  }
  res.price_hike = input.amount_delta_pct > 5.0;
  res.zombie_flag =
      (res.cadence_match_count >= 2) && (input.last_used_days >= 30);

  const std::int64_t cyc = std::max<std::int32_t>(1, input.nominal_cycle_days);
  const std::int64_t amt =
      input.latest_amount_minor > 0 ? input.latest_amount_minor : 0;
  res.annual_drag_minor = (amt * 365) / cyc;
  return res;
}

TextSanitizeResult sanitize_note(std::string_view raw_text) noexcept {
  TextSanitizeResult out{};
  out.clean_text.reserve(raw_text.size());
  filter_pass(raw_text, &out.clean_text, out.tokens_dropped);
  std::int32_t left = 0;
  filter_pass(out.clean_text, nullptr, left);
  out.unsafe_remaining = left;
  return out;
}

EvalHarnessResult evaluate_harness(const std::vector<EvalSample> &samples,
                                   double latency_budget_ms) noexcept {
  EvalHarnessResult res{};
  res.total_samples = static_cast<std::int32_t>(samples.size());
  if (samples.empty()) {
    return res;
  }

  std::vector<double> lats;
  lats.reserve(samples.size());

  std::int32_t bad = 0;
  for (const auto &s : samples) {
    lats.push_back(s.latency_ms);
    bad += s.unsafe_found;
    if (s.schema_valid && s.unsafe_found == 0 &&
        s.latency_ms <= latency_budget_ms) {
      ++res.passed_samples;
    }
  }

  std::sort(lats.begin(), lats.end());
  const std::size_t idx = static_cast<std::size_t>(std::ceil(
                              0.95 * static_cast<double>(lats.size()))) -
                          1;
  res.p95_latency_ms = lats[std::min(idx, lats.size() - 1)];
  res.pass_rate = static_cast<double>(res.passed_samples) /
                  static_cast<double>(res.total_samples);
  res.within_latency_budget = (res.p95_latency_ms <= latency_budget_ms);
  res.clean_inputs = (bad == 0);
  return res;
}

AdaptiveThresholdState
update_adaptive_threshold(AdaptiveThresholdState state, bool heeded,
                          ReplayVerdict verdict) noexcept {
  if (heeded) {
    state.consecutive_worth_it_overrides = 0;
    return state;
  }
  if (verdict == ReplayVerdict::WORTH_IT) {
    ++state.consecutive_worth_it_overrides;
    if (state.consecutive_worth_it_overrides >= 3) {
      state.spike_k = std::min(state.k_max, state.spike_k + state.delta);
      state.consecutive_worth_it_overrides = 0;
    }
  } else {
    state.consecutive_worth_it_overrides = 0;
    state.spike_k = std::max(state.k_min, state.spike_k - state.delta);
  }
  return state;
}

RegretBetaState update_regret_beta(RegretBetaState state, ReplayVerdict verdict,
                                   double decay_gamma) noexcept {
  const double g = std::clamp(decay_gamma, 0.90, 1.0);
  state.alpha = std::max(1.0, state.alpha * g);
  state.beta = std::max(1.0, state.beta * g);
  if (verdict == ReplayVerdict::REGRET) {
    state.alpha += 1.0;
  } else {
    state.beta += 1.0;
  }
  return state;
}

double regret_probability(const RegretBetaState &state) noexcept {
  const double den = state.alpha + state.beta;
  return den <= 0.0 ? 0.5 : state.alpha / den;
}

FramingArm select_ucb1_arm(const Ucb1BanditState &state) noexcept {
  for (std::size_t idx = 0; idx < 4; ++idx) {
    if (state.counts[idx] == 0) {
      return static_cast<FramingArm>(idx);
    }
  }
  const double lg =
      std::log(static_cast<double>(std::max(1, state.total_pulls)));
  double best = -1.0;
  std::size_t pick = 0;
  for (std::size_t idx = 0; idx < 4; ++idx) {
    const double n_i = static_cast<double>(state.counts[idx]);
    const double avg = state.sum_rewards[idx] / n_i;
    const double sc = avg + state.exploration_c * std::sqrt(lg / n_i);
    if (sc > best) {
      best = sc;
      pick = idx;
    }
  }
  return static_cast<FramingArm>(pick);
}

Ucb1BanditState update_ucb1_arm(Ucb1BanditState state, FramingArm arm,
                                double reward) noexcept {
  const std::size_t idx = static_cast<std::size_t>(arm);
  if (idx < 4) {
    ++state.counts[idx];
    state.sum_rewards[idx] += reward;
    ++state.total_pulls;
  }
  return state;
}

DualEwmaState update_dual_ewma(DualEwmaState state, std::int64_t spend_minor,
                               bool is_exam_or_fest) noexcept {
  const double x = static_cast<double>(spend_minor > 0 ? spend_minor : 0);
  if (!state.initialized) {
    state.b_fast = x;
    state.b_slow = x;
    state.initialized = true;
    state.drift_days_count = 0;
    state.drift_detected = false;
    return state;
  }

  state.b_fast = state.alpha_fast * x + (1.0 - state.alpha_fast) * state.b_fast;
  state.b_slow = state.alpha_slow * x + (1.0 - state.alpha_slow) * state.b_slow;

  if (is_exam_or_fest) {
    state.drift_days_count = 0;
    return state;
  }

  const double den = std::max(1.0, state.b_slow);
  if (std::abs(state.b_fast - state.b_slow) / den > state.drift_threshold) {
    ++state.drift_days_count;
    if (state.drift_days_count >= state.min_consecutive_days) {
      state.drift_detected = true;
    }
  } else {
    state.drift_days_count = 0;
    state.drift_detected = false;
  }
  return state;
}

DualEwmaState confirm_dual_ewma_snap(DualEwmaState state) noexcept {
  state.b_slow = state.b_fast;
  state.drift_days_count = 0;
  state.drift_detected = false;
  return state;
}

ActionGateResult validate_action_gate(const ProposedAction &action,
                                      double min_confidence,
                                      std::int64_t max_delta_minor) noexcept {
  ActionGateResult res{};
  if (action.type == ProposedActionType::MUTATE_BALANCE_DIRECT ||
      action.type == ProposedActionType::UNLOCK_RAID_OVERRIDE) {
    res.accepted = false;
    res.reason =
        "Invariant violation: LLM cannot mutate balances or unlock vaults";
    return res;
  }
  if (action.target_id.empty()) {
    res.accepted = false;
    res.reason = "Missing target_id";
    return res;
  }
  if (action.confidence < min_confidence || action.confidence > 1.0) {
    res.accepted = false;
    res.reason = "Confidence below deterministic threshold";
    return res;
  }
  if (std::abs(action.delta_minor) > max_delta_minor) {
    res.accepted = false;
    res.reason = "Delta exceeds deterministic safety bound";
    return res;
  }
  res.accepted = true;
  res.reason = "OK";
  return res;
}

} // namespace networth
