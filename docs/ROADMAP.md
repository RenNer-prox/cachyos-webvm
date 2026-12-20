# Roadmap

## Browser and storage
- [x] Browser setup interface
- [x] Arch-first, CachyOS-next target selection
- [x] OPFS disk file create/import/export
- [x] IndexedDB settings/metadata
- [x] Request persistent browser storage and show quota
- [ ] Attach OPFS disk to QEMU and test write/reload/read

## x86_64 boot
- [x] Correct upstream QEMU WebAssembly source
- [ ] Reproducible QEMU engine build in CI
- [ ] Emscripten serial console integration
- [ ] Boot a tiny Linux smoke-test guest
- [ ] Boot basic Arch Linux to a shell

## CachyOS
- [ ] Boot official CachyOS x86_64 live ISO
- [ ] Validate firmware and kernel startup
- [ ] Graphical display and input
- [ ] Test live desktop session

## Constraints
- QEMU WebAssembly is experimental and slower than native virtualization.
- Threaded builds need cross-origin isolation (COOP/COEP); GitHub Pages needs a service-worker approach.
- Browser storage quotas and memory limits vary by device.
- The UI must not claim a VM is running until a real guest has booted and emitted output.
