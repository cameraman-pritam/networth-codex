#include "ai_bridge.hpp"

#include <charconv>
#include <cmath>
#include <cstdio>
#include <unordered_set>

namespace networth {

namespace {

void push_jstr(std::string &out, std::string_view txt) {
  out.push_back('"');
  for (const unsigned char ch : txt) {
    switch (ch) {
    case '"':
      out.append("\\\"");
      break;
    case '\\':
      out.append("\\\\");
      break;
    case '\b':
      out.append("\\b");
      break;
    case '\f':
      out.append("\\f");
      break;
    case '\n':
      out.append("\\n");
      break;
    case '\r':
      out.append("\\r");
      break;
    case '\t':
      out.append("\\t");
      break;
    default:
      if (ch < 0x20) {
        char buf[8];
        std::snprintf(buf, sizeof(buf), "\\u%04x", ch);
        out.append(buf);
      } else {
        out.push_back(static_cast<char>(ch));
      }
    }
  }
  out.push_back('"');
}

struct Cursor {
  std::string_view s;
  std::size_t idx{0};

  void ws() noexcept {
    while (idx < s.size() && (s[idx] == ' ' || s[idx] == '\t' ||
                              s[idx] == '\n' || s[idx] == '\r')) {
      ++idx;
    }
  }

  [[nodiscard]] bool eat(char ch) noexcept {
    ws();
    if (idx < s.size() && s[idx] == ch) {
      ++idx;
      return true;
    }
    return false;
  }

  [[nodiscard]] bool str(std::string &out) noexcept {
    ws();
    if (idx >= s.size() || s[idx] != '"') {
      return false;
    }
    ++idx;
    out.clear();
    while (idx < s.size()) {
      const char c = s[idx++];
      if (c == '"') {
        return true;
      }
      if (c == '\\') {
        if (idx >= s.size()) {
          return false;
        }
        const char esc = s[idx++];
        switch (esc) {
        case '"':
          out.push_back('"');
          break;
        case '\\':
          out.push_back('\\');
          break;
        case '/':
          out.push_back('/');
          break;
        case 'b':
          out.push_back('\b');
          break;
        case 'f':
          out.push_back('\f');
          break;
        case 'n':
          out.push_back('\n');
          break;
        case 'r':
          out.push_back('\r');
          break;
        case 't':
          out.push_back('\t');
          break;
        default:
          return false;
        }
      } else if (static_cast<unsigned char>(c) < 0x20) {
        return false;
      } else {
        out.push_back(c);
      }
    }
    return false;
  }

  [[nodiscard]] bool boolean(bool &out) noexcept {
    ws();
    if (s.substr(idx).starts_with("true")) {
      idx += 4;
      out = true;
      return true;
    }
    if (s.substr(idx).starts_with("false")) {
      idx += 5;
      out = false;
      return true;
    }
    return false;
  }

  [[nodiscard]] bool opt_i64(bool &has, std::int64_t &out) noexcept {
    ws();
    if (s.substr(idx).starts_with("null")) {
      idx += 4;
      has = false;
      out = 0;
      return true;
    }
    const std::size_t lo = idx;
    if (idx < s.size() && s[idx] == '-') {
      ++idx;
    }
    if (idx >= s.size() || s[idx] < '0' || s[idx] > '9') {
      return false;
    }
    while (idx < s.size() && s[idx] >= '0' && s[idx] <= '9') {
      ++idx;
    }
    // reject floats/exponents on integer paise field
    if (idx < s.size() && (s[idx] == '.' || s[idx] == 'e' || s[idx] == 'E')) {
      return false;
    }
    const auto r = std::from_chars(s.data() + lo, s.data() + idx, out);
    if (r.ec != std::errc{} || r.ptr != s.data() + idx) {
      return false;
    }
    has = true;
    return true;
  }

  [[nodiscard]] bool num(double &out) noexcept {
    ws();
    const std::size_t lo = idx;
    if (idx < s.size() && s[idx] == '-') {
      ++idx;
    }
    bool dig = false;
    while (idx < s.size() && s[idx] >= '0' && s[idx] <= '9') {
      dig = true;
      ++idx;
    }
    if (idx < s.size() && s[idx] == '.') {
      ++idx;
      while (idx < s.size() && s[idx] >= '0' && s[idx] <= '9') {
        dig = true;
        ++idx;
      }
    }
    if (!dig) {
      return false;
    }
    if (idx < s.size() && (s[idx] == 'e' || s[idx] == 'E')) {
      ++idx;
      if (idx < s.size() && (s[idx] == '+' || s[idx] == '-')) {
        ++idx;
      }
      bool ed = false;
      while (idx < s.size() && s[idx] >= '0' && s[idx] <= '9') {
        ed = true;
        ++idx;
      }
      if (!ed) {
        return false;
      }
    }
    std::string tmp(s.substr(lo, idx - lo));
    char *end = nullptr;
    out = std::strtod(tmp.c_str(), &end);
    return end == tmp.c_str() + tmp.size() && std::isfinite(out);
  }
};

} // namespace

std::string_view ai_intent_to_string(AiIntent intent) noexcept {
  switch (intent) {
  case AiIntent::LOG_EXPENSE:
    return "log_expense";
  case AiIntent::LOG_REFUND:
    return "log_refund";
  case AiIntent::TAG_SUBSCRIPTION:
    return "tag_subscription";
  case AiIntent::FLAG_SPLIT:
    return "flag_split";
  case AiIntent::UNKNOWN:
    return "unknown";
  }
  return "unknown";
}

PreparedAiRequest
prepare_ai_proposal_request(std::string_view raw_input,
                            const AiContextSnapshot &ctx) noexcept {
  PreparedAiRequest req{};
  req.sanitized = sanitize_note(raw_input);
  req.clean_input = req.sanitized.clean_text;
  req.safe_to_send =
      (req.sanitized.unsafe_remaining == 0) && !req.clean_input.empty();

  std::string buf;
  buf.reserve(384 + req.clean_input.size());
  buf.append("{\"input\":");
  push_jstr(buf, req.clean_input);

  buf.append(",\"state\":{\"liquid_paise\":");
  buf.append(std::to_string(ctx.liquid_paise));
  buf.append(",\"reserved_vault_paise\":");
  buf.append(std::to_string(ctx.reserved_vault_paise));
  buf.append(",\"pending_refunds_paise\":");
  buf.append(std::to_string(ctx.pending_refunds_paise));
  buf.append(",\"net_runway_paise\":");
  buf.append(std::to_string(ctx.net_runway_paise));
  buf.append(",\"runway_days\":");
  buf.append(std::to_string(ctx.runway_days));
  buf.append("},\"active_vaults\":[");

  for (std::size_t idx = 0; idx < ctx.active_vaults.size(); ++idx) {
    if (idx > 0)
      buf.push_back(',');
    const auto &v = ctx.active_vaults[idx];
    buf.append("{\"target_paise\":");
    buf.append(std::to_string(v.target_paise));
    buf.append(",\"current_paise\":");
    buf.append(std::to_string(v.current_paise));
    buf.append(",\"locked\":");
    buf.append(v.locked ? "true" : "false");
    buf.push_back('}');
  }
  buf.append("],\"subscriptions\":[");

  for (std::size_t idx = 0; idx < ctx.subscriptions.size(); ++idx) {
    if (idx > 0)
      buf.push_back(',');
    const auto &sub = ctx.subscriptions[idx];
    buf.append("{\"amount_paise\":");
    buf.append(std::to_string(sub.amount_paise));
    buf.append(",\"nominal_cycle_days\":");
    buf.append(std::to_string(sub.nominal_cycle_days));
    buf.append(",\"zombie_flag\":");
    buf.append(sub.zombie_flag ? "true" : "false");
    buf.push_back('}');
  }

  buf.append("],\"baseline\":{\"ewma_burn_paise\":");
  buf.append(std::to_string(ctx.ewma_burn_paise));
  buf.append(",\"mad_paise\":");
  buf.append(std::to_string(ctx.mad_paise));
  buf.append("},\"contract\":{\"currency\":\"INR\",\"unit\":\"paise\","
             "\"allowed_intents\":[\"log_expense\",\"log_refund\","
             "\"tag_subscription\",\"flag_split\",\"unknown\"],"
             "\"propose_only\":true}}");

  req.json_body = std::move(buf);
  return req;
}

ValidatedAiProposal
parse_and_validate_ai_proposal(std::string_view raw_json, double min_confidence,
                               std::int64_t max_amount_paise) noexcept {
  ValidatedAiProposal res{};
  Cursor cur{raw_json, 0};

  if (!cur.eat('{')) {
    res.reason = "Malformed JSON: expected object";
    return res;
  }

  std::unordered_set<std::string> seen;
  bool got_intent = false;
  bool got_amt = false;
  bool got_merch = false;
  bool got_cat = false;
  bool got_conf = false;
  bool got_cfm = false;

  cur.ws();
  if (cur.idx < cur.s.size() && cur.s[cur.idx] == '}') {
    res.reason = "Empty proposal object";
    return res;
  }

  while (true) {
    std::string k;
    if (!cur.str(k)) {
      res.reason = "Malformed JSON key";
      return res;
    }
    if (!seen.insert(k).second) {
      res.reason = "Duplicate JSON key";
      return res;
    }
    if (!cur.eat(':')) {
      res.reason = "Malformed JSON: expected ':'";
      return res;
    }

    if (k == "intent") {
      std::string val;
      if (!cur.str(val)) {
        res.reason = "Invalid or unknown intent";
        return res;
      }
      if (val == "log_expense")
        res.proposal.intent = AiIntent::LOG_EXPENSE;
      else if (val == "log_refund")
        res.proposal.intent = AiIntent::LOG_REFUND;
      else if (val == "tag_subscription")
        res.proposal.intent = AiIntent::TAG_SUBSCRIPTION;
      else if (val == "flag_split")
        res.proposal.intent = AiIntent::FLAG_SPLIT;
      else if (val == "unknown")
        res.proposal.intent = AiIntent::UNKNOWN;
      else {
        res.reason = "Invalid or unknown intent";
        return res;
      }
      got_intent = true;
    } else if (k == "amount_paise") {
      if (!cur.opt_i64(res.proposal.has_amount, res.proposal.amount_paise)) {
        res.reason = "amount_paise must be an integer or null";
        return res;
      }
      got_amt = true;
    } else if (k == "merchant_hint") {
      if (!cur.str(res.proposal.merchant_hint)) {
        res.reason = "merchant_hint must be a string";
        return res;
      }
      got_merch = true;
    } else if (k == "suggested_category") {
      if (!cur.str(res.proposal.suggested_category)) {
        res.reason = "suggested_category must be a string";
        return res;
      }
      got_cat = true;
    } else if (k == "confidence") {
      if (!cur.num(res.proposal.confidence)) {
        res.reason = "confidence must be a finite number";
        return res;
      }
      got_conf = true;
    } else if (k == "needs_user_confirm") {
      if (!cur.boolean(res.proposal.needs_user_confirm)) {
        res.reason = "needs_user_confirm must be a boolean";
        return res;
      }
      got_cfm = true;
    } else {
      res.reason = "Unknown field rejected by strict schema: " + k;
      return res;
    }

    cur.ws();
    if (cur.eat(',')) {
      continue;
    }
    if (cur.eat('}')) {
      break;
    }
    res.reason = "Malformed JSON: expected ',' or '}'";
    return res;
  }

  cur.ws();
  if (cur.idx != cur.s.size()) {
    res.reason = "Malformed JSON: trailing characters";
    return res;
  }

  if (!got_intent || !got_amt || !got_merch || !got_cat || !got_conf ||
      !got_cfm) {
    res.reason = "Missing required proposal fields";
    return res;
  }

  if (res.proposal.has_amount && res.proposal.amount_paise < 0) {
    res.reason = "Negative amount_paise rejected";
    return res;
  }

  res.proposal.merchant_hint =
      sanitize_note(res.proposal.merchant_hint).clean_text;
  res.proposal.suggested_category =
      sanitize_note(res.proposal.suggested_category).clean_text;

  ProposedAction act{};
  act.type = ProposedActionType::CATEGORIZE_TX;
  act.target_id = res.proposal.merchant_hint.empty()
                      ? std::string("pending_tx")
                      : res.proposal.merchant_hint;
  act.delta_minor = res.proposal.has_amount ? res.proposal.amount_paise : 0;
  act.confidence = res.proposal.confidence;

  res.action_gate = validate_action_gate(act, min_confidence, max_amount_paise);
  res.accepted = res.action_gate.accepted;
  res.reason = res.action_gate.reason;
  return res;
}

} // namespace networth
