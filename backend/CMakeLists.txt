cmake_minimum_required(VERSION 3.22)
project(networth_engine LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

add_library(networth_core INTERFACE)
target_include_directories(networth_core INTERFACE ${CMAKE_CURRENT_SOURCE_DIR}/src)

add_executable(networth_cli src/main.cpp)
target_link_libraries(networth_cli PRIVATE networth_core)

if(CMAKE_CXX_COMPILER_ID MATCHES "Clang|GNU")
  target_compile_options(networth_cli PRIVATE -O2 -Wall -Wextra -Wpedantic)
endif()

# Future hooks (enable when ready):
# option(BUILD_CROW_SERVER "Build CrowCPP HTTP server" OFF)
# if(EMSCRIPTEN) ... endif()