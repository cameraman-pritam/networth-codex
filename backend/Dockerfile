# syntax=docker/dockerfile:1.6

FROM debian:bookworm-slim AS builder
ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    clang \
    cmake \
    libcurl4-openssl-dev \
    ninja-build \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /src
COPY CMakeLists.txt ./
COPY src/ ./src/
COPY tests/ ./tests/

RUN cmake -S . -B /build -G Ninja -DCMAKE_BUILD_TYPE=Release \
  && cmake --build /build --parallel \
  && ctest --test-dir /build --output-on-failure

FROM debian:bookworm-slim AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    libcurl4 \
    libstdc++6 \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY --from=builder /build/networth_cli /app/networth_cli
COPY --from=builder /build/networth_server /app/networth_server

ENTRYPOINT ["/app/networth_cli"]

FROM emscripten/emsdk:3.1.73 AS wasm-builder

WORKDIR /src
COPY CMakeLists.txt ./
COPY src/ ./src/
COPY tests/ ./tests/

RUN emcmake cmake -S . -B /build-wasm -DCMAKE_BUILD_TYPE=Release \
  && cmake --build /build-wasm --parallel \
  && ls -lh /build-wasm/networth_wasm.js /build-wasm/networth_wasm.wasm /build-wasm/networth_wasm_worker.js /build-wasm/networth_wasm_worker.wasm \
  && echo '{"type":"module"}' > /build-wasm/package.json \
  && node /src/tests/wasm_smoke.mjs

CMD ["sh", "-c", "mkdir -p /out /worker_out && cp /build-wasm/networth_wasm.js /build-wasm/networth_wasm.wasm /out/ && cp /build-wasm/networth_wasm_worker.js /build-wasm/networth_wasm_worker.wasm /worker_out/ && ls -lh /out /worker_out"]
