#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CACHE="${ROOT}/.cache/qemu-wasm"
OUT="${ROOT}/public/emulator"
IMAGE="cachyos-webvm-qemu-builder"
CONTAINER="cachyos-webvm-qemu-build"

command -v git >/dev/null || { echo "git is required" >&2; exit 1; }
command -v docker >/dev/null || { echo "Docker is required to build the QEMU WebAssembly port" >&2; exit 1; }

mkdir -p "${ROOT}/.cache" "${OUT}"
if [[ ! -d "${CACHE}/.git" ]]; then
  git clone --depth 1 https://github.com/justinmeza/qemu-wasm.git "${CACHE}"
else
  git -C "${CACHE}" pull --ff-only
fi

cleanup() {
  docker rm -f "${CONTAINER}" >/dev/null 2>&1 || true
}
trap cleanup EXIT

echo "[1/5] Building the upstream Emscripten toolchain image..."
docker build -t "${IMAGE}" - < "${CACHE}/Dockerfile"

echo "[2/5] Starting the build container..."
cleanup
docker run --rm -d --name "${CONTAINER}" -v "${CACHE}:/qemu:ro" "${IMAGE}" >/dev/null

echo "[3/5] Configuring QEMU for an x86_64 system guest..."
EXTRA_CFLAGS="-O3 -Wno-error=unused-command-line-argument -matomics -mbulk-memory -DNDEBUG -DG_DISABLE_ASSERT -D_GNU_SOURCE -sASYNCIFY=1 -pthread -sPROXY_TO_PTHREAD=1 -sFORCE_FILESYSTEM -sALLOW_TABLE_GROWTH -sTOTAL_MEMORY=2300MB -sWASM_BIGINT -sMALLOC=mimalloc --js-library=/build/node_modules/xterm-pty/emscripten-pty.js -sEXPORT_ES6=1 -sASYNCIFY_IMPORTS=ffi_call_js"
docker exec "${CONTAINER}" emconfigure /qemu/configure \
  --static --target-list=x86_64-softmmu --cpu=wasm32 --cross-prefix= \
  --without-default-features --enable-system --with-coroutine=fiber --enable-virtfs \
  --extra-cflags="${EXTRA_CFLAGS}" \
  --extra-cxxflags="${EXTRA_CFLAGS}" \
  --extra-ldflags="-sEXPORTED_RUNTIME_METHODS=getTempRet0,setTempRet0,addFunction,removeFunction,TTY,FS"

echo "[4/5] Compiling qemu-system-x86_64..."
docker exec "${CONTAINER}" emmake make -j "$(nproc)" qemu-system-x86_64

echo "[5/5] Collecting the emulator and firmware assets..."
PACK="${ROOT}/.cache/pack"
rm -rf "${PACK}"
mkdir -p "${PACK}"
cp "${CACHE}"/pc-bios/{bios-256k.bin,vgabios-stdvga.bin,kvmvapic.bin,linuxboot_dma.bin} "${PACK}/"
docker cp "${PACK}" "${CONTAINER}:/pack"
docker exec "${CONTAINER}" /bin/sh -lc 'cd /build && /emsdk/upstream/emscripten/tools/file_packager.py qemu-system-x86_64.data --preload /pack > load.js'

for asset in qemu-system-x86_64 qemu-system-x86_64.wasm qemu-system-x86_64.worker.js qemu-system-x86_64.data load.js; do
  docker cp "${CONTAINER}:/build/${asset}" "${OUT}/${asset}"
done

git -C "${CACHE}" rev-parse HEAD > "${OUT}/QEMU_WASM_COMMIT"
echo "QEMU WebAssembly engine assets written to public/emulator."
echo "Note: browser VGA output and keyboard/mouse integration are separate milestones."
