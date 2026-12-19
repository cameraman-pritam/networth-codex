#include "engine.hpp"

#include <algorithm>
#include <cctype>
#include <cmath>
#include <numeric>
#include <unordered_map>
#include <unordered_set>

namespace networth {

namespace {

constexpr std::int32_t kMaxRunwaySimDays = 3650;
constexpr std::int64_t kSecondsPerWeek = 604800;

[[nodiscard]] bool is_ascii_digit(char c) noexcept {
  return c >= '0' && c <= '9';
}

[[nodiscard]] bool is_ascii_alnum(char c) noexcept {
  return (c >= '0' && c <= '9') || (c >= 'a' && c <= 'z') ||
         (c >= 'A' && c <= 'Z');
}

[[nodiscard]] bool is_email_local_char(char c) noexcept {
  return is_ascii_alnum(c) || c == '.' || c == '_' || c == '-' || c == '+';
}

[[nodiscard]] bool is_upi_local_char(char c) noexcept {
  return is_ascii_alnum(c) || c == '.' || c == '_' || c == '-';
}

[[nodiscard]] bool is_domain_char(char c) noexcept {
  return is_ascii_alnum(c) || c == '.' || c == '-';
}

// Scans from `at_pos` in `text` to classify and find span [start, end) of
// either an email (has a dot + alpha TLD after '@') or a UPI VPA.
struct AtEntitySpan {
  std::size_t start{0};
  std::size_t end{0};
  bool is_email{false};
  bool valid{false};
};

[[nodiscard]] AtEntitySpan match_at_entity(std::string_view text,
                                           std::size_t at_pos) noexcept {
  AtEntitySpan res{};
  if (at_pos == 0 || at_pos + 1 >= text.size()) {
    return res;
  }

  std::size_t start = at_pos;
  while (start > 0 && is_email_local_char(text[start - 1])) {
    --start;
  }
  if (start == at_pos) {
    return res;
  }

  std::size_t end = at_pos + 1;
  bool has_dot = false;
  std::size_t last_dot = 0;
  while (end < text.size() && is_domain_char(text[end])) {
    if (text[end] == '.') {
      has_dot = true;
      last_dot = end;
    }
    ++end;
  }
  // Trim trailing dots/hyphens
  while (end > at_pos + 1 && (text[end - 1] == '.' || text[end - 1] == '-')) {
    --end;
  }
  if (end <= at_pos + 2) {
    return res;
  }

  // Check if it looks like an email (domain has a dot and >=2 alpha TLD)
  if (has_dot && last_dot > at_pos + 1 && last_dot + 2 < end) {
    bool tld_alpha = true;
    for (std::size_t i = last_dot + 1; i < end; ++i) {
      if (!((text[i] >= 'a' && text[i] <= 'z') ||
            (text[i] >= 'A' && text[i] <= 'Z'))) {
        tld_alpha = false;
        break;
      }
    }
    if (tld_alpha) {
      res.start = start;
      res.end = end;
      res.is_email = true;
      res.valid = true;
      return res;
    }
  }

  // Otherwise check UPI VPA: local uses UPI chars, handle is alphanumeric
  std::size_t upi_start = at_pos;
  while (upi_start > start && is_upi_local_char(text[upi_start - 1])) {
    --upi_start;
  }
  // Re-scan cleanly from at_pos for UPI local
  upi_start = at_pos;
  while (upi_start > 0 && is_upi_local_char(text[upi_start - 1])) {
    --upi_start;
  }
  if (upi_start == at_pos) {
    return res;
  }

  std::size_t upi_end = at_pos + 1;
  while (upi_end < text.size() && is_ascii_alnum(text[upi_end])) {
    ++upi_end;
  }
  if (upi_end - (at_pos + 1) < 2) {
    return res;
  }

  res.start = upi_start;
  res.end = upi_end;
  res.is_email = false;
  res.valid = true;
  return res;
}

} // namespace

// ---------------------------------------------------------------------------
// 4.1 Core Ledger & Net Balance Engine
// ---------------------------------------------------------------------------

LedgerResult
compute_ledger(std::int64_t opening_balance_minor,
               const std::vector<Transaction>& transactions,
               const std::vector<std::int64_t>& vault_balances_minor,
               bool include_pending) noexcept {
  LedgerResult out{};

  std::unordered_set<std::string> seen_keys;
  seen_keys.reserve(transactions.size());

  std::vector<const Transaction*> accepted;
  accepted.reserve(transactions.size());

  for (const auto& tx : transactions) {
    // 1. Deduplicate by (source, external_ref_or_hash)
    if (!tx.external_ref_or_hash.empty()) {
      std::string key;
      key.reserve(tx.source.size() + 1 + tx.external_ref_or_hash.size());
      key.append(tx.source);
      key.push_back('\0');
      key.append(tx.external_ref_or_hash);
      if (!seen_keys.insert(std::move(key)).second) {
        ++out.deduplicated_count;
        continue;
      }
    }

    // Drop REVERSED, and PENDING if include_pending == false
    if (tx.status == TxStatus::REVERSED ||
        (!include_pending && tx.status == TxStatus::PENDING)) {
      ++out.dropped_count;
      continue;
    }

    accepted.push_back(&tx);
  }

  out.accepted_count = static_cast<std::int32_t>(accepted.size());

  // Pass 1: accumulate inflows, outflows, and parent debit unrefunded balances
  std::unordered_map<std::string, std::int64_t> remaining_unrefunded;
  remaining_unrefunded.reserve(accepted.size());

  for (const Transaction* tx : accepted) {
    const std::int64_t amt = tx->amount_minor > 0 ? tx->amount_minor : 0;
    const bool is_linked_refund =
        (tx->channel == TxChannel::REFUND && !tx->refund_parent_id.empty());
    if (is_linked_refund) {
      continue;
    }
    if (tx->is_inflow) {
      out.total_inflows_minor += amt;
    } else {
      out.total_outflows_minor += amt;
      if (!tx->id.empty()) {
        remaining_unrefunded[tx->id] += amt;
      }
    }
  }

  // Pass 2: cap linked refunds at min(refund_amount, remaining_unrefunded(parent))
  for (const Transaction* tx : accepted) {
    const bool is_linked_refund =
        (tx->channel == TxChannel::REFUND && !tx->refund_parent_id.empty());
    if (!is_linked_refund) {
      continue;
    }
    const std::int64_t amt = tx->amount_minor > 0 ? tx->amount_minor : 0;
    auto it = remaining_unrefunded.find(tx->refund_parent_id);
    if (it != remaining_unrefunded.end() && it->second > 0 && amt > 0) {
      const std::int64_t applied = std::min(amt, it->second);
      it->second -= applied;
      out.linked_refunds_minor += applied;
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

// ---------------------------------------------------------------------------
// 4.2 Parent-Independence Runway & Micro-Earn Bridge
// ---------------------------------------------------------------------------

std::int64_t compute_median_minor(std::vector<std::int64_t> values) noexcept {
  if (values.empty()) {
    return 0;
  }
  const std::size_t n = values.size();
  const std::size_t mid = n / 2;
  std::nth_element(values.begin(), values.begin() + static_cast<std::ptrdiff_t>(mid),
                   values.end());
  const std::int64_t hi = values[mid];
  if (n % 2 == 1) {
    return hi;
  }
  const auto max_low_it =
      std::max_element(values.begin(), values.begin() + static_cast<std::ptrdiff_t>(mid));
  return (*max_low_it + hi) / 2;
}

std::int64_t
compute_ewma_burn(const std::vector<std::int64_t>& daily_outflows_minor,
                  double ewma_alpha) noexcept {
  if (daily_outflows_minor.empty()) {
    return 0;
  }
  const double alpha = std::clamp(ewma_alpha, 0.01, 1.0);
  double b = static_cast<double>(compute_median_minor(daily_outflows_minor));
  for (const std::int64_t spend : daily_outflows_minor) {
    b = alpha * static_cast<double>(spend) + (1.0 - alpha) * b;
  }
  const std::int64_t rounded = static_cast<std::int64_t>(std::llround(b));
  return rounded > 0 ? rounded : 0;
}

RunwayResult compute_runway_and_bridge(const RunwayInput& input) noexcept {
  RunwayResult res{};
  res.ewma_burn_minor =
      compute_ewma_burn(input.daily_outflows_minor, input.ewma_alpha);

  const std::int32_t win = input.window_days > 0 ? input.window_days : 30;
  const std::int64_t fixed_daily =
      input.fixed_obligations_period_minor > 0
          ? input.fixed_obligations_period_minor / win
          : 0;

  res.burn_eff_minor =
      std::max<std::int64_t>({res.ewma_burn_minor, fixed_daily, 1});

  // Aggregate scheduled incomes by day_offset >= 0
  std::unordered_map<std::int32_t, std::int64_t> income_by_day;
  income_by_day.reserve(input.scheduled_incomes.size());
  for (const auto& inc : input.scheduled_incomes) {
    if (inc.day_offset >= 0 && inc.amount_minor > 0) {
      income_by_day[inc.day_offset] += inc.amount_minor;
    }
  }

  std::int64_t cash = input.liquid_spendable_minor;
  const std::int64_t weekly_vault =
      input.scheduled_vault_alloc_weekly_minor > 0
          ? input.scheduled_vault_alloc_weekly_minor
          : 0;

  std::int32_t days = 0;
  while (days < kMaxRunwaySimDays) {
    if (const auto it = income_by_day.find(days); it != income_by_day.end()) {
      cash += it->second;
    }
    // Exact integer distribution of weekly_vault / 7 across days
    const std::int64_t vault_today =
        ((days + 1) * weekly_vault) / 7 - (days * weekly_vault) / 7;
    cash -= (res.burn_eff_minor + vault_today);
    if (cash < 0) {
      break;
    }
    ++days;
  }

  res.runway_days = days;
  res.gap_days = std::max<std::int32_t>(0, input.target_runway_days - days);
  res.shortfall_minor =
      static_cast<std::int64_t>(res.gap_days) * res.burn_eff_minor;

  if (res.shortfall_minor > 0 && input.gig_rate_minor_per_hr > 0) {
    res.required_gig_hours = static_cast<std::int32_t>(
        (res.shortfall_minor + input.gig_rate_minor_per_hr - 1) /
        input.gig_rate_minor_per_hr);
  } else {
    res.required_gig_hours = 0;
  }

  const double horizon_weeks =
      std::max(1.0, static_cast<double>(input.target_runway_days) / 7.0);
  const double max_total_hours =
      std::max(0.0, input.gig_max_hours_per_week) * horizon_weeks;
  res.feasible_within_max_hours =
      static_cast<double>(res.required_gig_hours) <= max_total_hours;

  return res;
}

// ---------------------------------------------------------------------------
// 4.3 Sinking-Fund Compiler & Anti-Raid Lock
// ---------------------------------------------------------------------------

SinkingFundResult
compile_sinking_fund(const SinkingFundInput& input) noexcept {
  SinkingFundResult res{};
  const std::int64_t rem_s = input.deadline_ts - input.now_ts;
  const std::int64_t raw_weeks =
      rem_s > 0 ? (rem_s + kSecondsPerWeek - 1) / kSecondsPerWeek : 1;
  res.weeks_left = static_cast<std::int32_t>(std::max<std::int64_t>(1, raw_weeks));

  res.deficit_minor =
      std::max<std::int64_t>(0, input.target_amount_minor - input.current_amount_minor);

  if (res.deficit_minor == 0) {
    return res;
  }

  if (input.period_rate <= 0.0) {
    res.required_contrib_minor =
        (res.deficit_minor + res.weeks_left - 1) / res.weeks_left;
  } else {
    const double r = input.period_rate;
    const double denom = std::pow(1.0 + r, static_cast<double>(res.weeks_left)) - 1.0;
    if (denom <= 0.0) {
      res.required_contrib_minor =
          (res.deficit_minor + res.weeks_left - 1) / res.weeks_left;
    } else {
      const double contrib = static_cast<double>(res.deficit_minor) * r / denom;
      res.required_contrib_minor = static_cast<std::int64_t>(std::ceil(contrib));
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

AntiRaidResult evaluate_anti_raid(const AntiRaidInput& input) noexcept {
  AntiRaidResult res{};
  res.raid_allowed = (input.raids_used < input.max_raids_per_term) &&
                     (input.elapsed_since_request_h >= input.cooldown_hours);
  const std::int64_t amt =
      input.current_amount_minor > 0 ? input.current_amount_minor : 0;
  const std::int64_t bps = input.penalty_bps > 0 ? input.penalty_bps : 0;
  res.raid_penalty_minor = (amt * bps) / 10000;
  return res;
}

// ---------------------------------------------------------------------------
// 4.4 Intent Firewall (Pre-Spend Friction Lock)
// ---------------------------------------------------------------------------

IntentFirewallResult
evaluate_intent_firewall(const IntentFirewallInput& input) noexcept {
  IntentFirewallResult res{};
  const std::int64_t amt =
      input.candidate_amount_minor > 0 ? input.candidate_amount_minor : 0;
  const std::int64_t pace_rem =
      std::max<std::int64_t>(1, input.daily_pace_remaining_minor);

  res.pace_ratio = static_cast<double>(amt) / static_cast<double>(pace_rem);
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

  const bool triggered =
      input.is_discretionary &&
      (res.pace_ratio > 1.0 || res.velocity_breach || res.in_quiet_hours);

  if (!triggered) {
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
  res.goal_impact_pct =
      std::min(100.0, (static_cast<double>(amt) / static_cast<double>(gap)) * 100.0);

  return res;
}

// ---------------------------------------------------------------------------
// 4.5 Timetable-Aware Cashflow & Exam Spike Detector
// ---------------------------------------------------------------------------

MadStats
compute_median_and_mad(const std::vector<std::int64_t>& samples_minor) noexcept {
  MadStats stats{};
  if (samples_minor.empty()) {
    return stats;
  }
  stats.median_minor = compute_median_minor(samples_minor);
  std::vector<std::int64_t> abs_devs;
  abs_devs.reserve(samples_minor.size());
  for (const std::int64_t x : samples_minor) {
    abs_devs.push_back(std::abs(x - stats.median_minor));
  }
  stats.mad_minor = compute_median_minor(std::move(abs_devs));
  return stats;
}

ExamSpikeResult detect_exam_spike(const ExamSpikeInput& input) noexcept {
  ExamSpikeResult res{};
  const double overlap = std::clamp(input.overlap_share, 0.0, 1.0);
  const double expected_d =
      static_cast<double>(input.category_baseline_minor) *
      (1.0 + overlap * (input.event_weight - 1.0));
  res.expected_minor = static_cast<std::int64_t>(std::llround(expected_d));

  const double mad_safe = static_cast<double>(std::max<std::int64_t>(1, input.mad_minor));
  res.z_mod =
      0.6745 * static_cast<double>(input.observed_minor - res.expected_minor) / mad_safe;
  res.is_spike =
      (res.z_mod > input.spike_k) && !input.during_declared_fest_or_trip;
  return res;
}

// ---------------------------------------------------------------------------
// 4.6 Social FOMO / Group-Spend Guardrail
// ---------------------------------------------------------------------------

FomoGuardrailResult
evaluate_fomo_guardrail(const FomoGuardrailInput& input) noexcept {
  FomoGuardrailResult res{};
  res.delta_t_minor = input.my_paid_minor - input.fair_share_minor;
  res.updated_cum_subsidy_delta_minor =
      input.cum_subsidy_delta_minor + res.delta_t_minor;
  res.updated_fair_share_sum_minor =
      input.fair_share_sum_minor + std::abs(input.fair_share_minor);

  const std::int64_t denom =
      std::max<std::int64_t>(1, std::abs(res.updated_fair_share_sum_minor));
  res.drift_pct = (static_cast<double>(res.updated_cum_subsidy_delta_minor) /
                   static_cast<double>(denom)) *
                  100.0;
  res.fomo_alert = (res.delta_t_minor > 0 && input.is_weekend &&
                    res.drift_pct > input.drift_threshold_pct);
  return res;
}

// ---------------------------------------------------------------------------
// 4.7 Zombie Subscription Radar
// ---------------------------------------------------------------------------

ZombieRadarResult
detect_zombie_subscription(const ZombieRadarInput& input) noexcept {
  ZombieRadarResult res{};
  for (const std::int32_t d : input.interval_days) {
    if (std::abs(d - input.nominal_cycle_days) <= input.tolerance_days) {
      ++res.cadence_match_count;
    }
  }
  res.price_hike = input.amount_delta_pct > 5.0;
  res.zombie_flag =
      (res.cadence_match_count >= 2) && (input.last_used_days >= 30);

  const std::int64_t cycle =
      std::max<std::int32_t>(1, input.nominal_cycle_days);
  const std::int64_t amt =
      input.latest_amount_minor > 0 ? input.latest_amount_minor : 0;
  res.annual_drag_minor = (amt * 365) / cycle;
  return res;
}

// ---------------------------------------------------------------------------
// 4.8 Pre-Call PII Scrubber & Eval Harness
// ---------------------------------------------------------------------------

bool luhn_valid(std::string_view digits) noexcept {
  if (digits.size() < 13 || digits.size() > 19) {
    return false;
  }
  int sum = 0;
  bool double_digit = false;
  for (std::size_t i = digits.size(); i > 0; --i) {
    const char c = digits[i - 1];
    if (!is_ascii_digit(c)) {
      return false;
    }
    int d = c - '0';
    if (double_digit) {
      d *= 2;
      if (d > 9) {
        d -= 9;
      }
    }
    sum += d;
    double_digit = !double_digit;
  }
  return (sum % 10) == 0;
}

namespace {

enum class PiiPass { FULL, CHECK_ONLY };

void run_pii_pass(std::string_view input, PiiScrubResult& out,
                  std::int32_t* leak_counter = nullptr) noexcept {
  std::string buffer;
  if (leak_counter == nullptr) {
    buffer.reserve(input.size());
  }

  std::size_t i = 0;
  const std::size_t n = input.size();
  while (i < n) {
    // 1. Check Email or UPI at '@'
    if (is_email_local_char(input[i])) {
      // Look ahead within token for '@'
      std::size_t j = i;
      std::size_t at_pos = std::string_view::npos;
      while (j < n && (is_email_local_char(input[j]) || input[j] == '@')) {
        if (input[j] == '@') {
          at_pos = j;
          break;
        }
        ++j;
      }
      if (at_pos != std::string_view::npos) {
        const auto span = match_at_entity(input, at_pos);
        if (span.valid && span.start == i) {
          if (leak_counter != nullptr) {
            ++(*leak_counter);
          } else if (span.is_email) {
            buffer.append("[REDACTED_EMAIL]");
            ++out.email_redacted;
          } else {
            buffer.append("[REDACTED_UPI]");
            ++out.upi_redacted;
          }
          i = span.end;
          continue;
        }
      }
    }

    // 2. Check Card numbers (13-19 digits with optional space/hyphen separators)
    if (is_ascii_digit(input[i]) &&
        (i == 0 || !is_ascii_digit(input[i - 1]))) {
      std::string digits;
      digits.reserve(20);
      std::size_t j = i;
      std::size_t last_digit_end = i;
      while (j < n && digits.size() < 20) {
        if (is_ascii_digit(input[j])) {
          digits.push_back(input[j]);
          ++j;
          last_digit_end = j;
        } else if ((input[j] == ' ' || input[j] == '-') && j + 1 < n &&
                   is_ascii_digit(input[j + 1])) {
          ++j;
        } else {
          break;
        }
      }
      if (digits.size() >= 13 && digits.size() <= 19 && luhn_valid(digits)) {
        if (leak_counter != nullptr) {
          ++(*leak_counter);
        } else {
          buffer.append("[REDACTED_CARD]");
          ++out.card_redacted;
        }
        i = last_digit_end;
        continue;
      }
    }

    // 3. Check Phone numbers: +91[ -]?[6-9]XXXXXXXXX or standalone [6-9]XXXXXXXXX
    if (input[i] == '+' && i + 3 < n && input[i + 1] == '9' &&
        input[i + 2] == '1') {
      std::size_t j = i + 3;
      if (j < n && (input[j] == ' ' || input[j] == '-')) {
        ++j;
      }
      std::size_t dcount = 0;
      std::size_t k = j;
      while (k < n && is_ascii_digit(input[k]) && dcount < 11) {
        ++dcount;
        ++k;
      }
      if (dcount == 10 && input[j] >= '6' && input[j] <= '9') {
        if (leak_counter != nullptr) {
          ++(*leak_counter);
        } else {
          buffer.append("[REDACTED_PHONE]");
          ++out.phone_redacted;
        }
        i = k;
        continue;
      }
    }

    if (input[i] >= '6' && input[i] <= '9' &&
        (i == 0 || !is_ascii_digit(input[i - 1]))) {
      std::size_t k = i;
      while (k < n && is_ascii_digit(input[k]) && (k - i) < 11) {
        ++k;
      }
      if ((k - i) == 10) {
        if (leak_counter != nullptr) {
          ++(*leak_counter);
        } else {
          buffer.append("[REDACTED_PHONE]");
          ++out.phone_redacted;
        }
        i = k;
        continue;
      }
    }

    if (leak_counter == nullptr) {
      buffer.push_back(input[i]);
    }
    ++i;
  }

  if (leak_counter == nullptr) {
    out.scrubbed_text = std::move(buffer);
  }
}

} // namespace

PiiScrubResult scrub_pii(std::string_view raw_payload) noexcept {
  PiiScrubResult out{};
  run_pii_pass(raw_payload, out, nullptr);
  std::int32_t leaks = 0;
  run_pii_pass(out.scrubbed_text, out, &leaks);
  out.pii_leaks_remaining = leaks;
  return out;
}

EvalHarnessResult evaluate_pii_harness(const std::vector<EvalSample>& samples,
                                       double latency_budget_ms) noexcept {
  EvalHarnessResult res{};
  res.total_samples = static_cast<std::int32_t>(samples.size());
  if (samples.empty()) {
    return res;
  }

  std::vector<double> latencies;
  latencies.reserve(samples.size());

  std::int32_t total_leaks = 0;
  for (const auto& s : samples) {
    latencies.push_back(s.latency_ms);
    total_leaks += s.pii_leaks_found;
    if (s.schema_valid && s.pii_leaks_found == 0 &&
        s.latency_ms <= latency_budget_ms) {
      ++res.passed_samples;
    }
  }

  std::sort(latencies.begin(), latencies.end());
  const std::size_t idx = static_cast<std::size_t>(
      std::ceil(0.95 * static_cast<double>(latencies.size()))) - 1;
  res.p95_latency_ms = latencies[std::min(idx, latencies.size() - 1)];
  res.pass_rate = static_cast<double>(res.passed_samples) /
                  static_cast<double>(res.total_samples);
  res.within_latency_budget = (res.p95_latency_ms <= latency_budget_ms);
  res.zero_pii_leaks = (total_leaks == 0);
  return res;
}

// ---------------------------------------------------------------------------
// 5. Closed-Loop Adaptive Layer
// ---------------------------------------------------------------------------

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
  const double gamma = std::clamp(decay_gamma, 0.90, 1.0);
  state.alpha = std::max(1.0, state.alpha * gamma);
  state.beta = std::max(1.0, state.beta * gamma);
  if (verdict == ReplayVerdict::REGRET) {
    state.alpha += 1.0;
  } else {
    state.beta += 1.0;
  }
  return state;
}

double regret_probability(const RegretBetaState& state) noexcept {
  const double denom = state.alpha + state.beta;
  if (denom <= 0.0) {
    return 0.5;
  }
  return state.alpha / denom;
}

FramingArm select_ucb1_arm(const Ucb1BanditState& state) noexcept {
  for (std::size_t i = 0; i < 4; ++i) {
    if (state.counts[i] == 0) {
      return static_cast<FramingArm>(i);
    }
  }
  const double log_n = std::log(static_cast<double>(std::max(1, state.total_pulls)));
  double best_score = -1.0;
  std::size_t best_arm = 0;
  for (std::size_t i = 0; i < 4; ++i) {
    const double ni = static_cast<double>(state.counts[i]);
    const double mean = state.sum_rewards[i] / ni;
    const double ucb = mean + state.exploration_c * std::sqrt(log_n / ni);
    if (ucb > best_score) {
      best_score = ucb;
      best_arm = i;
    }
  }
  return static_cast<FramingArm>(best_arm);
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

  const double denom = std::max(1.0, state.b_slow);
  const double rel_diff = std::abs(state.b_fast - state.b_slow) / denom;
  if (rel_diff > state.drift_threshold) {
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

// ---------------------------------------------------------------------------
// 2. Action-Gate Contract
// ---------------------------------------------------------------------------

ActionGateResult validate_action_gate(const ProposedAction& action,
                                      double min_confidence,
                                      std::int64_t max_delta_minor) noexcept {
  ActionGateResult res{};
  if (action.type == ProposedActionType::MUTATE_BALANCE_DIRECT ||
      action.type == ProposedActionType::UNLOCK_RAID_OVERRIDE) {
    res.accepted = false;
    res.reason = "Invariant violation: LLM cannot mutate balances or unlock vaults";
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
