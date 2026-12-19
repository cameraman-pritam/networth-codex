#pragma once

#include <array>
#include <cstdint>
#include <string>
#include <string_view>
#include <vector>

namespace networth {

// ---------------------------------------------------------------------------
// Global Units & Provenance (Spec Section 3)
// ---------------------------------------------------------------------------

enum class Provenance : std::uint8_t {
  LIVE = 0,
  CSV = 1,
  MOCKED = 2,
};

enum class TxChannel : std::uint8_t {
  UPI = 0,
  CASH = 1,
  CARD = 2,
  SPLIT = 3,
  REFUND = 4,
};

enum class TxStatus : std::uint8_t {
  SETTLED = 0,
  PENDING = 1,
  REVERSED = 2,
};

// ---------------------------------------------------------------------------
// 4.1 Core Ledger & Net Balance Engine
// ---------------------------------------------------------------------------

struct Transaction {
  std::string id;
  std::string source;
  std::string external_ref_or_hash;
  std::int64_t amount_minor{0}; // Non-negative minor units (paise/cents)
  bool is_inflow{false};        // true = credit/income, false = debit/spend
  TxChannel channel{TxChannel::UPI};
  TxStatus status{TxStatus::SETTLED};
  std::string refund_parent_id; // Non-empty for linked refunds
  std::int64_t timestamp_s{0};
  Provenance provenance{Provenance::MOCKED};
};

struct LedgerResult {
  std::int64_t net_worth_cash_minor{0};
  std::int64_t liquid_spendable_minor{0};
  std::int64_t total_inflows_minor{0};
  std::int64_t total_outflows_minor{0};
  std::int64_t linked_refunds_minor{0};
  std::int64_t net_spend_minor{0};
  std::int64_t total_vault_minor{0};
  std::int32_t accepted_count{0};
  std::int32_t deduplicated_count{0};
  std::int32_t dropped_count{0};
};

[[nodiscard]] LedgerResult
compute_ledger(std::int64_t opening_balance_minor,
               const std::vector<Transaction>& transactions,
               const std::vector<std::int64_t>& vault_balances_minor,
               bool include_pending) noexcept;

// Keep original template helper for backward compatibility
constexpr std::int64_t
net_runway_paise(std::int64_t liquid_paise, std::int64_t reserved_vault_paise,
                 std::int64_t pending_refunds_paise) noexcept {
  const std::int64_t usable =
      liquid_paise - reserved_vault_paise + pending_refunds_paise;
  return usable > 0 ? usable : 0;
}

// ---------------------------------------------------------------------------
// 4.2 Parent-Independence Runway & Micro-Earn Bridge
// ---------------------------------------------------------------------------

struct ScheduledIncome {
  std::int32_t day_offset{0}; // Days from as_of_ts (>= 0)
  std::int64_t amount_minor{0};
};

struct RunwayInput {
  std::int64_t liquid_spendable_minor{0};
  std::int64_t fixed_obligations_period_minor{0};
  std::vector<std::int64_t> daily_outflows_minor;
  double ewma_alpha{0.25};
  std::int32_t window_days{30};
  std::int32_t target_runway_days{30};
  std::vector<ScheduledIncome> scheduled_incomes;
  std::int64_t scheduled_vault_alloc_weekly_minor{0};
  std::int64_t gig_rate_minor_per_hr{30000}; // e.g., 300 INR/hr = 30000 paise
  double gig_max_hours_per_week{10.0};
};

struct RunwayResult {
  std::int64_t ewma_burn_minor{0};
  std::int64_t burn_eff_minor{1};
  std::int32_t runway_days{0};
  std::int32_t gap_days{0};
  std::int64_t shortfall_minor{0};
  std::int32_t required_gig_hours{0};
  bool feasible_within_max_hours{true};
};

[[nodiscard]] std::int64_t
compute_median_minor(std::vector<std::int64_t> values) noexcept;

[[nodiscard]] std::int64_t
compute_ewma_burn(const std::vector<std::int64_t>& daily_outflows_minor,
                  double ewma_alpha) noexcept;

[[nodiscard]] RunwayResult
compute_runway_and_bridge(const RunwayInput& input) noexcept;

// ---------------------------------------------------------------------------
// 4.3 Sinking-Fund Compiler & Anti-Raid Lock
// ---------------------------------------------------------------------------

struct SinkingFundInput {
  std::int64_t target_amount_minor{0};
  std::int64_t current_amount_minor{0};
  std::int64_t deadline_ts{0};
  std::int64_t now_ts{0};
  double period_rate{0.0}; // Decimal per week
  std::int64_t weekly_cap_minor{0};
};

struct SinkingFundResult {
  std::int32_t weeks_left{1};
  std::int64_t deficit_minor{0};
  std::int64_t required_contrib_minor{0};
  std::int64_t scheduled_alloc_minor{0};
  bool capped{false};
};

struct AntiRaidInput {
  std::int64_t current_amount_minor{0};
  std::int32_t cooldown_hours{24};
  std::int32_t elapsed_since_request_h{0};
  std::int32_t max_raids_per_term{2};
  std::int32_t raids_used{0};
  std::int32_t penalty_bps{200}; // 200 bps = 2%
};

struct AntiRaidResult {
  bool raid_allowed{false};
  std::int64_t raid_penalty_minor{0};
};

[[nodiscard]] SinkingFundResult
compile_sinking_fund(const SinkingFundInput& input) noexcept;

[[nodiscard]] AntiRaidResult
evaluate_anti_raid(const AntiRaidInput& input) noexcept;

// ---------------------------------------------------------------------------
// 4.4 Intent Firewall (Pre-Spend Friction Lock)
// ---------------------------------------------------------------------------

enum class FirewallDecision : std::uint8_t {
  ALLOW = 0,
  WARN_WITH_SNOOZE = 1,
  BLOCK_OR_FRICTION = 2,
};

struct IntentFirewallInput {
  std::int64_t candidate_amount_minor{0};
  bool is_discretionary{true};
  std::int64_t daily_pace_remaining_minor{0};
  std::int32_t tx_count_window{0};
  std::int32_t velocity_limit{3};
  std::int32_t local_hour{12};  // [0, 23]
  std::int32_t quiet_start_h{23}; // [0, 23]
  std::int32_t quiet_end_h{6};    // [0, 23]
  std::int32_t snoozes_today{0};
  std::int32_t max_snoozes{2};
  std::int64_t opportunity_vault_gap_minor{0};
  std::int64_t gig_rate_minor_per_hr{30000};
};

struct IntentFirewallResult {
  FirewallDecision decision{FirewallDecision::ALLOW};
  double pace_ratio{0.0};
  bool velocity_breach{false};
  bool in_quiet_hours{false};
  double effort_hours{0.0};
  double goal_impact_pct{0.0};
};

[[nodiscard]] IntentFirewallResult
evaluate_intent_firewall(const IntentFirewallInput& input) noexcept;

// ---------------------------------------------------------------------------
// 4.5 Timetable-Aware Cashflow & Exam Spike Detector
// ---------------------------------------------------------------------------

struct MadStats {
  std::int64_t median_minor{0};
  std::int64_t mad_minor{0};
};

struct ExamSpikeInput {
  std::int64_t observed_minor{0};
  std::int64_t category_baseline_minor{0};
  std::int64_t mad_minor{0};
  double overlap_share{0.0}; // [0, 1]
  double event_weight{1.0};  // Multiplier >= 0
  double spike_k{3.5};       // Typically 3.0 - 5.0
  bool during_declared_fest_or_trip{false};
};

struct ExamSpikeResult {
  std::int64_t expected_minor{0};
  double z_mod{0.0};
  bool is_spike{false};
};

[[nodiscard]] MadStats
compute_median_and_mad(const std::vector<std::int64_t>& samples_minor) noexcept;

[[nodiscard]] ExamSpikeResult
detect_exam_spike(const ExamSpikeInput& input) noexcept;

// ---------------------------------------------------------------------------
// 4.6 Social FOMO / Group-Spend Guardrail
// ---------------------------------------------------------------------------

struct FomoGuardrailInput {
  std::int64_t bill_total_minor{0};
  std::int64_t my_paid_minor{0};
  std::int64_t fair_share_minor{0};
  std::int64_t cum_subsidy_delta_minor{0};
  std::int64_t fair_share_sum_minor{0};
  bool is_weekend{false};
  double drift_threshold_pct{15.0};
};

struct FomoGuardrailResult {
  std::int64_t delta_t_minor{0};
  std::int64_t updated_cum_subsidy_delta_minor{0};
  std::int64_t updated_fair_share_sum_minor{0};
  double drift_pct{0.0};
  bool fomo_alert{false};
};

[[nodiscard]] FomoGuardrailResult
evaluate_fomo_guardrail(const FomoGuardrailInput& input) noexcept;

// ---------------------------------------------------------------------------
// 4.7 Zombie Subscription Radar
// ---------------------------------------------------------------------------

struct ZombieRadarInput {
  std::vector<std::int32_t> interval_days;
  std::int32_t nominal_cycle_days{30}; // 7 | 30 | 90 | 365
  std::int32_t tolerance_days{3};
  double amount_delta_pct{0.0};
  std::int32_t last_used_days{0};
  std::int64_t latest_amount_minor{0};
};

struct ZombieRadarResult {
  std::int32_t cadence_match_count{0};
  bool price_hike{false};
  bool zombie_flag{false};
  std::int64_t annual_drag_minor{0};
};

[[nodiscard]] ZombieRadarResult
detect_zombie_subscription(const ZombieRadarInput& input) noexcept;

// ---------------------------------------------------------------------------
// 4.8 Pre-Call PII Scrubber & Eval Harness
// ---------------------------------------------------------------------------

struct PiiScrubResult {
  std::string scrubbed_text;
  std::int32_t upi_redacted{0};
  std::int32_t card_redacted{0};
  std::int32_t phone_redacted{0};
  std::int32_t email_redacted{0};
  std::int32_t pii_leaks_remaining{0};
};

struct EvalSample {
  bool schema_valid{true};
  double latency_ms{0.0};
  std::int32_t pii_leaks_found{0};
};

struct EvalHarnessResult {
  double pass_rate{1.0};
  double p95_latency_ms{0.0};
  bool within_latency_budget{true};
  bool zero_pii_leaks{true};
  std::int32_t total_samples{0};
  std::int32_t passed_samples{0};
};

[[nodiscard]] bool luhn_valid(std::string_view digits) noexcept;

[[nodiscard]] PiiScrubResult scrub_pii(std::string_view raw_payload) noexcept;

[[nodiscard]] EvalHarnessResult
evaluate_pii_harness(const std::vector<EvalSample>& samples,
                     double latency_budget_ms) noexcept;

// ---------------------------------------------------------------------------
// 5. Closed-Loop Adaptive Layer
// ---------------------------------------------------------------------------

// 5.1 Adaptive Threshold Calibration (Bounded Hysteresis)
enum class ReplayVerdict : std::uint8_t {
  WORTH_IT = 0,
  REGRET = 1,
};

struct AdaptiveThresholdState {
  double spike_k{3.5};
  double k_min{2.5};
  double k_max{5.5};
  double delta{0.25};
  std::int32_t consecutive_worth_it_overrides{0};
};

[[nodiscard]] AdaptiveThresholdState
update_adaptive_threshold(AdaptiveThresholdState state, bool heeded,
                          ReplayVerdict verdict) noexcept;

// 5.2 Beta-Binomial Regret Estimator (14-Day Replay)
struct RegretBetaState {
  double alpha{1.0};
  double beta{1.0};
};

[[nodiscard]] RegretBetaState update_regret_beta(RegretBetaState state,
                                                 ReplayVerdict verdict,
                                                 double decay_gamma = 1.0) noexcept;

[[nodiscard]] double regret_probability(const RegretBetaState& state) noexcept;

// 5.3 Contextual Multi-Armed Bandit for Nudge Framing (UCB1)
enum class FramingArm : std::uint8_t {
  EFFORT_PRICE = 0,    // Arm A
  VAULT_DELAY = 1,     // Arm B
  PAST_SELF_REGRET = 2,// Arm C
  RUNWAY_HIT = 3,      // Arm D
};

struct Ucb1BanditState {
  std::array<std::int32_t, 4> counts{0, 0, 0, 0};
  std::array<double, 4> sum_rewards{0.0, 0.0, 0.0, 0.0};
  std::int32_t total_pulls{0};
  double exploration_c{1.41421356237}; // sqrt(2)
};

[[nodiscard]] FramingArm
select_ucb1_arm(const Ucb1BanditState& state) noexcept;

[[nodiscard]] Ucb1BanditState
update_ucb1_arm(Ucb1BanditState state, FramingArm arm, double reward) noexcept;

// 5.4 Dual-Speed Baseline Drift (Semester-Aware EWMA)
struct DualEwmaState {
  double b_fast{0.0};
  double b_slow{0.0};
  double alpha_fast{0.30};
  double alpha_slow{0.05};
  double drift_threshold{0.25};
  std::int32_t min_consecutive_days{10};
  std::int32_t drift_days_count{0};
  bool initialized{false};
  bool drift_detected{false};
};

[[nodiscard]] DualEwmaState update_dual_ewma(DualEwmaState state,
                                             std::int64_t spend_minor,
                                             bool is_exam_or_fest) noexcept;

[[nodiscard]] DualEwmaState
confirm_dual_ewma_snap(DualEwmaState state) noexcept;

// ---------------------------------------------------------------------------
// 2. Action-Gate Contract (LLM Proposal Validator)
// ---------------------------------------------------------------------------

enum class ProposedActionType : std::uint8_t {
  CATEGORIZE_TX = 0,
  SUGGEST_VAULT_ALLOC = 1,
  PROPOSE_NUDGE = 2,
  MUTATE_BALANCE_DIRECT = 3, // Always rejected
  UNLOCK_RAID_OVERRIDE = 4,  // Always rejected
};

struct ProposedAction {
  ProposedActionType type{ProposedActionType::CATEGORIZE_TX};
  std::string target_id;
  std::int64_t delta_minor{0};
  double confidence{0.0};
};

struct ActionGateResult {
  bool accepted{false};
  std::string reason;
};

[[nodiscard]] ActionGateResult
validate_action_gate(const ProposedAction& action,
                     double min_confidence = 0.60,
                     std::int64_t max_delta_minor = 10000000) noexcept;

} // namespace networth
