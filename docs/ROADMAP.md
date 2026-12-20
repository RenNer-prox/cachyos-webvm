# Roadmap

## Milestone 1 — browser shell
- [x] Project layout and setup screen
- [x] Local ISO file selection
- [x] VM configuration validation
- [ ] QEMU WebAssembly build integration

## Milestone 2 — visible virtual PC
- [ ] Build x86_64 QEMU with the browser TCG backend
- [ ] Connect QEMU VGA output to a browser canvas
- [ ] Connect browser keyboard and pointer input
- [ ] Add start, stop and reset lifecycle controls
- [ ] Boot a small x86_64 test image before trying CachyOS

## Milestone 3 — CachyOS
- [ ] Boot the official CachyOS live ISO
- [ ] Validate firmware, boot menu and kernel startup
- [ ] Get a usable live desktop
- [ ] Test installer and hardware compatibility

## Milestone 4 — persistence and polish
- [ ] Persistent virtual disk using browser storage
- [ ] Snapshot/export/import disk
- [ ] Resource limits and browser capability checks
- [ ] Nightjar embed mode

## Known constraints
- x86_64 full-system emulation in WebAssembly is experimental and much slower than native virtualization.
- A full KDE Plasma live session needs substantial memory and CPU.
- Browser storage quotas, SharedArrayBuffer/threads support, mobile memory limits and WebAssembly memory models affect compatibility.
- The QEMU WebAssembly port is a third-party emulator core; this project builds the browser integration and CachyOS-specific experience around it.
