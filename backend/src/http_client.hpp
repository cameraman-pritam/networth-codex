#pragma once

#include <cstdint>
#include <string>
#include <string_view>

namespace networth {

struct HttpResponse {
  long status_code{0};
  std::string body;
  std::string error;
  bool ok{false};
};

[[nodiscard]] HttpResponse post_json_https(std::string_view url,
                                           std::string_view json_body,
                                           std::string_view api_key,
                                           long timeout_ms = 8000,
                                           int max_retries = 1) noexcept;

} // namespace networth
