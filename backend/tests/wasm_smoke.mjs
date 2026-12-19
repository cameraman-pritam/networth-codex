import assert from "node:assert/strict";
import createNetWorthEngine from "/build-wasm/networth_wasm.js";

const mod = await createNetWorthEngine();

assert.equal(mod.netRunwayPaise(250000, 100000, 15000), 165000);

const txs = new mod.VectorTransaction();
txs.push_back({
  id: "tx1",
  source: "upi",
  external_ref_or_hash: "ref-1",
  amount_minor: 38000,
  is_inflow: false,
  channel: mod.TxChannel.UPI,
  status: mod.TxStatus.SETTLED,
  refund_parent_id: "",
  timestamp_s: 1700000000,
  provenance: mod.Provenance.MOCKED,
});

const vaults = new mod.VectorDouble();
vaults.push_back(100000);

const ledger = mod.computeLedger(250000, txs, vaults, false);
assert.equal(ledger.net_worth_cash_minor, 212000);
assert.equal(ledger.liquid_spendable_minor, 112000);
txs.delete();
vaults.delete();

const fw = mod.evaluateIntentFirewall({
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
assert.equal(fw.decision, mod.FirewallDecision.WARN_WITH_SNOOZE);
assert.equal(fw.in_quiet_hours, true);

const pii = mod.scrubPii("Pay rahul@okaxis from 9876543210");
assert.equal(pii.upi_redacted, 1);
assert.equal(pii.phone_redacted, 1);
assert.equal(pii.pii_leaks_remaining, 0);

console.log("WASM smoke test passed.");
