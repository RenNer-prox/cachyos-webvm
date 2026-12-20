import { CPU8086 } from "./cpu8086.js";

const bootProgram = Uint8Array.from([
  0xba, 0x0c, 0x01,
  0xb4, 0x09,
  0xcd, 0x21,
  0xb8, 0x00, 0x4c,
  0xcd, 0x21
]);
const banner = new TextEncoder().encode("TinyDOS 0.1\r\n8086 software machine ready.\r\n$");
const bootImage = new Uint8Array(bootProgram.length + banner.length);
bootImage.set(bootProgram);
bootImage.set(banner, bootProgram.length);

export class TinyDOS {
  constructor({ write = () => {}, clear = () => {}, prompt = "A:\\>" } = {}) {
    this.write = write;
    this.clear = clear;
    this.prompt = prompt;
    this.cpu = new CPU8086({ onInterrupt: (number, cpu) => this.interrupt(number, cpu) });
    this.files = this.loadFiles();
    this.running = false;
  }
  loadFiles() {
    try { return JSON.parse(globalThis.localStorage?.getItem("tinydos-files") || "{}"); }
    catch { return {}; }
  }
  saveFiles() {
    try { globalThis.localStorage?.setItem("tinydos-files", JSON.stringify(this.files)); }
    catch { this.write("Warning: browser storage is unavailable; this file is session-only.\r\n"); }
  }
  interrupt(number, cpu) {
    if (number !== 0x21) throw new Error(`Unhandled interrupt ${number.toString(16)}h`);
    const ax = cpu.reg[0], ah = ax >> 8, dl = ax & 255;
    if (ah === 0x09) {
      let p = cpu.reg[2], out = "", guard = 0;
      while (guard++ < 4096) {
        const ch = cpu.read8(cpu.seg[3], p++);
        if (ch === 36) break;
        out += String.fromCharCode(ch);
      }
      this.write(out);
    } else if (ah === 0x02) this.write(String.fromCharCode(dl));
    else if (ah === 0x4c) cpu.halted = true;
    else throw new Error(`DOS function AH=${ah.toString(16).padStart(2, "0")}h is not implemented`);
  }
  boot() {
    this.running = true;
    this.cpu.loadCom(bootImage);
    this.cpu.run();
    this.write("\r\nType HELP for commands.\r\n");
    this.write(this.prompt);
  }
  execute(raw) {
    const line = raw.trim();
    if (!line) { this.write(this.prompt); return; }
    const [command, ...parts] = line.split(/\s+/);
    const cmd = command.toUpperCase();
    const rest = line.slice(command.length).trim();
    switch (cmd) {
      case "HELP":
        this.write("HELP  VER  CLS  DIR  ECHO  MEM  DATE  TIME\r\nTYPE name  WRITE name text  DEL name  REBOOT\r\n"); break;
      case "VER": this.write("TinyDOS version 0.1 - custom 8086 software emulator\r\n"); break;
      case "CLS": this.clear(); break;
      case "DIR": {
        const names = Object.keys(this.files);
        this.write(" Directory of A:\\\r\n\r\n");
        for (const name of names) this.write(`${name.padEnd(14)} ${this.files[name].length} bytes\r\n`);
        this.write(`${names.length} file(s)\r\n`); break;
      }
      case "ECHO": this.write((rest || "ECHO is on.") + "\r\n"); break;
      case "MEM": this.write("Conventional memory: 640 KB\r\nCPU: emulated 8086\r\n"); break;
      case "DATE": this.write(new Date().toLocaleDateString() + "\r\n"); break;
      case "TIME": this.write(new Date().toLocaleTimeString() + "\r\n"); break;
      case "WRITE": {
        const match = rest.match(/^([^\s]+)\s+([\s\S]*)$/);
        if (!match) this.write("Usage: WRITE filename text\r\n");
        else { const name = match[1].toUpperCase().slice(0, 12); this.files[name] = match[2]; this.saveFiles(); this.write(`Wrote ${name}.\r\n`); }
        break;
      }
      case "TYPE": {
        const name = (parts[0] || "").toUpperCase();
        if (!name) this.write("Usage: TYPE filename\r\n");
        else if (!(name in this.files)) this.write("File not found.\r\n");
        else this.write(this.files[name] + "\r\n");
        break;
      }
      case "DEL": {
        const name = (parts[0] || "").toUpperCase();
        if (!(name in this.files)) this.write("File not found.\r\n");
        else { delete this.files[name]; this.saveFiles(); this.write(`Deleted ${name}.\r\n`); }
        break;
      }
      case "REBOOT": this.clear(); this.boot(); return;
      case "EXIT": this.write("This machine runs in the browser. Close the tab to exit.\r\n"); break;
      default: this.write(`Bad command or file name: ${command}\r\n`);
    }
    this.write(this.prompt);
  }
}
