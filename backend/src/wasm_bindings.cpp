#include "ai_bridge.hpp"
#include "engine.hpp"

#include <cmath>
#include <cstring>
#include <emscripten/bind.h>
#include <emscripten/fetch.h>
#include <emscripten/val.h>

namespace {

inline std::int64_t i64(double v) noexcept {
  return static_cast<std::int64_t>(std::llround(v));
}

inline double f64(std::int64_t v) noexcept { return static_cast<double>(v); }

struct JsTransaction {
  std::string id;
  std::string dedupe_key;
  double amount_minor{0};
  bool is_inflow{false};
  networth::TxChannel channel{networth::TxChannel::DIGITAL};
  networth::TxStatus status{networth::TxStatus::SETTLED};
  std::string refund_parent_id;
  double timestamp_s{0};
  networth::Provenance provenance{networth::Provenance::MOCKED};
};

struct JsLedgerResult {
  double net_worth_cash_minor{0};
  double liquid_spendable_minor{0};
  double total_inflows_minor{0};
  double total_outflows_minor{0};
  double linked_refunds_minor{0};
  double net_spend_minor{0};
  double total_vault_minor{0};
  std::int32_t accepted_count{0};
  std::int32_t deduplicated_count{0};
  std::int32_t dropped_count{0};
};

JsLedgerResult js_ledger(double open_bal, const std::vector<JsTransaction> &txs,
                         const std::vector<double> &vaults, bool inc_pending) {
  std::vector<networth::Transaction> items;
  items.reserve(txs.size());
  for (const auto &t : txs) {
    items.push_back(networth::Transaction{
        t.id,
        t.dedupe_key,
        i64(t.amount_minor),
        t.is_inflow,
        t.channel,
        t.status,
        t.refund_parent_id,
        i64(t.timestamp_s),
        t.provenance,
    });
  }
  std::vector<std::int64_t> vs;
  vs.reserve(vaults.size());
  for (double v : vaults) {
    vs.push_back(i64(v));
  }
  const auto r =
      networth::compute_ledger(i64(open_bal), items, vs, inc_pending);
  return JsLedgerResult{
      f64(r.net_worth_cash_minor), f64(r.liquid_spendable_minor),
      f64(r.total_inflows_minor),  f64(r.total_outflows_minor),
      f64(r.linked_refunds_minor), f64(r.net_spend_minor),
      f64(r.total_vault_minor),    r.accepted_count,
      r.deduplicated_count,        r.dropped_count,
  };
}

struct JsScheduledIncome {
  std::int32_t day_offset{0};
  double amount_minor{0};
};

struct JsRunwayInput {
  double liquid_spendable_minor{0};
  double fixed_obligations_period_minor{0};
  std::vector<double> daily_outflows_minor;
  double ewma_alpha{0.25};
  std::int32_t window_days{30};
  std::int32_t target_runway_days{30};
  std::vector<JsScheduledIncome> scheduled_incomes;
  double scheduled_vault_alloc_weekly_minor{0};
  double gig_rate_minor_per_hr{30000};
  double gig_max_hours_per_week{10.0};
};

struct JsRunwayResult {
  double ewma_burn_minor{0};
  double burn_eff_minor{1};
  std::int32_t runway_days{0};
  std::int32_t gap_days{0};
  double shortfall_minor{0};
  std::int32_t required_gig_hours{0};
  bool feasible_within_max_hours{true};
};

JsRunwayResult js_runway(const JsRunwayInput &in) {
  networth::RunwayInput tmp{};
  tmp.liquid_spendable_minor = i64(in.liquid_spendable_minor);
  tmp.fixed_obligations_period_minor = i64(in.fixed_obligations_period_minor);
  tmp.daily_outflows_minor.reserve(in.daily_outflows_minor.size());
  for (double d : in.daily_outflows_minor) {
    tmp.daily_outflows_minor.push_back(i64(d));
  }
  tmp.ewma_alpha = in.ewma_alpha;
  tmp.window_days = in.window_days;
  tmp.target_runway_days = in.target_runway_days;
  tmp.scheduled_incomes.reserve(in.scheduled_incomes.size());
  for (const auto &s : in.scheduled_incomes) {
    tmp.scheduled_incomes.push_back(
        networth::ScheduledIncome{s.day_offset, i64(s.amount_minor)});
  }
  tmp.scheduled_vault_alloc_weekly_minor =
      i64(in.scheduled_vault_alloc_weekly_minor);
  tmp.gig_rate_minor_per_hr = i64(in.gig_rate_minor_per_hr);
  tmp.gig_max_hours_per_week = in.gig_max_hours_per_week;

  const auto r = networth::compute_runway_and_bridge(tmp);
  return JsRunwayResult{
      f64(r.ewma_burn_minor),
      f64(r.burn_eff_minor),
      r.runway_days,
      r.gap_days,
      f64(r.shortfall_minor),
      r.required_gig_hours,
      r.feasible_within_max_hours,
  };
}

struct JsSinkingFundInput {
  double target_amount_minor{0};
  double current_amount_minor{0};
  double deadline_ts{0};
  double now_ts{0};
  double period_rate{0.0};
  double weekly_cap_minor{0};
};

struct JsSinkingFundResult {
  std::int32_t weeks_left{1};
  double deficit_minor{0};
  double required_contrib_minor{0};
  double scheduled_alloc_minor{0};
  bool capped{false};
};

JsSinkingFundResult js_sinking(const JsSinkingFundInput &in) {
  const auto r = networth::compile_sinking_fund(networth::SinkingFundInput{
      i64(in.target_amount_minor), i64(in.current_amount_minor),
      i64(in.deadline_ts), i64(in.now_ts), in.period_rate,
      i64(in.weekly_cap_minor)});
  return JsSinkingFundResult{r.weeks_left, f64(r.deficit_minor),
                             f64(r.required_contrib_minor),
                             f64(r.scheduled_alloc_minor), r.capped};
}

struct JsAntiRaidInput {
  double current_amount_minor{0};
  std::int32_t cooldown_hours{24};
  std::int32_t elapsed_since_request_h{0};
  std::int32_t max_raids_per_term{2};
  std::int32_t raids_used{0};
  std::int32_t penalty_bps{200};
};

struct JsAntiRaidResult {
  bool raid_allowed{false};
  double raid_penalty_minor{0};
};

JsAntiRaidResult js_anti_raid(const JsAntiRaidInput &in) {
  const auto r = networth::evaluate_anti_raid(
      networth::AntiRaidInput{i64(in.current_amount_minor), in.cooldown_hours,
                              in.elapsed_since_request_h, in.max_raids_per_term,
                              in.raids_used, in.penalty_bps});
  return JsAntiRaidResult{r.raid_allowed, f64(r.raid_penalty_minor)};
}

struct JsIntentFirewallInput {
  double candidate_amount_minor{0};
  bool is_discretionary{true};
  double daily_pace_remaining_minor{0};
  std::int32_t tx_count_window{0};
  std::int32_t velocity_limit{3};
  std::int32_t local_hour{12};
  std::int32_t quiet_start_h{23};
  std::int32_t quiet_end_h{6};
  std::int32_t snoozes_today{0};
  std::int32_t max_snoozes{2};
  double opportunity_vault_gap_minor{0};
  double gig_rate_minor_per_hr{30000};
};

networth::IntentFirewallResult js_firewall(const JsIntentFirewallInput &in) {
  return networth::evaluate_intent_firewall(networth::IntentFirewallInput{
      i64(in.candidate_amount_minor),
      in.is_discretionary,
      i64(in.daily_pace_remaining_minor),
      in.tx_count_window,
      in.velocity_limit,
      in.local_hour,
      in.quiet_start_h,
      in.quiet_end_h,
      in.snoozes_today,
      in.max_snoozes,
      i64(in.opportunity_vault_gap_minor),
      i64(in.gig_rate_minor_per_hr),
  });
}

struct JsMadStats {
  double median_minor{0};
  double mad_minor{0};
};

JsMadStats js_mad(const std::vector<double> &xs) {
  std::vector<std::int64_t> tmp;
  tmp.reserve(xs.size());
  for (double x : xs) {
    tmp.push_back(i64(x));
  }
  const auto r = networth::compute_median_and_mad(tmp);
  return JsMadStats{f64(r.median_minor), f64(r.mad_minor)};
}

struct JsExamSpikeInput {
  double observed_minor{0};
  double category_baseline_minor{0};
  double mad_minor{0};
  double overlap_share{0.0};
  double event_weight{1.0};
  double spike_k{3.5};
  bool during_declared_fest_or_trip{false};
};

struct JsExamSpikeResult {
  double expected_minor{0};
  double z_mod{0.0};
  bool is_spike{false};
};

JsExamSpikeResult js_spike(const JsExamSpikeInput &in) {
  const auto r = networth::detect_exam_spike(networth::ExamSpikeInput{
      i64(in.observed_minor),
      i64(in.category_baseline_minor),
      i64(in.mad_minor),
      in.overlap_share,
      in.event_weight,
      in.spike_k,
      in.during_declared_fest_or_trip,
  });
  return JsExamSpikeResult{f64(r.expected_minor), r.z_mod, r.is_spike};
}

struct JsFomoInput {
  double bill_total_minor{0};
  double my_paid_minor{0};
  double fair_share_minor{0};
  double cum_subsidy_delta_minor{0};
  double fair_share_sum_minor{0};
  bool is_weekend{false};
  double drift_threshold_pct{15.0};
};

struct JsFomoResult {
  double delta_t_minor{0};
  double updated_cum_subsidy_delta_minor{0};
  double updated_fair_share_sum_minor{0};
  double drift_pct{0.0};
  bool fomo_alert{false};
};

JsFomoResult js_fomo(const JsFomoInput &in) {
  const auto r = networth::evaluate_fomo_guardrail(networth::FomoGuardrailInput{
      i64(in.bill_total_minor),
      i64(in.my_paid_minor),
      i64(in.fair_share_minor),
      i64(in.cum_subsidy_delta_minor),
      i64(in.fair_share_sum_minor),
      in.is_weekend,
      in.drift_threshold_pct,
  });
  return JsFomoResult{
      f64(r.delta_t_minor),
      f64(r.updated_cum_subsidy_delta_minor),
      f64(r.updated_fair_share_sum_minor),
      r.drift_pct,
      r.fomo_alert,
  };
}

struct JsZombieInput {
  std::vector<std::int32_t> interval_days;
  std::int32_t nominal_cycle_days{30};
  std::int32_t tolerance_days{3};
  double amount_delta_pct{0.0};
  std::int32_t last_used_days{0};
  double latest_amount_minor{0};
};

struct JsZombieResult {
  std::int32_t cadence_match_count{0};
  bool price_hike{false};
  bool zombie_flag{false};
  double annual_drag_minor{0};
};

JsZombieResult js_zombie(const JsZombieInput &in) {
  const auto r =
      networth::detect_zombie_subscription(networth::ZombieRadarInput{
          in.interval_days,
          in.nominal_cycle_days,
          in.tolerance_days,
          in.amount_delta_pct,
          in.last_used_days,
          i64(in.latest_amount_minor),
      });
  return JsZombieResult{r.cadence_match_count, r.price_hike, r.zombie_flag,
                        f64(r.annual_drag_minor)};
}

struct JsProposedAction {
  networth::ProposedActionType type{
      networth::ProposedActionType::CATEGORIZE_TX};
  std::string target_id;
  double delta_minor{0};
  double confidence{0.0};
};

networth::ActionGateResult js_gate(const JsProposedAction &a, double min_conf,
                                   double max_delta) {
  return networth::validate_action_gate(
      networth::ProposedAction{a.type, a.target_id, i64(a.delta_minor),
                               a.confidence},
      min_conf, i64(max_delta));
}

networth::DualEwmaState js_dual_ewma(networth::DualEwmaState st, double spend,
                                     bool exam) {
  return networth::update_dual_ewma(st, i64(spend), exam);
}

networth::TextSanitizeResult js_sanitize(const std::string &raw) {
  return networth::sanitize_note(raw);
}

double js_net_runway(double liq, double resv, double pend) {
  return f64(networth::net_runway_paise(i64(liq), i64(resv), i64(pend)));
}

struct JsActiveVaultSummary {
  double target_paise{0};
  double current_paise{0};
  bool locked{true};
};

struct JsSubscriptionSummary {
  double amount_paise{0};
  std::int32_t nominal_cycle_days{30};
  bool zombie_flag{false};
};

struct JsAiContextSnapshot {
  double liquid_paise{0};
  double reserved_vault_paise{0};
  double pending_refunds_paise{0};
  double net_runway_paise{0};
  std::int32_t runway_days{0};
  double ewma_burn_paise{0};
  double mad_paise{0};
  std::vector<JsActiveVaultSummary> active_vaults;
  std::vector<JsSubscriptionSummary> subscriptions;
};

struct JsAiProposal {
  networth::AiIntent intent{networth::AiIntent::UNKNOWN};
  double amount_paise{0};
  bool has_amount{false};
  std::string merchant_hint;
  std::string suggested_category;
  double confidence{0.0};
  bool needs_user_confirm{true};
};

struct JsValidatedAiProposal {
  bool accepted{false};
  std::string reason;
  JsAiProposal proposal;
  networth::ActionGateResult action_gate;
};

networth::AiContextSnapshot conv_ctx(const JsAiContextSnapshot &in) {
  networth::AiContextSnapshot out{};
  out.liquid_paise = i64(in.liquid_paise);
  out.reserved_vault_paise = i64(in.reserved_vault_paise);
  out.pending_refunds_paise = i64(in.pending_refunds_paise);
  out.net_runway_paise = i64(in.net_runway_paise);
  out.runway_days = in.runway_days;
  out.ewma_burn_paise = i64(in.ewma_burn_paise);
  out.mad_paise = i64(in.mad_paise);
  out.active_vaults.reserve(in.active_vaults.size());
  for (const auto &v : in.active_vaults) {
    out.active_vaults.push_back(networth::ActiveVaultSummary{
        i64(v.target_paise), i64(v.current_paise), v.locked});
  }
  out.subscriptions.reserve(in.subscriptions.size());
  for (const auto &s : in.subscriptions) {
    out.subscriptions.push_back(networth::SubscriptionSummary{
        i64(s.amount_paise), s.nominal_cycle_days, s.zombie_flag});
  }
  return out;
}

JsValidatedAiProposal conv_val(const networth::ValidatedAiProposal &r) {
  return JsValidatedAiProposal{
      r.accepted,
      r.reason,
      JsAiProposal{r.proposal.intent, f64(r.proposal.amount_paise),
                   r.proposal.has_amount, r.proposal.merchant_hint,
                   r.proposal.suggested_category, r.proposal.confidence,
                   r.proposal.needs_user_confirm},
      r.action_gate,
  };
}

networth::PreparedAiRequest js_prep_ai(const std::string &raw,
                                       const JsAiContextSnapshot &ctx) {
  return networth::prepare_ai_proposal_request(raw, conv_ctx(ctx));
}

JsValidatedAiProposal js_val_ai(const std::string &raw, double min_conf,
                                double max_amt) {
  return conv_val(
      networth::parse_and_validate_ai_proposal(raw, min_conf, i64(max_amt)));
}

struct FetchJob {
  // emscripten_fetch doesn't copy requestData, so body lives here until cb
  std::string body;
  emscripten::val cb;
  double min_conf{0.60};
  std::int64_t max_amt{10000000};
};

void fetch_ok(emscripten_fetch_t *f) {
  auto *job = static_cast<FetchJob *>(f->userData);
  const std::string_view resp(f->data, static_cast<std::size_t>(f->numBytes));
  job->cb(conv_val(networth::parse_and_validate_ai_proposal(resp, job->min_conf,
                                                            job->max_amt)));
  delete job;
  emscripten_fetch_close(f);
}

void fetch_err(emscripten_fetch_t *f) {
  auto *job = static_cast<FetchJob *>(f->userData);
  JsValidatedAiProposal err{};
  err.accepted = false;
  err.reason = "Network or proxy error (HTTP " + std::to_string(f->status) +
               ") — fallback to manual entry";
  job->cb(err);
  delete job;
  emscripten_fetch_close(f);
}

void js_fetch_ai(const std::string &url, const std::string &raw,
                 const JsAiContextSnapshot &ctx, double min_conf,
                 double max_amt, emscripten::val cb) {
  const auto prep = networth::prepare_ai_proposal_request(raw, conv_ctx(ctx));
  if (!prep.safe_to_send) {
    JsValidatedAiProposal blocked{};
    blocked.accepted = false;
    blocked.reason = "Input check failed or note empty";
    cb(blocked);
    return;
  }

  auto *job =
      new FetchJob{prep.json_body, std::move(cb), min_conf, i64(max_amt)};
  emscripten_fetch_attr_t attr;
  emscripten_fetch_attr_init(&attr);
  std::strcpy(attr.requestMethod, "POST");
  attr.attributes = EMSCRIPTEN_FETCH_LOAD_TO_MEMORY;
  attr.timeoutMSecs = 8000;
  static const char *hdrs[] = {"Content-Type", "application/json", nullptr};
  attr.requestHeaders = hdrs;
  attr.requestData = job->body.data();
  attr.requestDataSize = job->body.size();
  attr.userData = job;
  attr.onsuccess = fetch_ok;
  attr.onerror = fetch_err;
  emscripten_fetch(&attr, url.c_str());
}

} // namespace

EMSCRIPTEN_BINDINGS(networth_engine) {
  using namespace emscripten;

  enum_<networth::Provenance>("Provenance")
      .value("LIVE", networth::Provenance::LIVE)
      .value("CSV", networth::Provenance::CSV)
      .value("MOCKED", networth::Provenance::MOCKED);

  enum_<networth::TxChannel>("TxChannel")
      .value("DIGITAL", networth::TxChannel::DIGITAL)
      .value("CASH", networth::TxChannel::CASH)
      .value("SPLIT", networth::TxChannel::SPLIT)
      .value("REFUND", networth::TxChannel::REFUND);

  enum_<networth::TxStatus>("TxStatus")
      .value("SETTLED", networth::TxStatus::SETTLED)
      .value("PENDING", networth::TxStatus::PENDING)
      .value("REVERSED", networth::TxStatus::REVERSED);

  enum_<networth::FirewallDecision>("FirewallDecision")
      .value("ALLOW", networth::FirewallDecision::ALLOW)
      .value("WARN_WITH_SNOOZE", networth::FirewallDecision::WARN_WITH_SNOOZE)
      .value("BLOCK_OR_FRICTION",
             networth::FirewallDecision::BLOCK_OR_FRICTION);

  enum_<networth::ReplayVerdict>("ReplayVerdict")
      .value("WORTH_IT", networth::ReplayVerdict::WORTH_IT)
      .value("REGRET", networth::ReplayVerdict::REGRET);

  enum_<networth::FramingArm>("FramingArm")
      .value("EFFORT_PRICE", networth::FramingArm::EFFORT_PRICE)
      .value("VAULT_DELAY", networth::FramingArm::VAULT_DELAY)
      .value("PAST_SELF_REGRET", networth::FramingArm::PAST_SELF_REGRET)
      .value("RUNWAY_HIT", networth::FramingArm::RUNWAY_HIT);

  enum_<networth::ProposedActionType>("ProposedActionType")
      .value("CATEGORIZE_TX", networth::ProposedActionType::CATEGORIZE_TX)
      .value("SUGGEST_VAULT_ALLOC",
             networth::ProposedActionType::SUGGEST_VAULT_ALLOC)
      .value("PROPOSE_NUDGE", networth::ProposedActionType::PROPOSE_NUDGE)
      .value("MUTATE_BALANCE_DIRECT",
             networth::ProposedActionType::MUTATE_BALANCE_DIRECT)
      .value("UNLOCK_RAID_OVERRIDE",
             networth::ProposedActionType::UNLOCK_RAID_OVERRIDE);

  enum_<networth::AiIntent>("AiIntent")
      .value("LOG_EXPENSE", networth::AiIntent::LOG_EXPENSE)
      .value("LOG_REFUND", networth::AiIntent::LOG_REFUND)
      .value("TAG_SUBSCRIPTION", networth::AiIntent::TAG_SUBSCRIPTION)
      .value("FLAG_SPLIT", networth::AiIntent::FLAG_SPLIT)
      .value("UNKNOWN", networth::AiIntent::UNKNOWN);

  register_vector<double>("VectorDouble");
  register_vector<std::int32_t>("VectorInt32");
  register_vector<JsTransaction>("VectorTransaction");
  register_vector<JsScheduledIncome>("VectorScheduledIncome");
  register_vector<networth::EvalSample>("VectorEvalSample");
  register_vector<JsActiveVaultSummary>("VectorActiveVaultSummary");
  register_vector<JsSubscriptionSummary>("VectorSubscriptionSummary");

  value_array<std::array<std::int32_t, 4>>("ArrayInt32_4")
      .element(emscripten::index<0>())
      .element(emscripten::index<1>())
      .element(emscripten::index<2>())
      .element(emscripten::index<3>());

  value_array<std::array<double, 4>>("ArrayDouble_4")
      .element(emscripten::index<0>())
      .element(emscripten::index<1>())
      .element(emscripten::index<2>())
      .element(emscripten::index<3>());

  value_object<JsTransaction>("Transaction")
      .field("id", &JsTransaction::id)
      .field("dedupe_key", &JsTransaction::dedupe_key)
      .field("amount_minor", &JsTransaction::amount_minor)
      .field("is_inflow", &JsTransaction::is_inflow)
      .field("channel", &JsTransaction::channel)
      .field("status", &JsTransaction::status)
      .field("refund_parent_id", &JsTransaction::refund_parent_id)
      .field("timestamp_s", &JsTransaction::timestamp_s)
      .field("provenance", &JsTransaction::provenance);

  value_object<JsLedgerResult>("LedgerResult")
      .field("net_worth_cash_minor", &JsLedgerResult::net_worth_cash_minor)
      .field("liquid_spendable_minor", &JsLedgerResult::liquid_spendable_minor)
      .field("total_inflows_minor", &JsLedgerResult::total_inflows_minor)
      .field("total_outflows_minor", &JsLedgerResult::total_outflows_minor)
      .field("linked_refunds_minor", &JsLedgerResult::linked_refunds_minor)
      .field("net_spend_minor", &JsLedgerResult::net_spend_minor)
      .field("total_vault_minor", &JsLedgerResult::total_vault_minor)
      .field("accepted_count", &JsLedgerResult::accepted_count)
      .field("deduplicated_count", &JsLedgerResult::deduplicated_count)
      .field("dropped_count", &JsLedgerResult::dropped_count);

  value_object<JsScheduledIncome>("ScheduledIncome")
      .field("day_offset", &JsScheduledIncome::day_offset)
      .field("amount_minor", &JsScheduledIncome::amount_minor);

  value_object<JsRunwayInput>("RunwayInput")
      .field("liquid_spendable_minor", &JsRunwayInput::liquid_spendable_minor)
      .field("fixed_obligations_period_minor",
             &JsRunwayInput::fixed_obligations_period_minor)
      .field("daily_outflows_minor", &JsRunwayInput::daily_outflows_minor)
      .field("ewma_alpha", &JsRunwayInput::ewma_alpha)
      .field("window_days", &JsRunwayInput::window_days)
      .field("target_runway_days", &JsRunwayInput::target_runway_days)
      .field("scheduled_incomes", &JsRunwayInput::scheduled_incomes)
      .field("scheduled_vault_alloc_weekly_minor",
             &JsRunwayInput::scheduled_vault_alloc_weekly_minor)
      .field("gig_rate_minor_per_hr", &JsRunwayInput::gig_rate_minor_per_hr)
      .field("gig_max_hours_per_week", &JsRunwayInput::gig_max_hours_per_week);

  value_object<JsRunwayResult>("RunwayResult")
      .field("ewma_burn_minor", &JsRunwayResult::ewma_burn_minor)
      .field("burn_eff_minor", &JsRunwayResult::burn_eff_minor)
      .field("runway_days", &JsRunwayResult::runway_days)
      .field("gap_days", &JsRunwayResult::gap_days)
      .field("shortfall_minor", &JsRunwayResult::shortfall_minor)
      .field("required_gig_hours", &JsRunwayResult::required_gig_hours)
      .field("feasible_within_max_hours",
             &JsRunwayResult::feasible_within_max_hours);

  value_object<JsSinkingFundInput>("SinkingFundInput")
      .field("target_amount_minor", &JsSinkingFundInput::target_amount_minor)
      .field("current_amount_minor", &JsSinkingFundInput::current_amount_minor)
      .field("deadline_ts", &JsSinkingFundInput::deadline_ts)
      .field("now_ts", &JsSinkingFundInput::now_ts)
      .field("period_rate", &JsSinkingFundInput::period_rate)
      .field("weekly_cap_minor", &JsSinkingFundInput::weekly_cap_minor);

  value_object<JsSinkingFundResult>("SinkingFundResult")
      .field("weeks_left", &JsSinkingFundResult::weeks_left)
      .field("deficit_minor", &JsSinkingFundResult::deficit_minor)
      .field("required_contrib_minor",
             &JsSinkingFundResult::required_contrib_minor)
      .field("scheduled_alloc_minor",
             &JsSinkingFundResult::scheduled_alloc_minor)
      .field("capped", &JsSinkingFundResult::capped);

  value_object<JsAntiRaidInput>("AntiRaidInput")
      .field("current_amount_minor", &JsAntiRaidInput::current_amount_minor)
      .field("cooldown_hours", &JsAntiRaidInput::cooldown_hours)
      .field("elapsed_since_request_h",
             &JsAntiRaidInput::elapsed_since_request_h)
      .field("max_raids_per_term", &JsAntiRaidInput::max_raids_per_term)
      .field("raids_used", &JsAntiRaidInput::raids_used)
      .field("penalty_bps", &JsAntiRaidInput::penalty_bps);

  value_object<JsAntiRaidResult>("AntiRaidResult")
      .field("raid_allowed", &JsAntiRaidResult::raid_allowed)
      .field("raid_penalty_minor", &JsAntiRaidResult::raid_penalty_minor);

  value_object<JsIntentFirewallInput>("IntentFirewallInput")
      .field("candidate_amount_minor",
             &JsIntentFirewallInput::candidate_amount_minor)
      .field("is_discretionary", &JsIntentFirewallInput::is_discretionary)
      .field("daily_pace_remaining_minor",
             &JsIntentFirewallInput::daily_pace_remaining_minor)
      .field("tx_count_window", &JsIntentFirewallInput::tx_count_window)
      .field("velocity_limit", &JsIntentFirewallInput::velocity_limit)
      .field("local_hour", &JsIntentFirewallInput::local_hour)
      .field("quiet_start_h", &JsIntentFirewallInput::quiet_start_h)
      .field("quiet_end_h", &JsIntentFirewallInput::quiet_end_h)
      .field("snoozes_today", &JsIntentFirewallInput::snoozes_today)
      .field("max_snoozes", &JsIntentFirewallInput::max_snoozes)
      .field("opportunity_vault_gap_minor",
             &JsIntentFirewallInput::opportunity_vault_gap_minor)
      .field("gig_rate_minor_per_hr",
             &JsIntentFirewallInput::gig_rate_minor_per_hr);

  value_object<networth::IntentFirewallResult>("IntentFirewallResult")
      .field("decision", &networth::IntentFirewallResult::decision)
      .field("pace_ratio", &networth::IntentFirewallResult::pace_ratio)
      .field("velocity_breach",
             &networth::IntentFirewallResult::velocity_breach)
      .field("in_quiet_hours", &networth::IntentFirewallResult::in_quiet_hours)
      .field("effort_hours", &networth::IntentFirewallResult::effort_hours)
      .field("goal_impact_pct",
             &networth::IntentFirewallResult::goal_impact_pct);

  value_object<JsMadStats>("MadStats")
      .field("median_minor", &JsMadStats::median_minor)
      .field("mad_minor", &JsMadStats::mad_minor);

  value_object<JsExamSpikeInput>("ExamSpikeInput")
      .field("observed_minor", &JsExamSpikeInput::observed_minor)
      .field("category_baseline_minor",
             &JsExamSpikeInput::category_baseline_minor)
      .field("mad_minor", &JsExamSpikeInput::mad_minor)
      .field("overlap_share", &JsExamSpikeInput::overlap_share)
      .field("event_weight", &JsExamSpikeInput::event_weight)
      .field("spike_k", &JsExamSpikeInput::spike_k)
      .field("during_declared_fest_or_trip",
             &JsExamSpikeInput::during_declared_fest_or_trip);

  value_object<JsExamSpikeResult>("ExamSpikeResult")
      .field("expected_minor", &JsExamSpikeResult::expected_minor)
      .field("z_mod", &JsExamSpikeResult::z_mod)
      .field("is_spike", &JsExamSpikeResult::is_spike);

  value_object<JsFomoInput>("FomoGuardrailInput")
      .field("bill_total_minor", &JsFomoInput::bill_total_minor)
      .field("my_paid_minor", &JsFomoInput::my_paid_minor)
      .field("fair_share_minor", &JsFomoInput::fair_share_minor)
      .field("cum_subsidy_delta_minor", &JsFomoInput::cum_subsidy_delta_minor)
      .field("fair_share_sum_minor", &JsFomoInput::fair_share_sum_minor)
      .field("is_weekend", &JsFomoInput::is_weekend)
      .field("drift_threshold_pct", &JsFomoInput::drift_threshold_pct);

  value_object<JsFomoResult>("FomoGuardrailResult")
      .field("delta_t_minor", &JsFomoResult::delta_t_minor)
      .field("updated_cum_subsidy_delta_minor",
             &JsFomoResult::updated_cum_subsidy_delta_minor)
      .field("updated_fair_share_sum_minor",
             &JsFomoResult::updated_fair_share_sum_minor)
      .field("drift_pct", &JsFomoResult::drift_pct)
      .field("fomo_alert", &JsFomoResult::fomo_alert);

  value_object<JsZombieInput>("ZombieRadarInput")
      .field("interval_days", &JsZombieInput::interval_days)
      .field("nominal_cycle_days", &JsZombieInput::nominal_cycle_days)
      .field("tolerance_days", &JsZombieInput::tolerance_days)
      .field("amount_delta_pct", &JsZombieInput::amount_delta_pct)
      .field("last_used_days", &JsZombieInput::last_used_days)
      .field("latest_amount_minor", &JsZombieInput::latest_amount_minor);

  value_object<JsZombieResult>("ZombieRadarResult")
      .field("cadence_match_count", &JsZombieResult::cadence_match_count)
      .field("price_hike", &JsZombieResult::price_hike)
      .field("zombie_flag", &JsZombieResult::zombie_flag)
      .field("annual_drag_minor", &JsZombieResult::annual_drag_minor);

  value_object<networth::TextSanitizeResult>("TextSanitizeResult")
      .field("clean_text", &networth::TextSanitizeResult::clean_text)
      .field("tokens_dropped", &networth::TextSanitizeResult::tokens_dropped)
      .field("unsafe_remaining",
             &networth::TextSanitizeResult::unsafe_remaining);

  value_object<networth::EvalSample>("EvalSample")
      .field("schema_valid", &networth::EvalSample::schema_valid)
      .field("latency_ms", &networth::EvalSample::latency_ms)
      .field("unsafe_found", &networth::EvalSample::unsafe_found);

  value_object<networth::EvalHarnessResult>("EvalHarnessResult")
      .field("pass_rate", &networth::EvalHarnessResult::pass_rate)
      .field("p95_latency_ms", &networth::EvalHarnessResult::p95_latency_ms)
      .field("within_latency_budget",
             &networth::EvalHarnessResult::within_latency_budget)
      .field("clean_inputs", &networth::EvalHarnessResult::clean_inputs)
      .field("total_samples", &networth::EvalHarnessResult::total_samples)
      .field("passed_samples", &networth::EvalHarnessResult::passed_samples);

  value_object<networth::AdaptiveThresholdState>("AdaptiveThresholdState")
      .field("spike_k", &networth::AdaptiveThresholdState::spike_k)
      .field("k_min", &networth::AdaptiveThresholdState::k_min)
      .field("k_max", &networth::AdaptiveThresholdState::k_max)
      .field("delta", &networth::AdaptiveThresholdState::delta)
      .field("consecutive_worth_it_overrides",
             &networth::AdaptiveThresholdState::consecutive_worth_it_overrides);

  value_object<networth::RegretBetaState>("RegretBetaState")
      .field("alpha", &networth::RegretBetaState::alpha)
      .field("beta", &networth::RegretBetaState::beta);

  value_object<networth::Ucb1BanditState>("Ucb1BanditState")
      .field("counts", &networth::Ucb1BanditState::counts)
      .field("sum_rewards", &networth::Ucb1BanditState::sum_rewards)
      .field("total_pulls", &networth::Ucb1BanditState::total_pulls)
      .field("exploration_c", &networth::Ucb1BanditState::exploration_c);

  value_object<networth::DualEwmaState>("DualEwmaState")
      .field("b_fast", &networth::DualEwmaState::b_fast)
      .field("b_slow", &networth::DualEwmaState::b_slow)
      .field("alpha_fast", &networth::DualEwmaState::alpha_fast)
      .field("alpha_slow", &networth::DualEwmaState::alpha_slow)
      .field("drift_threshold", &networth::DualEwmaState::drift_threshold)
      .field("min_consecutive_days",
             &networth::DualEwmaState::min_consecutive_days)
      .field("drift_days_count", &networth::DualEwmaState::drift_days_count)
      .field("initialized", &networth::DualEwmaState::initialized)
      .field("drift_detected", &networth::DualEwmaState::drift_detected);

  value_object<JsProposedAction>("ProposedAction")
      .field("type", &JsProposedAction::type)
      .field("target_id", &JsProposedAction::target_id)
      .field("delta_minor", &JsProposedAction::delta_minor)
      .field("confidence", &JsProposedAction::confidence);

  value_object<networth::ActionGateResult>("ActionGateResult")
      .field("accepted", &networth::ActionGateResult::accepted)
      .field("reason", &networth::ActionGateResult::reason);

  value_object<JsActiveVaultSummary>("ActiveVaultSummary")
      .field("target_paise", &JsActiveVaultSummary::target_paise)
      .field("current_paise", &JsActiveVaultSummary::current_paise)
      .field("locked", &JsActiveVaultSummary::locked);

  value_object<JsSubscriptionSummary>("SubscriptionSummary")
      .field("amount_paise", &JsSubscriptionSummary::amount_paise)
      .field("nominal_cycle_days", &JsSubscriptionSummary::nominal_cycle_days)
      .field("zombie_flag", &JsSubscriptionSummary::zombie_flag);

  value_object<JsAiContextSnapshot>("AiContextSnapshot")
      .field("liquid_paise", &JsAiContextSnapshot::liquid_paise)
      .field("reserved_vault_paise", &JsAiContextSnapshot::reserved_vault_paise)
      .field("pending_refunds_paise",
             &JsAiContextSnapshot::pending_refunds_paise)
      .field("net_runway_paise", &JsAiContextSnapshot::net_runway_paise)
      .field("runway_days", &JsAiContextSnapshot::runway_days)
      .field("ewma_burn_paise", &JsAiContextSnapshot::ewma_burn_paise)
      .field("mad_paise", &JsAiContextSnapshot::mad_paise)
      .field("active_vaults", &JsAiContextSnapshot::active_vaults)
      .field("subscriptions", &JsAiContextSnapshot::subscriptions);

  value_object<networth::PreparedAiRequest>("PreparedAiRequest")
      .field("clean_input", &networth::PreparedAiRequest::clean_input)
      .field("sanitized", &networth::PreparedAiRequest::sanitized)
      .field("json_body", &networth::PreparedAiRequest::json_body)
      .field("safe_to_send", &networth::PreparedAiRequest::safe_to_send);

  value_object<JsAiProposal>("AiProposal")
      .field("intent", &JsAiProposal::intent)
      .field("amount_paise", &JsAiProposal::amount_paise)
      .field("has_amount", &JsAiProposal::has_amount)
      .field("merchant_hint", &JsAiProposal::merchant_hint)
      .field("suggested_category", &JsAiProposal::suggested_category)
      .field("confidence", &JsAiProposal::confidence)
      .field("needs_user_confirm", &JsAiProposal::needs_user_confirm);

  value_object<JsValidatedAiProposal>("ValidatedAiProposal")
      .field("accepted", &JsValidatedAiProposal::accepted)
      .field("reason", &JsValidatedAiProposal::reason)
      .field("proposal", &JsValidatedAiProposal::proposal)
      .field("action_gate", &JsValidatedAiProposal::action_gate);

  function("netRunwayPaise", &js_net_runway);
  function("computeLedger", &js_ledger);
  function("computeRunwayAndBridge", &js_runway);
  function("compileSinkingFund", &js_sinking);
  function("evaluateAntiRaid", &js_anti_raid);
  function("evaluateIntentFirewall", &js_firewall);
  function("computeMedianAndMad", &js_mad);
  function("detectExamSpike", &js_spike);
  function("evaluateFomoGuardrail", &js_fomo);
  function("detectZombieSubscription", &js_zombie);
  function("sanitizeNote", &js_sanitize);
  function("evaluateHarness", &networth::evaluate_harness);
  function("updateAdaptiveThreshold", &networth::update_adaptive_threshold);
  function("updateRegretBeta", &networth::update_regret_beta);
  function("regretProbability", &networth::regret_probability);
  function("selectUcb1Arm", &networth::select_ucb1_arm);
  function("updateUcb1Arm", &networth::update_ucb1_arm);
  function("updateDualEwma", &js_dual_ewma);
  function("confirmDualEwmaSnap", &networth::confirm_dual_ewma_snap);
  function("validateActionGate", &js_gate);
  function("prepareAiProposalRequest", &js_prep_ai);
  function("validateAiProposalJson", &js_val_ai);
  function("fetchAiProposal", &js_fetch_ai);
}
