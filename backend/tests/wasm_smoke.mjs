import assert from "node:assert/strict";
import createNetWorthEngine from "/build-wasm/networth_wasm.js";

const eng = await createNetWorthEngine();

assert.equal(eng.netRunwayPaise(250000, 100000, 15000), 165000);

const items = new eng.VectorTransaction();
items.push_back({
  id: "tx1",
  dedupe_key: "k-1",
  amount_minor: 38000,
  is_inflow: false,
  channel: eng.TxChannel.DIGITAL,
  status: eng.TxStatus.SETTLED,
  refund_parent_id: "",
  timestamp_s: 1700000000,
  provenance: eng.Provenance.MOCKED,
});

const vs = new eng.VectorDouble();
vs.push_back(100000);

const led = eng.computeLedger(250000, items, vs, false);
assert.equal(led.net_worth_cash_minor, 212000);
assert.equal(led.liquid_spendable_minor, 112000);
items.delete();
vs.delete();

const fw = eng.evaluateIntentFirewall({
  candidate_amount_minor: 38000,
  is_discretionary: true,
  daily_pace_remaining_minor: 30000,
  tx_count_window: 1,
  velocity_limit: 3,
  local_hour: 23,
  quiet_start_h: 23,
  quiet_end_h: 6,
  snoozes_today: 0,
  max_snoozes: 2,
  opportunity_vault_gap_minor: 480000,
  gig_rate_minor_per_hr: 30000,
});
assert.equal(fw.decision, eng.FirewallDecision.WARN_WITH_SNOOZE);
assert.equal(fw.in_quiet_hours, true);

const san = eng.sanitizeNote("Pay 380 user@bank 9999999999 code 1234 dinner");
assert.equal(san.unsafe_remaining, 0);
assert.equal(san.clean_text, "Pay 380 dinner");

const av = new eng.VectorActiveVaultSummary();
const sv = new eng.VectorSubscriptionSummary();
const req = eng.prepareAiProposalRequest("Paid 380 user@bank dinner", {
  liquid_paise: 242000,
  reserved_vault_paise: 100000,
  pending_refunds_paise: 15000,
  net_runway_paise: 157000,
  runway_days: 18,
  ewma_burn_paise: 12000,
  mad_paise: 1500,
  active_vaults: av,
  subscriptions: sv,
});
av.delete();
sv.delete();
assert.equal(req.safe_to_send, true);
assert.equal(req.json_body.includes("user@bank"), false);

const res = eng.validateAiProposalJson(
  JSON.stringify({
    intent: "log_expense",
    amount_paise: 38000,
    merchant_hint: "Dinner",
    suggested_category: "Food",
    confidence: 0.91,
    needs_user_confirm: true,
  }),
  0.6,
  10000000,
);
assert.equal(res.accepted, true);
assert.equal(res.proposal.amount_paise, 38000);

console.log("WASM smoke test passed.");
