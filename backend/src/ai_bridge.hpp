#pragma once

#include "engine.hpp"

#include <cstdint>
#include <string>
#include <string_view>
#include <vector>

namespace networth {

enum class AiIntent : std::uint8_t {
  LOG_EXPENSE = 0,
  LOG_REFUND = 1,
  TAG_SUBSCRIPTION = 2,
  FLAG_SPLIT = 3,
  UNKNOWN = 4,
};

struct ActiveVaultSummary {
  std::int64_t target_paise{0};
  std::int64_t current_paise{0};
  bool locked{true};
};

struct SubscriptionSummary {
  std::int64_t amount_paise{0};
  std::int32_t nominal_cycle_days{30};
  bool zombie_flag{false};
};

struct AiContextSnapshot {
  std::int64_t liquid_paise{0};
  std::int64_t reserved_vault_paise{0};
  std::int64_t pending_refunds_paise{0};
  std::int64_t net_runway_paise{0};
  std::int32_t runway_days{0};
  std::int64_t ewma_burn_paise{0};
  std::int64_t mad_paise{0};
  std::vector<ActiveVaultSummary> active_vaults;
  std::vector<SubscriptionSummary> subscriptions;
};

struct PreparedAiRequest {
  std::string clean_input;
  TextSanitizeResult sanitized;
  std::string json_body;
  bool safe_to_send{false};
};

struct AiProposal {
  AiIntent intent{AiIntent::UNKNOWN};
  std::int64_t amount_paise{0};
  bool has_amount{false};
  std::string merchant_hint;
  std::string suggested_category;
  double confidence{0.0};
  bool needs_user_confirm{true};
};

struct ValidatedAiProposal {
  bool accepted{false};
  std::string reason;
  AiProposal proposal;
  ActionGateResult action_gate;
};

[[nodiscard]] PreparedAiRequest
prepare_ai_proposal_request(std::string_view raw_input,
                            const AiContextSnapshot &ctx) noexcept;

[[nodiscard]] ValidatedAiProposal parse_and_validate_ai_proposal(
    std::string_view raw_json, double min_confidence = 0.60,
    std::int64_t max_amount_paise = 10000000) noexcept;

[[nodiscard]] std::string_view ai_intent_to_string(AiIntent intent) noexcept;

} // namespace networth
