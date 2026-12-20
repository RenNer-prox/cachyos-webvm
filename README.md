# CachyOS WebVM

A browser-local x86_64 virtual PC. The first guest target is **basic Arch Linux** (text console); the full CachyOS ISO comes after the boot path is proven.

## Current state

- Browser setup UI: implemented.
- 10 GB OPFS virtual disk file create/import/export: implemented in the storage layer; actual browser quota must allow the allocation.
- IndexedDB settings and metadata: implemented.
- Persistent-storage request and quota display: implemented.
- GitHub Pages workflow: enabled.
- COOP/COEP service worker: included for GitHub Pages cross-origin isolation.
- QEMU WebAssembly build workflow: added; build must complete and the runtime must be wired to the browser.
- Serial console, OPFS block-device bridge, and verified Arch boot: **not finished**. The Start button remains disabled until a real guest boot is verified.

## Device storage

The large disk file is stored in the browser's Origin Private File System (OPFS); IndexedDB stores settings and metadata. The app requests persistent storage where supported and displays quota usage. Browser storage remains controlled by the browser and device. Clearing site data or switching browser profiles can make the disk unavailable, so export backups regularly.

The disk file is currently managed by the UI. QEMU argument generation now includes it as a persistent virtio raw drive, but the browser OPFS-to-QEMU block-device bridge is not yet connected. The block-device bridge must be tested before guest writes can be safely persisted.

## Development

Requires Node.js 20+ and npm:

```sh
npm install
npm run check
npm test
npm run dev
```

Build the experimental x86_64 QEMU WebAssembly engine (Docker + Linux build host):

```sh
npm run build:engine
```

The threaded QEMU build needs cross-origin isolation. The Pages site includes a COI service worker because GitHub Pages cannot set COOP/COEP response headers itself.

## GitHub Pages

The Actions workflow builds and publishes the Vite site from `main`. Expected URL:

https://renner-prox.github.io/cachyos-webvm/

## Roadmap

1. Build QEMU x86_64 WebAssembly in CI.
2. Wire Emscripten serial output/input to a browser terminal.
3. Connect the 10 GB OPFS disk to QEMU and verify write/reload/read persistence.
4. Boot a small x86_64 Linux smoke-test guest.
5. Boot Arch Linux and CachyOS from their selected ISO images.
6. Add graphical display/input and support custom compatible x86_64 Linux ISOs.

Upstream: https://github.com/ktock/qemu-wasm

The browser application is MIT-licensed. QEMU and third-party components retain their respective licenses.
