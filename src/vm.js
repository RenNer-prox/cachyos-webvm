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
  if (![1, 2, 4].includes(cpus)) throw new RangeError("CPU count must be 1, 2, or 4.");
  return { ...VM_DEFAULTS, ...config, memoryMiB, cpus };
}

export function createQemuArguments(config, isoPath, diskPath) {
  if (typeof isoPath !== "string" || !isoPath.startsWith("/")) {
    throw new TypeError("The ISO must be mounted at an absolute virtual filesystem path.");
  }
  if (typeof diskPath !== "string" || !diskPath.startsWith("/")) {
    throw new TypeError("The persistent disk must be mounted at an absolute virtual filesystem path.");
  }
  const valid = validateVmConfig(config);
  return [
    "-nographic",
    "-machine", valid.machine,
    "-accel", "tcg,tb-size=500",
    "-L", "pack/",
    "-cpu", "max",
    "-smp", String(valid.cpus),
    "-m", String(valid.memoryMiB),
    "-cdrom", isoPath,
    "-drive", `file=${diskPath},if=virtio,format=raw,cache=writeback`,
    "-boot", "order=d",
  ];
}
