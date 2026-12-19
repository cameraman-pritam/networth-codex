#include "engine.hpp"
#include <iostream>

int main() {
  const auto usable = networth::net_runway_paise(250000, 100000, 15000);
  std::cout << "NetWorth usable runway (paise): " << usable << "\n";
  return 0;
}