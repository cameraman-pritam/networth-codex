#include "engine.hpp"
#include <iostream>
#include <vector>

int main() {
  using namespace networth;

  const std::vector<Transaction> txs{
      {"tx1", "upi", "ref-001", 38000, false, TxChannel::UPI, TxStatus::SETTLED,
       "", 1700000100, Provenance::MOCKED},
      {"tx1-dup", "upi", "ref-001", 38000, false, TxChannel::UPI,
       TxStatus::SETTLED, "", 1700000100, Provenance::MOCKED},
      {"tx2", "upi", "ref-002", 120000, true, TxChannel::UPI, TxStatus::SETTLED,
       "", 1700000200, Provenance::MOCKED},
      {"tx3", "upi", "ref-003", 10000, false, TxChannel::REFUND,
       TxStatus::SETTLED, "tx1", 1700000300, Provenance::MOCKED},
  };

  const auto ledger = compute_ledger(250000, txs, {100000}, false);
  std::cout << "NetWorth cash (paise): " << ledger.net_worth_cash_minor
            << ", liquid spendable: " << ledger.liquid_spendable_minor
            << ", net spend: " << ledger.net_spend_minor << "\n";

  const auto fw = evaluate_intent_firewall(IntentFirewallInput{
      38000, true, 30000, 1, 3, 23, 23, 6, 0, 2, 480000, 30000});
  std::cout << "Intent Firewall decision=" << static_cast<int>(fw.decision)
            << " effort_hours=" << fw.effort_hours
            << " goal_impact_pct=" << fw.goal_impact_pct << "\n";

  const auto scrubbed =
      scrub_pii("Paid Rs 380 to rahul@okaxis from 9876543210, "
                "receipt to student@college.edu");
  std::cout << "Scrubbed: " << scrubbed.scrubbed_text
            << " (leaks=" << scrubbed.pii_leaks_remaining << ")\n";
  return 0;
}
