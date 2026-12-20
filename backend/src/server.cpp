#include "ai_bridge.hpp"
#include "engine.hpp"
#include "http_client.hpp"

#include <arpa/inet.h>
#include <netinet/in.h>
#include <sys/socket.h>
#include <unistd.h>

#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <iostream>
#include <string>
#include <string_view>

namespace {

void send_res(int fd, int code, std::string_view label, std::string_view body) {
  std::string out = "HTTP/1.1 " + std::to_string(code) + " " +
                    std::string(label) +
                    "\r\nContent-Type: application/json\r\n"
                    "Access-Control-Allow-Origin: *\r\n"
                    "Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n"
                    "Access-Control-Allow-Headers: Content-Type\r\n"
                    "Connection: close\r\n"
                    "Content-Length: " +
                    std::to_string(body.size()) + "\r\n\r\n";
  out.append(body);
  std::size_t sent = 0;
  while (sent < out.size()) {
    const ssize_t n = ::send(fd, out.data() + sent, out.size() - sent, 0);
    if (n <= 0)
      break;
    sent += static_cast<std::size_t>(n);
  }
}

std::string read_req(int fd) {
  std::string buf;
  buf.reserve(4096);
  char tmp[4096];
  std::size_t clen = 0;
  std::size_t split = std::string::npos;

  while (buf.size() < 262144) {
    const ssize_t n = ::recv(fd, tmp, sizeof(tmp), 0);
    if (n <= 0)
      break;
    buf.append(tmp, static_cast<std::size_t>(n));
    if (split == std::string::npos) {
      split = buf.find("\r\n\r\n");
      if (split != std::string::npos) {
        std::string_view hdrs(buf.data(), split);
        auto p = hdrs.find("Content-Length:");
        if (p == std::string_view::npos)
          p = hdrs.find("content-length:");
        if (p != std::string_view::npos) {
          clen = static_cast<std::size_t>(
              std::strtoul(hdrs.data() + p + 15, nullptr, 10));
        }
      }
    }
    if (split != std::string::npos && buf.size() >= split + 4 + clen) {
      break;
    }
  }
  return buf;
}

std::string jesc(std::string_view s) {
  std::string out;
  out.reserve(s.size() + 2);
  out.push_back('"');
  for (unsigned char c : s) {
    if (c == '"')
      out.append("\\\"");
    else if (c == '\\')
      out.append("\\\\");
    else if (c == '\n')
      out.append("\\n");
    else if (c == '\r')
      out.append("\\r");
    else if (c == '\t')
      out.append("\\t");
    else if (c < 0x20) {
      char b[8];
      std::snprintf(b, sizeof(b), "\\u%04x", c);
      out.append(b);
    } else
      out.push_back(static_cast<char>(c));
  }
  out.push_back('"');
  return out;
}

std::string pick_jstr(std::string_view json, std::string_view key) {
  const std::string pat = "\"" + std::string(key) + "\"";
  std::size_t p = json.find(pat);
  if (p == std::string_view::npos)
    return "";
  p = json.find(':', p + pat.size());
  if (p == std::string_view::npos)
    return "";
  p = json.find('"', p + 1);
  if (p == std::string_view::npos)
    return "";
  ++p;
  std::string out;
  while (p < json.size()) {
    char c = json[p++];
    if (c == '"')
      break;
    if (c == '\\' && p < json.size()) {
      char e = json[p++];
      if (e == 'n')
        out.push_back('\n');
      else if (e == 'r')
        out.push_back('\r');
      else if (e == 't')
        out.push_back('\t');
      else
        out.push_back(e);
    } else {
      out.push_back(c);
    }
  }
  return out;
}

std::string url_enc(std::string_view s) {
  std::string out;
  out.reserve(s.size());
  for (unsigned char c : s) {
    if ((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') ||
        (c >= '0' && c <= '9') || c == '-' || c == '_' || c == '.' ||
        c == '~') {
      out.push_back(static_cast<char>(c));
    } else {
      char b[4];
      std::snprintf(b, sizeof(b), "%%%02X", c);
      out.append(b);
    }
  }
  return out;
}

constexpr const char *kFallbackJson =
    "{\"intent\":\"unknown\",\"amount_paise\":null,"
    "\"merchant_hint\":\"\",\"suggested_category\":\"Uncategorized\","
    "\"confidence\":0.0,\"needs_user_confirm\":true}";

} // namespace

int main() {
  const char *p_env = std::getenv("PORT");
  const int port = (p_env && p_env[0]) ? std::atoi(p_env) : 8080;
  const char *u_env = std::getenv("AI_API_URL");
  const std::string ai_url = (u_env && u_env[0]) ? u_env : "";
  const char *k_env = std::getenv("AI_API_KEY");
  const std::string ai_key = (k_env && k_env[0]) ? k_env : "";
  const char *t_env = std::getenv("TURNSTILE_SECRET_KEY");
  const std::string ts_secret = (t_env && t_env[0]) ? t_env : "";

  const bool ai_ok = !ai_key.empty() && !ai_url.empty();
  const bool ts_ok = !ts_secret.empty();
  const bool is_gemini =
      ai_url.find("generativelanguage.googleapis.com") != std::string::npos;

  const int srv = ::socket(AF_INET, SOCK_STREAM, 0);
  if (srv < 0) {
    std::cerr << "Failed to create socket\n";
    return 1;
  }
  int opt = 1;
  ::setsockopt(srv, SOL_SOCKET, SO_REUSEADDR, &opt, sizeof(opt));

  sockaddr_in addr{};
  addr.sin_family = AF_INET;
  addr.sin_addr.s_addr = INADDR_ANY;
  addr.sin_port = htons(static_cast<std::uint16_t>(port));

  if (::bind(srv, reinterpret_cast<sockaddr *>(&addr), sizeof(addr)) < 0 ||
      ::listen(srv, 16) < 0) {
    std::cerr << "Failed to bind/listen on port " << port << "\n";
    ::close(srv);
    return 1;
  }

  std::cout << "NetWorth API proxy listening on 0.0.0.0:" << port
            << " (ai=" << (ai_ok ? "on" : "off")
            << ", turnstile=" << (ts_ok ? "on" : "off") << ")\n"
            << std::flush;

  while (true) {
    const int fd = ::accept(srv, nullptr, nullptr);
    if (fd < 0)
      continue;

    const std::string raw = read_req(fd);
    const auto split = raw.find("\r\n\r\n");
    const std::string_view line =
        std::string_view(raw).substr(0, raw.find("\r\n"));
    const std::string_view body = (split != std::string::npos)
                                      ? std::string_view(raw).substr(split + 4)
                                      : std::string_view{};

    if (line.starts_with("OPTIONS ")) {
      send_res(fd, 204, "No Content", "");
    } else if (line.starts_with("GET /health")) {
      send_res(fd, 200, "OK",
               std::string("{\"status\":\"ok\",\"ai_configured\":") +
                   (ai_ok ? "true" : "false") + ",\"turnstile_configured\":" +
                   (ts_ok ? "true" : "false") + "}");
    } else if (line.starts_with("POST /api/auth/verify-turnstile")) {
      const std::string tok = pick_jstr(body, "token");
      if (!ts_ok) {
        send_res(fd, 503, "Service Unavailable",
                 "{\"success\":false,\"error\":\"turnstile_not_configured\"}");
      } else if (tok.empty() || tok.size() > 4096) {
        send_res(fd, 400, "Bad Request",
                 "{\"success\":false,\"error\":\"missing_token\"}");
      } else {
        const std::string form =
            "secret=" + url_enc(ts_secret) + "&response=" + url_enc(tok);
        const auto up = networth::post_json_https(
            "https://challenges.cloudflare.com/turnstile/v0/siteverify", form,
            "", "application/x-www-form-urlencoded", false, 8000, 1);
        const bool ok =
            up.ok && (up.body.find("\"success\":true") != std::string::npos ||
                      up.body.find("\"success\": true") != std::string::npos);
        if (ok) {
          send_res(fd, 200, "OK", "{\"success\":true}");
        } else {
          send_res(fd, 403, "Forbidden",
                   "{\"success\":false,\"error\":\"verification_failed\"}");
        }
      }
    } else if (line.starts_with("POST /api/networth/ai-propose")) {
      if (!ai_ok) {
        send_res(fd, 200, "OK", kFallbackJson);
      } else {
        const auto san = networth::sanitize_note(body);
        if (san.unsafe_remaining > 0 || san.clean_text.empty()) {
          send_res(fd, 400, "Bad Request", kFallbackJson);
        } else {
          std::string payload;
          if (is_gemini) {
            const std::string prompt =
                "Extract a single budget proposal JSON object with exact keys: "
                "intent (log_expense|log_refund|tag_subscription|flag_split|"
                "unknown), amount_paise (integer or null), merchant_hint "
                "(short string), suggested_category (string), confidence "
                "(0..1), needs_user_confirm (bool). No extra keys or markdown. "
                "Input: " +
                san.clean_text;
            payload = "{\"contents\":[{\"parts\":[{\"text\":" + jesc(prompt) +
                      "}]}],\"generationConfig\":{\"responseMimeType\":"
                      "\"application/json\"}}";
          } else {
            payload = san.clean_text;
          }

          const auto up = networth::post_json_https(
              ai_url, payload, ai_key, "application/json", is_gemini, 8000, 1);
          if (!up.ok) {
            send_res(fd, 502, "Bad Gateway", kFallbackJson);
          } else {
            const std::string json_txt =
                is_gemini ? pick_jstr(up.body, "text") : up.body;
            const auto chk = networth::parse_and_validate_ai_proposal(json_txt);
            if (!chk.accepted) {
              send_res(fd, 422, "Unprocessable Entity", kFallbackJson);
            } else {
              send_res(fd, 200, "OK", json_txt);
            }
          }
        }
      }
    } else {
      send_res(fd, 404, "Not Found", "{\"error\":\"not_found\"}");
    }

    ::close(fd);
  }
  return 0;
}
