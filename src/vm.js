/**
 * VM orchestration boundary.
 *
 * The browser UI must not claim that a VM is running until the QEMU WASM
 * module has actually started and a display/input backend is connected.
 * The engine adapter will be implemented against the generated Emscripten
 * QEMU build; keeping it isolated here avoids coupling UI code to QEMU.
 */

export const VM_DEFAULTS = Object.freeze({
  architecture: "x86_64",
  machine: "q35",
  memoryMiB: 4096,
  cpus: 2,
});

export function validateVmConfig(config) {
  const memoryMiB = Number(config.memoryMiB);
  const cpus = Number(config.cpus);

  if (!Number.isInteger(memoryMiB) || memoryMiB < 1024 || memoryMiB > 8192) {
    throw new RangeError("Memory must be between 1024 and 8192 MiB.");
  }

  if (![1, 2, 4].includes(cpus)) {
    throw new RangeError("CPU count must be 1, 2, or 4.");
  }

  return { ...VM_DEFAULTS, ...config, memoryMiB, cpus };
}

export function createQemuArguments(config, isoPath) {
  const valid = validateVmConfig(config);
  if (typeof isoPath !== "string" || !isoPath.startsWith("/")) {
    throw new TypeError("The ISO must be mounted at an absolute virtual filesystem path.");
  }

  return [
    "-machine", valid.machine,
    "-accel", "tcg,thread=multi",
    "-cpu", "max",
    "-smp", String(valid.cpus),
    "-m", String(valid.memoryMiB),
    "-cdrom", isoPath,
    "-boot", "d",
  ];
}
