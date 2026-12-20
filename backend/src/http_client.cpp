#include "http_client.hpp"

#include <curl/curl.h>

namespace networth {

namespace {

std::size_t write_cb(char *ptr, std::size_t sz, std::size_t n, void *ud) {
  auto *out = static_cast<std::string *>(ud);
  const std::size_t total = sz * n;
  if (out->size() + total > 262144) {
    return 0;
  }
  out->append(ptr, total);
  return total;
}

} // namespace

HttpResponse post_json_https(std::string_view url, std::string_view json_body,
                             std::string_view api_key,
                             std::string_view content_type,
                             bool use_goog_key_header, long timeout_ms,
                             int max_retries) noexcept {
  HttpResponse res{};
  if (url.empty()) {
    res.error = "Empty URL";
    return res;
  }

  for (int i = 0; i <= max_retries; ++i) {
    res = HttpResponse{};
    CURL *c = curl_easy_init();
    if (!c) {
      res.error = "Failed to initialize libcurl";
      return res;
    }

    struct curl_slist *hdrs = nullptr;
    const std::string ct = "Content-Type: " + std::string(content_type);
    hdrs = curl_slist_append(hdrs, ct.c_str());

    std::string auth;
    if (!api_key.empty()) {
      auth = use_goog_key_header
                 ? "x-goog-api-key: " + std::string(api_key)
                 : "Authorization: Bearer " + std::string(api_key);
      hdrs = curl_slist_append(hdrs, auth.c_str());
    }

    std::string u(url);
    curl_easy_setopt(c, CURLOPT_URL, u.c_str());
    curl_easy_setopt(c, CURLOPT_HTTPHEADER, hdrs);
    curl_easy_setopt(c, CURLOPT_POST, 1L);
    curl_easy_setopt(c, CURLOPT_POSTFIELDS, json_body.data());
    curl_easy_setopt(c, CURLOPT_POSTFIELDSIZE,
                     static_cast<long>(json_body.size()));
    curl_easy_setopt(c, CURLOPT_TIMEOUT_MS, timeout_ms);
    curl_easy_setopt(c, CURLOPT_CONNECTTIMEOUT_MS, 3000L);
    curl_easy_setopt(c, CURLOPT_WRITEFUNCTION, write_cb);
    curl_easy_setopt(c, CURLOPT_WRITEDATA, &res.body);

    const CURLcode rc = curl_easy_perform(c);
    curl_easy_getinfo(c, CURLINFO_RESPONSE_CODE, &res.status_code);
    if (rc != CURLE_OK) {
      res.error = curl_easy_strerror(rc);
    } else {
      res.ok = (res.status_code >= 200 && res.status_code < 300);
      if (!res.ok) {
        res.error = "HTTP " + std::to_string(res.status_code);
      }
    }

    curl_slist_free_all(hdrs);
    curl_easy_cleanup(c);

    if (res.ok || (res.status_code >= 400 && res.status_code < 500)) {
      break;
    }
  }
  return res;
}

} // namespace networth
