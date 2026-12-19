#include "engine.hpp"

#include <cassert>
#include <cmath>
#include <iostream>
#include <vector>

namespace {

bool approx(double a, double b, double eps = 1e-6) {
  return std::abs(a - b) <= eps;
}

void test_ledger() {
  using namespace networth;
  const std::vector<Transaction> txs{
      {"t1", "upi", "r1", 50000, false, TxChannel::UPI, TxStatus::SETTLED, "",
       100, Provenance::LIVE},
      // Duplicate (same source + external_ref_or_hash)
      {"t1b", "upi", "r1", 50000, false, TxChannel::UPI, TxStatus::SETTLED, "",
       100, Provenance::LIVE},
      // Reversed -> dropped
      {"t2", "upi", "r2", 99900, false, TxChannel::UPI, TxStatus::REVERSED, "",
       101, Provenance::LIVE},
      // Pending -> dropped when include_pending=false
      {"t3", "card", "r3", 20000, false, TxChannel::CARD, TxStatus::PENDING, "",
       102, Provenance::LIVE},
      // Linked refund exceeding parent (60000 > 50000) -> capped at 50000
      {"t4", "upi", "r4", 60000, true, TxChannel::REFUND, TxStatus::SETTLED,
       "t1", 103, Provenance::LIVE},
      // Income
      {"t5", "bank", "r5", 100000, true, TxChannel::UPI, TxStatus::SETTLED, "",
       104, Provenance::LIVE},
  };

  const auto res = compute_ledger(200000, txs, {80000, 20000}, false);
  assert(res.deduplicated_count == 1);
  assert(res.dropped_count == 2);
  assert(res.accepted_count == 3);
  assert(res.total_inflows_minor == 100000);
  assert(res.total_outflows_minor == 50000);
  assert(res.linked_refunds_minor == 50000);
  assert(res.net_spend_minor == 0);
  assert(res.net_worth_cash_minor == 300000);
  assert(res.total_vault_minor == 100000);
  assert(res.liquid_spendable_minor == 200000);

  // Include pending
  const auto res_p = compute_ledger(200000, txs, {80000, 20000}, true);
  assert(res_p.accepted_count == 4);
  assert(res_p.total_outflows_minor == 70000);
  assert(res_p.net_spend_minor == 20000);
  assert(res_p.liquid_spendable_minor == 180000);
}

void test_runway_and_sinking_fund() {
  using namespace networth;
  RunwayInput in{};
  in.liquid_spendable_minor = 100000; // 1000 INR
  in.fixed_obligations_period_minor = 300000;
  in.window_days = 30; // 10000/day
  in.daily_outflows_minor = {10000, 10000, 10000};
  in.ewma_alpha = 0.5;
  in.target_runway_days = 20;
  in.scheduled_incomes = {{5, 50000}};
  in.scheduled_vault_alloc_weekly_minor = 0;
  in.gig_rate_minor_per_hr = 25000;
  in.gig_max_hours_per_week = 10.0;

  const auto r = compute_runway_and_bridge(in);
  assert(r.burn_eff_minor == 10000);
  assert(r.runway_days == 15); // (100000 + 50000) / 10000 = 15 days
  assert(r.gap_days == 5);
  assert(r.shortfall_minor == 50000);
  assert(r.required_gig_hours == 2);
  assert(r.feasible_within_max_hours);

  // Sinking fund (zero rate)
  const auto sf = compile_sinking_fund(
      SinkingFundInput{100000, 20000, 604800 * 4, 0, 0.0, 25000});
  assert(sf.weeks_left == 4);
  assert(sf.deficit_minor == 80000);
  assert(sf.required_contrib_minor == 20000);
  assert(sf.scheduled_alloc_minor == 20000);
  assert(!sf.capped);

  // Anti-raid lock
  const auto ar_ok = evaluate_anti_raid(AntiRaidInput{100000, 24, 30, 2, 1, 250});
  assert(ar_ok.raid_allowed);
  assert(ar_ok.raid_penalty_minor == 2500);

  const auto ar_no = evaluate_anti_raid(AntiRaidInput{100000, 24, 12, 2, 1, 250});
  assert(!ar_no.raid_allowed);
}

void test_intent_firewall() {
  using namespace networth;
  // Quiet hours wrap-around (23 -> 6), local_hour=1 -> in quiet hours
  const auto fw1 = evaluate_intent_firewall(IntentFirewallInput{
      38000, true, 50000, 0, 3, 1, 23, 6, 0, 2, 480000, 30000});
  assert(fw1.in_quiet_hours);
  assert(fw1.decision == FirewallDecision::WARN_WITH_SNOOZE);
  assert(approx(fw1.effort_hours, 38000.0 / 30000.0));
  assert(approx(fw1.goal_impact_pct, (38000.0 / 480000.0) * 100.0));

  // Exhausted snoozes -> BLOCK_OR_FRICTION
  const auto fw2 = evaluate_intent_firewall(IntentFirewallInput{
      38000, true, 50000, 0, 3, 1, 23, 6, 2, 2, 480000, 30000});
  assert(fw2.decision == FirewallDecision::BLOCK_OR_FRICTION);

  // Non-discretionary -> ALLOW even in quiet hours
  const auto fw3 = evaluate_intent_firewall(IntentFirewallInput{
      38000, false, 10000, 5, 3, 1, 23, 6, 5, 2, 480000, 30000});
  assert(fw3.decision == FirewallDecision::ALLOW);
}

void test_exam_fomo_zombie() {
  using namespace networth;
  const auto stats = compute_median_and_mad({100, 120, 110, 130, 115});
  assert(stats.median_minor == 115);
  assert(stats.mad_minor == 5);

  const auto sp1 = detect_exam_spike(
      ExamSpikeInput{500, 100, 10, 0.5, 2.0, 3.5, false});
  assert(sp1.expected_minor == 150);
  assert(sp1.is_spike);

  const auto sp2 = detect_exam_spike(
      ExamSpikeInput{500, 100, 10, 0.5, 2.0, 3.5, true});
  assert(!sp2.is_spike); // Suppressed during declared fest/trip

  const auto fomo = evaluate_fomo_guardrail(
      FomoGuardrailInput{200000, 80000, 50000, 20000, 100000, true, 15.0});
  assert(fomo.delta_t_minor == 30000);
  assert(fomo.updated_cum_subsidy_delta_minor == 50000);
  assert(fomo.updated_fair_share_sum_minor == 150000);
  assert(fomo.fomo_alert);

  const auto zom = detect_zombie_subscription(
      ZombieRadarInput{{30, 31, 29}, 30, 3, 10.0, 45, 19900});
  assert(zom.cadence_match_count == 3);
  assert(zom.price_hike);
  assert(zom.zombie_flag);
  assert(zom.annual_drag_minor == (19900LL * 365LL) / 30LL);
}

void test_pii_and_adaptive() {
  using namespace networth;
  assert(luhn_valid("4532015112830366"));
  assert(!luhn_valid("4532015112830367"));

  const auto s = scrub_pii(
      "UPI rahul@okaxis, phone +91 9876543210, email test@iitb.ac.in, card "
      "4532 0151 1283 0366");
  assert(s.upi_redacted == 1);
  assert(s.phone_redacted == 1);
  assert(s.email_redacted == 1);
  assert(s.card_redacted == 1);
  assert(s.pii_leaks_remaining == 0);

  // Adaptive threshold
  AdaptiveThresholdState th{};
  th = update_adaptive_threshold(th, false, ReplayVerdict::WORTH_IT);
  th = update_adaptive_threshold(th, false, ReplayVerdict::WORTH_IT);
  assert(approx(th.spike_k, 3.5));
  th = update_adaptive_threshold(th, false, ReplayVerdict::WORTH_IT);
  assert(approx(th.spike_k, 3.75));
  th = update_adaptive_threshold(th, false, ReplayVerdict::REGRET);
  assert(approx(th.spike_k, 3.5));

  // Beta-binomial
  RegretBetaState rb{};
  rb = update_regret_beta(rb, ReplayVerdict::REGRET, 1.0);
  assert(approx(regret_probability(rb), 2.0 / 3.0));

  // UCB1
  Ucb1BanditState ucb{};
  assert(select_ucb1_arm(ucb) == FramingArm::EFFORT_PRICE);
  ucb = update_ucb1_arm(ucb, FramingArm::EFFORT_PRICE, 1.0);
  assert(select_ucb1_arm(ucb) == FramingArm::VAULT_DELAY);

  // Dual EWMA
  DualEwmaState de{};
  de = update_dual_ewma(de, 10000, false);
  for (int i = 0; i < 15; ++i) {
    de = update_dual_ewma(de, 50000, false);
  }
  assert(de.drift_detected);
  de = confirm_dual_ewma_snap(de);
  assert(!de.drift_detected);
  assert(approx(de.b_slow, de.b_fast));

  // Action Gate
  const auto bad = validate_action_gate(
      ProposedAction{ProposedActionType::MUTATE_BALANCE_DIRECT, "acc1", 100,
                     0.99});
  assert(!bad.accepted);
  const auto ok = validate_action_gate(
      ProposedAction{ProposedActionType::CATEGORIZE_TX, "tx1", 0, 0.85});
  assert(ok.accepted);
}

} // namespace

int main() {
  test_ledger();
  test_runway_and_sinking_fund();
  test_intent_firewall();
  test_exam_fomo_zombie();
  test_pii_and_adaptive();
  std::cout << "All NetWorth deterministic engine tests passed.\n";
  return 0;
}
