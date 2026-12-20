import test from "node:test";
import assert from "node:assert/strict";
import { VM_DEFAULTS, validateVmConfig, createQemuArguments } from "../src/vm.js";

test("default VM target is x86_64", () => {
  assert.equal(VM_DEFAULTS.architecture, "x86_64");
  assert.equal(VM_DEFAULTS.machine, "q35");
});

test("validates supported memory and CPU settings", () => {
  assert.equal(validateVmConfig({ memoryMiB: 4096, cpus: 2 }).memoryMiB, 4096);
  assert.equal(validateVmConfig({ memoryMiB: 2048, cpus: 1 }).cpus, 1);
});

test("rejects unsupported memory sizes", () => {
  assert.throws(() => validateVmConfig({ memoryMiB: 512, cpus: 2 }), RangeError);
  assert.throws(() => validateVmConfig({ memoryMiB: 16384, cpus: 2 }), RangeError);
});

test("rejects unsupported CPU counts", () => {
  assert.throws(() => validateVmConfig({ memoryMiB: 4096, cpus: 3 }), RangeError);
});

test("builds the expected QEMU x86_64 boot arguments", () => {
  const args = createQemuArguments({ memoryMiB: 4096, cpus: 2 }, "/images/cachyos.iso", "/disks/webvm-root.img");
  assert.deepEqual(args, [
    "-nographic",
    "-machine", "q35",
    "-accel", "tcg,tb-size=500",
    "-L", "pack/",
    "-cpu", "max",
    "-smp", "2",
    "-m", "4096",
    "-cdrom", "/images/cachyos.iso",
    "-drive", "file=/disks/webvm-root.img,if=virtio,format=raw,cache=writeback",
    "-boot", "order=d",
  ]);
});

test("requires an absolute ISO path", () => {
  assert.throws(() => createQemuArguments({}, "cachyos.iso", "/disks/root.img"), TypeError);
});

test("requires an absolute persistent disk path", () => {
  assert.throws(() => createQemuArguments({}, "/images/arch.iso", "root.img"), TypeError);
});
