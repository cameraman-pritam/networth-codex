#include "ai_bridge.hpp"
#include "engine.hpp"

#include <cassert>
#include <cmath>
#include <iostream>
#include <vector>

namespace {

bool close_to(double a, double b, double eps = 1e-6) {
  return std::abs(a - b) <= eps;
}

void t_ledger() {
  using namespace networth;
  const std::vector<Transaction> items{
      {"t1", "k1", 50000, false, TxChannel::DIGITAL, TxStatus::SETTLED, "", 100,
       Provenance::LIVE},
      {"t1b", "k1", 50000, false, TxChannel::DIGITAL, TxStatus::SETTLED, "",
       100, Provenance::LIVE},
      {"t2", "k2", 99900, false, TxChannel::DIGITAL, TxStatus::REVERSED, "",
       101, Provenance::LIVE},
      {"t3", "k3", 20000, false, TxChannel::DIGITAL, TxStatus::PENDING, "", 102,
       Provenance::LIVE},
      {"t4", "k4", 60000, true, TxChannel::REFUND, TxStatus::SETTLED, "t1", 103,
       Provenance::LIVE},
      {"t5", "k5", 100000, true, TxChannel::DIGITAL, TxStatus::SETTLED, "", 104,
       Provenance::LIVE},
  };

  const auto r1 = compute_ledger(200000, items, {80000, 20000}, false);
  assert(r1.deduplicated_count == 1);
  assert(r1.dropped_count == 2);
  assert(r1.accepted_count == 3);
  assert(r1.total_inflows_minor == 100000);
  assert(r1.total_outflows_minor == 50000);
  assert(r1.linked_refunds_minor == 50000);
  assert(r1.net_spend_minor == 0);
  assert(r1.net_worth_cash_minor == 300000);
  assert(r1.total_vault_minor == 100000);
  assert(r1.liquid_spendable_minor == 200000);

  const auto r2 = compute_ledger(200000, items, {80000, 20000}, true);
  assert(r2.accepted_count == 4);
  assert(r2.total_outflows_minor == 70000);
  assert(r2.net_spend_minor == 20000);
  assert(r2.liquid_spendable_minor == 180000);
}

void t_runway_vault() {
  using namespace networth;
  RunwayInput in{};
  in.liquid_spendable_minor = 100000;
  in.fixed_obligations_period_minor = 300000;
  in.window_days = 30;
  in.daily_outflows_minor = {10000, 10000, 10000};
  in.ewma_alpha = 0.5;
  in.target_runway_days = 20;
  in.scheduled_incomes = {{5, 50000}};
  in.scheduled_vault_alloc_weekly_minor = 0;
  in.gig_rate_minor_per_hr = 25000;
  in.gig_max_hours_per_week = 10.0;

  const auto r = compute_runway_and_bridge(in);
  assert(r.burn_eff_minor == 10000);
  assert(r.runway_days == 15);
  assert(r.gap_days == 5);
  assert(r.shortfall_minor == 50000);
  assert(r.required_gig_hours == 2);
  assert(r.feasible_within_max_hours);

  const auto sf = compile_sinking_fund(
      SinkingFundInput{100000, 20000, 604800 * 4, 0, 0.0, 25000});
  assert(sf.weeks_left == 4);
  assert(sf.deficit_minor == 80000);
  assert(sf.required_contrib_minor == 20000);
  assert(sf.scheduled_alloc_minor == 20000);
  assert(!sf.capped);

  const auto ok = evaluate_anti_raid(AntiRaidInput{100000, 24, 30, 2, 1, 250});
  assert(ok.raid_allowed);
  assert(ok.raid_penalty_minor == 2500);

  const auto no = evaluate_anti_raid(AntiRaidInput{100000, 24, 12, 2, 1, 250});
  assert(!no.raid_allowed);
}

void t_firewall() {
  using namespace networth;
  const auto a = evaluate_intent_firewall(IntentFirewallInput{
      38000, true, 50000, 0, 3, 1, 23, 6, 0, 2, 480000, 30000});
  assert(a.in_quiet_hours);
  assert(a.decision == FirewallDecision::WARN_WITH_SNOOZE);
  assert(close_to(a.effort_hours, 38000.0 / 30000.0));
  assert(close_to(a.goal_impact_pct, (38000.0 / 480000.0) * 100.0));

  const auto b = evaluate_intent_firewall(IntentFirewallInput{
      38000, true, 50000, 0, 3, 1, 23, 6, 2, 2, 480000, 30000});
  assert(b.decision == FirewallDecision::BLOCK_OR_FRICTION);

  const auto c = evaluate_intent_firewall(IntentFirewallInput{
      38000, false, 10000, 5, 3, 1, 23, 6, 5, 2, 480000, 30000});
  assert(c.decision == FirewallDecision::ALLOW);
}

void t_spikes_fomo_sub() {
  using namespace networth;
  const auto st = compute_median_and_mad({100, 120, 110, 130, 115});
  assert(st.median_minor == 115);
  assert(st.mad_minor == 5);

  const auto sp1 =
      detect_exam_spike(ExamSpikeInput{500, 100, 10, 0.5, 2.0, 3.5, false});
  assert(sp1.expected_minor == 150);
  assert(sp1.is_spike);

  const auto sp2 =
      detect_exam_spike(ExamSpikeInput{500, 100, 10, 0.5, 2.0, 3.5, true});
  assert(!sp2.is_spike);

  const auto fm = evaluate_fomo_guardrail(
      FomoGuardrailInput{200000, 80000, 50000, 20000, 100000, true, 15.0});
  assert(fm.delta_t_minor == 30000);
  assert(fm.updated_cum_subsidy_delta_minor == 50000);
  assert(fm.updated_fair_share_sum_minor == 150000);
  assert(fm.fomo_alert);

  const auto sub = detect_zombie_subscription(
      ZombieRadarInput{{30, 31, 29}, 30, 3, 10.0, 45, 19900});
  assert(sub.cadence_match_count == 3);
  assert(sub.price_hike);
  assert(sub.zombie_flag);
  assert(sub.annual_drag_minor == (19900LL * 365LL) / 30LL);
}

void t_sanitize_adapt() {
  using namespace networth;
  const auto sc =
      sanitize_note("Paid 380 handle@bank 1234567890 code 482910 dinner");
  assert(sc.unsafe_remaining == 0);
  assert(sc.tokens_dropped >= 4);
  assert(sc.clean_text == "Paid 380 dinner");

  AdaptiveThresholdState th{};
  th = update_adaptive_threshold(th, false, ReplayVerdict::WORTH_IT);
  th = update_adaptive_threshold(th, false, ReplayVerdict::WORTH_IT);
  assert(close_to(th.spike_k, 3.5));
  th = update_adaptive_threshold(th, false, ReplayVerdict::WORTH_IT);
  assert(close_to(th.spike_k, 3.75));
  th = update_adaptive_threshold(th, false, ReplayVerdict::REGRET);
  assert(close_to(th.spike_k, 3.5));

  RegretBetaState rb{};
  rb = update_regret_beta(rb, ReplayVerdict::REGRET, 1.0);
  assert(close_to(regret_probability(rb), 2.0 / 3.0));

  Ucb1BanditState ucb{};
  assert(select_ucb1_arm(ucb) == FramingArm::EFFORT_PRICE);
  ucb = update_ucb1_arm(ucb, FramingArm::EFFORT_PRICE, 1.0);
  assert(select_ucb1_arm(ucb) == FramingArm::VAULT_DELAY);

  DualEwmaState de{};
  de = update_dual_ewma(de, 10000, false);
  for (int i = 0; i < 15; ++i) {
    de = update_dual_ewma(de, 50000, false);
  }
  assert(de.drift_detected);
  de = confirm_dual_ewma_snap(de);
  assert(!de.drift_detected);
  assert(close_to(de.b_slow, de.b_fast));

  const auto bad = validate_action_gate(ProposedAction{
      ProposedActionType::MUTATE_BALANCE_DIRECT, "acc1", 100, 0.99});
  assert(!bad.accepted);
  const auto good = validate_action_gate(
      ProposedAction{ProposedActionType::CATEGORIZE_TX, "tx1", 0, 0.85});
  assert(good.accepted);

  const auto ev = evaluate_harness({{true, 12.0, 0}, {true, 20.0, 0}}, 50.0);
  assert(ev.clean_inputs);
  assert(ev.within_latency_budget);
  assert(close_to(ev.pass_rate, 1.0));
}

void t_ai() {
  using namespace networth;
  AiContextSnapshot ctx{};
  ctx.liquid_paise = 242000;
  ctx.reserved_vault_paise = 100000;
  ctx.pending_refunds_paise = 15000;
  ctx.net_runway_paise = 157000;
  ctx.runway_days = 18;
  ctx.ewma_burn_paise = 12000;
  ctx.mad_paise = 1500;
  ctx.active_vaults.push_back({500000, 100000, true});
  ctx.subscriptions.push_back({19900, 30, true});

  const auto req = prepare_ai_proposal_request(
      "Paid 380 user@bank 9999999999 otp 1234", ctx);
  assert(req.safe_to_send);
  assert(req.json_body.find("user@bank") == std::string::npos);
  assert(req.json_body.find("9999999999") == std::string::npos);
  assert(req.json_body.find("1234") == std::string::npos);
  assert(req.json_body.find("\"input\":\"Paid 380\"") != std::string::npos);
  assert(req.json_body.find("\"propose_only\":true") != std::string::npos);

  const auto ok = parse_and_validate_ai_proposal(
      R"({"intent":"log_expense","amount_paise":38000,"merchant_hint":"Dinner","suggested_category":"Food","confidence":0.92,"needs_user_confirm":true})");
  assert(ok.accepted);
  assert(ok.proposal.intent == AiIntent::LOG_EXPENSE);
  assert(ok.proposal.has_amount);
  assert(ok.proposal.amount_paise == 38000);

  const auto fl = parse_and_validate_ai_proposal(
      R"({"intent":"log_expense","amount_paise":380.5,"merchant_hint":"Dinner","suggested_category":"Food","confidence":0.92,"needs_user_confirm":true})");
  assert(!fl.accepted);

  const auto unk = parse_and_validate_ai_proposal(
      R"({"intent":"log_expense","amount_paise":38000,"merchant_hint":"Dinner","suggested_category":"Food","confidence":0.92,"needs_user_confirm":true,"extra":1})");
  assert(!unk.accepted);

  const auto neg = parse_and_validate_ai_proposal(
      R"({"intent":"log_expense","amount_paise":-100,"merchant_hint":"Dinner","suggested_category":"Food","confidence":0.92,"needs_user_confirm":true})");
  assert(!neg.accepted);
}

} // namespace

int main() {
  t_ledger();
  t_runway_vault();
  t_firewall();
  t_spikes_fomo_sub();
  t_sanitize_adapt();
  t_ai();
  std::cout << "All NetWorth deterministic engine tests passed.\n";
  return 0;
}
