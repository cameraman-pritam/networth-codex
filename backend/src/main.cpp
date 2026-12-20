#include "engine.hpp"
#include <iostream>
#include <vector>

int main() {
  using namespace networth;

  const std::vector<Transaction> items{
      {"tx1", "k-001", 38000, false, TxChannel::DIGITAL, TxStatus::SETTLED, "",
       1700000100, Provenance::MOCKED},
      {"tx1-dup", "k-001", 38000, false, TxChannel::DIGITAL, TxStatus::SETTLED,
       "", 1700000100, Provenance::MOCKED},
      {"tx2", "k-002", 120000, true, TxChannel::DIGITAL, TxStatus::SETTLED, "",
       1700000200, Provenance::MOCKED},
      {"tx3", "k-003", 10000, false, TxChannel::REFUND, TxStatus::SETTLED,
       "tx1", 1700000300, Provenance::MOCKED},
  };

  const auto led = compute_ledger(250000, items, {100000}, false);
  std::cout << "NetWorth cash (paise): " << led.net_worth_cash_minor
            << ", liquid spendable: " << led.liquid_spendable_minor
            << ", net spend: " << led.net_spend_minor << "\n";

  const auto fw = evaluate_intent_firewall(IntentFirewallInput{
      38000, true, 30000, 1, 3, 23, 23, 6, 0, 2, 480000, 30000});
  std::cout << "Intent Firewall decision=" << static_cast<int>(fw.decision)
            << " effort_hours=" << fw.effort_hours
            << " goal_impact_pct=" << fw.goal_impact_pct << "\n";

  const auto res = sanitize_note("Paid 380 for dinner split");
  std::cout << "Sanitized: " << res.clean_text
            << " (dropped=" << res.tokens_dropped
            << ", unsafe=" << res.unsafe_remaining << ")\n";
  return 0;
}
