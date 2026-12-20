# Emulator engine

The target is `qemu-system-x86_64` compiled with Emscripten from the experimental QEMU WebAssembly port.

Build it with:

```sh
npm run build:engine
```

This downloads the upstream QEMU WebAssembly source into `.cache/qemu-wasm`, builds its Docker toolchain, compiles the x86_64 system emulator, and writes generated assets into `public/emulator/`. Generated binaries are intentionally git-ignored.

## Important

A compiled QEMU binary alone is not a complete browser VM. The application still needs a browser display backend (VGA/framebuffer to canvas), keyboard/pointer input forwarding, an ISO/disk virtual filesystem mount, and a correct Emscripten runtime lifecycle. Those are tracked in [the roadmap](../docs/ROADMAP.md).

Do not enable the Start button until the display and input bridge is functional and a test guest boots successfully.
