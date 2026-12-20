const MASK = 0xffff;

export class CPU8086 {
  constructor({ memorySize = 1024 * 1024, onInterrupt = () => {} } = {}) {
    this.memory = new Uint8Array(memorySize);
    this.reg = new Uint16Array(8);
    this.seg = new Uint16Array(4);
    this.ip = 0x100;
    this.flags = 0x0202;
    this.onInterrupt = onInterrupt;
    this.halted = false;
    this.instructions = 0;
  }
  loadCom(bytes) {
    this.memory.fill(0);
    this.reg.fill(0);
    this.seg.fill(0x1000);
    this.seg[2] = 0x1000;
    this.ip = 0x100;
    this.reg[4] = 0xfffe;
    this.memory.set(bytes, 0x10100);
    this.halted = false;
    this.instructions = 0;
  }
  phys(segment, offset) { return ((segment << 4) + (offset & MASK)) % this.memory.length; }
  read8(segment, offset) { return this.memory[this.phys(segment, offset)]; }
  read16(segment, offset) { return this.read8(segment, offset) | (this.read8(segment, offset + 1) << 8); }
  write8(segment, offset, value) { this.memory[this.phys(segment, offset)] = value & 255; }
  write16(segment, offset, value) { this.write8(segment, offset, value); this.write8(segment, offset + 1, value >> 8); }
  fetch8() { const v = this.read8(this.seg[1], this.ip); this.ip = (this.ip + 1) & MASK; return v; }
  fetch16() { const lo = this.fetch8(); return lo | (this.fetch8() << 8); }
  setZero(value) { this.flags = value === 0 ? this.flags | 0x40 : this.flags & ~0x40; }
  step() {
    if (this.halted) return false;
    const op = this.fetch8();
    this.instructions++;
    if (op >= 0xb8 && op <= 0xbf) this.reg[op - 0xb8] = this.fetch16();
    else if (op >= 0xb0 && op <= 0xb7) {
      const r = op - 0xb0, value = this.fetch8();
      if (r < 4) this.reg[r] = (this.reg[r] & 0xff00) | value;
      else { const i = r - 4; this.reg[i] = (this.reg[i] & 0x00ff) | (value << 8); }
    } else if (op >= 0x40 && op <= 0x47) this.reg[op - 0x40] = (this.reg[op - 0x40] + 1) & MASK;
    else if (op >= 0x48 && op <= 0x4f) this.reg[op - 0x48] = (this.reg[op - 0x48] - 1) & MASK;
    else if (op === 0x90) { /* NOP */ }
    else if (op === 0xcd) this.onInterrupt(this.fetch8(), this);
    else if (op === 0xeb) this.ip = (this.ip + (this.fetch8() << 24 >> 24)) & MASK;
    else if (op === 0xe9) this.ip = (this.ip + (this.fetch16() << 16 >> 16)) & MASK;
    else if (op === 0x05) { const v = this.reg[0] + this.fetch16(); this.reg[0] = v & MASK; this.setZero(this.reg[0]); }
    else if (op === 0x2d) { const v = this.reg[0] - this.fetch16(); this.reg[0] = v & MASK; this.setZero(this.reg[0]); }
    else if (op === 0x3d) this.setZero(this.reg[0] === this.fetch16() ? 0 : 1);
    else if (op === 0x74 || op === 0x75) {
      const rel = this.fetch8() << 24 >> 24;
      if ((op === 0x74) === Boolean(this.flags & 0x40)) this.ip = (this.ip + rel) & MASK;
    } else if (op >= 0x50 && op <= 0x57) {
      this.reg[4] = (this.reg[4] - 2) & MASK;
      this.write16(this.seg[3], this.reg[4], this.reg[op - 0x50]);
    } else if (op >= 0x58 && op <= 0x5f) {
      this.reg[op - 0x58] = this.read16(this.seg[3], this.reg[4]);
      this.reg[4] = (this.reg[4] + 2) & MASK;
    } else if (op === 0xc3) {
      this.ip = this.read16(this.seg[3], this.reg[4]);
      this.reg[4] = (this.reg[4] + 2) & MASK;
    } else if (op === 0xf4) this.halted = true;
    else throw new Error(`Unsupported 8086 opcode 0x${op.toString(16).padStart(2, "0")} at ${(this.ip - 1).toString(16)}`);
    return !this.halted;
  }
  run({ maxInstructions = 10000 } = {}) {
    let count = 0;
    while (!this.halted && count < maxInstructions) { this.step(); count++; }
    if (!this.halted && count >= maxInstructions) throw new Error("CPU instruction limit reached (possible infinite loop).");
    return count;
  }
  getWordRegister(name) {
    const names = ["ax", "cx", "dx", "bx", "sp", "bp", "si", "di"];
    return this.reg[names.indexOf(name.toLowerCase())];
  }
  setWordRegister(name, value) {
    const names = ["ax", "cx", "dx", "bx", "sp", "bp", "si", "di"];
    const i = names.indexOf(name.toLowerCase());
    if (i < 0) throw new Error("Unknown register");
    this.reg[i] = value & MASK;
  }
}
