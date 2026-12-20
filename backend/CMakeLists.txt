cmake_minimum_required(VERSION 3.22)
project(networth_engine LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

add_library(networth_core STATIC
  src/engine.cpp
  src/ai_bridge.cpp
)
target_include_directories(networth_core PUBLIC ${CMAKE_CURRENT_SOURCE_DIR}/src)

if(CMAKE_CXX_COMPILER_ID MATCHES "Clang|GNU")
  target_compile_options(networth_core PRIVATE
    -Wall -Wextra -Wpedantic -fno-exceptions
  )
endif()

if(EMSCRIPTEN)
  target_compile_options(networth_core PRIVATE -Oz -flto)

  add_executable(networth_wasm src/wasm_bindings.cpp)
  target_link_libraries(networth_wasm PRIVATE networth_core)
  target_compile_options(networth_wasm PRIVATE -Oz -flto -fno-exceptions)
  target_link_options(networth_wasm PRIVATE
    -Oz
    -flto
    -fno-exceptions
    --bind
    -sFETCH=1
    -sMODULARIZE=1
    -sEXPORT_ES6=1
    -sEXPORT_NAME=createNetWorthEngine
    -sENVIRONMENT=web,webview,worker,node
    -sFILESYSTEM=0
    -sINITIAL_MEMORY=1048576
    -sALLOW_MEMORY_GROWTH=1
    -sMAXIMUM_MEMORY=16777216
    -sSTACK_SIZE=65536
    -sASSERTIONS=0
    -sDYNAMIC_EXECUTION=0
    -sNO_EXIT_RUNTIME=1
  )

  add_executable(networth_wasm_worker src/wasm_bindings.cpp)
  target_link_libraries(networth_wasm_worker PRIVATE networth_core)
  target_compile_options(networth_wasm_worker PRIVATE -Oz -flto -fno-exceptions)
  target_link_options(networth_wasm_worker PRIVATE
    -Oz
    -flto
    -fno-exceptions
    --bind
    -sFETCH=1
    -sMODULARIZE=1
    -sEXPORT_ES6=1
    -sEXPORT_NAME=createNetWorthEngine
    -sENVIRONMENT=web,worker
    -sFILESYSTEM=0
    -sINITIAL_MEMORY=1048576
    -sALLOW_MEMORY_GROWTH=1
    -sMAXIMUM_MEMORY=16777216
    -sSTACK_SIZE=65536
    -sASSERTIONS=0
    -sDYNAMIC_EXECUTION=0
    -sNO_EXIT_RUNTIME=1
  )
else()
  target_compile_options(networth_core PRIVATE -O2)

  find_package(CURL REQUIRED)

  add_executable(networth_cli src/main.cpp)
  target_link_libraries(networth_cli PRIVATE networth_core)
  target_compile_options(networth_cli PRIVATE -O2 -Wall -Wextra -Wpedantic -fno-exceptions)

  add_executable(networth_server
    src/server.cpp
    src/http_client.cpp
  )
  target_link_libraries(networth_server PRIVATE networth_core CURL::libcurl)
  target_compile_options(networth_server PRIVATE -O2 -Wall -Wextra -Wpedantic -fno-exceptions)

  enable_testing()
  add_executable(networth_tests tests/test_engine.cpp)
  target_link_libraries(networth_tests PRIVATE networth_core)
  target_compile_options(networth_tests PRIVATE -O2 -Wall -Wextra -Wpedantic)
  add_test(NAME networth_unit_tests COMMAND networth_tests)
endif()
