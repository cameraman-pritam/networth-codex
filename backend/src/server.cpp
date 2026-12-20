#include "ai_bridge.hpp"
#include "engine.hpp"
#include "http_client.hpp"

#include <arpa/inet.h>
#include <netinet/in.h>
#include <sys/socket.h>
#include <unistd.h>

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
  const bool ready = !ai_key.empty() && !ai_url.empty();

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
            << " (ai_configured=" << (ready ? "true" : "false") << ")\n"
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
                   (ready ? "true" : "false") + "}");
    } else if (line.starts_with("POST /api/networth/ai-propose")) {
      if (!ready) {
        send_res(fd, 200, "OK", kFallbackJson);
      } else {
        const auto san = networth::sanitize_note(body);
        if (san.unsafe_remaining > 0 || san.clean_text.empty()) {
          send_res(fd, 400, "Bad Request", kFallbackJson);
        } else {
          const auto up =
              networth::post_json_https(ai_url, san.clean_text, ai_key);
          if (!up.ok) {
            send_res(fd, 502, "Bad Gateway", kFallbackJson);
          } else {
            const auto chk = networth::parse_and_validate_ai_proposal(up.body);
            if (!chk.accepted) {
              send_res(fd, 422, "Unprocessable Entity", kFallbackJson);
            } else {
              send_res(fd, 200, "OK", up.body);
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
