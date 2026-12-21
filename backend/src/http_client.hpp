#pragma once

#include <string>
#include <string_view>

namespace networth {

struct HttpResponse {
  long status_code{0};
  std::string body;
  std::string error;
  bool ok{false};
};

[[nodiscard]] HttpResponse
post_json_https(std::string_view url, std::string_view json_body,
                std::string_view api_key,
                std::string_view content_type = "application/json",
                bool use_goog_key_header = false, long timeout_ms = 8000,
                int max_retries = 1) noexcept;

} // namespace networth
