import test from "node:test";
import assert from "node:assert/strict";
import { CPU8086 } from "../src/cpu8086.js";
import { TinyDOS } from "../src/dos.js";

test("8086 loads and executes a COM program", () => {
  const output = [];
  const cpu = new CPU8086({ onInterrupt: (n, c) => {
    assert.equal(n, 0x21);
    assert.equal(c.reg[0] >> 8, 0x4c);
    c.halted = true;
  }});
  cpu.loadCom(Uint8Array.from([0xb8, 0x00, 0x4c, 0xcd, 0x21]));
  cpu.run();
  assert.equal(cpu.halted, true);
  assert.equal(cpu.instructions, 2);
  assert.equal(cpu.reg[0], 0x4c00);
  assert.deepEqual(output, []);
});

test("8086 supports immediate registers, add, compare and conditional jump", () => {
  const cpu = new CPU8086();
  cpu.loadCom(Uint8Array.from([0xb8, 0x02, 0x00, 0x05, 0x03, 0x00, 0x3d, 0x05, 0x00, 0x74, 0x02, 0xf4, 0xf4]));
  cpu.run();
  assert.equal(cpu.reg[0], 5);
  assert.equal(cpu.halted, true);
});

test("TinyDOS boots by executing its COM-style guest program", () => {
  const output = [];
  const dos = new TinyDOS({ write: (s) => output.push(s) });
  dos.boot();
  assert.match(output.join(""), /TinyDOS 0.1/);
  assert.match(output.join(""), /Type HELP/);
  assert.equal(dos.cpu.halted, true);
});

test("DOS shell handles commands and browser-local file operations", () => {
  const output = [];
  const dos = new TinyDOS({ write: (s) => output.push(s) });
  dos.boot();
  dos.files = {};
  dos.execute("WRITE TEST.TXT hello");
  dos.execute("TYPE TEST.TXT");
  assert.match(output.join(""), /hello/);
});
