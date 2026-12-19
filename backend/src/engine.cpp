#pragma once
#include <cstdint>

namespace networth {

constexpr std::int64_t
net_runway_paise(std::int64_t liquid_paise, std::int64_t reserved_vault_paise,
                 std::int64_t pending_refunds_paise) noexcept {
  const std::int64_t usable =
      liquid_paise - reserved_vault_paise + pending_refunds_paise;
  return usable > 0 ? usable : 0;
}

} // namespace networth