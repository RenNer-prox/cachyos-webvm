#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CACHE="${ROOT}/.cache/qemu-wasm"
OUT="${ROOT}/public/emulator"
IMAGE="cachyos-webvm-qemu-builder"
CONTAINER="cachyos-webvm-qemu-build"
command -v git >/dev/null || { echo "git is required" >&2; exit 1; }
command -v docker >/dev/null || { echo "Docker is required" >&2; exit 1; }
mkdir -p "${ROOT}/.cache" "${OUT}"
if [[ ! -d "${CACHE}/.git" ]]; then
  git clone --depth 1 https://github.com/ktock/qemu-wasm.git "${CACHE}"
else
  git -C "${CACHE}" pull --ff-only
fi
cleanup() { docker rm -f "${CONTAINER}" >/dev/null 2>&1 || true; }
trap cleanup EXIT
echo "[1/5] Preparing the Emscripten build image..."
# Upstream's zlib.net endpoint is unreliable; use the tagged upstream source archive.
if [[ -f "${CACHE}/Dockerfile" ]]; then
  sed -i 's#https://zlib.net/zlib-\$ZLIB_VERSION.tar.xz#https://github.com/madler/zlib/archive/refs/tags/v$ZLIB_VERSION.tar.gz#g; s#tar xJC /zlib#tar xzC /zlib#g' "${CACHE}/Dockerfile"
fi
docker build -t "${IMAGE}" -f "${CACHE}/Dockerfile" "${CACHE}"
echo "[2/5] Starting QEMU build container..."
cleanup
docker run --rm -d --init --name "${CONTAINER}" -v "${CACHE}:/qemu:rw" "${IMAGE}"
echo "[3/5] Configuring full-system x86_64 QEMU..."
EXTRA_CFLAGS="-O3 -g -Wno-error=unused-command-line-argument -matomics -mbulk-memory -DNDEBUG -D_GNU_SOURCE -sASYNCIFY=1 -pthread -sPROXY_TO_PTHREAD=1 -sFORCE_FILESYSTEM -sALLOW_TABLE_GROWTH -sTOTAL_MEMORY=2300MB -sWASM_BIGINT -sMALLOC=mimalloc --js-library=/build/node_modules/xterm-pty/emscripten-pty.js -sEXPORT_ES6=1 -sASYNCIFY_IMPORTS=ffi_call_js"
docker exec "${CONTAINER}" emconfigure /qemu/configure --static --target-list=x86_64-softmmu --cpu=wasm32 --cross-prefix= --without-default-features --enable-system --with-coroutine=fiber --enable-virtfs --extra-cflags="${EXTRA_CFLAGS}" --extra-cxxflags="${EXTRA_CFLAGS}" --extra-ldflags="-sEXPORTED_RUNTIME_METHODS=getTempRet0,setTempRet0,addFunction,removeFunction,TTY,FS"
echo "[4/5] Compiling qemu-system-x86_64..."
docker exec "${CONTAINER}" emmake make -j"$(nproc)" qemu-system-x86_64
echo "[5/5] Packaging firmware and WebAssembly assets..."
PACK="${ROOT}/.cache/pack"
rm -rf "${PACK}" && mkdir -p "${PACK}"
docker cp "${CONTAINER}:/pc-bios/bios-256k.bin" "${PACK}/"
docker cp "${CONTAINER}:/pc-bios/vgabios-stdvga.bin" "${PACK}/"
docker cp "${CONTAINER}:/pc-bios/kvmvapic.bin" "${PACK}/"
docker cp "${CONTAINER}:/pc-bios/linuxboot_dma.bin" "${PACK}/"
docker cp "${PACK}" "${CONTAINER}:/pack"
docker exec "${CONTAINER}" /bin/sh -lc 'cd /build && /emsdk/upstream/emscripten/tools/file_packager.py qemu-system-x86_64.data --preload /pack@/pack > load.js'
mkdir -p "${OUT}"
docker cp "${CONTAINER}:/build/qemu-system-x86_64" "${OUT}/qemu-system-x86_64.js"
for asset in qemu-system-x86_64.wasm qemu-system-x86_64.worker.js qemu-system-x86_64.data load.js; do
  docker cp "${CONTAINER}:/build/${asset}" "${OUT}/${asset}"
done
git -C "${CACHE}" rev-parse HEAD > "${OUT}/QEMU_WASM_COMMIT"
echo "QEMU WebAssembly assets built. Runtime/console/disk adapters still require integration tests."
