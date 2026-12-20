# CachyOS WebVM

An experimental x86_64 virtual PC for running a **real CachyOS ISO inside a browser**.

This is not a fake terminal and it does not run a Linux container on a server. The intended architecture is full-system QEMU emulation compiled to WebAssembly.

> **Status: early development.** The repository and browser shell are created. The QEMU WebAssembly engine build and browser display/input bridge are not yet integrated, so this is not bootable yet.

## Goal

- Boot the official x86_64 CachyOS live ISO.
- Emulate a complete PC (CPU, RAM, firmware, storage and devices) with QEMU TCG in WebAssembly.
- Provide a browser display, keyboard and mouse.
- Save a virtual disk locally in the browser.
- Keep the VM local to the visitor's browser; no remote VM server.

## Why QEMU?

CachyOS is a 64-bit x86 Linux distribution. Small browser emulators such as v86 do not provide the x86_64 full-system support this requires. This project targets the experimental QEMU WebAssembly port, which includes an x86_64 system emulator.

The emulator core is **QEMU**, not a CPU emulator rewritten from scratch here. This repository owns the browser application, VM configuration, storage integration and CachyOS-specific boot workflow. QEMU and its WebAssembly port retain their own licenses.

## Current status

| Component | Status |
| --- | --- |
| Project repository and browser shell | Started |
| CachyOS ISO selection | Started |
| x86_64 QEMU WebAssembly build | Not integrated |
| VGA display + keyboard/mouse bridge | Not integrated |
| Virtual disk persistence | Planned |
| CachyOS live boot | Not yet tested |

## Development

Requires Node.js 20+ and npm for the browser shell. Building the experimental QEMU WebAssembly engine additionally requires Docker and a Linux build environment.

```sh
npm install
npm run dev
```

The UI will tell you when the emulator engine is not present. Do not expect the Start button to boot until the engine and display bridge are implemented.

## CachyOS image

Use an official x86_64 CachyOS ISO. The browser app will accept a local ISO file; it does not upload the image to a server. The live ISO is large, and browser memory limits vary by device. A full KDE Plasma session may be too demanding on phones and lower-memory devices.

Official site: https://cachyos.org/

## Technical references

- QEMU system emulation: https://www.qemu.org/docs/master/about/emulation.html
- Experimental QEMU WebAssembly port: https://github.com/justinmeza/qemu-wasm
- Emscripten: https://emscripten.org/docs/

## License

The browser application in this repository is MIT-licensed. QEMU and third-party components are separate works under their respective licenses. See `THIRD_PARTY.md`.
