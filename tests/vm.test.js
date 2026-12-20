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

test("builds a QEMU x86_64 boot argument list", () => {
  const args = createQemuArguments({ memoryMiB: 4096, cpus: 2 }, "/images/cachyos.iso");
  assert.deepEqual(args.slice(0, 4), ["-machine", "q35", "-accel", "tcg,thread=multi"]);
  assert.ok(args.includes("/images/cachyos.iso"));
  assert.ok(args.includes("x86_64") === false); // Architecture is selected by the QEMU binary target.
});

test("requires an absolute ISO path", () => {
  assert.throws(() => createQemuArguments({}, "cachyos.iso"), TypeError);
});
